import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePremium } from '../middleware/premium.js';

export const framesRouter = Router();

/** Frame device registers / refreshes friend code (no user auth). */
framesRouter.post('/register', (req, res) => {
  const { deviceId, friendCode, friendCodeExpiresAt, name, panelPreset } = req.body || {};
  if (!deviceId || !friendCode) return res.status(400).json({ error: 'deviceId and friendCode required' });
  const preset =
    panelPreset === '10.1' || panelPreset === '15.6' || panelPreset === 'original'
      ? panelPreset
      : null;
  const now = Date.now();
  const existing = db.prepare('SELECT * FROM frames WHERE device_id = ?').get(deviceId);
  if (existing) {
    db.prepare(
      `UPDATE frames SET friend_code = ?, friend_code_expires_at = ?, name = COALESCE(?, name),
       panel_preset = COALESCE(?, panel_preset), last_seen_at = ? WHERE device_id = ?`
    ).run(
      friendCode.toUpperCase(),
      friendCodeExpiresAt || now + 12 * 3600_000,
      name || null,
      preset,
      now,
      deviceId,
    );
  } else {
    db.prepare(
      `INSERT INTO frames (device_id, name, friend_code, friend_code_expires_at, paired_token, owner_user_id, panel_preset, last_seen_at, created_at)
       VALUES (?, ?, ?, ?, NULL, NULL, ?, ?, ?)`
    ).run(
      deviceId,
      name || 'Frame',
      friendCode.toUpperCase(),
      friendCodeExpiresAt || now + 12 * 3600_000,
      preset,
      now,
      now,
    );
  }
  res.json({ ok: true, deviceId, panelPreset: preset });
});

/** Peek at a friend code before pairing (name + panel size from frame). Premium when gate on. */
framesRouter.get('/lookup', requireAuth, requirePremium('remote_relay'), (req, res) => {
  const code = String(req.query.code || '').replace(/\s+/g, '').toUpperCase();
  if (!code) return res.status(400).json({ error: 'code required' });
  const frame = db.prepare('SELECT * FROM frames WHERE friend_code = ?').get(code);
  if (!frame) return res.status(404).json({ error: 'Invalid code' });
  if (frame.friend_code_expires_at && frame.friend_code_expires_at < Date.now()) {
    return res.status(410).json({ error: 'Code expired — refresh on the frame' });
  }
  res.json({
    name: frame.name,
    panelPreset: frame.panel_preset || null,
  });
});

/** Phone pairs with friend code (cloud relay). Premium when PREMIUM_GATE_ENABLED=1. */
framesRouter.post('/pair', requireAuth, requirePremium('remote_relay'), (req, res) => {
  const code = String(req.body?.friendCode || '').replace(/\s+/g, '').toUpperCase();
  const panelPreset = req.body?.panelPreset;
  const preset =
    panelPreset === '10.1' || panelPreset === '15.6' || panelPreset === 'original'
      ? panelPreset
      : null;
  if (!code) return res.status(400).json({ error: 'friendCode required' });
  const frame = db.prepare('SELECT * FROM frames WHERE friend_code = ?').get(code);
  if (!frame) return res.status(404).json({ error: 'Invalid code' });
  if (frame.friend_code_expires_at && frame.friend_code_expires_at < Date.now()) {
    return res.status(410).json({ error: 'Code expired — refresh on the frame' });
  }
  const token = frame.paired_token || `ft_${uuid().replace(/-/g, '')}`;
  db.prepare(
    `UPDATE frames SET paired_token = ?, owner_user_id = COALESCE(owner_user_id, ?), friend_code = NULL,
     panel_preset = COALESCE(?, panel_preset) WHERE device_id = ?`
  ).run(token, req.user.id, preset, frame.device_id);
  db.prepare(
    `INSERT OR IGNORE INTO frame_members (frame_device_id, user_id, role) VALUES (?, ?, ?)`
  ).run(frame.device_id, req.user.id, frame.owner_user_id ? 'member' : 'owner');
  const updated = db.prepare('SELECT panel_preset FROM frames WHERE device_id = ?').get(frame.device_id);
  res.json({
    frame: {
      deviceId: frame.device_id,
      name: frame.name,
      pairedToken: token,
      panelPreset: updated?.panel_preset || preset || null,
    },
  });
});

framesRouter.get('/mine', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT f.device_id as deviceId, f.name, f.panel_preset as panelPreset, f.last_seen_at as lastSeenAt, f.owner_user_id as ownerUserId
       FROM frames f
       JOIN frame_members m ON m.frame_device_id = f.device_id
       WHERE m.user_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(req.user.id);
  res.json({ frames: rows });
});

framesRouter.patch('/:deviceId', requireAuth, requirePremium('remote_settings'), (req, res) => {
  const { deviceId } = req.params;
  const member = db
    .prepare('SELECT 1 FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
    .get(deviceId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this frame' });
  if (req.body?.name) {
    db.prepare('UPDATE frames SET name = ? WHERE device_id = ?').run(req.body.name, deviceId);
  }
  res.json({ ok: true });
});

/** Remote settings blob (filters, sleep, slideshow) — premium relay; local uses frame Ktor. */
framesRouter.get('/:deviceId/settings', requireAuth, requirePremium('remote_settings'), (req, res) => {
  const { deviceId } = req.params;
  const member = db
    .prepare('SELECT 1 FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
    .get(deviceId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this frame' });
  const frame = db
    .prepare('SELECT name, panel_preset as panelPreset, remote_settings_json as settingsJson FROM frames WHERE device_id = ?')
    .get(deviceId);
  if (!frame) return res.status(404).json({ error: 'Unknown frame' });
  let settings = {};
  if (frame.settingsJson) {
    try {
      settings = JSON.parse(frame.settingsJson);
    } catch {
      settings = {};
    }
  }
  res.json({
    deviceId,
    name: frame.name,
    panelPreset: frame.panelPreset || null,
    settings,
  });
});

framesRouter.put('/:deviceId/settings', requireAuth, requirePremium('remote_settings'), (req, res) => {
  const { deviceId } = req.params;
  const member = db
    .prepare('SELECT 1 FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
    .get(deviceId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this frame' });
  const frame = db.prepare('SELECT device_id FROM frames WHERE device_id = ?').get(deviceId);
  if (!frame) return res.status(404).json({ error: 'Unknown frame' });
  if (req.body?.name) {
    db.prepare('UPDATE frames SET name = ? WHERE device_id = ?').run(String(req.body.name), deviceId);
  }
  const settings =
    req.body?.settings && typeof req.body.settings === 'object'
      ? req.body.settings
      : (() => {
          const { name: _n, panelPreset: _p, ...rest } = req.body || {};
          return rest;
        })();
  db.prepare('UPDATE frames SET remote_settings_json = ? WHERE device_id = ?').run(
    JSON.stringify(settings || {}),
    deviceId,
  );
  res.json({ ok: true, deviceId });
});

/** Unlink this account from a frame (membership + this user's media on it). */
framesRouter.delete('/:deviceId', requireAuth, (req, res) => {
  const { deviceId } = req.params;
  const member = db
    .prepare('SELECT role FROM frame_members WHERE frame_device_id = ? AND user_id = ?')
    .get(deviceId, req.user.id);
  if (!member) return res.status(404).json({ error: 'Frame not linked to this account' });

  const unlink = db.transaction(() => {
    db.prepare('DELETE FROM frame_members WHERE frame_device_id = ? AND user_id = ?').run(
      deviceId,
      req.user.id,
    );
    db.prepare(
      'UPDATE media SET frame_device_id = NULL WHERE frame_device_id = ? AND owner_user_id = ? AND deleted_at IS NULL',
    ).run(deviceId, req.user.id);

    const remaining = db
      .prepare('SELECT COUNT(*) AS n FROM frame_members WHERE frame_device_id = ?')
      .get(deviceId).n;

    if (!remaining) {
      db.prepare(
        'UPDATE frames SET owner_user_id = NULL, paired_token = NULL, friend_code = NULL WHERE device_id = ?',
      ).run(deviceId);
    } else if (member.role === 'owner') {
      db.prepare(
        'UPDATE frames SET owner_user_id = NULL WHERE device_id = ? AND owner_user_id = ?',
      ).run(deviceId, req.user.id);
    }
  });
  unlink();

  res.json({ ok: true });
});

/** Frame pulls sync manifest. */
framesRouter.get('/:deviceId/sync', (req, res) => {
  const { deviceId } = req.params;
  const frame = db.prepare('SELECT * FROM frames WHERE device_id = ?').get(deviceId);
  if (!frame) return res.status(404).json({ error: 'Unknown frame' });
  const token = req.headers['x-frame-token'];
  // Allow sync before pair (empty) or with valid token after pair
  if (frame.paired_token && token && token !== frame.paired_token) {
    return res.status(403).json({ error: 'Bad frame token' });
  }
  db.prepare('UPDATE frames SET last_seen_at = ? WHERE device_id = ?').run(Date.now(), deviceId);
  const base = process.env.PUBLIC_BASE_URL || '';
  const media = db
    .prepare(
      `SELECT id, mime, COALESCE(derived_path, original_path) as path, created_at as createdAt, edit_json as editJson
       FROM media
       WHERE frame_device_id = ? AND deleted_at IS NULL
       ORDER BY created_at ASC`
    )
    .all(deviceId)
    .map((m) => {
      let edit = null;
      if (m.editJson) {
        try {
          edit = JSON.parse(m.editJson);
        } catch {
          edit = null;
        }
      }
      return {
        id: m.id,
        mime: m.mime,
        createdAt: m.createdAt,
        url: `${base}/files/${String(m.path).replace(/\\/g, '/')}`,
        edit,
      };
    });

  res.json({ media, pairedToken: frame.paired_token || null });
});
