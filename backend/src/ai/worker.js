import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';
import { db } from '../db.js';
import { activeProviderName, createProvider } from './providers.js';
import { getJobSpec } from './catalog.js';
import { processImageForPanel } from '../media/pipeline.js';

function parseJobOptions(raw) {
  if (!raw) return {};
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return {};
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', '..', 'data');
const aiDir = path.join(dataDir, 'ai');
fs.mkdirSync(aiDir, { recursive: true });

/** Video jobs can take a few minutes; after this, treat as dead and refund (do not retry — retry double-bills fal). */
const STALE_RUNNING_MS = 20 * 60 * 1000;

let timer = null;
let busy = false;

export function startAiWorker() {
  if (timer) return;
  const leftover = db.prepare(`SELECT * FROM ai_jobs WHERE status = 'running'`).all();
  for (const job of leftover) {
    console.log(`[ai] leaving job ${job.id} failed after restart (not retried — avoids a second Kling/Flux charge)`);
    refundAndFail(job, 'Server restarted during generation. Credits refunded. Submit again if needed.');
  }
  timer = setInterval(() => {
    processNext().catch((e) => console.error('AI worker error', e));
  }, 3000);
  const provider = activeProviderName();
  const hasKey = Boolean(process.env.FAL_KEY);
  console.log(`AI worker started provider=${provider} falKey=${hasKey ? 'set' : 'missing'}`);
}

function failStaleRunningJobs() {
  const cutoff = Date.now() - STALE_RUNNING_MS;
  const stale = db.prepare(`SELECT * FROM ai_jobs WHERE status = 'running' AND updated_at < ?`).all(cutoff);
  for (const job of stale) {
    refundAndFail(job, 'Timed out while generating (not retried, to avoid a second model charge)');
  }
}

function claimNextJob() {
  return db.transaction(() => {
    const row = db
      .prepare(`SELECT * FROM ai_jobs WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1`)
      .get();
    if (!row) return null;
    const info = db
      .prepare(`UPDATE ai_jobs SET status = 'running', updated_at = ? WHERE id = ? AND status = 'queued'`)
      .run(Date.now(), row.id);
    if (info.changes !== 1) return null;
    return row;
  })();
}

function refundAndFail(job, message) {
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').run(job.credits_charged, job.user_id);
    db.prepare(
      'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(uuid(), job.user_id, job.credits_charged, 'ai_refund', JSON.stringify({ jobId: job.id }), Date.now());
    db.prepare(`UPDATE ai_jobs SET status = 'failed', error = ?, updated_at = ? WHERE id = ?`).run(
      message,
      Date.now(),
      job.id
    );
  });
  tx();
}

async function processNext() {
  if (busy) return;
  failStaleRunningJobs();
  const stillRunning = db.prepare(`SELECT id FROM ai_jobs WHERE status = 'running' LIMIT 1`).get();
  if (stillRunning) return;

  const job = claimNextJob();
  if (!job) return;

  busy = true;
  console.log(`[ai] claimed job ${job.id} kind=${job.kind}`);

  try {
    const spec = getJobSpec(job.kind) || getJobSpec('video_t2v');
    let sourceBuffer = null;
    let sourceMime = null;
    if (job.source_media_id) {
      const media = db.prepare('SELECT * FROM media WHERE id = ?').get(job.source_media_id);
      if (!media) throw new Error('Source media not found');
      const rel = media.derived_path || media.original_path;
      const abs = path.join(dataDir, ...String(rel).split('/'));
      sourceBuffer = fs.readFileSync(abs);
      sourceMime = media.mime;
    }

    const providerName = activeProviderName() === 'fal' ? 'fal' : job.provider || 'mock';
    const provider = createProvider(providerName);
    const result = await provider.generate({
      prompt: job.prompt,
      sourceMediaId: job.source_media_id,
      sourceBuffer,
      sourceMime,
      jobId: job.id,
      jobKind: job.kind || spec.jobKind,
      options: parseJobOptions(job.options),
    });

    const mediaId = uuid();
    const mime = result.mime || spec.mime;
    const ext = mime.startsWith('image/') ? 'jpg' : 'mp4';
    const fileName = `${mediaId}.${ext}`;
    const abs = path.join(aiDir, fileName);
    if (result.buffer) {
      fs.writeFileSync(abs, result.buffer);
    } else if (result.filePath) {
      fs.copyFileSync(result.filePath, abs);
    } else {
      fs.writeFileSync(abs, Buffer.from('MOCK_AI_PLACEHOLDER'));
    }

    const rel = `ai/${fileName}`;
    let derivedRel = null;
    if (mime.startsWith('image/')) {
      derivedRel = await processImageForPanel(abs, mediaId);
    }

    const targetFrame = job.target_frame_device_id || null;

    db.prepare(
      `INSERT INTO media (id, owner_user_id, frame_device_id, mime, original_path, derived_path, kind, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'ai', ?)`
    ).run(mediaId, job.user_id, targetFrame, mime, rel, derivedRel, Date.now());

    db.prepare(
      `UPDATE ai_jobs SET status = 'completed', result_media_id = ?, provider_job_id = ?, error = NULL, updated_at = ? WHERE id = ?`
    ).run(mediaId, result.providerJobId || null, Date.now(), job.id);
  } catch (e) {
    refundAndFail(job, String(e.message || e));
  } finally {
    busy = false;
  }
}
