import { db } from '../db.js';

const AIC = 'https://api.artic.edu/api/v1';
const FIELDS = [
  'id',
  'title',
  'artist_display',
  'image_id',
  'date_display',
  'medium_display',
  'department_title',
  'place_of_origin',
  'artwork_type_title',
  'is_public_domain',
  'credit_line',
  'thumbnail',
].join(',');

const UA = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Referer: 'https://www.artic.edu/',
  Accept: 'application/json',
};

function orientationFrom(w, h) {
  if (!w || !h) return 'unknown';
  if (w === h) return 'square';
  return w > h ? 'landscape' : 'portrait';
}

let upsertStmt = null;

function getUpsert() {
  if (!upsertStmt) {
    upsertStmt = db.prepare(`
      INSERT INTO artworks (
        id, source, source_id, title, artist, type, department, place, date_display,
        medium, credit, source_url, image_id, width, height, orientation, license, synced_at
      ) VALUES (
        @id, @source, @source_id, @title, @artist, @type, @department, @place, @date_display,
        @medium, @credit, @source_url, @image_id, @width, @height, @orientation, @license, @synced_at
      )
      ON CONFLICT(id) DO UPDATE SET
        title=excluded.title,
        artist=excluded.artist,
        type=excluded.type,
        department=excluded.department,
        place=excluded.place,
        date_display=excluded.date_display,
        medium=excluded.medium,
        credit=excluded.credit,
        source_url=excluded.source_url,
        image_id=excluded.image_id,
        width=excluded.width,
        height=excluded.height,
        orientation=excluded.orientation,
        license=excluded.license,
        synced_at=excluded.synced_at
    `);
  }
  return upsertStmt;
}

function mapAicHit(hit) {
  if (!hit?.image_id || hit.is_public_domain === false) return null;
  const width = hit.thumbnail?.width ? Number(hit.thumbnail.width) : null;
  const height = hit.thumbnail?.height ? Number(hit.thumbnail.height) : null;
  const sourceId = String(hit.id);
  return {
    id: `aic:${sourceId}`,
    source: 'aic',
    source_id: sourceId,
    title: (hit.title || 'Untitled').trim(),
    artist: (hit.artist_display || 'Unknown artist').replace(/\n/g, ' · ').trim(),
    type: hit.artwork_type_title || 'Artwork',
    department: hit.department_title || '',
    place: hit.place_of_origin || '',
    date_display: hit.date_display || '',
    medium: hit.medium_display || '',
    credit: hit.credit_line || '',
    source_url: `https://www.artic.edu/artworks/${hit.id}`,
    image_id: hit.image_id,
    width,
    height,
    orientation: orientationFrom(width, height),
    license: 'CC0',
    synced_at: Date.now(),
  };
}

async function fetchAicPage({ page, limit, q }) {
  const params = new URLSearchParams({
    fields: FIELDS,
    limit: String(limit),
    page: String(page),
    'query[term][is_public_domain]': 'true',
  });
  if (q) params.set('q', q);
  const res = await fetch(`${AIC}/artworks/search?${params}`, { headers: UA });
  if (!res.ok) throw new Error(`AIC search ${res.status}`);
  return res.json();
}

/**
 * Ingest public-domain AIC artworks into local catalog.
 */
export async function syncAicCatalog({
  maxPages = 8,
  pageSize = 50,
  queries = ['painting', 'portrait', 'landscape'],
} = {}) {
  let upserted = 0;
  let pages = 0;
  const upsert = getUpsert();
  const tx = db.transaction((rows) => {
    for (const row of rows) upsert.run(row);
  });

  for (const q of queries) {
    for (let page = 1; page <= maxPages; page++) {
      const json = await fetchAicPage({ page, limit: pageSize, q });
      const rows = (json.data || []).map(mapAicHit).filter(Boolean);
      if (!rows.length) break;
      tx(rows);
      upserted += rows.length;
      pages += 1;
      const totalPages = json.pagination?.total_pages || page;
      if (page >= totalPages) break;
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  return { upserted, pages, count: catalogCount() };
}

export function catalogCount() {
  return db.prepare('SELECT COUNT(*) AS n FROM artworks').get().n;
}

export function ensureCatalogSeeded() {
  const n = catalogCount();
  if (n > 0) return Promise.resolve({ skipped: true, count: n });
  console.log('[art] catalog empty — syncing AIC…');
  return syncAicCatalog().then((r) => {
    console.log(`[art] synced ${r.upserted} rows (${r.count} total)`);
    return r;
  });
}

export function queryCatalog({
  q = '',
  type = '',
  orientation = '',
  source = '',
  page = 1,
  limit = 24,
  shuffle = false,
} = {}) {
  const where = [];
  const params = {};

  if (q.trim()) {
    where.push('(title LIKE @q OR artist LIKE @q OR medium LIKE @q OR type LIKE @q)');
    params.q = `%${q.trim()}%`;
  }
  if (type.trim()) {
    where.push('LOWER(type) = LOWER(@type)');
    params.type = type.trim();
  }
  if (orientation.trim() && orientation !== 'all') {
    where.push('orientation = @orientation');
    params.orientation = orientation.trim().toLowerCase();
  }
  if (source.trim()) {
    where.push('source = @source');
    params.source = source.trim();
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS n FROM artworks ${whereSql}`).get(params).n;
  const lim = Math.min(Math.max(Number(limit) || 24, 1), 60);
  const pg = Math.max(Number(page) || 1, 1);
  const offset = (pg - 1) * lim;

  let rows;
  if (shuffle) {
    rows = db
      .prepare(`SELECT * FROM artworks ${whereSql} ORDER BY RANDOM() LIMIT @lim`)
      .all({ ...params, lim });
  } else {
    rows = db
      .prepare(
        `SELECT * FROM artworks ${whereSql} ORDER BY synced_at DESC, title ASC LIMIT @lim OFFSET @offset`,
      )
      .all({ ...params, lim, offset });
  }

  return {
    items: rows,
    page: pg,
    limit: lim,
    total,
    totalPages: Math.max(1, Math.ceil(total / lim)),
  };
}

export function getCatalogArtwork(id) {
  return db.prepare('SELECT * FROM artworks WHERE id = ? OR source_id = ?').get(id, id);
}

export function listTypes() {
  return db
    .prepare(
      `SELECT type AS name, COUNT(*) AS count FROM artworks WHERE type IS NOT NULL AND type != '' GROUP BY type ORDER BY count DESC LIMIT 40`,
    )
    .all();
}
