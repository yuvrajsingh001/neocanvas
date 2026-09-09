# OTA updates

## Preferred: static manifest (launch)

Host a JSON file on R2 / GitHub Releases (or `art.neocanvas.com/ota/manifest.json`):

```json
{
  "versionCode": 2,
  "versionName": "0.2.0",
  "apkUrl": "https://art.neocanvas.com/ota/neocanvas-0.2.0.apk",
  "sha256": "abcdef0123456789..."
}
```

Frame `OtaChecker` polls `BuildConfig.OTA_MANIFEST_URL` (overridable in prefs). When `versionCode` is newer, it downloads the APK, verifies **SHA-256** when `sha256` / `checksum` is present, then fires the install intent.

Release builds default the manifest URL to `https://art.neocanvas.com/ota/manifest.json`. Debug builds leave it empty and fall back to Express when cloud sync is on.

## Fallback: Express (dogfood)

- `GET /api/ota/latest` — latest release metadata + `apkUrl`
- `POST /api/ota/publish` — multipart upload (`apk`, `versionCode`, `versionName`, `notes`)

Example publish:

```bash
curl -F apk=@app-release.apk -F versionCode=2 -F versionName=0.2.0 \
  http://localhost:3000/api/ota/publish
```

Used only when the static manifest URL is empty/unreachable **and** `Prefs.apiBaseUrl()` is set.

## Frame app

`OtaChecker` runs on slideshow resume and from Settings → About. OEM images should allow `REQUEST_INSTALL_PACKAGES` or silent Device Owner install.

## Production hardening

- Sign APKs with your release keystore only
- HTTPS + SHA-256 checksum on the static manifest
- Admin auth on Express `/publish` while it remains a fallback
- Staged rollout by device allowlist
