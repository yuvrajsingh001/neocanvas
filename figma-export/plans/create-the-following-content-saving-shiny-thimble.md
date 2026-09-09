# Trove — Content-Saving Mobile App

## Context

The user wants a museum-quality, editorial **content-saving mobile app** built from three coordinated inputs: six Figma design imports (the visual truth for each screen), a flow diagram (navigation), and a prompt (content + behavior). Users browse three content types on a **Home** feed and save any item into personal **Collections**. The save-to-collections loop is the heart of the app. The app opens on the **Collections** tab.

The scaffold is a clean Figma Make project: Tailwind v4 + theme tokens, `motion`, `lucide-react`, `react-responsive-masonry`, React Router 7 all installed. **No `@figma`/`@make-kits`/`@screentime` design system exists**, so the six read-only imports under `src/imports/` are the design source of truth. We build new components around them (never edit `imports/`), wiring in live data and the save-loop state.

**Supabase classification: PureFrontend.** The only external API is the Art Institute of Chicago public API (CORS-enabled, no credentials), fetched client-side at runtime. Collections/saves are in-memory app state (matches the prototype intent — no cross-session persistence requested). No Supabase needed.

## Screen ↔ import mapping

| Screen | Import (design truth) |
|---|---|
| Home (mixed feed, "My Trove") | `src/imports/HomepageDefault` |
| Collections (start screen) | `src/imports/CollectionOverview` |
| Collection Detail | `src/imports/CollectionDetail` |
| Item Detail (dark) | `src/imports/UniversalDetail` |
| New Collection (name entry, with/without item) | `src/imports/NewCollection` |
| New Collection Made (fresh collection w/ 1 item + empty slot) | `src/imports/NewCollectionMade` |
| Search | **no import** — build to match editorial style + prompt spec |

Imports are static representations with hardcoded data/images. We **mirror their Tailwind classes/structure** for visual fidelity but render **dynamic data + state** in our own components. Reuse import `svg-*.ts` icon paths where convenient; use `lucide-react` (house, bookmark, search) for the bottom-nav per the prompt's icon mapping.

## Data model

A unified content item:
```ts
type ContentItem =
  | { id; kind: 'artwork'; title; artist; imageUrl; typeTitle; departmentTitle }
  | { id; kind: 'quote'; text; author }
  | { id; kind: 'publication'; title; coverUrl; pageCount? }
```
- **Artworks** — fetched at runtime from `https://api.artic.edu/api/v1/artworks?ids={csv}&fields=id,title,artist_title,image_id,artwork_type_title,department_title`. Image via IIIF `https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg`. Keep only items with `image_id` (no blank cards). Maintain a curated ID list (~50) spanning Paintings, Sculptures, Photographs, Drawings (e.g. 28560, 27992, 111628, 20684, 64818, 16568, 80607, …) — final list assembled in the data module.
- **Quotes** — hardcoded curated set `{ text, author }`, rendered with no surrounding quote marks, text-only typographic card.
- **Publications** — hardcoded curated set `{ title (".pdf"), coverUrl, pageCount }`, each cover unique (no reuse). Covers sourced via the Unsplash MCP tool (books/manuscripts/archives) or AIC images, imported as ES modules / `<ImageWithFallback>`.

**Collections** — 18 with distinct art-related names (Baroque Inspiration, Colors in History, Modern Art Collection, Contemporary Masterpieces, Visual Heritage, Cultural Treasures, Timeless Hues, …). Shape: `{ id, name, itemIds: string[], previewArtworkIds: string[] }`. Counts derived from `itemIds.length`. Four-image preview pulled from fetched artworks.

## App state (single source of truth in `App.tsx`, via a small context)

- `activeTab: 'home' | 'collections' | 'search'` — initial `'collections'`.
- `overlayStack: Overlay[]` where `Overlay = {type:'collectionDetail', collectionId} | {type:'itemDetail', itemId} | {type:'newCollection', attachItemId?}`. Push/pop for slide-in detail screens & bottom sheets; tab switches are allowed any time and clear/replace overlays appropriately.
- `collections`, `items`, `artworkStatus` (loading/error/ready).
- Mutations: `toggleItemInCollection(itemId, collectionId)` (drives white↔outlined pills + live counts), `createCollection(name, attachItemId?)`.

## Components to create (`src/app/components/`)

- `motion/tokens.ts` — the shared easing/spring/duration system (see Motion language); `motion/useReducedMotion` guard. Every animated component imports from here.
- `data/aic.ts` — curated artwork IDs, fetch hook `useArtworks()`, IIIF URL builder.
- `data/content.ts` — hardcoded quotes, publications, the 18 collection definitions, seed membership (Collection Detail wants ~2/3 artworks : 1/3 quotes+publications).
- `store.tsx` — context provider + hooks for the state above.
- `BottomNav.tsx` — floating blurred pill (Home/Collections/Search); active = black circle. Reused on every primary screen (matches imports' `Frame3/Frame7/Frame10`).
- `MasonryGrid.tsx` — two-column balanced masonry (width→column, height→content). Renders `ArtworkCard`, `QuoteCard`, `PublicationCard`. Hide scrollbars globally.
- `cards/ArtworkCard.tsx`, `cards/QuoteCard.tsx`, `cards/PublicationCard.tsx` — styled per import (12px/6px radii, serif titles via Platypi, mono metadata via IBM Plex Mono, warm/cool tag per type, dashed-border publication card).
- `screens/HomeScreen.tsx` — header "My Trove", filter buttons **All / Artworks / Quotes / Publications** (per the import; the "Artworks" tab carries the type dropdown affordance shown in the import), interleaved feed of all three types in roughly equal amounts. Selecting a content-type filter narrows the feed to that type.
- `screens/CollectionsScreen.tsx` — title "Collections", count, 18 collection cards each w/ name, item count, 4-image AIC preview; "+" creates a new (item-less) collection.
- `screens/CollectionDetailScreen.tsx` — collection name + count, type legend (Images/Quotes/Documents), "Add to collection" button, masonry of saved items.
- `screens/ItemDetailScreen.tsx` — dark overlay; type/title/artist above the image/quote/cover; below: member collections as solid white pills, 3–4 suggestions as pale outlined pills + "…" pill, "Create a new collection" link. Tap suggestion → white + count↑; tap white → outlined + count↓.
- `screens/NewCollectionScreen.tsx` — name field with greyed "Collection name" placeholder + blinking cursor (empty state → Save disabled; typed → Save dark/active). Two variants: with attached item (shows item preview + name/author) and without. On save with item → `NewCollectionMade` view; without → back to Collections.
- `screens/SearchScreen.tsx` — auto-focused top search bar (placeholder greys→black on type, blinking cursor), filter buttons (All saves / Artworks / Quotes / Publications), "Representations" label, results masonry updating with filters.

## Navigation & motion

- `App.tsx`: wrap in store provider; render active tab screen; render `overlayStack` on top with `motion` transitions — detail screens **push from right**, bottom sheets (New Collection) **slide up** with handle bar + 24px top radii. Each overlay header shows back arrow / cross with a "Close and go back" label (per prompt + imports).
- Bottom nav always switchable between Home / Collections / Search.

## Motion language (one cohesive system)

Goal: everything should feel like the same physical system — not a grab-bag. Define the system **once** and reference it everywhere. Built on `motion/react` (already installed). Respect `prefers-reduced-motion` (a `useReducedMotion()` guard that collapses transforms to simple opacity / instant).

### Shared tokens — `src/app/components/motion/tokens.ts`

A small module exporting the only easings/springs/durations the app may use:

```ts
// Durations (s)
export const DUR = { micro: 0.14, base: 0.32, expressive: 0.55 };
// Single signature ease for enter/exit "settle" (easeOutExpo-like)
export const EASE = [0.22, 1, 0.36, 1] as const;
// One spring family for physical elements (nav pill, shared element, pills)
export const SPRING        = { type: 'spring', stiffness: 420, damping: 38, mass: 1 };
export const SPRING_SOFT   = { type: 'spring', stiffness: 260, damping: 30, mass: 1 }; // sheets / big travel
// Pre-built transition objects + reusable variants (fade-up, sheet, push-right, stagger)
export const T = { micro:{duration:DUR.micro,ease:EASE}, base:{duration:DUR.base,ease:EASE}, expressive:{duration:DUR.expressive,ease:EASE} };
export const STAGGER = 0.04; // per-card delay cap (clamped so long lists don't lag)
```

Two motions only — a **settle ease** (`EASE`) for opacity/position fades and a **spring family** for anything that moves or morphs — so the whole app shares one "weight."

### Where it's applied (consistently)

- **Bottom-nav active indicator** — the black circle is a single element with `layoutId="navPill"`; switching tabs animates it sliding/morphing between Home/Collections/Search via `SPRING` (directly answers "the circle moves to highlight"). Each icon does a tiny `whileTap` scale (`0.9`, `T.micro`).
- **Shared-element artwork → Item Detail** — the tapped card's image and the dark Item Detail image share a `layoutId={`art-${id}`}`; with `AnimatePresence` the image **expands outward** from the card into the detail hero (`SPRING_SOFT`), and contracts back on close. Quote/publication cards share their card surface the same way so every content type uses the same expand gesture.
- **Overlay transitions** — `AnimatePresence` in `App.tsx`: detail screens **push in from right** (`x: '100%' → 0`, `T.expressive`), bottom sheets **slide up** (`y:'100%' → 0`, `SPRING_SOFT`) with a scrim that crossfades (`T.base`). Back/close reverses the same variant.
- **Tab switching** — content crossfades + 8px directional slide (`T.base`) so Home/Collections/Search feel related, not jump-cut.
- **Masonry entrance** — cards `fade-up` (opacity 0→1, `y:12→0`, `T.base`) with `STAGGER` delay clamped to the first ~12 items; re-layout on filter change uses `layout` so cards glide to new positions (`SPRING`).
- **Item Detail pills (the save loop)** — pills animate between the "member" (white) and "suggestions" (outlined) groups via `layout` + `layoutId` so a tapped pill **physically travels** between rows; fill color + scale pop on toggle (`SPRING`). The collection **count rolls/ticks** (animated number) on every add/remove (`T.base`) for satisfying feedback.
- **Filter buttons** (Home & Search) — active state marked by a shared `layoutId="filterInk"` underline/indicator that slides between buttons (`SPRING`); inactive↔active opacity crossfade (`T.micro`).
- **Collection cards** — `whileTap` scale `0.97` (`SPRING`); 4-image preview does a gentle staggered fade-up on first load.
- **New Collection** — Save button transitions disabled→active by animating fill + label color (`T.base`); blinking cursor is a looped opacity keyframe; on save the item preview settles in with `SPRING_SOFT`.
- **Search** — placeholder color greys→black via `T.base`; results grid uses the same `layout` re-flow as masonry when filters change; the "Representations" count ticks.
- **Save confirmation** — subtle: the "Added to (N) Collection" check (from the UniversalDetail import) draws in with a quick `T.micro` scale/opacity. (No confetti — keep it editorial.)

All transition values come from `tokens.ts`; **no inline magic numbers** in components, so the system stays cohesive and tunable in one place.

## Styling / fonts

- `src/styles/fonts.css` — add at top: Google Fonts `@import` for **Platypi** (300, 400), **IBM Plex Mono** (400), **Host Grotesk** (400).
- Neutral off-white background `#f4f4f4` (matches imports) / `#F5F4F0` family, dark text, minimal chrome. Cards 12px radius, sheets 24px top radius + handle bar.
- Global: hide scrollbars on scroll containers (`scrollbar-width:none` + `::-webkit-scrollbar{display:none}`), add as a utility in `globals.css`.
- Do **not** edit theme tokens beyond what's needed; do not touch `imports/`.

## Files modified/created

- Edit: `src/app/App.tsx`, `src/styles/fonts.css`, `src/styles/globals.css`.
- Create: everything under `src/app/components/` listed above.
- Read-only references: all six `src/imports/*` folders (classes, `svg-*.ts`, `figma:asset` images).

## Verification

1. App loads on the **Collections** tab showing 18 collections with 4-image AIC previews.
2. Bottom nav switches Home / Collections / Search at any time.
3. Home shows an interleaved 3-type masonry; category buttons filter artworks live; no blank artwork cards.
4. Open an item → dark Item Detail; tapping a suggested (outlined) pill turns it white and bumps the collection count; tapping a white pill reverses it.
5. "Create a new collection" → New Collection sheet; empty = Save disabled, typing enables Save; saving with an attached item lands on New Collection Made (1 item + empty slot).
6. Search auto-focuses, filters update the "Representations" grid.
7. Scrollbars hidden on every screen; artwork images load via IIIF.
8. Motion: nav circle slides between tabs (shared `layoutId`); tapping an artwork expands its image into the dark detail and contracts back on close; pills physically travel between member/suggestion rows with count tick; masonry cards stagger-in and re-flow on filter change; sheets slide up / details push from right. All driven by `motion/tokens.ts` and disabled gracefully under reduced-motion.
9. Use the `run` skill / preview surface (not localhost) to confirm visually against the six imports.

## Resolved decisions

- **Home filter buttons** → follow the import: **All / Artworks / Quotes / Publications** (content-type filters), not the prompt's artwork-type categories. Search keeps its own filters (All saves / Artworks / Quotes / Publications).
