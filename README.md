# neoCanvas — Digital Frame + Companion

Digital photo frame product: Android kiosk app, Expo companion, sync backend, and paid AI video generation.

## Monorepo

| Path | Purpose |
|------|---------|
| `frame-android/` | Kotlin kiosk app (HOME launcher, slideshow, pairing) |
| `mobile/` | Expo React Native companion (iOS + Android) — neoCanvas |
| `backend/` | API, sync, media pipeline, AI jobs, credits |
| `docs/` | ADB lab, OEM spec, launch, OTA |
| `scripts/` | ADB / hardware lab helpers; `curate.js` for R2 art catalog |

## Quick start

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Mobile

```bash
cd mobile
npm install
npx expo start
```

### Frame (Android)

Open `frame-android` in Android Studio, or:

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
cd frame-android
.\gradlew.bat assembleDebug
```

Install on device:

```powershell
.\scripts\install-frame-app.ps1
```

### Phase 0 — Hardware lab takeover

See [docs/adb/PHASE0_LAB.md](docs/adb/PHASE0_LAB.md). Plug in the frame (data USB), enable ADB in the OEM beta settings, then:

```powershell
.\scripts\phase0-probe.ps1
.\scripts\phase0-takeover.ps1
```

## Product model

- Sell frames at fixed hardware price (see `docs/RELEASE_PLAN.md`)
- Companion app free; **local Wi‑Fi** photo/video sync free (PIN pair; account optional)
- Curated art catalog on Cloudflare R2 (`docs/ART_CATALOG.md`)
- AI via IAP packs `credits_50` / `credits_150` / `credits_500`
- Soft-launch ops: `docs/SOFT_LAUNCH_CHECKLIST.md`, `docs/PRIVACY.md`, `docs/SALES_FAQ.md`
- Premium remote relay is Phase 2 — not in free tier
