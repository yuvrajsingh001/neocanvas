# Free-tier production hosts (Azure AI + R2 catalog)

**Status:** Art catalog on R2 (**259 works**, `catalog.json` + `thumb/` / `fullhd/`). API still lab Express until Azure is live.

- `apiBaseUrl`: `http://192.168.1.104:3000` (lab)
- `artCatalogUrl`: `https://pub-d5a30fc3b8944bcda411863ea59da84c.r2.dev`

When Azure is live, set `apiBaseUrl` to your API host and optionally move art to `https://art.neocanvas.com.au`.

---

Local Wi‑Fi pair/upload does **not** need these hosts. Account features (AI credits) and Discover catalog do.

| Host | Purpose |
|------|---------|
| `https://api.neocanvas.com.au` (planned) | Auth, billing/credits, AI |
| `https://art.neocanvas.com.au` (planned) | R2 public CDN — `catalog.json`, artwork JPEGs, optional OTA |

Override anytime with `EXPO_PUBLIC_API_BASE` / `EXPO_PUBLIC_ART_CATALOG_URL`.

## Cloudflare R2

Layout (metadata once; pixels by size):

```
catalog.json
thumb/<file>.jpg      ← Discover list
fullhd/<file>.jpg     ← send to frame (panel scales down if needed)
```

No separate `hd/` — one display master avoids duplicate storage. Each catalog entry stores metadata once plus a shared `file` basename.

1. Create bucket (e.g. `neocanvas-art`).
2. Attach custom domain / r2.dev public URL; set `R2_PUBLIC_BASE_URL`.
3. API token: Object Read & Write on that bucket.
4. In `scripts/.env` set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL`.
5. Publish:

```bash
cd scripts
npm install
node curate.js --wipe --reset-local
node curate.js --source artic --category impressionism --count 60
node curate.js --publish
```

Confirm `https://<art-host>/catalog.json` returns JSON.

## Azure Functions (AI)

See [azure-functions/README.md](../azure-functions/README.md).

**Accounts / credits:** use [Supabase](SUPABASE.md) (Postgres) — not Express SQLite and not Container Apps for this path.

1. Deploy Function App (Flex Consumption).
2. App settings: `FAL_KEY`, Supabase URL + **service_role** (charge/refund), JWT verification for Supabase tokens.
3. `AI_PROVIDER=fal` (never `mock` in production).
4. Companion uses Supabase Auth + `https://neocanvas-ai.azurewebsites.net` for generate.

## Frame TrustedUrls

Already allows `neocanvas.com`, `r2.dev`, `fal.ai`, `fal.media`. Rebuild frame only if you add new CDN hosts.

## Soft-launch checklist

Still complete store privacy URL, real IAP products, and support inbox per [SOFT_LAUNCH_CHECKLIST.md](SOFT_LAUNCH_CHECKLIST.md). Do **not** sell cloud relay / remote cast in free copy.
