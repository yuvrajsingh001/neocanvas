/**
 * Postgres adapter scaffold for Phase 2 multi-replica Azure Container Apps.
 *
 * Not wired into the running app yet — local dogfood and single-replica Docker
 * keep better-sqlite3 (see ../db.js).
 *
 * When enabling:
 * 1. Set DATABASE_URL=postgresql://...
 * 2. Add `pg` dependency and migrate schema from initDb() SQL
 * 3. Replace `db.prepare(...).get/all/run` call sites with async queries
 *    or a thin compatibility layer
 * 4. Keep SQLITE_PATH unset in production once cut over
 *
 * Preferred over Azure Files + SQLite whenever minReplicas can exceed 1 or
 * multiple ACA revisions share state.
 */

/** @typedef {{ query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }} PgPoolLike */

/**
 * @param {string} connectionString
 * @returns {Promise<PgPoolLike>}
 */
export async function createPostgresPool(connectionString) {
  if (!connectionString) {
    throw new Error('DATABASE_URL required for Postgres');
  }
  // Placeholder — install `pg` and return new Pool({ connectionString })
  throw new Error(
    'Postgres adapter not implemented yet. Use SQLITE_PATH (+ Azure Files) for single-replica Phase 2, or implement pg Pool here.',
  );
}

export const POSTGRES_SCHEMA_NOTES = `
-- Mirror of SQLite tables; use TIMESTAMPTZ or BIGINT epoch ms consistently.
-- subscriptions(user_id, plan, status, expires_at) is required for premium gates.
`;
