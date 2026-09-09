/**
 * Cloudflare R2 art catalog client â€” versioned catalog.json + thumbnail disk cache.
 * Set EXPO_PUBLIC_ART_CATALOG_URL (or app.json extra.artCatalogUrl) to the CDN base
 * (e.g. https://art.neocanvas.com). Catalog is fetched from `${base}/catalog.json`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { Artwork, CatalogFilters } from './artic';

const VERSION_KEY = 'neocanvas:art-catalog:version';
const CACHE_KEY = 'neocanvas:art-catalog:json';

export type CdnCatalogArtwork = {
  id: string;
  /** Basename shared across thumb/fullhd/hd folders (preferred). */
  file?: string;
  title: string;
  artist: string;
  year?: string;
  source?: string;
  sourceKey?: string;
  sourceId?: string;
  license?: string;
  category?: string[];
  orientation?: string;
  width?: number | null;
  height?: number | null;
  medium?: string;
  department?: string;
  place?: string;
  type?: string;
  credit?: string;
  sourceUrl?: string;
  /** Legacy absolute/relative paths (pre-`file` layout). */
  thumb?: string;
  full?: string;
  hd?: string;
};

export type CdnCatalog = {
  version: number;
  updatedAt: string;
  artworks: CdnCatalogArtwork[];
  collections: { id: string; name: string; count: number }[];
};

type Extra = { artCatalogUrl?: string; apiBaseUrl?: string };

function readExtra(): Extra {
  return (Constants.expoConfig?.extra as Extra | undefined) || {};
}

/** CDN origin without trailing slash. Empty â‡’ Discover falls back to Express AIC proxy. */
export function getArtCatalogBaseUrl(): string {
  const fromEnv =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_ART_CATALOG_URL : undefined;
  const raw = (fromEnv || readExtra().artCatalogUrl || '').trim();
  return raw.replace(/\/$/, '');
}

export function isCdnCatalogEnabled(): boolean {
  return Boolean(getArtCatalogBaseUrl());
}

export function resolveArtUrl(pathOrUrl: string, base = getArtCatalogBaseUrl()): string {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${path}`;
}

let memoryCatalog: CdnCatalog | null = null;

export function mapCdnArtwork(item: CdnCatalogArtwork, base = getArtCatalogBaseUrl()): Artwork {
  const file = (item.file || '').replace(/^\/+/, '');
  const thumb = file
    ? resolveArtUrl(`/thumb/${file}`, base)
    : resolveArtUrl(item.thumb || '', base);
  // One display master (fullhd). Frame scales down for 720p panels â€” no separate hd/ needed.
  const full = file
    ? resolveArtUrl(`/fullhd/${file}`, base)
    : resolveArtUrl(item.full || '', base);
  const sourceKey = item.sourceKey || '';
  const sourceId = item.sourceId || '';
  return {
    id: item.id,
    aicId: sourceKey === 'artic' || sourceKey === 'aic' ? Number(sourceId) || 0 : 0,
    source: sourceKey || item.source,
    sourceId,
    title: item.title,
    artist: item.artist || 'Unknown artist',
    imageUrl: thumb,
    imageUrlLarge: full,
    date: item.year || '',
    medium: item.medium || '',
    department: item.department || '',
    place: item.place || '',
    type: item.type || (item.category?.[0] ? titleCase(item.category[0]) : 'Artwork'),
    credit: item.credit || '',
    sourceUrl: item.sourceUrl || '',
    sourceName: item.source || 'Catalog',
    orientation: item.orientation || 'unknown',
    width: item.width ?? null,
    height: item.height ?? null,
    license: item.license || 'public-domain',
    thumbUrl: thumb,
    fullUrl: full,
    hdUrl: full,
    category: item.category || [],
  };
}

function titleCase(slug: string) {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

async function readCachedCatalog(): Promise<CdnCatalog | null> {
  if (memoryCatalog) return memoryCatalog;
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CdnCatalog;
    memoryCatalog = parsed;
    return parsed;
  } catch {
    return null;
  }
}

async function writeCachedCatalog(catalog: CdnCatalog) {
  memoryCatalog = catalog;
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(catalog));
  await AsyncStorage.setItem(VERSION_KEY, String(catalog.version));
}

/**
 * Fetch catalog.json. Reuses AsyncStorage cache when `version` is unchanged.
 * Always hits the network for a cheap version peek when online.
 */
export async function fetchCdnCatalog(opts?: { force?: boolean }): Promise<CdnCatalog> {
  const base = getArtCatalogBaseUrl();
  if (!base) throw new Error('ART_CATALOG_URL is not set');

  const cached = await readCachedCatalog();
  // Serve cache immediately so Discover paints on cellular; refresh in background.
  if (!opts?.force && cached) {
    void (async () => {
      try {
        const res = await fetch(`${base}/catalog.json`, { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const remote = (await res.json()) as CdnCatalog;
        if (remote.version !== cached.version) await writeCachedCatalog(remote);
      } catch {
        /* keep cache */
      }
    })();
    return cached;
  }

  const res = await fetch(`${base}/catalog.json`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Catalog CDN error ${res.status}`);
  const remote = (await res.json()) as CdnCatalog;
  await writeCachedCatalog(remote);
  return remote;
}

export async function searchCdnCatalog(opts?: {
  q?: string;
  page?: number;
  limit?: number;
  type?: string;
  types?: string[];
  orientation?: string;
  shuffle?: boolean;
}): Promise<{ items: Artwork[]; page: number; totalPages: number; total: number }> {
  const catalog = await fetchCdnCatalog();
  const base = getArtCatalogBaseUrl();
  let items = catalog.artworks.map((a) => mapCdnArtwork(a, base));

  const q = opts?.q?.trim().toLowerCase();
  if (q) {
    items = items.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.artist.toLowerCase().includes(q) ||
        a.medium.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q) ||
        (a.category || []).some((c) => c.toLowerCase().includes(q)),
    );
  }

  const typeList = (opts?.types?.length
    ? opts.types
    : opts?.type?.trim()
      ? [opts.type.trim()]
      : []
  ).filter((t) => t && t !== 'All');
  if (typeList.length) {
    const wanted = new Set(typeList.map((t) => t.toLowerCase()));
    items = items.filter((a) => {
      const type = (a.type || '').toLowerCase();
      if (wanted.has(type)) return true;
      return (a.category || []).some(
        (c) => wanted.has(c.toLowerCase()) || wanted.has(titleCase(c).toLowerCase()),
      );
    });
  }

  const orientation = opts?.orientation;
  if (orientation && orientation !== 'all') {
    items = items.filter((a) => (a.orientation || '').toLowerCase() === orientation.toLowerCase());
  }

  if (opts?.shuffle) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }

  const lim = Math.min(Math.max(Number(opts?.limit) || 24, 1), 100);
  const page = Math.max(Number(opts?.page) || 1, 1);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / lim));
  const slice = items.slice((page - 1) * lim, page * lim);

  return { items: slice, page, totalPages, total };
}

export async function getCdnArtwork(id: string): Promise<Artwork | null> {
  const catalog = await fetchCdnCatalog();
  const hit = catalog.artworks.find((a) => a.id === id || a.sourceId === id);
  if (!hit) return null;
  return mapCdnArtwork(hit);
}

export async function getCdnCatalogFilters(): Promise<CatalogFilters> {
  const catalog = await fetchCdnCatalog();
  const typeCounts = new Map<string, number>();
  for (const a of catalog.artworks) {
    const name = a.type || titleCase(a.category?.[0] || 'Artwork');
    typeCounts.set(name, (typeCounts.get(name) || 0) + 1);
  }
  const types = [...typeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 40)
    .map(([name, count]) => ({ name, count }));

  return {
    types,
    orientations: [
      { id: 'all', label: 'All' },
      { id: 'portrait', label: 'Portrait' },
      { id: 'landscape', label: 'Landscape' },
      { id: 'square', label: 'Square' },
    ],
    count: catalog.artworks.length,
  };
}

/** Cache a thumbnail to disk; returns a file:// URI when possible, else the remote URL. */
export async function getCachedThumbUri(artworkId: string, thumbUrl: string): Promise<string> {
  if (!thumbUrl) return thumbUrl;
  if (Platform.OS === 'web') return thumbUrl;
  try {
    const dir = new Directory(Paths.cache, 'art-thumbs');
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const safe = artworkId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const dest = new File(dir, `${safe}.jpg`);
    if (dest.exists) return dest.uri;
    const downloaded = await File.downloadFileAsync(thumbUrl, dest, { idempotent: true });
    return downloaded.uri;
  } catch {
    return thumbUrl;
  }
}

/** Prefer fullhd CDN JPEG for frame download (panel size is display-only; one master file). */
export function pickArtCdnDownloadUrl(
  art: Pick<Artwork, 'fullUrl' | 'hdUrl' | 'imageUrlLarge' | 'imageUrl'>,
  _panel: 'full' | 'hd' = 'full',
): string | null {
  if (art.fullUrl) return art.fullUrl;
  if (art.hdUrl) return art.hdUrl;
  if (art.imageUrlLarge && /^https?:\/\//i.test(art.imageUrlLarge) && !art.imageUrlLarge.includes('/api/art/')) {
    return art.imageUrlLarge;
  }
  return null;
}

/**
 * Direct Art Institute of Chicago IIIF URL (no Cloudflare needed).
 * Parses image id from Express proxy paths like /api/art/iiif/{imageId}/843%2C
 */
export function articIiifDownloadUrl(
  art: Pick<Artwork, 'imageUrlLarge' | 'imageUrl' | 'fullUrl' | 'hdUrl' | 'source' | 'sourceId'>,
  size: '843,' | '1686,' = '843,',
): string | null {
  const candidates = [art.fullUrl, art.hdUrl, art.imageUrlLarge, art.imageUrl].filter(Boolean) as string[];
  for (const u of candidates) {
    if (/artic\.edu\/iiif\//i.test(u)) {
      // Already a direct IIIF URL â€” normalize to default.jpg if needed
      if (/\/default\.(jpg|png)/i.test(u)) return u;
    }
    const proxy = u.match(/\/api\/art\/iiif\/([^/]+)\//i);
    if (proxy?.[1]) {
      return `https://www.artic.edu/iiif/2/${decodeURIComponent(proxy[1])}/full/${size}/0/default.jpg`;
    }
  }
  return null;
}

/**
 * Best URL for local frame POST /download-url without requiring R2:
 * CDN full/hd â†’ direct AIC IIIF â†’ null (caller may phone-proxy-upload).
 */
export function pickArtFrameDownloadUrl(
  art: Pick<Artwork, 'fullUrl' | 'hdUrl' | 'imageUrlLarge' | 'imageUrl' | 'source' | 'sourceId'>,
  panel: 'full' | 'hd' = 'full',
): string | null {
  return pickArtCdnDownloadUrl(art, panel) || articIiifDownloadUrl(art, panel === 'hd' ? '1686,' : '843,');
}

