/**
 * App Store / Play Console consumable IAP product IDs.
 * Must match backend PACKS keys and store dashboards exactly.
 * @see docs/SOFT_LAUNCH_CHECKLIST.md
 */
export type IapPackId = 'credits_50' | 'credits_150' | 'credits_500';

export type IapPack = {
  /** Store + API product id */
  id: IapPackId;
  credits: number;
  /** List price in USD cents (guide; store sets localized price) */
  priceCents: number;
  label: string;
  /** Same as id — explicit for StoreKit / Play Billing purchase calls */
  storeProductId: IapPackId;
};

export const IAP_PACKS: readonly IapPack[] = [
  {
    id: 'credits_50',
    storeProductId: 'credits_50',
    credits: 50,
    priceCents: 499,
    label: '50 credits',
  },
  {
    id: 'credits_150',
    storeProductId: 'credits_150',
    credits: 150,
    priceCents: 1299,
    label: '150 credits',
  },
  {
    id: 'credits_500',
    storeProductId: 'credits_500',
    credits: 500,
    priceCents: 3499,
    label: '500 credits',
  },
] as const;

export const IAP_PACK_BY_ID: Record<IapPackId, IapPack> = IAP_PACKS.reduce(
  (acc, pack) => {
    acc[pack.id] = pack;
    return acc;
  },
  {} as Record<IapPackId, IapPack>
);

export function isIapPackId(id: string): id is IapPackId {
  return id === 'credits_50' || id === 'credits_150' || id === 'credits_500';
}

/** Official store product id list for BillingClient / StoreKit queries */
export const IAP_STORE_PRODUCT_IDS: IapPackId[] = IAP_PACKS.map((p) => p.storeProductId);
