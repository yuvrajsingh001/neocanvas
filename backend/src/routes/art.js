import { Router } from 'express';
import {
  catalogCount,
  ensureCatalogSeeded,
  getCatalogArtwork,
  listTypes,
  queryCatalog,
  syncAicCatalog,
} from '../art/catalog.js';
import { requireAuth } from '../middleware/auth.js';
import { requirePremium } from '../middleware/premium.js';
import { premiumArtCollectionsEnabled } from '../billing/entitlements.js';

export const artRouter = Router();

const IIIF = 'https://www.artic.edu/iiif/2';

function toClient(row, apiBase) {
  if (!row) return null;
  const imageId = row.image_id;
  return {
    id: row.id,
    aicId: Number(row.source_id) || 0,
    source: row.source,
    sourceId: row.source_id,
    title: row.title,
    artist: row.artist || 'Unknown artist',
    imageUrl: `${apiBase}/api/art/iiif/${imageId}/${encodeURIComponent('400,')}`,
    imageUrlLarge: `${apiBase}/api/art/iiif/${imageId}/${encodeURIComponent('843,')}`,
    date: row.date_display || '',
    medium: row.medium || '',
    department: row.department || '',
    place: row.place || '',
    type: row.type || 'Artwork',
    credit: row.credit || '',
    sourceUrl: row.source_url || '',
    sourceName:
      row.source === 'aic' ? 'Art Institute of Chicago' : row.source || 'Catalog',
    orientation: row.orientation || 'unknown',
    width: row.width,
    height: row.height,
    license: row.license || 'CC0',
  };
}

function apiBase(req) {
  const env = process.env.PUBLIC_BASE_URL;
  if (env) return env.replace(/\/$/, '');
  return `${req.protocol}://${req.get('host')}`;
}

/** Proxy AIC IIIF JPEGs (some webviews block artic.edu CDN). */
artRouter.get('/iiif/:imageId/:size', async (req, res) => {
  try {
    const { imageId, size } = req.params;
    if (!/^[a-z0-9-]+$/i.test(imageId)) return res.status(400).json({ error: 'Bad image id' });
    const sizeToken = decodeURIComponent(size || '400,');
    const upstream = `${IIIF}/${imageId}/full/${sizeToken}/0/default.jpg`;
    const r = await fetch(upstream, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://www.artic.edu/',
        Accept: 'image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8',
      },
    });
    if (!r.ok) return res.status(r.status).json({ error: `Upstream ${r.status}` });
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buf);
  } catch (e) {
    res.status(502).json({ error: e.message || 'Image proxy failed' });
  }
});

/** Local catalog search / filters / shuffle. */
artRouter.get('/catalog', (req, res) => {
  try {
    const result = queryCatalog({
      q: String(req.query.q || ''),
      type: String(req.query.type || ''),
      orientation: String(req.query.orientation || ''),
      source: String(req.query.source || ''),
      page: Number(req.query.page || 1),
      limit: Number(req.query.limit || 24),
      shuffle: String(req.query.shuffle || '') === '1' || String(req.query.shuffle || '') === 'true',
    });
    const base = apiBase(req);
    res.json({
      ...result,
      items: result.items.map((row) => toClient(row, base)),
      catalogCount: catalogCount(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Catalog query failed' });
  }
});

artRouter.get('/catalog/filters', (_req, res) => {
  try {
    res.json({
      types: listTypes(),
      orientations: [
        { id: 'all', label: 'All' },
        { id: 'portrait', label: 'Portrait' },
        { id: 'landscape', label: 'Landscape' },
        { id: 'square', label: 'Square' },
      ],
      count: catalogCount(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Filters failed' });
  }
});

/**
 * Premium art collections flag / stub list (R2 curated packs later).
 * Free public catalog stays at GET /catalog. Feature flag: PREMIUM_ART_COLLECTIONS=1.
 */
artRouter.get(
  '/premium-collections',
  requireAuth,
  requirePremium('premium_art'),
  (req, res) => {
    if (!premiumArtCollectionsEnabled()) {
      return res.status(404).json({
        error: 'Premium art collections not enabled',
        code: 'premium_art_disabled',
      });
    }
    res.json({
      stub: true,
      enabled: true,
      collections: [
        {
          id: 'masters_portrait',
          title: 'Masters — Portrait',
          description: 'Curated portrait pack (placeholder)',
          itemCount: 0,
          coverUrl: null,
        },
        {
          id: 'landscape_light',
          title: 'Landscape Light',
          description: 'Soft landscape pack (placeholder)',
          itemCount: 0,
          coverUrl: null,
        },
      ],
      note: 'Wire to R2 premium manifests when collections ship',
    });
  },
);

artRouter.get('/catalog/:id', (req, res) => {
  try {
    const row = getCatalogArtwork(req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json({ item: toClient(row, apiBase(req)) });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Lookup failed' });
  }
});

/** Trigger / refresh AIC ingest into local DB. */
artRouter.post('/sync', async (req, res) => {
  try {
    const maxPages = Number(req.body?.maxPages || 6);
    const result = await syncAicCatalog({ maxPages });
    res.json({ ok: true, ...result });
  } catch (e) {
    res.status(502).json({ error: e.message || 'Sync failed' });
  }
});

artRouter.get('/sync/status', (_req, res) => {
  res.json({ count: catalogCount() });
});

// Seed on first import of router module side — started from index.js instead.
export { ensureCatalogSeeded };
