import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { fetchArtworks, type Artwork } from "./data/aic";
import {
  QUOTES,
  PUBLICATION_SEEDS,
  COLLECTION_DEFS,
  buildPublications,
  type ContentItem,
  type Collection,
} from "./data/content";

export type Tab = "home" | "collections" | "search";

export type Overlay =
  | { type: "collectionDetail"; collectionId: string }
  | { type: "itemDetail"; itemId: string }
  | { type: "newCollection"; attachItemId?: string }
  | { type: "newCollectionMade"; collectionId: string };

export type Status = "loading" | "ready" | "error";

type StoreValue = {
  status: Status;
  items: Record<string, ContentItem>;
  feed: ContentItem[]; // interleaved, equal amounts of each type
  collections: Collection[];
  // navigation
  activeTab: Tab;
  overlayStack: Overlay[];
  setTab: (t: Tab) => void;
  pushOverlay: (o: Overlay) => void;
  popOverlay: () => void;
  closeOverlays: () => void;
  // selectors
  getItem: (id: string) => ContentItem | undefined;
  getCollection: (id: string) => Collection | undefined;
  itemsInCollection: (id: string) => ContentItem[];
  collectionsForItem: (itemId: string) => Collection[];
  // mutations
  toggleItemInCollection: (itemId: string, collectionId: string) => void;
  createCollection: (name: string, attachItemId?: string) => string;
};

const StoreContext = createContext<StoreValue | null>(null);

const RESERVED_COVERS = PUBLICATION_SEEDS.length;

/** Interleave the three content types as evenly as possible. */
function interleave(artworks: ContentItem[], quotes: ContentItem[], pubs: ContentItem[]) {
  const out: ContentItem[] = [];
  const max = Math.max(artworks.length, quotes.length, pubs.length);
  for (let i = 0; i < max; i++) {
    if (artworks[i]) out.push(artworks[i]);
    if (quotes[i]) out.push(quotes[i]);
    if (pubs[i]) out.push(pubs[i]);
  }
  return out;
}

/** Seed each of the 6 collections with 15-25 items (~2/3 artworks). */
function seedCollections(
  artworks: ContentItem[],
  quotes: ContentItem[],
  pubs: ContentItem[]
): Collection[] {
  let aCur = 0;
  let qCur = 0;
  let pCur = 0;
  const pick = <T,>(arr: T[], cur: number, n: number): [T[], number] => {
    const out: T[] = [];
    if (arr.length === 0) return [out, cur];
    for (let i = 0; i < n; i++) out.push(arr[(cur + i) % arr.length]);
    return [out, cur + n];
  };

  return COLLECTION_DEFS.map((def, idx) => {
    const total = 15 + ((idx * 3) % 11); // 15..25, varied
    const artCount = Math.round(total * (2 / 3));
    const restCount = total - artCount;
    const quoteCount = Math.ceil(restCount / 2);
    const pubCount = restCount - quoteCount;

    let arts: ContentItem[], qs: ContentItem[], ps: ContentItem[];
    [arts, aCur] = pick(artworks, aCur, artCount);
    [qs, qCur] = pick(quotes, qCur, quoteCount);
    [ps, pCur] = pick(pubs, pCur, pubCount);

    const ids = Array.from(
      new Set(
        [...arts, ...qs, ...ps].filter(Boolean).map((i) => i.id)
      )
    );
    return { ...def, itemIds: ids };
  });
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [items, setItems] = useState<Record<string, ContentItem>>({});
  const [feed, setFeed] = useState<ContentItem[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>("collections");
  const [overlayStack, setOverlayStack] = useState<Overlay[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const artworks = await fetchArtworks();
      if (cancelled) return;

      // reserve the tail for unique publication covers (never reused as cards)
      const coverSources: Artwork[] =
        artworks.length > RESERVED_COVERS
          ? artworks.slice(artworks.length - RESERVED_COVERS)
          : artworks.slice(0, RESERVED_COVERS);
      const artworkContent: ContentItem[] =
        artworks.length > RESERVED_COVERS
          ? artworks.slice(0, artworks.length - RESERVED_COVERS)
          : artworks;

      const publications = buildPublications(coverSources);
      const quotes: ContentItem[] = QUOTES;

      const all: ContentItem[] = [...artworkContent, ...quotes, ...publications];
      const map: Record<string, ContentItem> = {};
      for (const it of all) map[it.id] = it;

      setItems(map);
      setFeed(interleave(artworkContent, quotes, publications));
      setCollections(seedCollections(artworkContent, quotes, publications));
      setStatus(artworks.length ? "ready" : "error");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setTab = useCallback((t: Tab) => {
    setActiveTab(t);
    setOverlayStack([]); // switching tabs clears any open detail/sheet
  }, []);
  const pushOverlay = useCallback(
    (o: Overlay) => setOverlayStack((s) => [...s, o]),
    []
  );
  const popOverlay = useCallback(
    () => setOverlayStack((s) => s.slice(0, -1)),
    []
  );
  const closeOverlays = useCallback(() => setOverlayStack([]), []);

  const getItem = useCallback((id: string) => items[id], [items]);
  const getCollection = useCallback(
    (id: string) => collections.find((c) => c.id === id),
    [collections]
  );
  const itemsInCollection = useCallback(
    (id: string) => {
      const c = collections.find((col) => col.id === id);
      if (!c) return [];
      return c.itemIds.map((iid) => items[iid]).filter(Boolean) as ContentItem[];
    },
    [collections, items]
  );
  const collectionsForItem = useCallback(
    (itemId: string) => collections.filter((c) => c.itemIds.includes(itemId)),
    [collections]
  );

  const toggleItemInCollection = useCallback(
    (itemId: string, collectionId: string) => {
      setCollections((cols) =>
        cols.map((c) => {
          if (c.id !== collectionId) return c;
          const has = c.itemIds.includes(itemId);
          return {
            ...c,
            itemIds: has
              ? c.itemIds.filter((id) => id !== itemId)
              : [itemId, ...c.itemIds],
          };
        })
      );
    },
    []
  );

  const createCollection = useCallback(
    (name: string, attachItemId?: string) => {
      const id = `c-${Date.now()}`;
      setCollections((cols) => [
        { id, name: name.trim() || "Untitled", itemIds: attachItemId ? [attachItemId] : [] },
        ...cols,
      ]);
      return id;
    },
    []
  );

  const value = useMemo<StoreValue>(
    () => ({
      status,
      items,
      feed,
      collections,
      activeTab,
      overlayStack,
      setTab,
      pushOverlay,
      popOverlay,
      closeOverlays,
      getItem,
      getCollection,
      itemsInCollection,
      collectionsForItem,
      toggleItemInCollection,
      createCollection,
    }),
    [
      status, items, feed, collections, activeTab, overlayStack,
      setTab, pushOverlay, popOverlay, closeOverlays, getItem, getCollection,
      itemsInCollection, collectionsForItem, toggleItemInCollection, createCollection,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
