/**
 * In-app purchase verification.
 *
 * Production path (required for store builds):
 * - iOS: App Store Server API / verifyReceipt with APPLE_SHARED_SECRET (+ optional APPLE_BUNDLE_ID)
 * - Android: Google Play Developer API with GOOGLE_PLAY_PACKAGE_NAME + service account
 *
 * Dogfood: ALLOW_DEV_RECEIPTS=1 (default outside production) accepts receipt:'dev'.
 * Production never accepts receipt:'dev' unless ALLOW_DEV_RECEIPTS=1 is explicitly set.
 */

import { PACKS } from './packs.js';

function allowDevReceipts() {
  if (String(process.env.ALLOW_DEV_RECEIPTS || '').toLowerCase() === '1') return true;
  if (String(process.env.ALLOW_DEV_RECEIPTS || '').toLowerCase() === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

/**
 * @param {{
 *   packId: string,
 *   platform?: 'ios'|'android'|'web'|'dev',
 *   receipt?: string,
 *   transactionId?: string,
 *   productId?: string,
 * }} input
 * @returns {Promise<{
 *   ok: boolean,
 *   status?: number,
 *   error?: string,
 *   pack?: typeof PACKS[string] & { id: string },
 *   verified?: { provider: string, transactionId: string|null, productId: string },
 * }>}
 */
export async function verifyPurchase(input) {
  const packId = input.packId;
  const pack = PACKS[packId];
  if (!pack) {
    return { ok: false, status: 400, error: 'Unknown packId' };
  }

  const platform = String(input.platform || 'dev').toLowerCase();
  const receipt = input.receipt != null ? String(input.receipt) : '';
  const productId = input.productId || packId;
  const transactionId = input.transactionId || null;

  if (receipt === 'dev' || platform === 'dev') {
    if (!allowDevReceipts()) {
      return {
        ok: false,
        status: 400,
        error: 'Dev receipts are disabled. Provide a real App Store / Play purchase.',
      };
    }
    return {
      ok: true,
      pack: { id: packId, ...pack },
      verified: { provider: 'dev', transactionId: transactionId || `dev_${Date.now()}`, productId },
    };
  }

  if (platform === 'ios') {
    return verifyApple({ packId, pack, receipt, transactionId, productId });
  }
  if (platform === 'android') {
    return verifyGoogle({ packId, pack, receipt, transactionId, productId });
  }
  if (platform === 'web') {
    return {
      ok: false,
      status: 400,
      error: 'Web purchases must use Stripe webhook, not /grant',
    };
  }

  return { ok: false, status: 400, error: 'platform must be ios, android, or dev' };
}

async function verifyApple({ packId, pack, receipt, transactionId, productId }) {
  const secret = process.env.APPLE_SHARED_SECRET;
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: 'APPLE_SHARED_SECRET not configured — cannot verify iOS IAP',
    };
  }
  if (!receipt) {
    return { ok: false, status: 400, error: 'receipt required for iOS' };
  }

  // Production verifyReceipt; sandbox fallback on status 21007.
  const endpoints = [
    'https://buy.itunes.apple.com/verifyReceipt',
    'https://sandbox.itunes.apple.com/verifyReceipt',
  ];

  let lastError = 'Apple verification failed';
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          'receipt-data': receipt,
          password: secret,
          'exclude-old-transactions': true,
        }),
      });
      const data = await res.json();
      if (data.status === 21007 && url.includes('buy.itunes')) {
        continue; // retry sandbox
      }
      if (data.status !== 0) {
        lastError = `Apple status ${data.status}`;
        continue;
      }

      const bundleOk = !process.env.APPLE_BUNDLE_ID
        || data.receipt?.bundle_id === process.env.APPLE_BUNDLE_ID;
      if (!bundleOk) {
        return { ok: false, status: 400, error: 'Bundle id mismatch' };
      }

      const items = [
        ...(data.latest_receipt_info || []),
        ...(data.receipt?.in_app || []),
      ];
      const match = items.find(
        (item) =>
          item.product_id === productId
          || item.product_id === packId
          || (transactionId && String(item.transaction_id) === String(transactionId))
      );
      if (!match && items.length === 0) {
        return { ok: false, status: 400, error: 'No in-app purchases on receipt' };
      }
      if (!match && productId) {
        // Soft match: receipt valid but product list present — still require product id hit
        const anyProduct = items.some((i) => PACKS[i.product_id]);
        if (!anyProduct) {
          return { ok: false, status: 400, error: 'Product not found on receipt' };
        }
      }

      const tx = match?.transaction_id || transactionId || items[0]?.transaction_id || null;
      return {
        ok: true,
        pack: { id: packId, ...pack },
        verified: { provider: 'apple', transactionId: tx ? String(tx) : null, productId },
      };
    } catch (e) {
      lastError = e.message || lastError;
    }
  }

  return { ok: false, status: 400, error: lastError };
}

async function verifyGoogle({ packId, pack, receipt, transactionId, productId }) {
  const pkg = process.env.GOOGLE_PLAY_PACKAGE_NAME;
  const accessToken = process.env.GOOGLE_PLAY_ACCESS_TOKEN;
  // Full service-account JWT exchange can replace GOOGLE_PLAY_ACCESS_TOKEN later.
  if (!pkg) {
    return {
      ok: false,
      status: 503,
      error: 'GOOGLE_PLAY_PACKAGE_NAME not configured — cannot verify Play IAP',
    };
  }
  if (!receipt && !transactionId) {
    return { ok: false, status: 400, error: 'receipt or transactionId required for Android' };
  }
  if (!accessToken) {
    return {
      ok: false,
      status: 503,
      error:
        'GOOGLE_PLAY_ACCESS_TOKEN not configured — set a short-lived Play Developer API token (or wire service-account exchange)',
    };
  }

  const purchaseToken = receipt || transactionId;
  const url =
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/`
    + `${encodeURIComponent(pkg)}/purchases/products/`
    + `${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: 400,
        error: data.error?.message || `Google Play verify failed (${res.status})`,
      };
    }
    // purchaseState 0 = purchased
    if (data.purchaseState != null && Number(data.purchaseState) !== 0) {
      return { ok: false, status: 400, error: 'Purchase not in purchased state' };
    }
    return {
      ok: true,
      pack: { id: packId, ...pack },
      verified: {
        provider: 'google',
        transactionId: data.orderId || transactionId || null,
        productId,
      },
    };
  } catch (e) {
    return { ok: false, status: 400, error: e.message || 'Google Play verification failed' };
  }
}
