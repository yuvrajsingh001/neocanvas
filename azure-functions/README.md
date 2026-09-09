# neoCanvas AI Azure Functions

Serverless AI proxy: credit check → fal.ai → return CDN URLs (no disk storage on the happy path).

**Hosting:** Flex Consumption (not classic Linux Consumption).

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/ai/catalog` | Bearer | Job kinds + credit costs (from shared catalog) |
| POST | `/api/ai/generate` | Bearer | Generate; returns CDN URLs or async `jobId` |
| GET | `/api/ai/jobs/{id}` | Bearer | Poll async job until `resultUrl` is ready |

See [`docs/AI.md`](../docs/AI.md) for the full mobile → frame contract.

## Required app settings

| Setting | Purpose |
|---------|---------|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key (charge/refund/jobs) |
| `SUPABASE_JWT_SECRET` | Optional backup: Project Settings → API → **JWT Secret** (not the anon/service keys) |
| `FAL_KEY` | fal.ai |
| `AI_PROVIDER` | `fal` (never `mock` in prod) |
| `AI_VIDEO_MODEL` | `kling25` or `kling3` |
| `AI_SYNC_IMAGE` / `AI_ASYNC_VIDEO` | `1` |

Optional legacy: `JWT_SECRET` / `SUPABASE_JWT_SECRET` if not using `auth.getUser`.

Platform already sets `AzureWebJobsStorage`, `DEPLOYMENT_STORAGE_CONNECTION_STRING`, Insights.

**Do not use** `CREDITS_API_BASE` — credits live in Supabase.

## Vendored AI helpers

`src/lib/ai/*` is a copy of `backend/src/ai/{catalog,falCdn,falHelpers,suggestPrompt}.js` so the deploy zip is self-contained. After changing backend AI logic, re-copy those files before publish.

```powershell
Copy-Item ..\backend\src\ai\catalog.js,..\backend\src\ai\falCdn.js,..\backend\src\ai\falHelpers.js,..\backend\src\ai\suggestPrompt.js .\src\lib\ai\ -Force
```

## Local run

1. Start Express (`backend/`) with matching `JWT_SECRET` + `INTERNAL_API_KEY`.
2. Copy `local.settings.json.example` → `local.settings.json` and set `FAL_KEY`.
3. `npm install` then `npm start` (requires [Azure Functions Core Tools](https://learn.microsoft.com/azure/azure-functions/functions-run-local)).

## Deploy

```powershell
cd azure-functions
func azure functionapp publish neocanvas-ai --build remote
```

Credits still live in Express via `/api/internal/*`. The Function never writes media files.
