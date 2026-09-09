# Mobile: free (local) vs paid (remote)

Companion UX contract for Phase 1 launch and Phase 2 premium. Local pairing / mDNS is implemented elsewhere; this doc is the product split the UI should follow.

## Tier summary

| | Free | neoCanvas+ | neoCanvas Pro |
|--|------|------------|---------------|
| Discover & pair | Same Wi‑Fi, mDNS, PIN → frame Ktor | Same + cloud friend-code / remote pair via Express relay | Same as + |
| Send photo/video | Direct HTTP to frame | Cloud upload → frame poll sync | Same as + |
| Settings | Local `GET`/`PUT` on frame | Optional remote settings via relay | Same as + |
| AI / free art catalog | Credits + R2 / fal CDN → frame `download-url` | Same | Same |
| Premium art packs | Hidden / locked | Unlocked when server flag on | Same as + |
| Cloud backup | — | — | Backup export/restore (stub) |

## Devices tab (target UX)

1. **Local frames** — always available; badge “On this Wi‑Fi”; actions use SecureStore token + frame LAN URL.
2. **Remote frames** — only if `entitlements.features.remote_relay` (or gate off during dogfood). Show “Anywhere” / neoCanvas+ upsell when gate is on and plan is free.
3. Unpair local: clear SecureStore + optional frame remove. Unpair remote: existing `DELETE /api/frames/:deviceId`.

## API the app should call

| Need | Free / local | Paid / remote |
|------|--------------|---------------|
| Entitlements | `GET /api/auth/me` or `/api/billing/entitlements` (optional account) | Same after login |
| Pair | `POST http://<frame>/pair` + PIN | `POST /api/frames/pair` (402 if gated & free) |
| Upload | `POST http://<frame>/upload` | `POST /api/media/upload` |
| Settings | Frame `/settings` | `/api/frames/:id/settings` |
| Backup | — | `/api/backup/status` then export/restore |

Account remains required for AI credits and for Phase 2 subscriptions; **local photo/video must work without cloud login**.

## Feature flags from server

Response shape (illustrative):

```json
{
  "plan": "free",
  "features": {
    "remote_relay": false,
    "remote_settings": false,
    "premium_art": false,
    "cloud_backup": false
  },
  "gateEnabled": true
}
```

- If `gateEnabled` is false → dogfood: treat remote Express paths as available (do not hard-block UI).
- If `gateEnabled` is true → hide or lock remote actions until `remote_relay` (etc.) is true; surface paywall on 402 `premium_required`.

## Soft launch messaging

- Sell **same Wi‑Fi** sync, not “cast from anywhere,” until Phase 2 is live.
- Upsell copy: “Share to your frame from anywhere with neoCanvas+.”
