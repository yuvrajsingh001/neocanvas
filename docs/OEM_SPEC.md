# OEM supplier specification — Frame pilot units

Use this sheet when ordering Android digital frames from a China OEM. Lab retail prototypes are **not** the production SKU.

## Target SKU (default)

| Spec | Requirement |
|------|-------------|
| Panel | 10.1″ IPS, **1280×800** (16:10), landscape |
| Touch | Capacitive multi-touch |
| OS | **Android 11+** preferred; **Android 8** minimum |
| SoC | Quad-core or better; avoid RK3126-class if possible |
| RAM | ≥ 2 GB |
| Storage | ≥ **32 GB** eMMC + microSD slot |
| Wi‑Fi | 2.4 GHz required; dual-band nice-to-have |
| Power | Always-plugged DC; no battery OK |
| Ports | USB-C (data capable for factory QA), optional microSD |
| Bezel | Custom front print / logo OK; blank OK for pilot |

## Software / factory image

1. **Do not** preinstall any competing frame cloud / stock retail app.
2. Preinstall our APK `com.frameapp.kiosk` as:
   - Default **HOME / launcher**
   - Starts on boot
3. Enable ADB over USB for QA (can disable in release builds via build flavor later).
4. System Wi‑Fi settings must be reachable from our Settings screen (`ACTION_WIFI_SETTINGS`).
5. Grant install-unknown-apps or Device Owner path for **OTA APK updates** (`/api/ota/latest`).
6. Ship with WebView updated if any HTML is ever used (our kiosk is native).

## Packaging / branding

- Outer box with product name + QR to companion app store listing
- Quick-start card: plug in → Wi‑Fi → open phone app → Pair → enter code
- Serial / device ID printable sticker optional (app generates `frm_…` ID)

## Pilot order

| Item | Qty |
|------|-----|
| Pilot units (software image with our APK) | **5–20** |
| Extra blank units for drop / RMA | 2–3 |

## Manufacturing QA checklist (per unit)

- [ ] Boots to Frame kiosk slideshow (not Android launcher)
- [ ] Connects to 2.4 GHz test SSID via Settings → Wi‑Fi
- [ ] Friend code appears on Pair screen
- [ ] Phone pairs; 50 sample photos sync within 5 minutes
- [ ] Short H.264 720p video plays smoothly
- [ ] Reboot overnight → returns to kiosk + Wi‑Fi reconnects
- [ ] Sleep schedule blacks screen in sleep window
- [ ] OTA endpoint reachable; test APK install path documented
- [ ] Storage free space after OS + app ≥ 20 GB

## Contacts / files to send OEM

- Signed release APK + version code
- This spec PDF/MD
- Wi‑Fi test SSID credentials for factory
- Acceptance video of expected boot UX
