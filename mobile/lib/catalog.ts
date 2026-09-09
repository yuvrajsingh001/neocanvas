export type CatalogItem = {
  id: string;
  title: string;
  artist: string;
  tag: string;
  /** Soft paper swatch until CDN art ships */
  tone: string;
};

export type WidgetKind = 'tasks' | 'weather' | 'quotes';

export type WidgetDef = {
  id: WidgetKind;
  title: string;
  blurb: string;
  /** Default banner accent used before style loads */
  tone: string;
};

/** Curated public gallery — replace with API later. */
export const PUBLIC_DESIGNS: CatalogItem[] = [
  { id: 'pub_01', title: 'Morning Fog', artist: 'Studio North', tag: 'Landscape', tone: '#D8CFC2' },
  { id: 'pub_02', title: 'Still Life Study', artist: 'Atelier 8', tag: 'Classic', tone: '#C9B8A0' },
  { id: 'pub_03', title: 'Blue Corridor', artist: 'neo Gallery', tag: 'Abstract', tone: '#A8B4C4' },
  { id: 'pub_04', title: 'Garden Path', artist: 'Mira Cole', tag: 'Nature', tone: '#B7C4A8' },
  { id: 'pub_05', title: 'City Dusk', artist: 'Frame Archive', tag: 'Photo', tone: '#C4A890' },
  { id: 'pub_06', title: 'Ink Wash', artist: 'Lin Wei', tag: 'Minimal', tone: '#E5E1D8' },
  { id: 'pub_07', title: 'Coastal Light', artist: 'Harbor Works', tag: 'Landscape', tone: '#B8C9C8' },
  { id: 'pub_08', title: 'Quiet Portrait', artist: 'Atelier 8', tag: 'Portrait', tone: '#D4C4B4' },
];

export const WIDGETS: WidgetDef[] = [
  {
    id: 'tasks',
    title: 'Daily tasks',
    blurb: 'A quiet checklist for the wall — edit lines, colour, and type.',
    tone: '#121214',
  },
  {
    id: 'weather',
    title: 'Weather',
    blurb: 'Bold temperature, soft condition line — style it your way.',
    tone: '#1B3A4B',
  },
  {
    id: 'quotes',
    title: 'Quotes',
    blurb: 'One line of art for the room — change text, ink field, and font.',
    tone: '#0D3B2E',
  },
];
