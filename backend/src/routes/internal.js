import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../db.js';
import { assertAiGenerationAllowed } from '../billing/limits.js';

export const internalRouter = Router();

function requireInternalKey(req, res, next) {
  const expected = process.env.INTERNAL_API_KEY;
  if (!expected) {
    return res.status(503).json({ error: 'INTERNAL_API_KEY not configured' });
  }
  const header = req.headers['x-internal-key'] || req.headers.authorization || '';
  const token = String(header).startsWith('Bearer ')
    ? String(header).slice(7)
    : String(header);
  if (token !== expected) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

internalRouter.use(requireInternalKey);

/**
 * Charge credits for an AI job (used by Azure Function).
 * Body: { userId, credits, jobId, kind?, meta? }
 */
internalRouter.post('/ai/charge', (req, res) => {
  const { userId, credits, jobId, kind, meta } = req.body || {};
  const amount = Number(credits);
  if (!userId || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'userId and positive credits required' });
  }

  const limits = assertAiGenerationAllowed(userId, amount);
  if (!limits.ok) {
    return res.status(limits.status || 429).json({
      error: limits.error,
      retryAfterMs: limits.retryAfterMs,
    });
  }

  const user = db.prepare('SELECT id, credits FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.credits < amount) {
    return res.status(402).json({
      error: 'Insufficient credits',
      required: amount,
      balance: user.credits,
    });
  }

  const now = Date.now();
  const id = jobId || uuid();
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET credits = credits - ? WHERE id = ?').run(amount, userId);
    db.prepare(
      'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      uuid(),
      userId,
      -amount,
      'ai_job',
      JSON.stringify({ jobId: id, kind: kind || null, ...(meta || {}), source: 'azure_function' }),
      now
    );
  });
  tx();

  const balance = db.prepare('SELECT credits FROM users WHERE id = ?').get(userId).credits;
  res.json({ ok: true, jobId: id, balance, charged: amount });
});

/**
 * Refund credits after a failed generation.
 * Body: { userId, credits, jobId }
 */
internalRouter.post('/ai/refund', (req, res) => {
  const { userId, credits, jobId } = req.body || {};
  const amount = Number(credits);
  if (!userId || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'userId and positive credits required' });
  }

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const now = Date.now();
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').run(amount, userId);
    db.prepare(
      'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      uuid(),
      userId,
      amount,
      'ai_refund',
      JSON.stringify({ jobId: jobId || null, source: 'azure_function' }),
      now
    );
  });
  tx();

  const balance = db.prepare('SELECT credits FROM users WHERE id = ?').get(userId).credits;
  res.json({ ok: true, balance, refunded: amount });
});

/**
 * Upsert a CDN-path AI job row (no media file on disk).
 * Body: full job fields
 */
internalRouter.post('/ai/jobs', (req, res) => {
  const b = req.body || {};
  if (!b.id || !b.userId || !b.prompt) {
    return res.status(400).json({ error: 'id, userId, prompt required' });
  }

  const now = Date.now();
  const existing = db.prepare('SELECT id FROM ai_jobs WHERE id = ?').get(b.id);
  if (existing) {
    db.prepare(
      `UPDATE ai_jobs SET
         status = COALESCE(?, status),
         provider = COALESCE(?, provider),
         provider_job_id = COALESCE(?, provider_job_id),
         result_url = COALESCE(?, result_url),
         thumbnail_url = COALESCE(?, thumbnail_url),
         media_type = COALESCE(?, media_type),
         error = ?,
         credits_charged = COALESCE(?, credits_charged),
         kind = COALESCE(?, kind),
         model_id = COALESCE(?, model_id),
         options = COALESCE(?, options),
         updated_at = ?
       WHERE id = ?`
    ).run(
      b.status ?? null,
      b.provider ?? null,
      b.providerJobId ?? null,
      b.resultUrl ?? null,
      b.thumbnailUrl ?? null,
      b.mediaType ?? null,
      b.error !== undefined ? b.error : null,
      b.creditsCharged ?? null,
      b.kind ?? null,
      b.modelId ?? null,
      b.options != null ? JSON.stringify(b.options) : null,
      now,
      b.id
    );
  } else {
    db.prepare(
      `INSERT INTO ai_jobs (
         id, user_id, prompt, source_media_id, target_frame_device_id, status, provider,
         provider_job_id, result_media_id, result_url, thumbnail_url, media_type, error,
         credits_charged, kind, model_id, options, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      b.id,
      b.userId,
      String(b.prompt),
      b.sourceMediaId || null,
      b.targetFrameDeviceId || null,
      b.status || 'queued',
      b.provider || 'fal',
      b.providerJobId || null,
      null,
      b.resultUrl || null,
      b.thumbnailUrl || null,
      b.mediaType || null,
      b.error || null,
      b.creditsCharged || 0,
      b.kind || null,
      b.modelId || null,
      b.options != null ? JSON.stringify(b.options) : null,
      now,
      now
    );
  }

  const job = db.prepare('SELECT * FROM ai_jobs WHERE id = ?').get(b.id);
  res.json({ job: serializeInternalJob(job) });
});

internalRouter.get('/ai/jobs/:id', (req, res) => {
  const job = db.prepare('SELECT * FROM ai_jobs WHERE id = ?').get(req.params.id);
  if (!job) return res.status(404).json({ error: 'Not found' });
  if (req.query.userId && job.user_id !== req.query.userId) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.json({ job: serializeInternalJob(job) });
});

internalRouter.get('/users/:id', (req, res) => {
  const user = db
    .prepare('SELECT id, email, name, credits FROM users WHERE id = ?')
    .get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json({ user });
});

function serializeInternalJob(job) {
  let options = null;
  try {
    options = job.options ? JSON.parse(job.options) : null;
  } catch {
    options = null;
  }
  return {
    id: job.id,
    userId: job.user_id,
    prompt: job.prompt,
    kind: job.kind,
    status: job.status,
    provider: job.provider,
    providerJobId: job.provider_job_id,
    modelId: job.model_id,
    resultUrl: job.result_url,
    thumbnailUrl: job.thumbnail_url,
    mediaType: job.media_type,
    error: job.error,
    creditsCharged: job.credits_charged,
    options,
    createdAt: job.created_at,
    updatedAt: job.updated_at,
  };
}
