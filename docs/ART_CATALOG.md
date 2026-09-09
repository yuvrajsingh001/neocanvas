# Art catalog on Cloudflare R2

Curated public-domain gallery for Discover. Phone browses `catalog.json` + thumbnails from the CDN; frames pull `full` / `hd` JPEGs via `POST /download-url` (local Ktor).

## Public URL

| Env | Value |
|---|---|
| Production | `https://art.neocanvas.com` |
| Interim | Cloudflare R2 public `*.r2.dev` URL |

Mobile reads the base from `EXPO_PUBLIC_ART_CATALOG_URL` or `app.json` → `extra.artCatalogUrl`. Catalog document: `{base}/catalog.json`.

If unset, Discover keeps using the Express AIC proxy (`/api/art/catalog`).

## Curate script

```bash
cd scripts
cp .env.example .env   # fill R2_* for publish
npm install

# Stage works locally (scripts/art-data/)
node curate.js --source artic --category impressionism --count 50
node curate.js --source met --category photography --count 30

# Upload images + catalog.json to R2
node curate.js --publish
```

Flags: `--source artic|met`, `--category <slug>`, `--count <n>`, `--publish`.

## R2 credentials (`scripts/.env`)

| Variable | Purpose |
|---|---|
| `R2_ACCOUNT_ID` | Cloudflare account id |
| `R2_ACCESS_KEY_ID` | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_BUCKET` | Bucket name (default `neocanvas-art`) |
| `R2_PUBLIC_BASE_URL` | Public CDN origin (`https://art.neocanvas.com` or `https://pub-….r2.dev`) |

Create an R2 bucket, enable a public custom domain (or r2.dev), and create an API token with Object Read & Write on that bucket.

## catalog.json schema

```json
{
  "version": 3,
  "updatedAt": "2026-08-20T00:00:00Z",
  "artworks": [
    {
      "id": "monet-water-lilies-1906",
      "title": "Water Lilies",
      "artist": "Claude Monet",
      "year": "1906",
      "source": "Art Institute of Chicago",
      "sourceKey": "artic",
      "sourceId": "16568",
      "license": "public-domain",
      "category": ["impressionism"],
      "orientation": "landscape",
      "width": 1920,
      "height": 1200,
      "medium": "Oil on canvas",
      "department": "",
      "place": "",
      "type": "Painting",
      "credit": "",
      "sourceUrl": "https://www.artic.edu/artworks/16568",
      "thumb": "/images/thumb/monet-water-lilies-1906.jpg",
      "full": "/images/full/monet-water-lilies-1906.jpg",
      "hd": "/images/hd/monet-water-lilies-1906.jpg"
    }
  ],
  "collections": [
    { "id": "impressionism", "name": "Impressionism", "count": 50 }
  ]
}
```

Image sizes: **thumb** 300px, **full** 1920px, **hd** 2560px (longest edge, JPEG q85).

## Mobile

- `mobile/lib/artCatalog.ts` — version check, AsyncStorage catalog cache, thumb disk cache, CDN → `Artwork` mapping
- `mobile/lib/artic.ts` — uses CDN when base URL set; otherwise AIC proxy
- `mobile/lib/sendArt.ts` + `frameDownload.ts` — prefer CDN `full`/`hd` via frame `download-url` when a local frame target is provided
