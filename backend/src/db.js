/**
 * Durable DB notes (Phase 2) — keep local dogfood on SQLite by default.
 *
 * Local / Docker single-replica:
 *   SQLITE_PATH (or legacy unset → backend/data/frame.db)
 *   For ACA scale-to-zero with SQLite, mount Azure Files at the data dir and
 *   point SQLITE_PATH at the mount (one replica only — SQLite is not multi-writer).
 *
 * Multi-replica / preferred production:
 *   DATABASE_URL=postgresql://... — adapter scaffold in ./db/postgres.scaffold.js
 *   Wire when migrating off SQLite; do not set DATABASE_URL locally unless testing.
 *   (see src/db/postgres.scaffold.js)
 *
 * Never delete local SQLite dogfood path: unset SQLITE_PATH + no DATABASE_URL.
 */
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveSqlitePath() {
  if (process.env.SQLITE_PATH) return process.env.SQLITE_PATH;
  if (process.env.DATABASE_PATH) return process.env.DATABASE_PATH;
  return path.join(__dirname, '..', 'data', 'frame.db');
}

export const dbPath = resolveSqlitePath();
export const dbDriver = process.env.DATABASE_URL ? 'postgres-pending' : 'sqlite';

if (process.env.DATABASE_URL) {
  console.warn(
    '[db] DATABASE_URL is set but Postgres adapter is scaffold-only — using SQLite at',
    dbPath,
    '(see src/db/postgres.scaffold.js)',
  );
}

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT,
      credits INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS frames (
      device_id TEXT PRIMARY KEY,
      name TEXT,
      friend_code TEXT,
      friend_code_expires_at INTEGER,
      paired_token TEXT,
      owner_user_id TEXT,
      last_seen_at INTEGER,
      created_at INTEGER NOT NULL,
      FOREIGN KEY(owner_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS frame_members (
      frame_device_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      PRIMARY KEY (frame_device_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL,
      frame_device_id TEXT,
      mime TEXT NOT NULL,
      original_path TEXT NOT NULL,
      derived_path TEXT,
      kind TEXT NOT NULL DEFAULT 'upload',
      artwork_id TEXT,
      created_at INTEGER NOT NULL,
      deleted_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS ai_jobs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      prompt TEXT NOT NULL,
      source_media_id TEXT,
      target_frame_device_id TEXT,
      status TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_job_id TEXT,
      result_media_id TEXT,
      error TEXT,
      credits_charged INTEGER NOT NULL DEFAULT 0,
      kind TEXT,
      model_id TEXT,
      options TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS credit_ledger (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      meta TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ota_releases (
      id TEXT PRIMARY KEY,
      version_code INTEGER NOT NULL,
      version_name TEXT NOT NULL,
      apk_path TEXT NOT NULL,
      notes TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS artworks (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      source_id TEXT NOT NULL,
      title TEXT NOT NULL,
      artist TEXT,
      type TEXT,
      department TEXT,
      place TEXT,
      date_display TEXT,
      medium TEXT,
      credit TEXT,
      source_url TEXT,
      image_id TEXT NOT NULL,
      width INTEGER,
      height INTEGER,
      orientation TEXT NOT NULL DEFAULT 'unknown',
      license TEXT,
      synced_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      plan TEXT NOT NULL,
      product_id TEXT,
      status TEXT NOT NULL,
      expires_at INTEGER,
      platform TEXT,
      transaction_id TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_artworks_source ON artworks(source, source_id);
    CREATE INDEX IF NOT EXISTS idx_artworks_type ON artworks(type);
    CREATE INDEX IF NOT EXISTS idx_artworks_orientation ON artworks(orientation);
    CREATE INDEX IF NOT EXISTS idx_artworks_title ON artworks(title);

    CREATE INDEX IF NOT EXISTS idx_frames_friend ON frames(friend_code);
    CREATE INDEX IF NOT EXISTS idx_media_frame ON media(frame_device_id);
    CREATE INDEX IF NOT EXISTS idx_ai_status ON ai_jobs(status);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(user_id, status);
  `);

  // Catalog link for media sent from Discover
  const mediaCols = db.prepare('PRAGMA table_info(media)').all().map((c) => c.name);
  if (!mediaCols.includes('artwork_id')) {
    db.exec('ALTER TABLE media ADD COLUMN artwork_id TEXT');
  }
  if (!mediaCols.includes('content_sha256')) {
    db.exec('ALTER TABLE media ADD COLUMN content_sha256 TEXT');
  }
  if (!mediaCols.includes('history_hidden_at')) {
    db.exec('ALTER TABLE media ADD COLUMN history_hidden_at INTEGER');
  }
  if (!mediaCols.includes('edit_json')) {
    db.exec('ALTER TABLE media ADD COLUMN edit_json TEXT');
  }

  const frameCols = db.prepare('PRAGMA table_info(frames)').all().map((c) => c.name);
  if (!frameCols.includes('panel_preset')) {
    db.exec('ALTER TABLE frames ADD COLUMN panel_preset TEXT');
  }
  if (!frameCols.includes('remote_settings_json')) {
    db.exec('ALTER TABLE frames ADD COLUMN remote_settings_json TEXT');
  }

  const aiCols = db.prepare('PRAGMA table_info(ai_jobs)').all().map((c) => c.name);
  if (!aiCols.includes('kind')) {
    db.exec('ALTER TABLE ai_jobs ADD COLUMN kind TEXT');
  }
  if (!aiCols.includes('model_id')) {
    db.exec('ALTER TABLE ai_jobs ADD COLUMN model_id TEXT');
  }
  if (!aiCols.includes('options')) {
    db.exec('ALTER TABLE ai_jobs ADD COLUMN options TEXT');
  }
  // Serverless CDN path — fal URLs, no disk copy on the happy path
  if (!aiCols.includes('result_url')) {
    db.exec('ALTER TABLE ai_jobs ADD COLUMN result_url TEXT');
  }
  if (!aiCols.includes('thumbnail_url')) {
    db.exec('ALTER TABLE ai_jobs ADD COLUMN thumbnail_url TEXT');
  }
  if (!aiCols.includes('media_type')) {
    db.exec('ALTER TABLE ai_jobs ADD COLUMN media_type TEXT');
  }

  dedupeMediaForUniqueIndexes();

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_media_catalog_frame
    ON media(artwork_id, frame_device_id)
    WHERE artwork_id IS NOT NULL AND deleted_at IS NULL AND frame_device_id IS NOT NULL;
  `);
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_media_upload_frame_hash
    ON media(frame_device_id, content_sha256)
    WHERE kind = 'upload' AND deleted_at IS NULL AND frame_device_id IS NOT NULL AND content_sha256 IS NOT NULL;
  `);
}

/** Soft-delete older duplicate rows so partial unique indexes can be created safely. */
function dedupeMediaForUniqueIndexes() {
  const now = Date.now();
  const markDeleted = db.prepare('UPDATE media SET deleted_at = ? WHERE id = ?');

  const dedupeGroups = (groups, selectRows) => {
    for (const keys of groups) {
      const rows = selectRows(keys);
      for (let i = 1; i < rows.length; i += 1) {
        markDeleted.run(now, rows[i].id);
      }
    }
  };

  dedupeGroups(
    db
      .prepare(
        `SELECT artwork_id, frame_device_id
         FROM media
         WHERE artwork_id IS NOT NULL AND deleted_at IS NULL AND frame_device_id IS NOT NULL
         GROUP BY artwork_id, frame_device_id
         HAVING COUNT(*) > 1`,
      )
      .all(),
    ({ artwork_id, frame_device_id }) =>
      db
        .prepare(
          `SELECT id FROM media
           WHERE artwork_id = ? AND frame_device_id = ? AND deleted_at IS NULL
           ORDER BY created_at DESC, id ASC`,
        )
        .all(artwork_id, frame_device_id),
  );

  dedupeGroups(
    db
      .prepare(
        `SELECT frame_device_id, content_sha256
         FROM media
         WHERE kind = 'upload' AND deleted_at IS NULL AND frame_device_id IS NOT NULL
           AND content_sha256 IS NOT NULL
         GROUP BY frame_device_id, content_sha256
         HAVING COUNT(*) > 1`,
      )
      .all(),
    ({ frame_device_id, content_sha256 }) =>
      db
        .prepare(
          `SELECT id FROM media
           WHERE frame_device_id = ? AND content_sha256 = ? AND kind = 'upload' AND deleted_at IS NULL
           ORDER BY created_at DESC, id ASC`,
        )
        .all(frame_device_id, content_sha256),
  );
}
