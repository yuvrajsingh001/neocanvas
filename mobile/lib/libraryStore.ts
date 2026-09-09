import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Artwork } from './artic';

const FAV_KEY = 'neocanvas_favorite_artworks';
const SAVED_KEY = 'neocanvas_saved_artworks';
const WIDGET_KEY = 'neocanvas_widget_config';
const SAVED_WIDGETS_KEY = 'neocanvas_saved_widgets';

export type WidgetFontId = 'display' | 'sans' | 'brand' | 'mono';

export type WidgetStyle = {
  headline: string;
  bgColor: string;
  font: WidgetFontId;
};

export type WidgetConfig = {
  tasks: { enabled: boolean; items: string[]; style: WidgetStyle };
  weather: {
    enabled: boolean;
    location: string;
    units: 'c' | 'f';
    condition: string;
    tempC: number;
    style: WidgetStyle;
  };
  quotes: {
    enabled: boolean;
    theme: string;
    refreshHours: number;
    body: string;
    attribution: string;
    style: WidgetStyle;
  };
};

export type SavedWidget = {
  id: string;
  kind: 'tasks' | 'weather' | 'quotes';
  title: string;
  savedAt: number;
  /** Full config snapshot so Library can render the preview. */
  config: WidgetConfig;
};

export const WIDGET_FONT_OPTIONS: { id: WidgetFontId; label: string; family: string }[] = [
  { id: 'display', label: 'Grotesk', family: 'SpaceGrotesk_500Medium' },
  { id: 'sans', label: 'Plex', family: 'IBMPlexSans_400Regular' },
  { id: 'brand', label: 'Borel', family: 'Borel_400Regular' },
  { id: 'mono', label: 'Mono', family: 'IBMPlexMono_400Regular' },
];

export const WIDGET_BG_PRESETS = [
  '#050506',
  '#121214',
  '#15202B',
  '#1B3A4B',
  '#0D3B2E',
  '#3DFFB5',
  '#00A88A',
  '#FF4D6D',
  '#F2F4F6',
  '#FFFFFF',
] as const;

export const defaultWidgets: WidgetConfig = {
  tasks: {
    enabled: false,
    items: ['Water plants', 'Call family', 'Walk at dusk'],
    style: { headline: 'Today', bgColor: '#121214', font: 'display' },
  },
  weather: {
    enabled: false,
    location: 'Sydney',
    units: 'c',
    condition: 'Partly clear',
    tempC: 22,
    style: { headline: 'Outside', bgColor: '#1B3A4B', font: 'sans' },
  },
  quotes: {
    enabled: false,
    theme: 'Calm',
    refreshHours: 6,
    body: 'Art is the only way to run away without leaving home.',
    attribution: 'Twyla Tharp',
    style: { headline: 'Quote', bgColor: '#0D3B2E', font: 'brand' },
  },
};

function mergeStyle(base: WidgetStyle, partial?: Partial<WidgetStyle>): WidgetStyle {
  return { ...base, ...(partial || {}) };
}

/** Backfill older saved configs missing style / copy fields. */
export function normalizeWidgetConfig(raw: Partial<WidgetConfig> | null | undefined): WidgetConfig {
  const r = raw || {};
  return {
    tasks: {
      enabled: r.tasks?.enabled ?? defaultWidgets.tasks.enabled,
      items: r.tasks?.items?.length ? r.tasks.items : defaultWidgets.tasks.items,
      style: mergeStyle(defaultWidgets.tasks.style, r.tasks?.style),
    },
    weather: {
      enabled: r.weather?.enabled ?? defaultWidgets.weather.enabled,
      location: r.weather?.location || defaultWidgets.weather.location,
      units: r.weather?.units || defaultWidgets.weather.units,
      condition: r.weather?.condition || defaultWidgets.weather.condition,
      tempC: typeof r.weather?.tempC === 'number' ? r.weather.tempC : defaultWidgets.weather.tempC,
      style: mergeStyle(defaultWidgets.weather.style, r.weather?.style),
    },
    quotes: {
      enabled: r.quotes?.enabled ?? defaultWidgets.quotes.enabled,
      theme: r.quotes?.theme || defaultWidgets.quotes.theme,
      refreshHours: r.quotes?.refreshHours || defaultWidgets.quotes.refreshHours,
      body: r.quotes?.body || defaultWidgets.quotes.body,
      attribution: r.quotes?.attribution || defaultWidgets.quotes.attribution,
      style: mergeStyle(defaultWidgets.quotes.style, r.quotes?.style),
    },
  };
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function upsert(list: Artwork[], items: Artwork[]): Artwork[] {
  const map = new Map(list.map((a) => [a.id, a]));
  for (const item of items) map.set(item.id, item);
  return [...map.values()];
}

export async function getFavorites(): Promise<Artwork[]> {
  const favs = await readJson<Artwork[]>(FAV_KEY, []);
  // One-time merge: older “Saved” artworks fold into Favourites.
  const saved = await readJson<Artwork[]>(SAVED_KEY, []);
  if (!saved.length) return favs;
  const next = upsert(favs, saved);
  await AsyncStorage.setItem(FAV_KEY, JSON.stringify(next));
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify([]));
  return next;
}

export async function toggleFavorite(art: Artwork): Promise<Artwork[]> {
  const list = await getFavorites();
  const exists = list.some((a) => a.id === art.id);
  const next = exists ? list.filter((a) => a.id !== art.id) : upsert(list, [art]);
  await AsyncStorage.setItem(FAV_KEY, JSON.stringify(next));
  return next;
}

/** Add many pieces to favourites (multi-select). */
export async function addFavorites(items: Artwork[]): Promise<Artwork[]> {
  const list = await getFavorites();
  const next = upsert(list, items);
  await AsyncStorage.setItem(FAV_KEY, JSON.stringify(next));
  return next;
}

export async function getSavedWidgets(): Promise<SavedWidget[]> {
  const list = await readJson<SavedWidget[]>(SAVED_WIDGETS_KEY, []);
  return list.sort((a, b) => b.savedAt - a.savedAt);
}

export async function isWidgetInLibrary(kind: SavedWidget['kind']): Promise<boolean> {
  const list = await getSavedWidgets();
  return list.some((w) => w.kind === kind);
}

/** Persist a styled widget into Library → Favourites. */
export async function saveWidgetToLibrary(
  kind: SavedWidget['kind'],
  title: string,
  config: WidgetConfig,
): Promise<SavedWidget[]> {
  const list = await getSavedWidgets();
  const entry: SavedWidget = {
    id: `widget:${kind}`,
    kind,
    title,
    savedAt: Date.now(),
    config: normalizeWidgetConfig(config),
  };
  const next = [entry, ...list.filter((w) => w.id !== entry.id)];
  await AsyncStorage.setItem(SAVED_WIDGETS_KEY, JSON.stringify(next));
  return next;
}

export async function removeWidgetFromLibrary(kind: SavedWidget['kind']): Promise<SavedWidget[]> {
  const list = await getSavedWidgets();
  const next = list.filter((w) => w.kind !== kind);
  await AsyncStorage.setItem(SAVED_WIDGETS_KEY, JSON.stringify(next));
  return next;
}

export async function getWidgetConfig(): Promise<WidgetConfig> {
  const raw = await readJson<Partial<WidgetConfig> | null>(WIDGET_KEY, null);
  return normalizeWidgetConfig(raw);
}

export async function setWidgetConfig(next: WidgetConfig): Promise<void> {
  await AsyncStorage.setItem(WIDGET_KEY, JSON.stringify(normalizeWidgetConfig(next)));
}

/** Pick readable ink for a solid widget background. */
export function widgetInkForBg(bg: string): string {
  const hex = bg.replace('#', '');
  if (hex.length < 6) return '#FAFAFA';
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.62 ? '#0E1419' : '#FAFAFA';
}

export function widgetFontFamily(font: WidgetFontId): string {
  return WIDGET_FONT_OPTIONS.find((f) => f.id === font)?.family || 'IBMPlexSans_400Regular';
}
