# Frame Backend

Express + SQLite API for frame pairing, media sync, AI jobs, credits, and OTA.

Phase 2 premium scaffolding (Docker / ACA scale-to-zero, subscription gate): see [docs/PHASE2_PREMIUM.md](../docs/PHASE2_PREMIUM.md). AI CDN path stays in `azure-functions/` — not this container.

## Run

```bash
cp .env.example .env
npm install
npm run dev
```

## Docker (local)

```bash
docker build -t neocanvas-backend .
docker run --rm -p 3000:3000 \
  -e JWT_SECRET=dev-change-me \
  -e PUBLIC_BASE_URL=http://localhost:3000 \
  -e PREMIUM_GATE_ENABLED=0 \
  -v "$(pwd)/data:/app/data" \
  neocanvas-backend
```

## Key endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/auth/register` | — | Create account (+15 welcome credits) |
| POST | `/api/auth/login` | — | Login (+ entitlements) |
| GET | `/api/auth/me` | Bearer | Current user + entitlements |
| POST | `/api/frames/register` | — | Frame registers friend code |
| POST | `/api/frames/pair` | Bearer (+ premium if gated) | Phone pairs with code |
| GET | `/api/frames/mine` | Bearer | List paired frames |
| GET/PUT | `/api/frames/:deviceId/settings` | Bearer (+ premium if gated) | Remote settings blob |
| GET | `/api/frames/:deviceId/sync` | Frame token | Manifest for kiosk download |
| POST | `/api/media/upload` | Bearer (+ premium if gated) | Upload image/video |
| GET | `/api/media/library` | Bearer | Library |
| POST | `/api/media/:id/send` | Bearer (+ premium if gated) | Attach media to frame |
| DELETE | `/api/media/:id` | Bearer | Soft-delete |
| POST | `/api/ai/jobs` | Bearer | Queue AI (burns credits) |
| GET | `/api/billing/packs` | — | Credit packs |
| GET | `/api/billing/subscriptions` | — | Plus / Pro product ids |
| GET | `/api/billing/entitlements` | Bearer | Plan + feature flags |
| POST | `/api/billing/subscription` | Bearer | Activate sub (dev receipt dogfood) |
| POST | `/api/billing/grant` | Bearer | IAP credit grant |
| GET | `/api/art/premium-collections` | Bearer (+ premium if gated) | Premium packs stub |
| GET | `/api/backup/status` | Bearer | Backup stub status |
| POST | `/api/backup/export` | Bearer (+ Pro if gated) | Backup stub |
| POST | `/api/internal/ai/*` | Internal key | Charge/refund/jobs for Azure Function |
| GET | `/api/ota/latest` | — | Latest frame APK |

Static files: `/files/uploads|derived|ai|ota/...`

## Subscription gate env

| Env | Effect |
|-----|--------|
| `PREMIUM_GATE_ENABLED=1` | Require Plus/Pro on remote pair, media relay, remote settings, backup, premium art |
| `PREMIUM_ART_COLLECTIONS=1` | Enable premium collections stub |
| `SQLITE_PATH` | Durable SQLite file path (Azure Files / Docker volume) |
| `DATABASE_URL` | Future Postgres (scaffold only) |

Default gate **off** — free local tier and dogfood cloud path stay ungated.
