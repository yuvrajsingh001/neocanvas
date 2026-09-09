# Privacy Policy (soft-launch placeholder)

**Status:** Placeholder for App Store / Play Console submission. Replace with counsel-reviewed copy before public launch.

**Canonical public URL (target):** `https://neocanvas.com/privacy`  
Until DNS + site deploy: host this file (or the website Privacy page) at any HTTPS URL and paste that URL into Apple App Store Connect and Google Play Console → App content → Privacy policy.

**Last updated:** 5 September 2026

---

## Who we are

neoCanvas (“we”, “us”) provides a digital canvas (hardware frame) and a free companion mobile app that lets you pair over local Wi‑Fi, send photos and videos, browse a curated art catalog, and optionally purchase AI generation credits.

Contact: **support@neocanvas.app** (placeholder — replace with production inbox).

---

## What we collect

| Data | When | Purpose |
|------|------|---------|
| Account email / name | Optional sign-up (required for AI credits) | Auth, balance, purchase records |
| Photos / videos you choose to send | Local upload or (later) premium relay | Display on your frame |
| On-device pairing tokens | Local PIN pairing | Authenticate phone ↔ frame on your LAN |
| Purchase / receipt metadata | In-app credit packs | Fulfill IAP, prevent fraud |
| Device / app diagnostics | Crash or support contact | Fix bugs |
| AI prompts & generated media URLs | When you use Create | Run generation jobs and send results to your frame |

**Local-first free tier:** Photo/video sync between phone and frame stays on your home Wi‑Fi. We do **not** require an account or cloud upload for basic local pairing and media transfer.

---

## What we do not do

- We do not sell personal data.
- We do not use your private photos for advertising or model training.
- We do not require cloud sync for the free local companion experience.

---

## Third parties

Depending on features you use, processing may involve:

- **Apple / Google** — App Store / Play billing for credit packs  
- **AI providers** (e.g. fal.ai) — generation when you spend credits  
- **Hosting / CDN** (e.g. Cloudflare R2, Azure Functions) — art catalog and AI job orchestration  

Each provider processes data under their own terms for the service we call.

---

## Retention

- Account and credit ledger: while the account exists, then deleted or anonymized on request where feasible.  
- Local frame media: stored on the frame until you delete it.  
- AI job artifacts / CDN URLs: subject to provider TTL (often days); not a permanent cloud photo library on the free tier.

---

## Your choices

- Use local pairing without creating an account.  
- Delete media on the frame from the companion (when connected on the same Wi‑Fi).  
- Request account deletion / data export via support email.  
- Revoke camera / photo / mic permissions in system settings.

---

## Children

The companion app is not directed at children under 13 (or the minimum age in your region). Do not create an account for a child below that age.

---

## Store listing checklist

1. Publish this policy (or the website `/privacy` page) at a stable **HTTPS** URL.  
2. Paste the URL into **App Store Connect** → App Privacy / Privacy Policy.  
3. Paste the same URL into **Google Play Console** → Policy → App content → Privacy policy.  
4. Complete Apple Nutrition Labels / Play Data safety to match this document (photos, account info, purchase history, crash logs as applicable).  
5. After legal review, bump “Last updated” and keep mobile Settings → Privacy in sync with the public URL.

---

## Changes

We may update this policy. Material changes will be reflected on the public URL and in-app Privacy screen. Continued use after the effective date constitutes acceptance where permitted by law.
