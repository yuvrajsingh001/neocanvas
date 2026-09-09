import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { WELCOME_CREDITS, listPacks } from '../billing/packs.js';
import { verifyPurchase } from '../billing/iap.js';
import {
  activateSubscription,
  getEntitlements,
  listSubscriptionProducts,
  SUBSCRIPTION_PRODUCTS,
} from '../billing/entitlements.js';

export const billingRouter = Router();

billingRouter.get('/packs', (_req, res) => {
  res.json({
    packs: listPacks(),
    welcomeCredits: WELCOME_CREDITS,
    note: 'Use App Store / Play IAP in production; Stripe checkout for web.',
  });
});

billingRouter.get('/subscriptions', (_req, res) => {
  res.json({
    products: listSubscriptionProducts(),
    note: 'neoCanvas+ = remote relay; neoCanvas Pro = backup. Free = local Wi‑Fi only.',
  });
});

billingRouter.get('/entitlements', requireAuth, (req, res) => {
  res.json({ entitlements: getEntitlements(req.user.id) });
});

billingRouter.get('/balance', requireAuth, (req, res) => {
  const user = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id);
  res.json({ credits: user.credits });
});

billingRouter.get('/ledger', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, delta, reason, meta, created_at as createdAt FROM credit_ledger
       WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
    )
    .all(req.user.id);
  res.json({ ledger: rows });
});

/**
 * Grant credits after IAP / Stripe.
 * Body: { packId, platform?: 'ios'|'android'|'dev', receipt?, transactionId?, productId? }
 * Production rejects receipt:'dev' unless ALLOW_DEV_RECEIPTS=1.
 */
billingRouter.post('/grant', requireAuth, async (req, res) => {
  const { packId, receipt, platform, transactionId, productId } = req.body || {};

  const verified = await verifyPurchase({
    packId,
    receipt,
    platform: platform || (receipt === 'dev' || !receipt ? 'dev' : undefined),
    transactionId,
    productId,
  });
  if (!verified.ok) {
    return res.status(verified.status || 400).json({ error: verified.error });
  }

  const pack = verified.pack;
  const txId = verified.verified?.transactionId;

  if (txId && verified.verified.provider !== 'dev') {
    const existing = db
      .prepare(
        `SELECT id FROM credit_ledger
         WHERE user_id = ? AND reason = 'purchase'
           AND meta LIKE ?`
      )
      .get(req.user.id, `%${txId}%`);
    if (existing) {
      const credits = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id).credits;
      return res.json({ credits, granted: 0, duplicate: true });
    }
  }

  const now = Date.now();
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').run(pack.credits, req.user.id);
    db.prepare(
      'INSERT INTO credit_ledger (id, user_id, delta, reason, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      uuid(),
      req.user.id,
      pack.credits,
      'purchase',
      JSON.stringify({
        packId: pack.id,
        platform: verified.verified.provider,
        transactionId: txId,
        productId: verified.verified.productId,
      }),
      now
    );
  });
  tx();
  const credits = db.prepare('SELECT credits FROM users WHERE id = ?').get(req.user.id).credits;
  res.json({ credits, granted: pack.credits });
});

/**
 * Activate / renew neoCanvas+ or Pro after subscription IAP (scaffold).
 * Body: { productId, platform?, receipt?, transactionId?, expiresAt? }
 * Dogfood: receipt:'dev' when ALLOW_DEV_RECEIPTS (same rules as credit packs).
 */
billingRouter.post('/subscription', requireAuth, async (req, res) => {
  const { productId, receipt, platform, transactionId, expiresAt } = req.body || {};
  if (!productId || !SUBSCRIPTION_PRODUCTS[productId]) {
    return res.status(400).json({
      error: 'Unknown productId',
      products: Object.keys(SUBSCRIPTION_PRODUCTS),
    });
  }

  const allowDev =
    String(process.env.ALLOW_DEV_RECEIPTS || '').toLowerCase() === '1'
    || String(process.env.ALLOW_DEV_RECEIPTS || '').toLowerCase() === 'true'
    || process.env.NODE_ENV !== 'production';

  const isDev = receipt === 'dev' || platform === 'dev' || !receipt;
  if (isDev && !allowDev) {
    return res.status(400).json({ error: 'Dev subscription receipts disabled' });
  }
  if (!isDev) {
    return res.status(501).json({
      error: 'Production subscription verification not wired yet — use receipt:"dev" in dogfood',
      code: 'subscription_verify_stub',
    });
  }

  const result = activateSubscription({
    userId: req.user.id,
    productId,
    platform: platform || 'dev',
    transactionId: transactionId || `dev_sub_${Date.now()}`,
    expiresAt: expiresAt || null,
  });
  if (!result.ok) return res.status(400).json({ error: result.error });
  res.json({ ok: true, entitlements: result.entitlements });
});

billingRouter.post('/stripe/webhook', (req, res) => {
  console.log('Stripe webhook received (stub)', req.body?.type || 'unknown');
  res.json({ received: true });
});
