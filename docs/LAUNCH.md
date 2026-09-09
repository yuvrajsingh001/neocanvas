# Soft launch & sales funnel

Local-first release: free tier is **same Wi‑Fi only** (discover → PIN → upload). AI uses serverless credits; curated art via CDN. Premium cloud relay is **Phase 2** — do not sell it as included.

See [SOFT_LAUNCH_CHECKLIST.md](SOFT_LAUNCH_CHECKLIST.md), [RELEASE_PLAN.md](RELEASE_PLAN.md), [PRIVACY.md](PRIVACY.md), [SUPPORT_TEMPLATES.md](SUPPORT_TEMPLATES.md).

## Preconditions

- [ ] Same-Wi‑Fi path works: mDNS discover → PIN pair → photo/video upload with **no** cloud relay required
- [ ] Companion builds on TestFlight / Play internal testing
- [ ] Privacy policy HTTPS URL live and linked in store consoles + in-app
- [ ] IAP products `credits_50` / `credits_150` / `credits_500` created; prices aligned ($4.99 / $12.99 / $34.99)
- [ ] AI path: Azure Function (or interim API) returns CDN URLs; frame `download-url` works for fal / R2 hosts
- [ ] OTA: static APK manifest tested (or Express OTA fallback documented in [OTA.md](OTA.md))
- [ ] AI spend caps + real receipt verification before wide paid traffic (dogfood may use `AI_PROVIDER=fal` + personal key)

## Soft launch steps

1. **Dogfood** — team devices; local pair + optional free credits
2. **Closed beta** — 10–20 users; collect pairing / Wi‑Fi / PIN failure reports
3. **App stores** — companion **free**; screenshots without franchise trademarks; privacy URL set
4. **Frame sales** — product page first (Etsy AU / Shopify / landing); ship with quick-start card (plug in → 2.4 GHz Wi‑Fi → app → PIN)
5. **Support** — email + templates for frame offline, PIN expired, same Wi‑Fi required

## Monetization

| Stream | Model |
|--------|-------|
| Hardware | Fixed retail (see RELEASE_PLAN SKUs) |
| App | Free |
| Local photo/video sync + art catalog browse | Free (local / CDN) |
| AI image & video | Credit packs (IAP); ~15 welcome with frame purchase story |
| Remote share / cloud relay | Phase 2 subscription — not in soft launch. Scaffold: [PHASE2_PREMIUM.md](PHASE2_PREMIUM.md), [MOBILE_TIERS.md](MOBILE_TIERS.md) |

## Sales page must-haves

- SKU / panel size / price
- What’s in the box
- 2.4 GHz Wi‑Fi + always-plugged power FAQ
- App Store + Play badges (or Coming soon)
- Privacy + Support links

## OTA for living-room frames

1. Build signed release APK with bumped `versionCode`
2. Prefer static host (R2 / GitHub Releases) + JSON manifest; or `POST /api/ota/publish` while Express dogfood remains
3. Frames poll latest manifest and install when newer
4. Never brick: keep previous APK until new process starts successfully

## Marketing guardrails

- Sell **model access** and creative tools — do not advertise third-party franchise names/logos
- Emphasize **local Wi‑Fi**, not “cast from anywhere,” until Phase 2 ships
- User prompts are their content; enforce provider ToS + rate limits server-side
