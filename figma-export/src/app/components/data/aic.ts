/**
 * Art Institute of Chicago data layer.
 * - One batched fetch (?ids=...), low concurrency, cached in sessionStorage.
 * - Requests `thumbnail` so every card knows its aspect ratio up front
 *   (stable, top-down masonry; no layout shift; no per-image data calls).
 */

export type Artwork = {
  id: string;
  kind: "artwork";
  title: string;
  artist: string;
  imageUrl: string;
  typeTitle: string; // artwork_type_title
  departmentTitle: string;
  width: number;
  height: number; // pixel dims of the source -> aspect ratio
};

const API = "https://api.artic.edu/api/v1/artworks";
const FIELDS =
  "id,title,artist_title,image_id,artwork_type_title,department_title,thumbnail";
const CACHE_KEY = "trove-aic-v1";

export function iiifUrl(imageId: string, width = 843) {
  return `https://www.artic.edu/iiif/2/${imageId}/full/${width},/0/default.jpg`;
}

/**
 * Curated artwork IDs (all have images on AIC), spanning Paintings,
 * Sculptures, Photographs, Drawings and several departments. Large enough
 * to fill 6 collections of 15-25 items plus the Home feed and previews.
 */
export const ARTWORK_IDS: string[] = [
  // Paintings
  "28560", "27992", "111628", "20684", "64818", "16568", "80607", "111436",
  "20567", "14598", "151358", "16488", "59787", "16767", "81512", "100829",
  "21023", "109275", "117266", "8624", "4788", "4884", "61603", "14655",
  "11723", "9512", "100472", "70202", "105203", "31694", "144272", "229351",
  "129884", "20810", "18757", "65818", "63554", "56905", "8961", "186047",
  // Sculptures / decorative
  "184372", "146701", "5357", "111060", "151424", "23972", "144985", "75644",
  "109819", "120154", "49702", "76571", "152223", "189595", "44742", "9211",
  // Photographs
  "118746", "143904", "190726", "144938", "180666", "65924", "188538", "157007",
  "133553", "147516", "50149", "104031", "126256", "232193", "191406", "53001",
  // Drawings / prints
  "160222", "186387", "20356", "23700", "118661", "44856", "186386", "11320",
  "151352", "90304", "100935", "16231", "151375", "131385", "157003", "10982",
];

type ApiItem = {
  id: number;
  title: string | null;
  artist_title: string | null;
  image_id: string | null;
  artwork_type_title: string | null;
  department_title: string | null;
  thumbnail: { width: number; height: number } | null;
};

function normalize(item: ApiItem): Artwork | null {
  if (!item.image_id) return null; // never blank cards
  const w = item.thumbnail?.width || 800;
  const h = item.thumbnail?.height || 1000;
  return {
    id: String(item.id),
    kind: "artwork",
    title: item.title || "Untitled",
    artist: item.artist_title || "Unknown artist",
    imageUrl: iiifUrl(item.image_id),
    typeTitle: item.artwork_type_title || "Artwork",
    departmentTitle: item.department_title || "",
    width: w,
    height: h,
  };
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function fetchWithRetry(url: string, attempts = 3): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        throw new Error(`status ${res.status}`);
      }
      return res;
    } catch (err) {
      lastErr = err;
      // backoff: 400ms, 1200ms ...
      await new Promise((r) => setTimeout(r, 400 * Math.pow(3, i)));
    }
  }
  throw lastErr;
}

function readCache(): Artwork[] | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Artwork[];
    return Array.isArray(parsed) && parsed.length ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(items: Artwork[]) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(items));
  } catch {
    /* ignore quota / private mode */
  }
}

/**
 * Fetch all curated artworks in a few batched calls (<=2 in flight),
 * dedupe, cache. Returns whatever resolved (resilient to partial failure).
 */
export async function fetchArtworks(): Promise<Artwork[]> {
  const cached = readCache();
  if (cached) return cached;

  const batches = chunk(ARTWORK_IDS, 40);
  const results: Artwork[] = [];

  // run with concurrency of 2
  let cursor = 0;
  async function worker() {
    while (cursor < batches.length) {
      const myBatch = batches[cursor++];
      const url = `${API}?ids=${myBatch.join(",")}&fields=${FIELDS}&limit=100`;
      try {
        const res = await fetchWithRetry(url);
        const json = (await res.json()) as { data: ApiItem[] };
        for (const it of json.data || []) {
          const n = normalize(it);
          if (n) results.push(n);
        }
      } catch {
        /* skip failed batch; UI falls back to placeholders */
      }
    }
  }
  await Promise.all([worker(), worker()]);

  // preserve curated order, dedupe
  const byId = new Map(results.map((a) => [a.id, a]));
  const ordered = ARTWORK_IDS.map((id) => byId.get(id)).filter(
    (a): a is Artwork => Boolean(a)
  );

  if (ordered.length) writeCache(ordered);
  return ordered;
}
