import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuid } from 'uuid';
import { fileURLToPath } from 'url';
import { db } from '../db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const otaDir = path.join(__dirname, '..', '..', 'data', 'ota');
fs.mkdirSync(otaDir, { recursive: true });

const upload = multer({ dest: otaDir });

export const otaRouter = Router();

otaRouter.get('/latest', (_req, res) => {
  const row = db
    .prepare(
      `SELECT id, version_code as versionCode, version_name as versionName, apk_path as apkPath, notes, created_at as createdAt
       FROM ota_releases ORDER BY version_code DESC LIMIT 1`
    )
    .get();
  if (!row) return res.json({ release: null });
  const base = process.env.PUBLIC_BASE_URL || '';
  res.json({
    release: {
      ...row,
      apkUrl: `${base}/files/ota/${path.basename(row.apkPath)}`
    }
  });
});

/** Admin-ish upload for pilot / soft launch. Protect later with admin auth. */
otaRouter.post('/publish', upload.single('apk'), (req, res) => {
  const versionCode = Number(req.body.versionCode);
  const versionName = req.body.versionName || String(versionCode);
  if (!req.file || !versionCode) return res.status(400).json({ error: 'apk and versionCode required' });
  const finalName = `frame-kiosk-${versionCode}.apk`;
  const finalPath = path.join(otaDir, finalName);
  fs.renameSync(req.file.path, finalPath);
  const id = uuid();
  db.prepare(
    `INSERT INTO ota_releases (id, version_code, version_name, apk_path, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, versionCode, versionName, path.join('ota', finalName).replace(/\\/g, '/'), req.body.notes || null, Date.now());
  res.status(201).json({ id, versionCode, versionName });
});
