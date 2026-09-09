# AI image and video generation

## Paths

| Path | When | Storage |
|------|------|---------|
| **CDN / serverless (launch)** | Azure Function `POST /api/ai/generate` | fal CDN URLs only (~7 day TTL) — **no** server disk copy |
| **Express dogfood** | `POST /api/ai/jobs` + in-process worker | Downloads to `data/ai/*` then `/files/...` |

Launch mobile flow uses the CDN path, then asks the frame to pull the file:

```
Phone  --POST /api/ai/generate-->  Azure Function  --fal.subscribe/queue-->  fal.ai
Phone  <--{ resultUrl, thumbnailUrl, mediaType }--  Azure Function
Phone  --POST /download-url-->  Frame (local Ktor)
Frame  --GET resultUrl-->  fal CDN  -->  MediaStore
```

## Azure Function API

Base URL: Function app host (e.g. `https://neocanvas-ai.azurewebsites.net/api` or local `http://localhost:7071/api`).

Auth: same Bearer JWT as Express (`JWT_SECRET`).

### `GET /ai/catalog`

Same shape as Express `GET /api/ai/catalog` (job kinds, credits, aspect ratios). Logic imported from [`backend/src/ai/catalog.js`](../backend/src/ai/catalog.js).

### `POST /ai/generate`

```json
{
  "prompt": "a red sailboat at dusk",
  "kind": "image",
  "jobKind": "image_t2i",
  "options": {
    "aspectRatio": "16:9",
    "style": "cinematic",
    "mood": "classic",
    "duration": "5"
  },
  "sourceImageUrl": "https://…",
  "async": false
}
```

| Field | Notes |
|-------|--------|
| `prompt` | Required (≥3 chars) |
| `kind` / `jobKind` | Same resolution rules as Express |
| `options` | Parsed by `parseGenOptions` |
| `sourceImageUrl` | Required for i2i / i2v on the CDN path (phone uploads to fal or passes https) |
| `async` | Optional override. Default: images sync, video async (`AI_ASYNC_VIDEO=1`) |

**Sync success (200):**

```json
{
  "jobId": "…",
  "status": "completed",
  "resultUrl": "https://fal.media/…",
  "thumbnailUrl": "https://fal.media/…",
  "mediaType": "image",
  "creditsCharged": 2,
  "balance": 13
}
```

**Async accepted (202):**

```json
{
  "jobId": "…",
  "status": "queued",
  "mediaType": "video",
  "creditsCharged": 15,
  "balance": 0
}
```

Credits are charged up front via Express `POST /api/internal/ai/charge` (rate/spend caps applied there). Failures refund via `/api/internal/ai/refund`.

### `GET /ai/jobs/{id}`

Poll until `status` is `completed` or `failed`. Completed body includes `resultUrl`, `thumbnailUrl`, `mediaType`.

---

## Frame: `POST /download-url` (JSON contract)

Implemented on the frame Ktor server (parallel workstream). Mobile calls this after a successful AI (or art catalog) preview.

**Request** (Bearer = frame companion token from PIN pairing):

```http
POST /download-url
Authorization: Bearer nct_…
Content-Type: application/json

{
  "url": "https://fal.media/files/…/result.jpg",
  "mediaType": "image",
  "thumbnailUrl": "https://fal.media/files/…/thumb.jpg",
  "title": "optional caption",
  "source": "ai",
  "jobId": "optional-ai-job-id"
}
```

| Field | Required | Notes |
|-------|----------|--------|
| `url` | yes | Full media URL; must match frame domain whitelist |
| `mediaType` | yes | `"image"` \| `"video"` |
| `thumbnailUrl` | no | Preview only; frame may ignore |
| `title` | no | Caption / filename hint |
| `source` | no | `"ai"` \| `"art"` \| `"remote"` |
| `jobId` | no | Correlation id |

**Whitelist (frame enforces):** `*.fal.ai`, `*.fal.media`, art CDN host (e.g. `art.neocanvas.com` / R2), OTA host.

**Success (202 or 200):**

```json
{
  "accepted": true,
  "downloadId": "…",
  "status": "queued"
}
```

**Errors:** `400` bad URL / not whitelisted, `401` missing/invalid token, `429` too many downloads.

Phone should show the AI **thumbnail** for preview; only `resultUrl` is sent to the frame as `url`.

---

## Job kinds & credits

| Request | Job kind | Credits |
|---------|----------|---------|
| image, no source | `image_t2i` | 2 |
| image + photo | `image_i2i` | 3 |
| video 5s | `video_t2v` / `video_i2v` | 15 |
| video 10s | `video_t2v` / `video_i2v` | 25 |

## Credits & IAP

| Item | Value |
|------|--------|
| Welcome (register / frame purchase story) | **15** |
| Pack `credits_50` | 50 → **$4.99** |
| Pack `credits_150` | 150 → **$12.99** |
| Pack `credits_500` | 500 → **$34.99** |

- Packs: `GET /api/billing/packs`
- Grant: `POST /api/billing/grant` with `{ packId, platform: 'ios'|'android'|'dev', receipt, transactionId? }`
- Production verifies App Store / Play (see env). `receipt: 'dev'` only when `ALLOW_DEV_RECEIPTS=1` or non-production.
- Rate / spend caps: set `RATE_LIMIT_ENABLED=1` and `SPEND_CAP_ENABLED=1` for launch.

## Providers

| `AI_PROVIDER` | Behavior |
|---------------|----------|
| `mock` | Fake fal.media URLs (Function) or local JPEG/MP4 (Express worker) |
| `fal` | Real Flux / Kling via `FAL_KEY` |

Video model: `AI_VIDEO_MODEL=kling25` (default) or `kling3`.

## Env vars

### Express (`backend/`)

| Var | Purpose |
|-----|---------|
| `JWT_SECRET` | User tokens (must match Function) |
| `AI_PROVIDER` / `FAL_KEY` / `AI_VIDEO_MODEL` | Dogfood worker |
| `INTERNAL_API_KEY` | Protects `/api/internal/*` for the Function |
| `ALLOW_DEV_RECEIPTS` | Allow `receipt:'dev'` (default on outside production) |
| `APPLE_SHARED_SECRET` / `APPLE_BUNDLE_ID` | iOS IAP verify |
| `GOOGLE_PLAY_PACKAGE_NAME` / `GOOGLE_PLAY_ACCESS_TOKEN` | Play IAP verify |
| `RATE_LIMIT_ENABLED` / `AI_RATE_MAX_JOBS` / `AI_RATE_WINDOW_MS` | Job rate cap |
| `SPEND_CAP_ENABLED` / `AI_SPEND_CAP_CREDITS_PER_DAY` | Daily credit spend cap |

### Azure Function (`azure-functions/`)

| Var | Purpose |
|-----|---------|
| `JWT_SECRET` | Same as Express |
| `FAL_KEY` | fal.ai |
| `AI_PROVIDER` | `fal` \| `mock` |
| `AI_VIDEO_MODEL` | `kling25` \| `kling3` |
| `CREDITS_API_BASE` | Express origin (e.g. `https://api…` or `http://localhost:3000`) |
| `INTERNAL_API_KEY` | Same as Express |
| `AI_SYNC_IMAGE` | `1` (default) sync images |
| `AI_ASYNC_VIDEO` | `1` (default) queue videos |

## Express dogfood (legacy happy path)

1. `POST /api/ai/jobs` → credits deducted; worker downloads fal → `data/ai/*`
2. Still useful until Function is deployed; not the store launch path.

## Policy

Provide model access; do not market franchise names. Enforce provider ToS, rate limits, and spend caps server-side at launch.
