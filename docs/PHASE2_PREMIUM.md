# Phase 2 — Premium cloud relay (scaffolding)

After demand for remote sharing, the existing Express backend ships as a container on **Azure Container Apps** with `minReplicas: 0` (scale-to-zero). Free users stay on **local Wi‑Fi** (frame Ktor + mDNS) and never need this relay.

AI generation stays on **Azure Functions** (`azure-functions/`) — do not merge that path into this container.

## What this phase gates

| Feature | Plan | Cloud routes (gated when `PREMIUM_GATE_ENABLED=1`) |
|---------|------|-----------------------------------------------------|
| Remote friend-code pair + media relay | neoCanvas+ (`plus`) | `/api/frames/lookup`, `/pair`, media upload/send/from-catalog |
| Remote settings | neoCanvas+ | `GET/PUT /api/frames/:id/settings`, `PATCH /api/frames/:id` |
| Premium art collections (stub) | neoCanvas+ + flag | `GET /api/art/premium-collections` |
| Cloud backup (stub) | neoCanvas Pro (`pro`) | `/api/backup/*` |

**Ungated (always):** frame `POST /register`, frame `GET /:deviceId/sync`, auth, AI credits, billing packs, free art catalog, OTA, weather, Azure Functions AI.

**Default:** `PREMIUM_GATE_ENABLED` unset/`0` → middleware is a no-op so local dogfood keeps working.

## Run container locally

From `backend/`:

```bash
docker build -t neocanvas-backend .
docker run --rm -p 3000:3000 ^
  -e JWT_SECRET=dev-change-me-frame-app-secret ^
  -e PUBLIC_BASE_URL=http://localhost:3000 ^
  -e PREMIUM_GATE_ENABLED=0 ^
  -v "%cd%/data:/app/data" ^
  neocanvas-backend
```

PowerShell:

```powershell
docker build -t neocanvas-backend .
docker run --rm -p 3000:3000 `
  -e JWT_SECRET=dev-change-me-frame-app-secret `
  -e PUBLIC_BASE_URL=http://localhost:3000 `
  -e PREMIUM_GATE_ENABLED=0 `
  -v "${PWD}/data:/app/data" `
  neocanvas-backend
```

Then: `curl http://localhost:3000/health`

## Azure Container Apps

See [`backend/deploy/azure-container-apps.example.yaml`](../backend/deploy/azure-container-apps.example.yaml):

- `scale.minReplicas: 0` — idle ≈ $0; cold start ~2–5s
- Prefer **Postgres** (`DATABASE_URL`) before multi-replica
- Single-replica SQLite: Azure Files mount at `/app/data` + `SQLITE_PATH=/app/data/frame.db`

## Durable DB

| Mode | Env | Notes |
|------|-----|--------|
| Local dogfood | *(omit)* | `backend/data/frame.db` |
| Docker / ACA + SQLite | `SQLITE_PATH=/app/data/frame.db` | Mount durable volume; **one replica only** |
| ACA multi-replica | `DATABASE_URL=postgresql://…` | Preferred; adapter scaffold in `backend/src/db/postgres.scaffold.js` (not wired yet) |

Ephemeral container disk + scale-to-zero will wipe SQLite if you do not mount Azure Files or use Postgres.

## Subscription gate env vars

| Variable | Default | Purpose |
|----------|---------|---------|
| `PREMIUM_GATE_ENABLED` | off | `1`/`true` → enforce entitlements on remote routes |
| `PREMIUM_ART_COLLECTIONS` | off | `1` → enable premium collections stub |
| `ALLOW_DEV_RECEIPTS` | on outside production | Allow `receipt:"dev"` for `POST /api/billing/subscription` |
| `SQLITE_PATH` | `data/frame.db` | Override SQLite file location |
| `DATABASE_URL` | unset | Future Postgres; logs warning until adapter ships |

### Dogfood a Plus entitlement

```bash
# login / register → token
curl -X POST http://localhost:3000/api/billing/subscription \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d "{\"productId\":\"neocanvas_plus_monthly\",\"receipt\":\"dev\"}"
```

Products: `neocanvas_plus_monthly|yearly`, `neocanvas_pro_monthly|yearly`.

Inspect: `GET /api/billing/entitlements` or `GET /api/auth/me`.

When gate is on without entitlement, gated routes return **402** with `code: "premium_required"`.

## Mobile UX contract

See [MOBILE_TIERS.md](MOBILE_TIERS.md).
