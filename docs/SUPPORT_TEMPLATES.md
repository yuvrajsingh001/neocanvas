# Support email templates (soft launch)

Use with inbox **support@neocanvas.app** (or production alias). Replace bracketed fields. Keep tone calm and short.

Local-first free tier: phone and frame must share the **same Wi‑Fi**. Pairing uses an on-screen **4-digit PIN** (refreshes about every 10 minutes), not a cloud friend code.

---

## Frame offline

**Subject:** Re: Frame offline / not showing in the app

Hi [Name],

Thanks for writing — sorry the canvas isn’t appearing.

Please try this in order:

1. Confirm the frame is powered and shows the neoCanvas home / pairing screen (not a blank Android launcher).
2. On the frame: Settings → Wi‑Fi → join your **2.4 GHz** home network (many frames are 2.4‑only). Note the SSID.
3. On your phone: join the **same SSID** (not guest Wi‑Fi, not mobile data, not a different band-isolated network if your router splits them).
4. Open the companion app → Devices → refresh discovery. Select your frame name, then enter the **PIN** shown on the frame.
5. Reboot the frame (unplug 10 seconds) if it still doesn’t advertise.

If it still fails, reply with: phone OS (iOS/Android), router brand if known, whether phone and frame show the same SSID, and a photo of the frame pairing screen.

— neoCanvas Support

---

## PIN expired

**Subject:** Re: Pairing PIN expired / won’t accept code

Hi [Name],

The on-screen PIN refreshes about every **10 minutes**. An old code from a photo or earlier attempt will be rejected.

1. Look at the frame **now** — use only the PIN currently displayed.
2. Enter it carefully (4 digits). After a few failed tries the frame rate-limits attempts for about a minute — wait, then try the latest PIN.
3. If the PIN screen isn’t visible: open frame Settings → Pairing / Companions and bring the PIN UI forward.
4. After a successful pair, the app stores a local token so you shouldn’t need the PIN again until you unpair or reset the frame.

Still stuck? Send a short video of the pairing screen while you enter the code (cover any serial stickers if you prefer).

— neoCanvas Support

---

## Same Wi‑Fi required

**Subject:** Re: Can’t send photos / “same Wi‑Fi” message

Hi [Name],

On the free tier, the phone talks to the frame **only on your local network**. Remote / cellular casting is a later paid option and is not available yet.

Checklist:

- Phone Wi‑Fi SSID **exactly matches** the frame’s SSID.
- Avoid **Guest** or **IoT** networks that block device-to-device traffic.
- Some mesh routers isolate clients — temporarily disable AP/client isolation or put both devices on the primary LAN.
- VPN on the phone can break discovery — turn VPN off while pairing or sending.
- After network changes, reopen the app and re-select the frame.

Once paired on the same Wi‑Fi you can upload photos/videos and send AI or catalog art; the frame pulls trusted CDN URLs itself when online.

— neoCanvas Support

---

## Quick triage (internal)

| Symptom | Likely cause | First ask |
|---------|--------------|-----------|
| Frame missing from list | Wrong band / guest Wi‑Fi / mDNS blocked | Same SSID? 2.4 GHz? |
| PIN rejected | Expired PIN / rate limit | Fresh PIN from screen now? |
| Upload fails after pair | Token cleared / frame restarted mid-transfer | Re-pair; retry one photo |
| AI preview OK, frame empty | Frame offline for CDN download | Frame has internet? Retry send |
| Credits purchase failed | Store sandbox / product ID mismatch | Platform + pack id (`credits_50` etc.) |
