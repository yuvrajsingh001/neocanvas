/** Credit packs and welcome grant — shared by Express billing + Azure Function docs. */

export const WELCOME_CREDITS = 15;

/** IAP product ids → server pack metadata (prices in USD cents). Must match mobile/lib/iapProducts.ts */
export const PACKS = {
  credits_50: {
    credits: 50,
    priceCents: 499,
    label: '50 credits',
    storeProductId: 'credits_50',
  },
  credits_150: {
    credits: 150,
    priceCents: 1299,
    label: '150 credits',
    storeProductId: 'credits_150',
  },
  credits_500: {
    credits: 500,
    priceCents: 3499,
    label: '500 credits',
    storeProductId: 'credits_500',
  },
};

export function listPacks() {
  return Object.entries(PACKS).map(([id, p]) => ({ id, ...p }));
}
