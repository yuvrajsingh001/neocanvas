# Phase 0 — OEM hardware lab

Goal: install neoCanvas kiosk as the **default app on power-on**, while keeping the OEM stock frame app installed as a backup.

## What “system Wi‑Fi” means

Android has two places Wi‑Fi can “live” on these frames:

1. **OEM stock app Wi‑Fi screen** — credentials may only be known to that app.
2. **Android Settings → Wi‑Fi** (“system Wi‑Fi”) — the OS-level network list every app can use.

If you only ever joined Wi‑Fi inside the stock app, then later stop using it as the main app, the frame can look “offline” even though Wi‑Fi hardware works. Opening **Android Settings → Network & internet → Wi‑Fi** (or via ADB below) and connecting there once makes the OS remember the network for our app too.

You do **not** need to leave the stock app’s Wi‑Fi; just make sure the same network also appears connected under Android Settings.

```text
adb shell am start -a android.settings.WIFI_SETTINGS
```

## Prerequisites

- USB **data** cable
- ADB (`%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe`)
- OEM **Beta Program → Enable ADB** (lab units)

## Keep OEM stock app as backup (default)

We **do not** uninstall the OEM stock package by default. We only:

1. Install our APK (`com.frameapp.kiosk`)
2. Prefer Smart Launcher / our app as HOME
3. Leave `net.frameo.frame` on disk so it can be re-enabled later (lab package ID)

### Boot to stock Android launcher (OEM app stays usable)

Do **not** disable the whole OEM package. Only stop its boot splash and set stock HOME:

```powershell
.\scripts\boot-stock-launcher.ps1
```

1. Keeps `net.frameo.frame` **enabled** (openable from the launcher)
2. Disables boot splash receivers only

Open the OEM stock app manually:

```text
adb shell am start -n net.frameo.frame/.ui.activities.AWaitForDeferredInitCompleted
```

Root note: this lab unit is an eng build (`/system/bin/su 0` / `su 1000`). Magisk is not required.

### neoCanvas boot animation (replaces OEM / old gold Frame anim)

Build and push the mint-on-black neoCanvas boot zip:

```powershell
python scripts/make-bootanimation.py
.\scripts\install-bootanimation.ps1
```

This writes `assets/boot/bootanimation.zip`, copies it to `/data/local/bootanimation.zip`, bind-mounts over `/system/media/bootanimation.zip`, and runs `frame-mute.sh` to block Frameo auto-start. Use `-ReplaceSystem` to try copying directly into `/system/media/` when remount works. If bind mount does not survive reboot, patch boot.img once with `scripts/patch-boot-oem-stock.py` (imports `init.frame.rc` at `post-fs-data`).

Restore OEM boot animation:

```text
adb shell su 0 cp /data/local/bootanimation.oem.bak /system/media/bootanimation.zip
```

## Takeover (safe — OEM app stays)

```powershell
.\scripts\phase0-probe.ps1
.\scripts\phase0-takeover.ps1
```

Only if you later decide to disable the OEM stock package (not recommended for your backup plan):

```powershell
.\scripts\phase0-takeover.ps1 -DisableOemStock
```

### Open OEM stock app again (backup)

```text
adb shell monkey -p net.frameo.frame -c android.intent.category.LAUNCHER 1
```

Or, if the frame shows a launcher chooser, pick the stock app once.

Clear our HOME preference / set OEM home again (OEM-dependent), e.g.:

```text
adb shell cmd package set-home-activity net.frameo.frame/.MainActivity
```

(Exact activity name may differ — check with `adb shell dumpsys package net.frameo.frame | findstr Activity`.)

## Checklist

- [ ] After reboot, our kiosk is on screen (OEM stock app still installed)
- [ ] System Wi‑Fi connected
- [ ] You can still launch the OEM stock app via ADB/monkey if needed
