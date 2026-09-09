#!/usr/bin/env node
/**
 * neoCanvas art curation — fetch public-domain works, resize, publish to R2.
 *
 * Bucket layout (metadata once; pixels by size folder):
 *   catalog.json          ← all artwork info (each entry has `file` basename only)
 *   thumb/<file>.jpg
 *   fullhd/<file>.jpg
 *   hd/<file>.jpg
 *
 * Usage:
 *   node scripts/curate.js --wipe
 *   node scripts/curate.js --source artic --category impressionism --count 50
 *   node scripts/curate.js --publish
 *
 * Env: see scripts/.env.example (R2_*). Staging lives in scripts/art-data/.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: join(__dirname, '.env'), override: true });

const DATA_DIR = join(__dirname, 'art-data');
const STAGING_PATH = join(DATA_DIR, 'staging.json');
const CATALOG_PATH = join(DATA_DIR, 'catalog.json');

/** Size folders at bucket root — thumb for Discover; one display JPEG (fullhd) for the frame. */
const SIZES = {
  thumb: 300,
  fullhd: 1920,
};
const SIZE_KEYS = Object.keys(SIZES);

const UA = {
  'User-Agent': 'neoCanvas-curate/0.1 (+https://neocanvas.com; public-domain curation)',
  Accept: 'application/json',
};

const AIC = 'https://api.artic.edu/api/v1';
const AIC_IIIF = 'https://www.artic.edu/iiif/2';
const MET_SEARCH = 'https://collectionapi.metmuseum.org/public/collection/v1/search';
const MET_OBJECT = 'https://collectionapi.metmuseum.org/public/collection/v1/objects';

function parseArgs(argv) {
  const out = {
    source: null,
    category: null,
    count: 25,
    publish: false,
    wipe: false,
    resetLocal: false,
    pruneHd: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') out.help = true;
    else if (a === '--publish') out.publish = true;
    else if (a === '--wipe') out.wipe = true;
    else if (a === '--reset-local') out.resetLocal = true;
    else if (a === '--prune-hd') out.pruneHd = true;
    else if (a === '--source') out.source = String(argv[++i] || '').toLowerCase();
    else if (a === '--category') out.category = String(argv[++i] || '');
    else if (a === '--count') out.count = Math.max(1, Number(argv[++i]) || 25);
  }
  return out;
}

function ensureDirs() {
  for (const sub of SIZE_KEYS) {
    mkdirSync(join(DATA_DIR, sub), { recursive: true });
  }
}

function resetLocalData() {
  if (existsSync(DATA_DIR)) {
    rmSync(DATA_DIR, { recursive: true, force: true });
    console.log('Cleared local art-data/');
  }
  ensureDirs();
}

function loadStaging() {
  if (!existsSync(STAGING_PATH)) return { artworks: [] };
  try {
    return JSON.parse(readFileSync(STAGING_PATH, 'utf8'));
  } catch {
    return { artworks: [] };
  }
}

function saveStaging(staging) {
  ensureDirs();
  writeFileSync(STAGING_PATH, JSON.stringify(staging, null, 2));
}

function loadPublishedCatalog() {
  if (!existsSync(CATALOG_PATH)) {
    return { version: 0, updatedAt: null, artworks: [], collections: [] };
  }
  try {
    return JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));
  } catch {
    return { version: 0, updatedAt: null, artworks: [], collections: [] };
  }
}

function slugify(parts) {
  const raw = parts
    .filter(Boolean)
    .join('-')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return raw || `work-${createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 10)}`;
}

function orientationFrom(w, h) {
  if (!w || !h) return 'unknown';
  if (w === h) return 'square';
  return w > h ? 'landscape' : 'portrait';
}

function categoryList(category) {
  const c = (category || 'general').trim().toLowerCase().replace(/\s+/g, '-');
  return c ? [c] : ['general'];
}

async function fetchBuffer(url, headers = {}) {
  const res = await fetch(url, { headers: { ...UA, ...headers } });
  if (!res.ok) throw new Error(`GET ${url} → ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function resizeVariants(sourceBuf, fileBase) {
  const meta = await sharp(sourceBuf).metadata();
  const width = meta.width || null;
  const height = meta.height || null;
  const file = `${fileBase}.jpg`;

  for (const [name, maxEdge] of Object.entries(SIZES)) {
    const outPath = join(DATA_DIR, name, file);
    await sharp(sourceBuf)
      .rotate()
      .resize({
        width: maxEdge,
        height: maxEdge,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85, mozjpeg: true })
      .toFile(outPath);
  }

  return { width, height, file };
}

async function fetchArtic({ category, count }) {
  const fields = [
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

  const collected = [];
  let page = 1;
  while (collected.length < count && page <= 40) {
    const params = new URLSearchParams({
      fields,
      limit: '50',
      page: String(page),
      'query[term][is_public_domain]': 'true',
      q: category || 'painting',
    });
    const res = await fetch(`${AIC}/artworks/search?${params}`, {
      headers: { ...UA, Referer: 'https://www.artic.edu/' },
    });
    if (!res.ok) throw new Error(`Artic search ${res.status}`);
    const json = await res.json();
    const hits = json.data || [];
    if (!hits.length) break;

    for (const hit of hits) {
      if (collected.length >= count) break;
      if (!hit?.image_id || hit.is_public_domain === false) continue;
      collected.push({
        source: 'artic',
        sourceId: String(hit.id),
        title: (hit.title || 'Untitled').trim(),
        artist: (hit.artist_display || 'Unknown artist').replace(/\n/g, ' · ').trim(),
        year: (hit.date_display || '').trim(),
        sourceName: 'Art Institute of Chicago',
        license: 'public-domain',
        medium: hit.medium_display || '',
        department: hit.department_title || '',
        place: hit.place_of_origin || '',
        type: hit.artwork_type_title || 'Artwork',
        credit: hit.credit_line || '',
        sourceUrl: `https://www.artic.edu/artworks/${hit.id}`,
        imageUrl: `${AIC_IIIF}/${hit.image_id}/full/!3000,3000/0/default.jpg`,
        imageHeaders: { Referer: 'https://www.artic.edu/' },
      });
    }
    const totalPages = json.pagination?.total_pages || page;
    if (page >= totalPages) break;
    page += 1;
    await sleep(120);
  }
  return collected;
}

async function fetchMet({ category, count }) {
  const params = new URLSearchParams({
    q: category || 'painting',
    isPublicDomain: 'true',
    hasImages: 'true',
  });
  const res = await fetch(`${MET_SEARCH}?${params}`, { headers: UA });
  if (!res.ok) throw new Error(`Met search ${res.status}`);
  const json = await res.json();
  const ids = (json.objectIDs || []).slice(0, Math.max(count * 5, count));
  const collected = [];

  for (const id of ids) {
    if (collected.length >= count) break;
    try {
      const objRes = await fetch(`${MET_OBJECT}/${id}`, { headers: UA });
      if (!objRes.ok) continue;
      const obj = await objRes.json();
      if (!obj.isPublicDomain || !obj.primaryImage) continue;
      collected.push({
        source: 'met',
        sourceId: String(obj.objectID),
        title: (obj.title || 'Untitled').trim(),
        artist: (obj.artistDisplayName || obj.culture || 'Unknown artist').trim(),
        year: (obj.objectDate || '').trim(),
        sourceName: 'The Metropolitan Museum of Art',
        license: 'public-domain',
        medium: obj.medium || '',
        department: obj.department || '',
        place: obj.country || obj.culture || '',
        type: obj.objectName || 'Artwork',
        credit: obj.creditLine || '',
        sourceUrl: obj.objectURL || `https://www.metmuseum.org/art/collection/search/${obj.objectID}`,
        imageUrl: obj.primaryImage,
        imageHeaders: {},
      });
      await sleep(80);
    } catch (e) {
      console.warn(`[met] skip ${id}: ${e.message}`);
    }
  }
  return collected;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function stageWorks(candidates, category) {
  ensureDirs();
  const staging = loadStaging();
  const byId = new Map(staging.artworks.map((a) => [a.id, a]));
  const cats = categoryList(category);
  let added = 0;
  let skipped = 0;

  for (const c of candidates) {
    const id = slugify([c.title, c.year, c.source, c.sourceId]);
    if (byId.has(id)) {
      skipped += 1;
      continue;
    }
    process.stdout.write(`[${c.source}] ${c.title} … `);
    try {
      const buf = await fetchBuffer(c.imageUrl, c.imageHeaders);
      const { width, height, file } = await resizeVariants(buf, id);
      const artwork = {
        id,
        file,
        title: c.title,
        artist: c.artist,
        year: c.year || '',
        source: c.sourceName,
        sourceKey: c.source,
        sourceId: c.sourceId,
        license: c.license,
        category: cats,
        orientation: orientationFrom(width, height),
        width,
        height,
        medium: c.medium,
        department: c.department,
        place: c.place,
        type: c.type,
        credit: c.credit,
        sourceUrl: c.sourceUrl,
        stagedAt: new Date().toISOString(),
      };
      byId.set(id, artwork);
      added += 1;
      console.log('ok');
    } catch (e) {
      console.log(`fail (${e.message})`);
    }
  }

  staging.artworks = [...byId.values()];
  saveStaging(staging);
  return { added, skipped, total: staging.artworks.length };
}

function buildCatalogFromStaging(staging, previous) {
  // One metadata record per work — size folders share the same `file` basename.
  const published = staging.artworks.map((a) => ({
    id: a.id,
    file: a.file || `${a.id}.jpg`,
    title: a.title,
    artist: a.artist,
    year: a.year || '',
    source: a.source,
    sourceKey: a.sourceKey,
    sourceId: a.sourceId,
    license: a.license || 'public-domain',
    category: a.category || [],
    orientation: a.orientation || 'unknown',
    width: a.width ?? null,
    height: a.height ?? null,
    medium: a.medium || '',
    department: a.department || '',
    place: a.place || '',
    type: a.type || 'Artwork',
    credit: a.credit || '',
    sourceUrl: a.sourceUrl || '',
  }));

  const counts = new Map();
  for (const a of published) {
    for (const cat of a.category || []) {
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
  }
  const collections = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({
      id,
      name: id
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      count,
    }));

  return {
    version: (previous.version || 0) + 1,
    updatedAt: new Date().toISOString(),
    layout: { sizes: SIZE_KEYS, fileField: 'file' },
    artworks: published,
    collections,
  };
}

function r2ClientConfig() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET || 'neocanvas-art';
  const publicBase = (process.env.R2_PUBLIC_BASE_URL || '').replace(/\/$/, '');
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    publicBase: publicBase || `https://${bucket}.${accountId}.r2.cloudflarestorage.com`,
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  };
}

async function getS3() {
  const cfg = r2ClientConfig();
  if (!cfg) {
    throw new Error(
      'Missing R2 credentials. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in scripts/.env',
    );
  }
  const { S3Client } = await import('@aws-sdk/client-s3');
  const client = new S3Client({
    region: 'auto',
    endpoint: cfg.endpoint,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
  return { client, cfg };
}

async function wipeR2() {
  const { client, cfg } = await getS3();
  const { ListObjectsV2Command, DeleteObjectsCommand } = await import('@aws-sdk/client-s3');
  let token;
  let deleted = 0;
  do {
    const listed = await client.send(
      new ListObjectsV2Command({
        Bucket: cfg.bucket,
        ContinuationToken: token,
        MaxKeys: 1000,
      }),
    );
    const keys = (listed.Contents || []).map((o) => ({ Key: o.Key })).filter((k) => k.Key);
    if (keys.length) {
      await client.send(
        new DeleteObjectsCommand({
          Bucket: cfg.bucket,
          Delete: { Objects: keys, Quiet: true },
        }),
      );
      deleted += keys.length;
      console.log(`  deleted ${keys.length} objects (total ${deleted})`);
    }
    token = listed.IsTruncated ? listed.NextContinuationToken : undefined;
  } while (token);
  console.log(`Wiped R2 bucket ${cfg.bucket} (${deleted} objects)`);
}

/** Remove legacy hd/ JPEGs and refresh catalog.json layout (keep thumb + fullhd). */
async function pruneHdFromR2() {
  const { client, cfg } = await getS3();
  const { ListObjectsV2Command, DeleteObjectsCommand, GetObjectCommand, PutObjectCommand } =
    await import('@aws-sdk/client-s3');

  let token;
  let deleted = 0;
  do {
    const listed = await client.send(
      new ListObjectsV2Command({
        Bucket: cfg.bucket,
        Prefix: 'hd/',
        ContinuationToken: token,
        MaxKeys: 1000,
      }),
    );
    const keys = (listed.Contents || []).map((o) => ({ Key: o.Key })).filter((k) => k.Key);
    if (keys.length) {
      await client.send(
        new DeleteObjectsCommand({
          Bucket: cfg.bucket,
          Delete: { Objects: keys, Quiet: true },
        }),
      );
      deleted += keys.length;
      console.log(`  deleted ${keys.length} hd/ objects (total ${deleted})`);
    }
    token = listed.IsTruncated ? listed.NextContinuationToken : undefined;
  } while (token);

  const got = await client.send(
    new GetObjectCommand({ Bucket: cfg.bucket, Key: 'catalog.json' }),
  );
  const body = await got.Body.transformToString();
  const catalog = JSON.parse(body);
  catalog.version = (catalog.version || 0) + 1;
  catalog.updatedAt = new Date().toISOString();
  catalog.layout = { sizes: SIZE_KEYS, fileField: 'file' };
  const catalogBody = Buffer.from(JSON.stringify(catalog, null, 2), 'utf8');
  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: 'catalog.json',
      Body: catalogBody,
      ContentType: 'application/json',
      CacheControl: 'public, max-age=60',
    }),
  );
  writeFileSync(CATALOG_PATH, catalogBody);
  console.log(`Pruned hd/ (${deleted} objects). catalog.json → v${catalog.version}`);
}

async function uploadToR2(catalog) {
  const { client, cfg } = await getS3();
  const { PutObjectCommand } = await import('@aws-sdk/client-s3');

  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  const put = async (key, body, contentType) => {
    let lastErr;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        await client.send(
          new PutObjectCommand({
            Bucket: cfg.bucket,
            Key: key,
            Body: body,
            ContentType: contentType,
            CacheControl:
              key === 'catalog.json'
                ? 'public, max-age=60'
                : 'public, max-age=31536000, immutable',
          }),
        );
        console.log(`  uploaded ${key}`);
        return;
      } catch (err) {
        lastErr = err;
        if (attempt === 4) break;
        console.warn(`  retry ${attempt}/3 ${key}: ${err.message || err}`);
        await sleepMs(500 * attempt * attempt);
      }
    }
    throw lastErr;
  };

  for (const art of catalog.artworks) {
    const file = art.file;
    for (const kind of SIZE_KEYS) {
      const local = join(DATA_DIR, kind, file);
      if (!existsSync(local)) throw new Error(`Missing local file ${local}`);
      await put(`${kind}/${file}`, readFileSync(local), 'image/jpeg');
    }
  }

  // Single metadata file — no per-folder manifests, no catalog-vN duplicates.
  const catalogBody = Buffer.from(JSON.stringify(catalog, null, 2), 'utf8');
  await put('catalog.json', catalogBody, 'application/json');

  return cfg.publicBase;
}

function printHelp() {
  console.log(`neoCanvas art curate

Wipe R2 bucket:
  node scripts/curate.js --wipe

Delete legacy hd/ folder only (keep thumb + fullhd):
  node scripts/curate.js --prune-hd

Clear local staging + images:
  node scripts/curate.js --reset-local

Fetch & stage (writes scripts/art-data/{thumb,fullhd}/ + staging.json):
  node scripts/curate.js --source artic --category impressionism --count 50
  node scripts/curate.js --source met --category painting --count 30

Publish: catalog.json + size folders only:
  node scripts/curate.js --publish

Env: copy scripts/.env.example → scripts/.env
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (
    args.help ||
    (!args.source && !args.publish && !args.wipe && !args.resetLocal && !args.pruneHd)
  ) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  if (args.resetLocal) {
    resetLocalData();
  }

  if (args.wipe) {
    await wipeR2();
  }

  if (args.pruneHd) {
    await pruneHdFromR2();
  }

  if (args.source) {
    if (!['artic', 'met', 'aic'].includes(args.source)) {
      console.error('--source must be artic|met');
      process.exit(1);
    }
    const source = args.source === 'aic' ? 'artic' : args.source;
    console.log(
      `Fetching ${args.count} public-domain works from ${source}` +
        (args.category ? ` (category=${args.category})` : '') +
        '…',
    );
    const candidates =
      source === 'met'
        ? await fetchMet({ category: args.category, count: args.count })
        : await fetchArtic({ category: args.category, count: args.count });
    console.log(`Candidates: ${candidates.length}`);
    const result = await stageWorks(candidates, args.category);
    console.log(`Staged +${result.added} (skipped ${result.skipped}); total staging=${result.total}`);
  }

  if (args.publish) {
    const staging = loadStaging();
    if (!staging.artworks?.length) {
      console.error('Nothing staged. Run with --source first.');
      process.exit(1);
    }
    const previous = loadPublishedCatalog();
    const catalog = buildCatalogFromStaging(staging, previous);
    ensureDirs();
    writeFileSync(CATALOG_PATH, JSON.stringify(catalog, null, 2));
    console.log(`Wrote local catalog.json v${catalog.version} (${catalog.artworks.length} works)`);

    try {
      const base = await uploadToR2(catalog);
      console.log(`Published → ${base}/catalog.json`);
    } catch (e) {
      console.error(`R2 upload failed: ${e.message}`);
      console.error('Local catalog.json is ready; fix credentials and re-run --publish.');
      process.exit(1);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
