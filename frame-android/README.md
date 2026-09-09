# neoCanvas Frame Kiosk (Android)

Kotlin HOME/launcher app for digital frames — onboarding, home hub, settings, slideshow.

## Build

Uses Android Studio JBR (Java 21). Oracle Java 26 breaks Gradle — set:

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleDebug
```

APK: `app/build/outputs/apk/debug/app-debug.apk`

**Release / store** (`assembleRelease`): local-only by default (no lab `192.168.1.104` API base).  
**Debug / dogfood**: cloud friend-code sync enabled with the lab API default; toggle off in Settings → This frame.

## Install on lab prototype

1. System Wi‑Fi first (see `docs/adb/PHASE0_LAB.md`)
2. `..\scripts\phase0-takeover.ps1` or `..\scripts\install-frame-app.ps1`
3. First launch runs onboarding; later opens the home hub

## Local companion (Phase 1)

Foreground Ktor service on port **7410**, NSD `_neocanvas._tcp.`, 4-digit PIN (10 min / 3 attempts/min), Bearer `nct_` tokens.

See Settings → Companions for PIN + Remove. Mobile discovers via mDNS then `POST /pair`.

## Features

- First-boot onboarding (language, Wi‑Fi, date/time, update, restore/fresh, name, location, pairing splash)
- Home hub: Add companion, Slideshow, Settings, Power off
- Settings hub: this frame, space, companions, display, slideshow, Wi‑Fi, notifications, backup stub, help, about
- Immersive photo/video slideshow (ExoPlayer) with Paper/Ink/Grayscale/Classic filters + caption overlay
- Local companion API (Ktor + NSD + PIN)
- Optional cloud friend-code sync behind feature flag
- Sleep/wake hours, static OTA manifest (+ Express fallback)
