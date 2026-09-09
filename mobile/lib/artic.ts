import { API_BASE, EXPRESS_IS_PRIVATE_LAN } from './api';
import {
  getCdnArtwork,
  getCdnCatalogFilters,
  isCdnCatalogEnabled,
  searchCdnCatalog,
} from './artCatalog';

/**
 * neoCanvas art catalog — CDN (R2) first for cellular; Express lab proxy only on LAN.
 */
export type Artwork = {
  id: string;
  aicId: number;
  source?: string;
  sourceId?: string;
  title: string;
  artist: string;
  imageUrl: string;
  imageUrlLarge: string;
  date: string;
  medium: string;
  department: string;
  place: string;
  type: string;
  credit: string;
  sourceUrl: string;
  sourceName: string;
  orientation?: string;
  width?: number | null;
  height?: number | null;
  license?: string;
  category?: string[];
};

export type CatalogFilters = {
  types: { name: string; count: number }[];
  orientations: { id: string; label: string }[];
  count: number;
};

async function fetchExpressJson<T>(path: string, timeoutMs = 2500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`Catalog error ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchPublicArt(opts?: {
  q?: string;
  page?: number;
  limit?: number;
  type?: string;
  types?: string[];
  orientation?: string;
  shuffle?: boolean;
}): Promise<{ items: Artwork[]; page: number; totalPages: number; total: number }> {
  if (isCdnCatalogEnabled()) {
    return searchCdnCatalog(opts);
  }

  if (EXPRESS_IS_PRIVATE_LAN) {
    return { items: [], page: 1, totalPages: 1, total: 0 };
  }

  const params = new URLSearchParams({
    page: String(opts?.page ?? 1),
    limit: String(opts?.limit ?? 24),
  });
  if (opts?.q?.trim()) params.set('q', opts.q.trim());
  const typeParam = opts?.type?.trim() || opts?.types?.[0]?.trim();
  if (typeParam) params.set('type', typeParam);
  if (opts?.orientation && opts.orientation !== 'all') params.set('orientation', opts.orientation);
  if (opts?.shuffle) params.set('shuffle', '1');

  const json = await fetchExpressJson<{
    items: Artwork[];
    page: number;
    totalPages: number;
    total: number;
  }>(`/api/art/catalog?${params}`);
  return {
    items: json.items || [],
    page: json.page || 1,
    totalPages: json.totalPages || 1,
    total: json.total || 0,
  };
}

export async function getArtwork(id: string | number): Promise<Artwork> {
  const key = String(id);
  if (isCdnCatalogEnabled()) {
    const fromCdn = await getCdnArtwork(key);
    if (fromCdn) return fromCdn;
  }

  if (EXPRESS_IS_PRIVATE_LAN) {
    throw new Error('Artwork not found in catalog');
  }

  const candidates = key.includes(':') ? [key] : [`aic:${key}`, key];
  for (const candidate of candidates) {
    try {
      const json = await fetchExpressJson<{ item: Artwork }>(
        `/api/art/catalog/${encodeURIComponent(candidate)}`,
      );
      if (json.item) return json.item;
    } catch {
      /* try next */
    }
  }
  throw new Error('Artwork not found in catalog');
}

export async function getCatalogFilters(): Promise<CatalogFilters> {
  if (isCdnCatalogEnabled()) {
    return getCdnCatalogFilters();
  }
  if (EXPRESS_IS_PRIVATE_LAN) {
    return {
      types: [],
      orientations: [
        { id: 'all', label: 'All' },
        { id: 'portrait', label: 'Portrait' },
        { id: 'landscape', label: 'Landscape' },
        { id: 'square', label: 'Square' },
      ],
      count: 0,
    };
  }
  return fetchExpressJson<CatalogFilters>('/api/art/catalog/filters');
}

export async function requestArtSync(): Promise<{ ok: boolean; count?: number }> {
  if (EXPRESS_IS_PRIVATE_LAN || isCdnCatalogEnabled()) {
    return { ok: true };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${API_BASE}/api/art/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxPages: 6 }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Sync error ${res.status}`);
    return res.json();
  } finally {
    clearTimeout(timer);
  }
}
