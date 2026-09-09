/**
 * neoCanvas+ / Pro entitlement model (Phase 2).
 *
 * Free tier = local Wi‑Fi only (frame Ktor) — never gated by this module.
 * Cloud relay routes call requirePremium() which uses these helpers.
 */

import { db } from '../db.js';

/** @typedef {'plus'|'pro'} PremiumPlan */
/** @typedef {'remote_relay'|'remote_settings'|'cloud_backup'|'premium_art'} PremiumFeature */

export const SUBSCRIPTION_PRODUCTS = {
  neocanvas_plus_monthly: { plan: 'plus', periodDays: 31 },
  neocanvas_plus_yearly: { plan: 'plus', periodDays: 366 },
  neocanvas_pro_monthly: { plan: 'pro', periodDays: 31 },
  neocanvas_pro_yearly: { plan: 'pro', periodDays: 366 },
};

/** Feature → minimum plan */
const FEATURE_PLAN = {
  remote_relay: 'plus',
  remote_settings: 'plus',
  premium_art: 'plus',
  cloud_backup: 'pro',
};

const PLAN_RANK = { free: 0, plus: 1, pro: 2 };

export function premiumGateEnabled() {
  const v = String(process.env.PREMIUM_GATE_ENABLED || '').toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

export function premiumArtCollectionsEnabled() {
  const v = String(process.env.PREMIUM_ART_COLLECTIONS || '').toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

/**
 * Active subscription row for user (highest plan wins).
 * @param {string} userId
 */
export function getActiveSubscription(userId) {
  const now = Date.now();
  const rows = db
    .prepare(
      `SELECT id, user_id as userId, plan, product_id as productId, status,
              expires_at as expiresAt, platform, transaction_id as transactionId
       FROM subscriptions
       WHERE user_id = ? AND status = 'active'
       ORDER BY updated_at DESC`,
    )
    .all(userId);

  let best = null;
  for (const row of rows) {
    if (row.expiresAt != null && row.expiresAt < now) continue;
    if (!best || (PLAN_RANK[row.plan] || 0) > (PLAN_RANK[best.plan] || 0)) {
      best = row;
    }
  }
  return best;
}

/**
 * @param {string} userId
 * @returns {{
 *   plan: 'free'|'plus'|'pro',
 *   active: boolean,
 *   expiresAt: number|null,
 *   productId: string|null,
 *   features: Record<PremiumFeature, boolean>,
 *   gateEnabled: boolean,
 *   premiumArtCollections: boolean,
 * }}
 */
export function getEntitlements(userId) {
  const sub = userId ? getActiveSubscription(userId) : null;
  const plan = sub?.plan === 'pro' || sub?.plan === 'plus' ? sub.plan : 'free';
  const rank = PLAN_RANK[plan] || 0;

  /** @type {Record<PremiumFeature, boolean>} */
  const features = {
    remote_relay: rank >= PLAN_RANK.plus,
    remote_settings: rank >= PLAN_RANK.plus,
    premium_art: rank >= PLAN_RANK.plus && premiumArtCollectionsEnabled(),
    cloud_backup: rank >= PLAN_RANK.pro,
  };

  return {
    plan,
    active: Boolean(sub),
    expiresAt: sub?.expiresAt ?? null,
    productId: sub?.productId ?? null,
    features,
    gateEnabled: premiumGateEnabled(),
    premiumArtCollections: premiumArtCollectionsEnabled(),
  };
}

/**
 * @param {string} userId
 * @param {PremiumFeature} feature
 */
export function userHasFeature(userId, feature) {
  const minPlan = FEATURE_PLAN[feature];
  if (!minPlan) return false;
  const ent = getEntitlements(userId);
  // Plan check only — PREMIUM_ART_COLLECTIONS is enforced in the art route (404 if off).
  return (PLAN_RANK[ent.plan] || 0) >= (PLAN_RANK[minPlan] || 0);
}

/**
 * Upsert an active subscription (IAP / Stripe / dogfood grant).
 * @param {{
 *   userId: string,
 *   productId: string,
 *   platform?: string,
 *   transactionId?: string|null,
 *   expiresAt?: number|null,
 * }} input
 */
export function activateSubscription(input) {
  const product = SUBSCRIPTION_PRODUCTS[input.productId];
  if (!product) {
    return { ok: false, error: 'Unknown subscription productId' };
  }
  const now = Date.now();
  const expiresAt =
    input.expiresAt
    ?? now + product.periodDays * 24 * 3600_000;
  const id = `sub_${input.userId}_${product.plan}`;

  const existing = db
    .prepare('SELECT id FROM subscriptions WHERE id = ?')
    .get(id);

  if (existing) {
    db.prepare(
      `UPDATE subscriptions SET plan = ?, product_id = ?, status = 'active',
       expires_at = ?, platform = ?, transaction_id = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      product.plan,
      input.productId,
      expiresAt,
      input.platform || null,
      input.transactionId || null,
      now,
      id,
    );
  } else {
    db.prepare(
      `INSERT INTO subscriptions
       (id, user_id, plan, product_id, status, expires_at, platform, transaction_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.userId,
      product.plan,
      input.productId,
      expiresAt,
      input.platform || null,
      input.transactionId || null,
      now,
      now,
    );
  }

  return { ok: true, entitlements: getEntitlements(input.userId) };
}

export function listSubscriptionProducts() {
  return Object.entries(SUBSCRIPTION_PRODUCTS).map(([id, meta]) => ({
    id,
    plan: meta.plan,
    periodDays: meta.periodDays,
    pricesHint:
      meta.plan === 'plus'
        ? { monthly: '$5.99', yearly: '$49.99' }
        : { monthly: '$9.99', yearly: '$89.99' },
  }));
}
