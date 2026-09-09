import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import {
  getCatalogFilters,
  searchPublicArt,
  type Artwork,
  type CatalogFilters,
} from '../../lib/artic';
import {
  getFavorites,
  toggleFavorite,
} from '../../lib/libraryStore';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { SendToFrameSheet } from '../../components/ui/SendToFrameSheet';
import { listFramesForSend } from '../../lib/frames';
import type { FrameRef } from '../../lib/sendArt';

type ContentTab = 'artwork' | 'collections';
type Orientation = 'all' | 'portrait' | 'landscape' | 'square';

const PAGE_SIZE = 30;

type Exhibition = {
  name: string;
  count: number;
  imageUrl?: string;
};

export default function DiscoverScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [contentTab, setContentTab] = useState<ContentTab>('artwork');
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [collections, setCollections] = useState<Exhibition[]>([]);
  const [filters, setFilters] = useState<CatalogFilters | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [favorites, setFavorites] = useState<Artwork[]>([]);
  const [frames, setFrames] = useState<FrameRef[]>([]);
  const [query, setQuery] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [orientation, setOrientation] = useState<Orientation>('all');
  /** Empty set = All. Otherwise multi-select Medium / Type chips. */
  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(() => new Set());
  const [sendItems, setSendItems] = useState<Artwork[]>([]);

  const favIds = useMemo(() => new Set(favorites.map((a) => a.id)), [favorites]);
  const cardGap = 12;
  const colWidth = (width - 40 - cardGap) / 2;
  const hasMore = page < totalPages;
  const typeFilterList = useMemo(() => [...selectedTypes], [selectedTypes]);

  function toggleMediumType(th: string) {
    if (th === 'All') {
      setSelectedTypes(new Set());
      return;
    }
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(th)) next.delete(th);
      else next.add(th);
      return next;
    });
  }

  function mediumChipActive(th: string) {
    if (th === 'All') return selectedTypes.size === 0;
    return selectedTypes.has(th);
  }

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  // Load catalog filters & collections from CDN (no N+1 Express covers)
  const loadFiltersAndCollections = useCallback(async () => {
    try {
      const f = await getCatalogFilters();
      setFilters(f);

      if (f.types && f.types.length > 0) {
        // Cover thumbs: one CDN search per type is local/filter — still fine, but
        // don't block the main grid; collections are secondary.
        const typeExhibitions: Exhibition[] = f.types.slice(0, 6).map((t) => ({
          name: t.name,
          count: t.count,
        }));
        setCollections(typeExhibitions);
        void Promise.all(
          f.types.slice(0, 6).map(async (t, i) => {
            try {
              const res = await searchPublicArt({ type: t.name, limit: 1 });
              const imageUrl = res.items[0]?.imageUrl;
              if (!imageUrl) return;
              setCollections((prev) => {
                const next = [...prev];
                if (next[i]?.name === t.name) next[i] = { ...next[i], imageUrl };
                return next;
              });
            } catch {
              /* ignore cover miss */
            }
          }),
        );
      }
    } catch {
      // Catalog error
    }
  }, []);

  const loadArt = useCallback(
    async (q: string, shuffle = false) => {
      setLoading(true);
      setPage(1);
      try {
        const res = await searchPublicArt({
          q: q || undefined,
          page: 1,
          limit: PAGE_SIZE,
          types: typeFilterList.length ? typeFilterList : undefined,
          orientation: orientation === 'all' ? undefined : orientation,
          shuffle,
        });
        setArtworks(res.items || []);
        setTotalPages(res.totalPages || 1);
        setPage(res.page || 1);
      } catch (_e) {
        setArtworks([]);
        setTotalPages(1);
        setPage(1);
      } finally {
        setLoading(false);
      }
    },
    [orientation, typeFilterList],
  );

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const res = await searchPublicArt({
        q: debouncedQ || undefined,
        page: nextPage,
        limit: PAGE_SIZE,
        types: typeFilterList.length ? typeFilterList : undefined,
        orientation: orientation === 'all' ? undefined : orientation,
      });
      setArtworks((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        const added = (res.items || []).filter((a) => !seen.has(a.id));
        return [...prev, ...added];
      });
      setPage(res.page || nextPage);
      setTotalPages(res.totalPages || 1);
    } catch {
      // keep current list
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore, hasMore, page, debouncedQ, typeFilterList, orientation]);

  useEffect(() => {
    loadFiltersAndCollections();
  }, [loadFiltersAndCollections]);

  useEffect(() => {
    loadArt(debouncedQ);
  }, [debouncedQ, loadArt]);

  useFocusEffect(
    useCallback(() => {
      getFavorites().then(setFavorites);
      listFramesForSend()
        .then(setFrames)
        .catch(() => setFrames([]));
    }, []),
  );

  const [aspectRatios, setAspectRatios] = useState<Record<string, number>>({});

  const recordAspectRatio = useCallback((id: string, width: number, height: number) => {
    if (width > 0 && height > 0) {
      const ratio = width / height;
      setAspectRatios((prev) => {
        if (Math.abs((prev[id] || 0) - ratio) < 0.01) return prev;
        return { ...prev, [id]: ratio };
      });
    }
  }, []);

  async function handleToggleFav(art: Artwork) {
    const next = await toggleFavorite(art);
    setFavorites(next);
  }

  function getArtworkRatio(art: Artwork): number {
    if (aspectRatios[art.id]) {
      return Math.max(0.45, Math.min(2.2, aspectRatios[art.id]));
    }
    if (art.width && art.height && art.width > 0 && art.height > 0) {
      const r = art.width / art.height;
      return Math.max(0.48, Math.min(2.1, r));
    }
    if (art.orientation === 'landscape') return 16 / 10;
    if (art.orientation === 'portrait') return 9 / 14;
    if (art.orientation === 'square') return 1;
    return 0.78;
  }

  const featured = artworks[0] || null;
  const grid = artworks.slice(1);

  const masonryColumns = useMemo(() => {
    const col1: Artwork[] = [];
    const col2: Artwork[] = [];
    let h1 = 0;
    let h2 = 0;

    for (const art of grid) {
      const ratio = getArtworkRatio(art);
      const hUnit = 1 / ratio;
      if (h1 <= h2) {
        col1.push(art);
        h1 += hUnit;
      } else {
        col2.push(art);
        h2 += hUnit;
      }
    }
    return [col1, col2];
  }, [grid, aspectRatios]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        stickyHeaderIndices={[1]}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 16) + 72,
        }}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => {
          if (contentTab !== 'artwork') return;
          const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
          const nearBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 480;
          if (nearBottom) void loadMore();
        }}
        scrollEventThrottle={200}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              letterSpacing: 2,
              color: colors.muted,
              textTransform: 'uppercase',
            }}
          >
            DISCOVER
          </Text>
          <Text
            style={{
              fontFamily: 'serif',
              fontSize: 32,
              lineHeight: 38,
              fontWeight: '700',
              color: colors.text,
              marginTop: 6,
              letterSpacing: -0.5,
            }}
          >
            Find what belongs{'\n'}on the wall.
          </Text>

          {/* Search bar */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.elevated,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 4,
              paddingHorizontal: 14,
              height: 46,
              marginTop: 18,
            }}
          >
            <Ionicons name="search" size={16} color={colors.muted} />
            <TextInput
              style={{
                flex: 1,
                fontFamily: fonts.sans,
                fontSize: 14,
                color: colors.text,
                marginLeft: 10,
                paddingVertical: 0,
              }}
              placeholder="Search title, artist, medium..."
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={setQuery}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={16} color={colors.muted} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Sticky Options Bar (Sub-Tabs, Filters & Shuffle Line) */}
        <View style={{ backgroundColor: colors.bg, zIndex: 10, paddingTop: 4, paddingBottom: 6 }}>
          {/* Sub-Tabs: Artwork | Collections | Filters */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              paddingHorizontal: 20,
              paddingTop: 4,
              marginBottom: filtersOpen ? 0 : 8,
              backgroundColor: colors.bg,
            }}
          >
            <Pressable
              onPress={() => setContentTab('artwork')}
              style={{
                paddingBottom: 10,
                marginRight: 20,
                borderBottomWidth: 2,
                borderBottomColor: contentTab === 'artwork' ? colors.gold : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  letterSpacing: 1.5,
                  fontWeight: '600',
                  color: contentTab === 'artwork' ? colors.gold : colors.muted,
                  textTransform: 'uppercase',
                }}
              >
                ARTWORK
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setContentTab('collections')}
              style={{
                paddingBottom: 10,
                marginRight: 20,
                borderBottomWidth: 2,
                borderBottomColor: contentTab === 'collections' ? colors.gold : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  letterSpacing: 1.5,
                  fontWeight: '600',
                  color: contentTab === 'collections' ? colors.gold : colors.muted,
                  textTransform: 'uppercase',
                }}
              >
                COLLECTIONS
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setFiltersOpen(!filtersOpen)}
              style={{
                marginLeft: 'auto',
                paddingBottom: 10,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="options-outline" size={13} color={colors.muted} style={{ marginRight: 5 }} />
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 10,
                  letterSpacing: 1.2,
                  color: (orientation !== 'all' || selectedTypes.size > 0 || showInfo) ? colors.gold : colors.muted,
                  textTransform: 'uppercase',
                }}
              >
                FILTERS
              </Text>
              <Ionicons
                name={filtersOpen ? 'chevron-up' : 'chevron-down'}
                size={12}
                color={(orientation !== 'all' || selectedTypes.size > 0 || showInfo) ? colors.gold : colors.muted}
                style={{ marginLeft: 4 }}
              />
            </Pressable>
          </View>

          {/* Expandable Filter Panel */}
          {filtersOpen && (
            <View
              style={{
                backgroundColor: colors.panel,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                paddingHorizontal: 20,
                paddingVertical: 14,
                marginBottom: 8,
              }}
            >
              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontFamily: fonts.mono, fontSize: 9, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 6 }}>
                  Orientation
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {(['all', 'landscape', 'portrait', 'square'] as Orientation[]).map((o) => {
                    const active = orientation === o;
                    return (
                      <Pressable
                        key={o}
                        onPress={() => setOrientation(o)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderWidth: 1,
                          borderColor: active ? colors.gold : colors.border,
                          backgroundColor: active ? colors.goldMuted : 'transparent',
                          marginRight: 8,
                          borderRadius: 3,
                        }}
                      >
                        <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: active ? colors.gold : colors.muted, textTransform: 'capitalize' }}>
                          {o}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontFamily: fonts.mono, fontSize: 9, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 6 }}>
                  Medium / Type
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {['All', ...(filters?.types?.map((t) => t.name) || ['Painting', 'Print', 'Sculpture', 'Photograph', 'Drawing and Watercolor'])].map((th) => {
                    const active = mediumChipActive(th);
                    return (
                      <Pressable
                        key={th}
                        onPress={() => toggleMediumType(th)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderWidth: 1,
                          borderColor: active ? colors.gold : colors.border,
                          backgroundColor: active ? colors.goldMuted : 'transparent',
                          marginRight: 8,
                          borderRadius: 3,
                        }}
                      >
                        <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: active ? colors.gold : colors.muted }}>
                          {th}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Show Info / Labels Option Toggle */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                }}
              >
                <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, color: colors.muted, letterSpacing: 1.2, textTransform: 'uppercase' }}>
                  Show Artwork Info & Labels
                </Text>
                <Pressable
                  onPress={() => setShowInfo(!showInfo)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 2,
                    backgroundColor: showInfo ? colors.goldMuted : colors.elevated,
                    borderWidth: 1,
                    borderColor: showInfo ? colors.gold : colors.border,
                  }}
                >
                  <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, color: showInfo ? colors.gold : colors.muted, textTransform: 'uppercase' }}>
                    {showInfo ? 'ON' : 'OFF'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Shuffle line inside Sticky Component */}
          {contentTab === 'artwork' && (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: 20,
                paddingTop: 2,
                paddingBottom: 4,
              }}
            >
              <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: colors.muted, letterSpacing: 0.8 }}>
                Catalog Â· CC0 ({filters?.count ?? artworks.length} works)
              </Text>
              <Pressable
                onPress={() => loadArt(debouncedQ, true)}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2 }}
              >
                <Ionicons name="shuffle" size={13} color={colors.gold} style={{ marginRight: 4 }} />
                <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: colors.gold, letterSpacing: 0.8, textTransform: 'uppercase' }}>
                  Shuffle
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* ARTWORK TAB CONTENT */}
        {contentTab === 'artwork' && (
          <View style={{ paddingTop: 8 }}>

            {/* Today's Masterwork Hero Card (Always shows masterwork info) */}
            {featured && query.length === 0 && selectedTypes.size === 0 && orientation === 'all' && (
              <View style={{ paddingHorizontal: 14, marginBottom: 14 }}>
                <Pressable
                  onPress={() => router.push(`/art/${encodeURIComponent(featured.id)}` as any)}
                  style={{
                    backgroundColor: colors.panel,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 4,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      width: '100%',
                      aspectRatio: getArtworkRatio(featured),
                      position: 'relative',
                      backgroundColor: colors.elevated,
                    }}
                  >
                    <Image
                      source={{ uri: featured.imageUrl }}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="cover"
                      onLoad={(e) => {
                        const { width: w, height: h } = e.nativeEvent.source;
                        if (w && h) recordAspectRatio(featured.id, w, h);
                      }}
                    />
                    {/* Masterwork top badge */}
                    <View
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        backgroundColor: scheme === 'dark' ? 'rgba(11, 11, 9, 0.88)' : 'rgba(240, 236, 227, 0.94)',
                        borderWidth: 1,
                        borderColor: colors.gold,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.mono,
                          fontSize: 8.5,
                          color: colors.gold,
                          letterSpacing: 1.5,
                          textTransform: 'uppercase',
                        }}
                      >
                        TODAY'S MASTERWORK
                      </Text>
                    </View>
                  </View>

                  {/* Hero card footer info */}
                  <View style={{ padding: 14, backgroundColor: colors.panel }}>
                    <Text
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 9,
                        color: colors.muted,
                        letterSpacing: 1.2,
                        textTransform: 'uppercase',
                        marginBottom: 4,
                      }}
                    >
                      {featured.type || featured.medium || 'MUSEUM MASTERWORK'} Â· {featured.sourceName || 'Art Institute of Chicago'}
                    </Text>

                    <Text
                      style={{
                        fontFamily: 'serif',
                        fontSize: 18,
                        lineHeight: 22,
                        fontWeight: '600',
                        color: colors.text,
                      }}
                      numberOfLines={1}
                    >
                      {featured.title}
                    </Text>
                    <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginTop: 3 }}>
                      {featured.artist} Â· {featured.date || 'Historic'}
                    </Text>
                  </View>
                </Pressable>
              </View>
            )}

            {/* Artwork 2-Column Masonry (True Natural Aspect Ratios with Tight Museum Gaps) */}
            {loading ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator color={colors.gold} size="small" />
              </View>
            ) : artworks.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: 'center', paddingHorizontal: 20 }}>
                <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: colors.muted, textAlign: 'center' }}>
                  No artworks matched your query. Try searching for an artist or clearing filters.
                </Text>
              </View>
            ) : (
              <View
                style={{
                  flexDirection: 'row',
                  paddingHorizontal: 14,
                  gap: 8,
                }}
              >
                {masonryColumns.map((colArtworks, colIdx) => (
                  <View key={colIdx} style={{ flex: 1 }}>
                    {colArtworks.map((art) => {
                      const ratio = getArtworkRatio(art);
                      return (
                        <Pressable
                          key={art.id}
                          onPress={() => router.push(`/art/${encodeURIComponent(art.id)}` as any)}
                          style={{
                            marginBottom: 8,
                          }}
                        >
                          <View
                            style={{
                              width: '100%',
                              aspectRatio: ratio,
                              backgroundColor: colors.elevated,
                              borderWidth: 1,
                              borderColor: colors.border,
                              borderRadius: 3,
                              overflow: 'hidden',
                              position: 'relative',
                            }}
                          >
                            <Image
                              source={{ uri: art.imageUrl }}
                              style={{ width: '100%', height: '100%' }}
                              resizeMode="cover"
                              onLoad={(e) => {
                                const { width: w, height: h } = e.nativeEvent.source;
                                if (w && h) recordAspectRatio(art.id, w, h);
                              }}
                            />

                            {/* Pill Badge (only if showInfo is ON) */}
                            {showInfo && (
                              <View
                                style={{
                                  position: 'absolute',
                                  top: 6,
                                  left: 6,
                                  backgroundColor: 'rgba(0, 0, 0, 0.65)',
                                  paddingHorizontal: 5,
                                  paddingVertical: 2,
                                  borderRadius: 2,
                                }}
                              >
                                <Text
                                  style={{
                                    fontFamily: fonts.mono,
                                    fontSize: 7.5,
                                    letterSpacing: 1,
                                    color: 'rgba(237, 233, 224, 0.8)',
                                    textTransform: 'uppercase',
                                  }}
                                  numberOfLines={1}
                                >
                                  {art.type ? art.type.toUpperCase() : 'ART'}
                                </Text>
                              </View>
                            )}
                          </View>

                          {/* Artwork info below card (shown only if showInfo is ON) */}
                          {showInfo && (
                            <View style={{ marginTop: 4, paddingHorizontal: 2 }}>
                              <Text
                                style={{
                                  fontFamily: 'serif',
                                  fontSize: 12.5,
                                  lineHeight: 15,
                                  fontWeight: '600',
                                  color: colors.text,
                                }}
                                numberOfLines={1}
                              >
                                {art.title}
                              </Text>
                              <Text
                                style={{
                                  fontFamily: fonts.mono,
                                  fontSize: 9.5,
                                  color: colors.muted,
                                  marginTop: 1.5,
                                }}
                                numberOfLines={1}
                              >
                                {art.artist}
                              </Text>
                            </View>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}

            {(loadingMore || hasMore) && contentTab === 'artwork' && (
              <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                {loadingMore ? (
                  <ActivityIndicator color={colors.gold} />
                ) : (
                  <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: colors.muted }}>
                    Scroll for more
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {/* COLLECTIONS TAB CONTENT */}
        {contentTab === 'collections' && (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              paddingHorizontal: 20,
              justifyContent: 'space-between',
            }}
          >
            {collections.map((col) => (
              <Pressable
                key={col.name}
                onPress={() => {
                  setSelectedTypes(new Set([col.name]));
                  setContentTab('artwork');
                }}
                style={{
                  width: colWidth,
                  height: colWidth * 1.35,
                  backgroundColor: colors.elevated,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 3,
                  overflow: 'hidden',
                  marginBottom: 16,
                  position: 'relative',
                }}
              >
                {col.imageUrl ? (
                  <Image
                    source={{ uri: col.imageUrl }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={{ width: '100%', height: '100%', backgroundColor: colors.mutedSurface }} />
                )}
                <View
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.55)',
                    padding: 12,
                    justifyContent: 'flex-end',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 9,
                      color: 'rgba(237, 233, 224, 0.7)',
                      letterSpacing: 0.8,
                    }}
                  >
                    {col.count} works
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'serif',
                      fontSize: 14,
                      lineHeight: 18,
                      fontWeight: '600',
                      color: '#EDE9E0',
                      marginTop: 2,
                    }}
                  >
                    {col.name}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Send To Frame Sheet */}
      <SendToFrameSheet
        visible={sendItems.length > 0}
        onClose={() => setSendItems([])}
        artworks={sendItems}
        frames={frames}
      />
    </View>
  );
}
