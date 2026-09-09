import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { v4 as uuid } from 'uuid';
import { fileURLToPath } from 'url';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePremium } from '../middleware/premium.js';
import { processImageForPanel } from '../media/pipeline.js';
import { getCatalogArtwork } from '../art/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', '..', 'data');
const uploadsDir = path.join(dataDir, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const IIIF = 'https://www.artic.edu/iiif/2';
const AIC_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Referer: 'https://www.artic.edu/',
  Accept: 'image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8',
};

async function downloadCatalogImage(row) {
  if (!row?.image_id) throw new Error('Artwork has no image');
  const upstream = `${IIIF}/${row.image_id}/full/843,/0/default.jpg`;
  const r = await fetch(upstream, { headers: AIC_HEADERS });
  if (!r.ok) throw new Error(`Could not download artwork image (${r.status})`);
  const buf = Buffer.from(await r.arrayBuffer());
  const filename = `${uuid()}.jpg`;
  const abs = path.join(uploadsDir, filename);
  fs.writeFileSync(abs, buf);
  return {
    abs,
    originalRel: path.join('uploads', filename).replace(/\\/g, '/'),
    mime: 'image/jpeg',
  };
}

function fileSha256(absPath) {
  const buf = fs.readFileSync(absPath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function mediaAbsPath(relPath) {
  if (!relPath) return null;
  const abs = path.join(dataDir, ...relPath.split('/'));
  return fs.existsSync(abs) ? abs : null;
}

function resolveContentHash(media) {
  if (media.content_sha256) return media.content_sha256;
  const abs = mediaAbsPath(media.original_path);
  if (!abs) return null;
  const hash = fileSha256(abs);
  db.prepare('UPDATE media SET content_sha256 = ? WHERE id = ?').run(hash, media.id);
  return hash;
}

function findCatalogOnFrame(artworkId, frameDeviceId) {
  return db
    .prepare(
      `SELECT id FROM media
       WHERE artwork_id = ? AND frame_device_id = ? AND deleted_at IS NULL`,
    )
    .get(artworkId, frameDeviceId);
}

function findUploadOnFrame(ownerUserId, frameDeviceId, contentSha256) {
  if (!contentSha256) return null;
  return db
    .prepare(
      `SELECT id FROM media
       WHERE owner_user_id = ? AND frame_device_id = ? AND content_sha256 = ?
         AND kind = 'upload' AND deleted_at IS NULL`,
    )
    .get(ownerUserId, frameDeviceId, contentSha256);
}

function safeParseJson(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

function parseEditState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const zoom = Math.min(3, Math.max(1, Number(raw.zoom) || 1));
  const panX = Math.min(1, Math.max(-1, Number(raw.panX) || 0));
  const panY = Math.min(1, Math.max(-1, Number(raw.panY) || 0));
  const rot = Number(raw.rotation);
  const rotation = [0, 90, 180, 270].includes(rot) ? rot : 0;
  const framePreset = ['original', '10.1', '15.6'].includes(raw.framePreset)
    ? raw.framePreset
    : 'original';
  const frameOrientation = raw.frameOrientation === 'portrait' ? 'portrait' : 'landscape';
  return { zoom, panX, panY, rotation, framePreset, frameOrientation };
}

function editJsonColumn(raw) {
  const parsed = parseEditState(raw);
  return parsed ? JSON.stringify(parsed) : null;
}

function assertFrameMember(frameDeviceId, userId) {
  return db
    .prepare('SELECT 1 FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
    .get(frameDeviceId, userId);
}

async function replaceMediaContent(media, fileAbsPath, mime) {
  const contentSha256 = fileSha256(fileAbsPath);
  const filename = path.basename(fileAbsPath);
  const originalRel = path.join('uploads', filename).replace(/\\/g, '/');
  let derivedRel = null;
  if ((mime || '').startsWith('image/')) {
    derivedRel = await processImageForPanel(fileAbsPath, media.id);
  }
  db.prepare(
    `UPDATE media SET mime = ?, original_path = ?, derived_path = ?, content_sha256 = ?,
     created_at = ?, history_hidden_at = NULL WHERE id = ?`,
  ).run(mime || 'image/jpeg', originalRel, derivedRel, contentSha256, Date.now(), media.id);
  return {
    id: media.id,
    mime: mime || 'image/jpeg',
    frameDeviceId: media.frame_device_id,
    url: `/files/${derivedRel || originalRel}`,
  };
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || guessExt(file.mimetype);
      cb(null, `${uuid()}${ext}`);
    }
  }),
  limits: { fileSize: 80 * 1024 * 1024 }
});

function guessExt(mime) {
  if (mime?.includes('png')) return '.png';
  if (mime?.includes('webp')) return '.webp';
  if (mime?.includes('mp4')) return '.mp4';
  if (mime?.includes('webm')) return '.webm';
  return '.jpg';
}

export const mediaRouter = Router();

mediaRouter.post('/upload', requireAuth, requirePremium('remote_relay'), (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      console.error('multer error', err);
      return res.status(400).json({ error: err.message || 'Upload parse failed' });
    }
    next();
  });
}, async (req, res) => {
  try {
    console.log('upload body keys', Object.keys(req.body || {}), 'file?', !!req.file, 'user', req.user?.id);
    if (!req.file) return res.status(400).json({ error: 'file required' });
    const frameDeviceId = req.body.frameDeviceId || null;
    const replaceMediaId = req.body.replaceMediaId || null;
    const artworkId = req.body.artworkId || null;
    if (frameDeviceId) {
      const member = db
        .prepare('SELECT 1 FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
        .get(frameDeviceId, req.user.id);
      if (!member) return res.status(403).json({ error: 'Not a member of this frame' });
    }

    const mime = req.file.mimetype || 'application/octet-stream';

    // Replace an existing media row (edit in place — no duplicate on frame).
    if (replaceMediaId) {
      const existing = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(replaceMediaId);
      if (!existing || existing.owner_user_id !== req.user.id) {
        return res.status(404).json({ error: 'Media to replace not found' });
      }
      const media = await replaceMediaContent(existing, req.file.path, mime);
      if (frameDeviceId && existing.frame_device_id !== frameDeviceId) {
        db.prepare('UPDATE media SET frame_device_id = ? WHERE id = ?').run(frameDeviceId, existing.id);
        media.frameDeviceId = frameDeviceId;
      }
      return res.json({ ok: true, replaced: true, media });
    }

    // Edited catalog art: update the existing catalog slot on this frame.
    if (artworkId && frameDeviceId) {
      const existing = findCatalogOnFrame(artworkId, frameDeviceId);
      if (existing) {
        const row = db.prepare('SELECT * FROM media WHERE id = ?').get(existing.id);
        if (row && row.owner_user_id === req.user.id) {
          const media = await replaceMediaContent(row, req.file.path, mime);
          return res.json({ ok: true, replaced: true, media });
        }
      }
    }

    const contentSha256 = fileSha256(req.file.path);

    if (frameDeviceId && !artworkId) {
      const dup = findUploadOnFrame(req.user.id, frameDeviceId, contentSha256);
      if (dup) {
        const row = db.prepare('SELECT * FROM media WHERE id = ?').get(dup.id);
        const pathRel = row.derived_path || row.original_path;
        return res.json({
          ok: true,
          duplicate: true,
          media: {
            id: row.id,
            mime: row.mime,
            frameDeviceId: row.frame_device_id,
            url: `/files/${pathRel}`,
          },
        });
      }
    }

    const id = uuid();
    const originalRel = path.join('uploads', req.file.filename).replace(/\\/g, '/');
    let derivedRel = null;

    if (mime.startsWith('image/')) {
      derivedRel = await processImageForPanel(req.file.path, id);
    }

    const kind =
      req.body.kind === 'ai_source' ? 'ai_source' : artworkId ? 'catalog' : 'upload';
    db.prepare(
      `INSERT INTO media (id, owner_user_id, frame_device_id, mime, original_path, derived_path, kind, created_at, content_sha256, artwork_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user.id,
      frameDeviceId,
      mime,
      originalRel,
      derivedRel,
      kind,
      Date.now(),
      contentSha256,
      artworkId || null,
    );

    console.log('upload ok', id, 'frame', frameDeviceId, mime, 'replaced?', false);
    res.status(201).json({
      media: {
        id,
        mime,
        frameDeviceId,
        url: `/files/${derivedRel || originalRel}`
      }
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

/**
 * Pull catalog artworks onto one or more frames (server downloads IIIF → media rows).
 * Body: { artworkIds: string[], frameDeviceIds: string[] }
 */
mediaRouter.post('/from-catalog', requireAuth, requirePremium('remote_relay'), async (req, res) => {
  try {
    const artworkIds = Array.isArray(req.body?.artworkIds)
      ? req.body.artworkIds.map(String).filter(Boolean)
      : [];
    const frameDeviceIds = Array.isArray(req.body?.frameDeviceIds)
      ? req.body.frameDeviceIds.map(String).filter(Boolean)
      : [];
    if (!artworkIds.length) return res.status(400).json({ error: 'artworkIds required' });
    if (!frameDeviceIds.length) return res.status(400).json({ error: 'frameDeviceIds required' });

    for (const frameDeviceId of frameDeviceIds) {
      if (!assertFrameMember(frameDeviceId, req.user.id)) {
        return res.status(403).json({ error: `Not a member of frame ${frameDeviceId}` });
      }
    }

    const created = [];
    let skipped = 0;
    for (const artworkId of artworkIds) {
      const row = getCatalogArtwork(artworkId);
      if (!row) return res.status(404).json({ error: `Artwork not found: ${artworkId}` });

      for (const frameDeviceId of frameDeviceIds) {
        if (findCatalogOnFrame(row.id, frameDeviceId)) {
          skipped += 1;
          continue;
        }
        const file = await downloadCatalogImage(row);
        const derivedRel = await processImageForPanel(file.abs, uuid());
        const id = uuid();
        db.prepare(
          `INSERT INTO media (id, owner_user_id, frame_device_id, mime, original_path, derived_path, kind, created_at, artwork_id)
           VALUES (?, ?, ?, ?, ?, ?, 'catalog', ?, ?)`,
        ).run(
          id,
          req.user.id,
          frameDeviceId,
          file.mime,
          file.originalRel,
          derivedRel,
          Date.now(),
          row.id,
        );
        created.push({ id, artworkId: row.id, frameDeviceId });
      }
    }

    res.status(201).json({ ok: true, media: created, count: created.length, skipped });
  } catch (e) {
    console.error('from-catalog', e);
    res.status(502).json({ error: e.message || 'Failed to send art to frame' });
  }
});

mediaRouter.get('/library', requireAuth, (req, res) => {
  const frameDeviceId = req.query.frameDeviceId || null;
  let rows;
  if (frameDeviceId) {
    const member = db
      .prepare('SELECT 1 FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
      .get(frameDeviceId, req.user.id);
    if (!member) return res.status(403).json({ error: 'Not a member of this frame' });
    rows = db
      .prepare(
        `SELECT m.id, m.mime, m.frame_device_id as frameDeviceId, m.kind, m.created_at as createdAt,
                m.artwork_id as artworkId, m.edit_json as editJson,
                COALESCE(m.derived_path, m.original_path) as path,
                a.title as artworkTitle, a.artist as artworkArtist,
                a.orientation as artworkOrientation, a.width as artworkWidth, a.height as artworkHeight,
                (SELECT prompt FROM ai_jobs WHERE result_media_id = m.id ORDER BY created_at DESC LIMIT 1) as prompt
         FROM media m
         LEFT JOIN artworks a ON a.id = m.artwork_id
         WHERE m.frame_device_id = ? AND m.deleted_at IS NULL
         ORDER BY m.created_at DESC`,
      )
      .all(frameDeviceId);
  } else {
    rows = db
      .prepare(
        `SELECT m.id, m.mime, m.frame_device_id as frameDeviceId, m.kind, m.created_at as createdAt,
                m.artwork_id as artworkId, m.edit_json as editJson,
                COALESCE(m.derived_path, m.original_path) as path,
                a.title as artworkTitle, a.artist as artworkArtist,
                a.orientation as artworkOrientation, a.width as artworkWidth, a.height as artworkHeight,
                (SELECT prompt FROM ai_jobs WHERE result_media_id = m.id ORDER BY created_at DESC LIMIT 1) as prompt
         FROM media m
         LEFT JOIN artworks a ON a.id = m.artwork_id
         WHERE m.owner_user_id = ? AND m.deleted_at IS NULL AND m.history_hidden_at IS NULL
           AND m.kind != 'ai_source'
           AND m.id NOT IN (
             SELECT source_media_id FROM ai_jobs
             WHERE source_media_id IS NOT NULL AND user_id = m.owner_user_id
           )
         ORDER BY m.created_at DESC`,
      )
      .all(req.user.id);
  }
  res.json({
    media: rows.map((r) => ({
      id: r.id,
      mime: r.mime,
      frameDeviceId: r.frameDeviceId,
      kind: r.kind,
      createdAt: r.createdAt,
      artworkId: r.artworkId || null,
      title: r.artworkTitle || null,
      artist: r.artworkArtist || null,
      artworkOrientation: r.artworkOrientation || null,
      artworkWidth: r.artworkWidth ?? null,
      artworkHeight: r.artworkHeight ?? null,
      prompt: r.prompt || null,
      url: `/files/${r.path}`,
      edit: r.editJson ? safeParseJson(r.editJson) : null,
    })),
  });
});

/**
 * Push an edited JPEG onto existing frame media (replace in place).
 * Body (multipart): file + mediaId OR artworkId
 */
mediaRouter.post('/apply-edit', requireAuth, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      console.error('multer error', err);
      return res.status(400).json({ error: err.message || 'Upload parse failed' });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'file required' });
    const mediaId = req.body.mediaId || null;
    const artworkId = req.body.artworkId || null;
    const mime = req.file.mimetype || 'image/jpeg';
    const updated = [];

    if (mediaId) {
      const row = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(mediaId);
      if (!row || row.owner_user_id !== req.user.id) {
        return res.status(404).json({ error: 'Media not found' });
      }
      updated.push(await replaceMediaContent(row, req.file.path, mime));
    } else if (artworkId) {
      const rows = db
        .prepare(
          `SELECT * FROM media
           WHERE artwork_id = ? AND owner_user_id = ? AND deleted_at IS NULL
             AND frame_device_id IS NOT NULL`,
        )
        .all(artworkId, req.user.id);
      for (const row of rows) {
        // Re-copy file for each target after the first (processImage mutates/reads path)
        const src = req.file.path;
        updated.push(await replaceMediaContent(row, src, mime));
      }
    } else {
      return res.status(400).json({ error: 'mediaId or artworkId required' });
    }

    res.json({ ok: true, updated: updated.length, media: updated });
  } catch (e) {
    console.error('apply-edit', e);
    res.status(500).json({ error: e.message || 'Failed to apply edit' });
  }
});

/** Save crop/rotate for a video without replacing the file. */
mediaRouter.post('/apply-edit-state', requireAuth, (req, res) => {
  const mediaId = req.body?.mediaId;
  const edit = editJsonColumn(req.body?.edit);
  if (!mediaId) return res.status(400).json({ error: 'mediaId required' });
  const row = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(mediaId);
  if (!row || row.owner_user_id !== req.user.id) return res.status(404).json({ error: 'Media not found' });
  db.prepare('UPDATE media SET edit_json = ? WHERE id = ?').run(edit, mediaId);
  res.json({ ok: true });
});

/** Hide from Library history only — does not delete media or remove from frames. */
mediaRouter.post('/clear-history', requireAuth, (req, res) => {
  const kind = req.body?.kind; // optional: 'catalog' | 'upload' | omit = all
  const now = Date.now();
  let result;
  if (kind === 'catalog' || kind === 'upload') {
    result = db
      .prepare(
        `UPDATE media SET history_hidden_at = ?
         WHERE owner_user_id = ? AND deleted_at IS NULL AND history_hidden_at IS NULL AND kind = ?`,
      )
      .run(now, req.user.id, kind === 'upload' ? 'upload' : 'catalog');
  } else {
    result = db
      .prepare(
        `UPDATE media SET history_hidden_at = ?
         WHERE owner_user_id = ? AND deleted_at IS NULL AND history_hidden_at IS NULL`,
      )
      .run(now, req.user.id);
  }
  res.json({ ok: true, cleared: result.changes || 0 });
});

/**
 * Stream media bytes (auth). Prefer this over /files/… for companion → frame sends —
 * resolves derived/original and avoids static 404s when the path drifts.
 */
mediaRouter.get('/:id/file', requireAuth, (req, res) => {
  const media = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
  if (!media || media.owner_user_id !== req.user.id) {
    return res.status(404).json({ error: 'Not found' });
  }
  const abs =
    mediaAbsPath(media.derived_path) ||
    mediaAbsPath(media.original_path);
  if (!abs) {
    return res.status(404).json({ error: 'File missing on server' });
  }
  res.setHeader('Content-Type', media.mime || 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, max-age=60');
  fs.createReadStream(abs).pipe(res);
});

mediaRouter.post('/:id/send', requireAuth, requirePremium('remote_relay'), (req, res) => {
  const { frameDeviceId } = req.body || {};
  if (!frameDeviceId) return res.status(400).json({ error: 'frameDeviceId required' });
  const member = db
    .prepare('SELECT 1 FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
    .get(frameDeviceId, req.user.id);
    if (!member) return res.status(403).json({ error: 'Not a member of this frame' });
  const media = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
  if (!media || media.owner_user_id !== req.user.id) return res.status(404).json({ error: 'Not found' });
  const edit = editJsonColumn(req.body?.edit) ?? media.edit_json;
  if (media.frame_device_id === frameDeviceId) {
    if (edit !== media.edit_json) {
      db.prepare('UPDATE media SET edit_json = ? WHERE id = ?').run(edit, media.id);
    }
    return res.json({ ok: true, skipped: true });
  }
  const contentHash = resolveContentHash(media);
  if (contentHash) {
    const dup = findUploadOnFrame(req.user.id, frameDeviceId, contentHash);
    if (dup && dup.id !== media.id) {
      return res.status(409).json({ error: 'This photo is already on that frame' });
    }
  }
  try {
    db.prepare('UPDATE media SET frame_device_id = ?, edit_json = ? WHERE id = ?').run(
      frameDeviceId,
      edit,
      media.id,
    );
  } catch (e) {
    if (String(e.message || e).includes('UNIQUE')) {
      return res.status(409).json({ error: 'This photo is already on that frame' });
    }
    throw e;
  }
  res.json({ ok: true });
});

/** Take off the wall only — library history and the file stay. */
mediaRouter.post('/:id/remove-from-frame', requireAuth, requirePremium('remote_relay'), (req, res) => {
  const media = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
  if (!media || media.owner_user_id !== req.user.id) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE media SET frame_device_id = NULL WHERE id = ?').run(media.id);
  res.json({ ok: true });
});

mediaRouter.delete('/:id', requireAuth, (req, res) => {
  const media = db.prepare('SELECT * FROM media WHERE id = ?').get(req.params.id);
  if (!media || media.owner_user_id !== req.user.id) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE media SET deleted_at = ?, frame_device_id = NULL WHERE id = ?').run(Date.now(), media.id);
  res.json({ ok: true });
});
