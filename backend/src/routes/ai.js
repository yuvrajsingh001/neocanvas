import { Router } from 'express';
import fs from 'fs';
import multer from 'multer';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { creditsForJob, getJobSpec, parseGenOptions, publicCatalog, resolveJobKind } from '../ai/catalog.js';
import { createProvider, transcribeAudio } from '../ai/providers.js';
import { suggestFramePrompt } from '../ai/suggestPrompt.js';
import { processImageForPanel } from '../media/pipeline.js';
import { assertAiGenerationAllowed } from '../billing/limits.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', '..', 'data');
const aiDir = path.join(dataDir, 'ai');
fs.mkdirSync(aiDir, { recursive: true });

const audioUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || '.m4a';
      cb(null, `${uuid()}${ext}`);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
});

export const aiRouter = Router();

function serializeJob(job, resultMime = null) {
  return {
    id: job.id,
    prompt: job.prompt,
    kind: job.kind,
    status: job.status,
    provider: job.provider,
    modelId: job.model_id,
    resultMediaId: job.result_media_id,
    resultUrl: job.result_url || null,
    thumbnailUrl: job.thumbnail_url || null,
    mediaType: job.media_type || null,
    resultMime: resultMime || job.resultMime || null,
    options: parseStoredOptions(job.options),
    error: job.error?.startsWith('targetFrame:') ? null : job.error,
    creditsCharged: job.credits_charged,
    targetFrameDeviceId: job.target_frame_device_id,
    createdAt: job.created_at,
    updatedAt: job.updated_at,
  };
}

function parseStoredOptions(raw) {
  if (!raw) return null;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

aiRouter.get('/catalog', requireAuth, (_req, res) => {
  res.json(publicCatalog());
});

aiRouter.post('/transcribe', requireAuth, audioUpload.single('audio'), async (req, res) => {
  const file = req.file;
  if (!file?.path) return res.status(400).json({ error: 'audio required' });
  try {
    const buffer = fs.readFileSync(file.path);
    const result = await transcribeAudio({
      buffer,
      mime: file.mimetype,
      filename: file.originalname || file.filename,
    });
    if (!result.text) {
      return res.status(400).json({ error: 'Could not transcribe audio' });
    }
    res.json({ text: result.text, provider: result.provider });
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message || 'Transcription failed' });
  } finally {
    try {
      fs.unlinkSync(file.path);
    } catch {
      /* ignore */
    }
  }
});

aiRouter.post('/suggest-prompt', requireAuth, async (req, res) => {
  const { prompt, kind, aspectRatio, mood, motion, style } = req.body || {};
  try {
    const result = await suggestFramePrompt(prompt, { kind, aspectRatio, mood, motion, style });
    res.json(result);
  } catch (e) {
    return res.status(e.status || 400).json({ error: e.message });
  }
});

aiRouter.post('/create-sync', requireAuth, async (req, res) => {
  const { prompt, sourceMediaId, kind = 'image', aspectRatio = '16:9' } = req.body || {};
  if (!prompt || String(prompt).trim().length < 2) {
    return res.status(400).json({ error: 'prompt required' });
  }

  const isVideo = kind === 'video';
  const resolvedKind = isVideo
    ? sourceMediaId ? 'video_i2v' : 'video_t2v'
    : sourceMediaId ? 'image_i2i' : 'image_t2i';

  const credits = isVideo ? 10 : 2;
  const user = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id);
  if (!user || user.credits < credits) {
    return res.status(402).json({ error: 'Insufficient credits', required: credits, balance: user?.credits ?? 0 });
  }

  const limits = assertAiGenerationAllowed(req.user.id, credits);
  if (!limits.ok) {
    return res.status(limits.status || 429).json({
      error: limits.error,
      retryAfterMs: limits.retryAfterMs,
    });
  }

  const id = uuid();
  const now = Date.now();
  const providerName = (process.env.AI_PROVIDER || 'mock').toLowerCase();

  // Deduct credits and record running job
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET credits = credits - ? WHERE id = ?').run(credits, req.user.id);
    db.prepare(
      'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(uuid(), req.user.id, -credits, 'ai_job', JSON.stringify({ jobId: id, kind: resolvedKind }), now);
    db.prepare(
      `INSERT INTO ai_jobs (id, user_id, prompt, source_media_id, status, provider, credits_charged, kind, options, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'running', ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user.id,
      String(prompt).trim(),
      sourceMediaId || null,
      providerName,
      credits,
      resolvedKind,
      JSON.stringify({ aspectRatio }),
      now,
      now
    );
  });
  tx();

  try {
    const spec = getJobSpec(resolvedKind);
    let sourceBuffer = null;
    let sourceMime = null;
    if (sourceMediaId) {
      const media = db.prepare('SELECT * FROM media WHERE id = ?').get(sourceMediaId);
      if (media) {
        const rel = media.derived_path || media.original_path;
        const abs = path.join(dataDir, ...String(rel).split('/'));
        if (fs.existsSync(abs)) {
          sourceBuffer = fs.readFileSync(abs);
          sourceMime = media.mime;
        }
      }
    }

    const provider = createProvider(providerName);
    const result = await provider.generate({
      prompt: String(prompt).trim(),
      sourceMediaId: sourceMediaId || null,
      sourceBuffer,
      sourceMime,
      jobId: id,
      jobKind: resolvedKind,
      options: { aspectRatio },
    });

    const mediaId = uuid();
    const mime = result.mime || (isVideo ? 'video/mp4' : 'image/jpeg');
    const ext = mime.startsWith('image/') ? 'jpg' : 'mp4';
    const fileName = `${mediaId}.${ext}`;
    const abs = path.join(aiDir, fileName);

    if (result.buffer) {
      fs.writeFileSync(abs, result.buffer);
    } else if (result.filePath && fs.existsSync(result.filePath)) {
      fs.copyFileSync(result.filePath, abs);
    } else {
      fs.writeFileSync(abs, Buffer.from('AI_MEDIA'));
    }

    const rel = `ai/${fileName}`;
    let derivedRel = null;
    if (mime.startsWith('image/')) {
      derivedRel = await processImageForPanel(abs, mediaId);
    }

    db.prepare(
      `INSERT INTO media (id, owner_user_id, mime, original_path, derived_path, kind, created_at)
       VALUES (?, ?, ?, ?, ?, 'ai', ?)`
    ).run(mediaId, req.user.id, mime, rel, derivedRel, Date.now());

    db.prepare(
      `UPDATE ai_jobs SET status = 'completed', result_media_id = ?, provider_job_id = ?, error = NULL, updated_at = ? WHERE id = ?`
    ).run(mediaId, result.providerJobId || null, Date.now(), id);

    const balance = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id).credits;

    res.json({
      job: {
        id,
        status: 'succeeded',
        mediaId,
        outputUrl: `/files/${derivedRel || rel}`,
        /** Absolute-friendly alias used by companion send-to-frame */
        resultUrl: `/files/${derivedRel || rel}`,
        prompt: String(prompt).trim(),
        kind: resolvedKind,
        creditsCharged: credits,
      },
      mediaId,
      resultUrl: `/files/${derivedRel || rel}`,
      balance,
    });
  } catch (e) {
    // Refund credits on failure
    const rtx = db.transaction(() => {
      db.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').run(credits, req.user.id);
      db.prepare(
        'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(uuid(), req.user.id, credits, 'ai_refund', JSON.stringify({ jobId: id }), Date.now());
      db.prepare(`UPDATE ai_jobs SET status = 'failed', error = ?, updated_at = ? WHERE id = ?`).run(
        e.message || 'Generation failed',
        Date.now(),
        id
      );
    });
    rtx();

    res.status(500).json({ error: e.message || 'Generation failed', job: { id, status: 'failed', error: e.message } });
  }
});

aiRouter.post('/jobs', requireAuth, (req, res) => {
  const { prompt, sourceMediaId, frameDeviceId, kind, jobKind, options: rawOptions } = req.body || {};
  if (!prompt || String(prompt).trim().length < 3) {
    return res.status(400).json({ error: 'prompt required' });
  }

  let resolvedKind;
  try {
    resolvedKind = resolveJobKind({ kind, jobKind, sourceMediaId: sourceMediaId || null });
  } catch (e) {
    return res.status(e.status || 400).json({ error: e.message });
  }

  const spec = getJobSpec(resolvedKind);
  const genOptions = parseGenOptions(rawOptions, spec.modality);
  const credits = creditsForJob(resolvedKind, genOptions);

  if (sourceMediaId) {
    const media = db.prepare('SELECT * FROM media WHERE id = ? AND owner_user_id = ?').get(sourceMediaId, req.user.id);
    if (!media) return res.status(400).json({ error: 'source media not found' });
    if (!String(media.mime || '').startsWith('image/')) {
      return res.status(400).json({ error: 'source must be an image' });
    }
  } else if (resolvedKind === 'image_i2i' || resolvedKind === 'video_i2v') {
    return res.status(400).json({ error: 'source image required' });
  }

  const user = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id);
  if (!user || user.credits < credits) {
    return res.status(402).json({ error: 'Insufficient credits', required: credits, balance: user?.credits ?? 0 });
  }

  const limits = assertAiGenerationAllowed(req.user.id, credits);
  if (!limits.ok) {
    return res.status(limits.status || 429).json({
      error: limits.error,
      retryAfterMs: limits.retryAfterMs,
    });
  }

  const id = uuid();
  const now = Date.now();
  const provider = (process.env.AI_PROVIDER || 'mock').toLowerCase();
  if (provider === 'fal' && !process.env.FAL_KEY) {
    return res.status(500).json({ error: 'AI_PROVIDER=fal but FAL_KEY is not set' });
  }
  const modelId = spec.falModel;

  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET credits = credits - ? WHERE id = ?').run(credits, req.user.id);
    db.prepare(
      'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(uuid(), req.user.id, -credits, 'ai_job', JSON.stringify({ jobId: id, kind: resolvedKind }), now);
    db.prepare(
      `INSERT INTO ai_jobs (id, user_id, prompt, source_media_id, target_frame_device_id, status, provider, credits_charged, kind, model_id, options, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user.id,
      String(prompt).trim(),
      sourceMediaId || null,
      frameDeviceId || null,
      provider,
      credits,
      resolvedKind,
      modelId,
      JSON.stringify(genOptions),
      now,
      now
    );
  });
  tx();

  const balance = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id).credits;
  res.status(201).json({
    job: { id, status: 'queued', kind: resolvedKind, creditsCharged: credits, modelId },
    balance,
  });
});

aiRouter.get('/jobs', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT j.id, j.prompt, j.status, j.provider, j.kind, j.model_id, j.result_media_id as result_media_id,
              j.error, j.credits_charged, j.target_frame_device_id, j.created_at, j.updated_at,
              m.mime as resultMime
       FROM ai_jobs j
       LEFT JOIN media m ON m.id = j.result_media_id
       WHERE j.user_id = ? ORDER BY j.created_at DESC LIMIT 50`
    )
    .all(req.user.id);
  res.json({ jobs: rows.map((row) => serializeJob(row, row.resultMime)) });
});

aiRouter.get('/jobs/:id', requireAuth, (req, res) => {
  const job = db
    .prepare(
      `SELECT j.*, m.mime as resultMime
       FROM ai_jobs j
       LEFT JOIN media m ON m.id = j.result_media_id
       WHERE j.id = ? AND j.user_id = ?`
    )
    .get(req.params.id, req.user.id);
  if (!job) return res.status(404).json({ error: 'Not found' });
  res.json({ job: serializeJob(job, job.resultMime) });
});
