/**
 * Production rate / spend cap hooks.
 * Enable with RATE_LIMIT_ENABLED=1 and/or SPEND_CAP_ENABLED=1.
 * Dogfood leaves these off; launch must turn them on.
 */

import { db } from '../db.js';

function envInt(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function windowMs() {
  return envInt('AI_RATE_WINDOW_MS', 60 * 60 * 1000);
}

/** Max AI jobs (charge attempts) per user per window. */
export function maxJobsPerWindow() {
  return envInt('AI_RATE_MAX_JOBS', 20);
}

/** Max credits spent (absolute value of negative ledger) per user per calendar day UTC. */
export function maxCreditsPerDay() {
  return envInt('AI_SPEND_CAP_CREDITS_PER_DAY', 200);
}

export function rateLimitEnabled() {
  return String(process.env.RATE_LIMIT_ENABLED || '').toLowerCase() === '1'
    || String(process.env.RATE_LIMIT_ENABLED || '').toLowerCase() === 'true';
}

export function spendCapEnabled() {
  return String(process.env.SPEND_CAP_ENABLED || '').toLowerCase() === '1'
    || String(process.env.SPEND_CAP_ENABLED || '').toLowerCase() === 'true';
}

/**
 * @param {string} userId
 * @returns {{ ok: true } | { ok: false, status: number, error: string, retryAfterMs?: number }}
 */
export function checkAiRateLimit(userId) {
  if (!rateLimitEnabled()) return { ok: true };

  const since = Date.now() - windowMs();
  const row = db
    .prepare(
      `SELECT COUNT(*) AS c FROM credit_ledger
       WHERE user_id = ? AND reason = 'ai_job' AND created_at >= ?`
    )
    .get(userId, since);

  const count = row?.c ?? 0;
  const max = maxJobsPerWindow();
  if (count >= max) {
    return {
      ok: false,
      status: 429,
      error: `Rate limit: max ${max} AI jobs per hour`,
      retryAfterMs: windowMs(),
    };
  }
  return { ok: true };
}

/**
 * @param {string} userId
 * @param {number} upcomingCharge
 */
export function checkAiSpendCap(userId, upcomingCharge) {
  if (!spendCapEnabled()) return { ok: true };

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const since = startOfDay.getTime();

  const row = db
    .prepare(
      `SELECT COALESCE(SUM(-delta), 0) AS spent FROM credit_ledger
       WHERE user_id = ? AND reason = 'ai_job' AND delta < 0 AND created_at >= ?`
    )
    .get(userId, since);

  const spent = row?.spent ?? 0;
  const max = maxCreditsPerDay();
  if (spent + upcomingCharge > max) {
    return {
      ok: false,
      status: 429,
      error: `Daily spend cap: ${max} credits (used ${spent})`,
    };
  }
  return { ok: true };
}

/**
 * Run both hooks before charging. Throws-shaped result for route handlers.
 */
export function assertAiGenerationAllowed(userId, creditsToCharge) {
  const rate = checkAiRateLimit(userId);
  if (!rate.ok) return rate;
  return checkAiSpendCap(userId, creditsToCharge);
}
