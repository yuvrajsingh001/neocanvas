# Soft-launch ops checklist

Local-first free tier: phone ↔ frame over same Wi‑Fi (mDNS + PIN). Cloud relay / remote share is **Phase 2**. See also [LAUNCH.md](LAUNCH.md), [RELEASE_PLAN.md](RELEASE_PLAN.md), [PRIVACY.md](PRIVACY.md), [SUPPORT_TEMPLATES.md](SUPPORT_TEMPLATES.md), [OTA.md](OTA.md).

## Product posture (free at launch)

- [ ] Companion lists as **free**; local photo/video sync works **without** an account
- [ ] Account only required for AI credits / purchases
- [ ] Store copy does **not** promise remote casting or cloud backup (Phase 2)
- [ ] Screenshots: pair (PIN), upload, slideshow — **no franchise brands**

## Privacy & legal

- [ ] Host [PRIVACY.md](PRIVACY.md) (or website Privacy page) at a stable **HTTPS** URL
- [ ] Paste URL into App Store Connect + Google Play Data safety / privacy policy fields
- [ ] In-app Settings → Privacy matches public policy (or links to it)
- [ ] Counsel review before paid public launch (placeholder OK for closed beta)

## Billing / IAP

Create these **exact** product IDs in App Store Connect and Play Console:

| Product ID | Credits | Consumer price (USD guide) |
|------------|---------|----------------------------|
| `credits_50` | 50 | $4.99 |
| `credits_150` | 150 | $12.99 |
| `credits_500` | 500 | $34.99 |

- [ ] Products created as consumable IAPs on iOS + Android
- [ ] Mobile `lib/iapProducts.ts` IDs match store dashboards
- [ ] Backend `PACKS` prices match (see `backend/src/routes/billing.js`)
- [ ] Production builds verify real store receipts (not `receipt: 'dev'`)
- [ ] Welcome / frame-purchase story: **15** credits (align register grant when shipping)

## Frame sales site / listing

- [ ] SKU table: Core / Home / Studio (or your live names) + panel size + AUD price
- [ ] **What’s in the box** listed (frame, power, mount/easel, quick-start, QR)
- [ ] FAQ: **2.4 GHz Wi‑Fi**, always-plugged power, same-network pairing
- [ ] App Store + Google Play **badges** (or Coming soon) linking to listings
- [ ] Link to Privacy + Support

## Support readiness

- [ ] Inbox monitored (`support@neocanvas.app` or production alias)
- [ ] Templates loaded: [SUPPORT_TEMPLATES.md](SUPPORT_TEMPLATES.md) — frame offline, PIN expired, same Wi‑Fi required
- [ ] Internal triage table shared with anyone answering mail

## Deploy (AI / catalog for free features)

See [PRODUCTION_FREE_TIER.md](PRODUCTION_FREE_TIER.md):

1. R2 + `https://art.neocanvas.com/catalog.json`
2. Azure Functions AI + durable credits behind `https://api.neocanvas.com`
3. Companion `app.json` already points at those hosts (`allowDevIap: false`)
4. TLS on public API; secrets in Key Vault / Function app settings — never in the repo

## First 48 hours after ship

- [ ] Watch pairing / support volume (offline, PIN, Wi‑Fi)
- [ ] Monitor AI job failure rate + credit refunds (if Function live)
- [ ] Confirm IAP grants land on correct pack IDs
- [ ] No franchise / trademark issues in new creatives

## Explicitly deferred (do not block first sale)

- Companion push-notification stubs
- SD backup/restore
- Voice captions
- Build-Your-Own Shopify configurator
- Premium remote relay (Phase 2)
