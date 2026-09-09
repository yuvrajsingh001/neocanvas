# neoCanvas — Release Plan & Business Model

This document outlines the business model, technical architecture, and phased rollout strategy for neoCanvas.

---

## 1. Executive Summary & Architecture Model

**Philosophy**: "Premium experience, zero backend liability."

- **Free Tier**: Operates 100% locally over Wi-Fi (P2P). Phone discovers frame via mDNS/NSD, pairs securely with a 4-digit on-screen PIN, and transfers photos/videos directly to an embedded Ktor HTTP server on the frame. **Hosting cost: $0/mo.**
- **AI Art & Video**: Uses serverless Azure Functions (Consumption Plan) with **$0 idle cost**. Frame downloads generated media directly from fal.ai's CDN via URL forwarding. Available to all users with credits (15 free with frame purchase + paid IAP credit packs).
- **Art Gallery**: Branded catalog hosted on **Cloudflare R2** (`art.neocanvas.com`) with 10 GB free storage, $0 egress fees, and curated museum artworks.
- **Premium Tier (neoCanvas+)**: Managed cloud relay using **Azure Container Apps** configured with `min-replicas: 0` (scale-to-zero). Auto-spins up in 2–5s on demand for remote sharing and cloud features.

---

## 2. Product Lineup & Hardware Options

### Pre-Built Base SKUs (Australia Launch)

| SKU | Display | Frame | Power | Est. COGS | Target Retail | Gross Margin |
|---|---|---|---|---|---|---|
| **neoCanvas Core** | 10.1" IPS HD (1280×800) | Matte Black / White | Plugged DC | ~$45–$55 | **$149 AUD** | ~63% |
| **neoCanvas Home** | 13.3" IPS FHD (1920×1080) | Matte White / Natural Oak | Plugged DC + Easel | ~$80–$95 | **$249 AUD** | ~62% |
| **neoCanvas Studio**| 15.6" IPS FHD (1920×1080) | Walnut Wood | 10,000 mAh Battery | ~$130–$160 | **$399 AUD** | ~60% |

### Custom "Build-Your-Own" Studio (Phase 2 Margin Driver)

Inspired by Whoop and Apple Watch Studio:
- **Display**: 10.1" HD / 13.3" FHD / 15.6" FHD
- **Bezel**: Matte Black, Matte White, Walnut, Oak, Bamboo
- **Power**: Wall DC / 5000 mAh / 10000 mAh portable battery
- **Finish / Lens**: Optional matte anti-glare paper-feel screen protector
- **Price Range**: **$149 – $499 AUD** (65–70% margin on customized units)

---

## 3. Display Experience: Software E-Ink Simulation

Instead of expensive, low-refresh E-Ink panels that cannot play video, neoCanvas uses high-res IPS panels with custom software shader/ColorMatrix filters:
1. **Paper Mode**: Warm color temperature, softened contrast, glare reduction.
2. **Ink Print**: Floyd-Steinberg dithering for an authentic printed appearance.
3. **Grayscale Art**: Neutral high-contrast monochrome.
4. **Classic (Default)**: Full-color vibrant IPS presentation for photos and AI videos.

---

## 4. Revenue Streams & Monetization

| Stream | Model | Price |
|---|---|---|
| **Hardware** | Upfront device purchase | $149 – $499 AUD |
| **Companion App** | Free on iOS & Android | $0 |
| **Local Sync & Art Catalog** | Included free | $0 |
| **AI Credit Packs** | In-App Purchases (IAP) | 50 credits ($4.99) / 150 credits ($12.99) / 500 credits ($34.99) |
| **neoCanvas+ (Relay)** | Monthly / Annual Subscription | $5.99/mo or $49.99/yr |
| **neoCanvas Pro (Backup)** | Cloud backup + advanced features | $9.99/mo or $89.99/yr |

---

## 5. Technical Data Flows

### A. Local Photo/Video Sync (Free)
```
Phone App (Expo) ---[mDNS scan]---> Discovers Frame
Phone App ----------[Enter PIN]---> Frame Ktor Server validates & issues Token
Phone App ----------[POST /upload]-> Direct Wi-Fi transfer to Frame local storage
```

### B. AI Generation (Free with Credits)
```
Phone App ----------[POST /ai/generate]---> Azure Function (Serverless, $0 idle)
Azure Function -----[Submit job]----------> fal.ai (Flux / Kling)
fal.ai -------------[Return CDN URL]------> Azure Function -> Phone App
Phone App ----------[POST /download-url]--> Frame Ktor Server
Frame -------------[Direct Download]------> fal.ai CDN (over internet) -> Local Storage
```

### C. Curated Art Catalog
```
Phone App ----------[GET catalog.json]----> Cloudflare R2 CDN ($0 egress)
Phone App ----------[POST /download-url]--> Frame Ktor Server
Frame -------------[Direct Download]------> art.neocanvas.com CDN -> Local Storage
```

### D. Remote Sharing (Premium)
```
Phone App ----------[Upload Media]--------> Azure Container Apps Relay (Scale-to-Zero)
Frame -------------[Poll Sync]------------> Relay Server -> Frame Storage
```

---

## 6. Australia Launch Strategy

1. **Phase 1: Validation (Months 1–2)**
   - Initial pilot batch of 10–20 units.
   - Sales via **Etsy AU** (zero monthly fixed cost, built-in audience) & direct landing page.
   - 3–5 short video demos (Unboxing, 60s Pairing, Paper Mode vs Normal, AI Art to Wall).
   - Social distribution on TikTok, Instagram Reels, and YouTube Shorts.
2. **Phase 2: Expansion (Months 3–6)**
   - Launch Shopify store with the "Build-Your-Own" interactive customizer.
   - Launch neoCanvas+ subscription for remote sharing.
3. **Phase 3: Scale (Months 6–12)**
   - Amazon AU listing, retail partnerships, and corporate gifting.
