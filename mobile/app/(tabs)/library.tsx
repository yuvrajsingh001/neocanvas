import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { api, apiOptional, API_BASE, EXPRESS_IS_PRIVATE_LAN, shouldAttemptExpress } from '../../lib/api';
import { getFavorites, toggleFavorite } from '../../lib/libraryStore';
import {
  listLibraryItems,
  softDeleteLibraryItems,
  archiveLibraryItems,
  unarchiveLibraryItems,
  getHiddenLibraryIds,
  getArchivedLibraryIds,
} from '../../lib/libraryItems';
import { resolveLibraryDisplayUrl } from '../../lib/sendMedia';
import { useAuth } from '../../lib/auth';
import { type Artwork } from '../../lib/artic';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { SendToFrameSheet } from '../../components/ui/SendToFrameSheet';
import { SendMediaToFrameSheet } from '../../components/ui/SendMediaToFrameSheet';
import { VideoPoster } from '../../components/ui/VideoPoster';
import { LibraryImage, getLibraryImageSize } from '../../components/ui/LibraryImage';
import { listFramesForSend } from '../../lib/frames';
import type { FrameRef } from '../../lib/sendArt';
type Media = {
  id: string;
  mime: string;
  url: string;
  kind: string;
  createdAt: number;
  prompt?: string | null;
  title?: string | null;
  artist?: string | null;
  frameDeviceId?: string | null;
  artworkId?: string | null;
  artworkOrientation?: string | null;
  artworkWidth?: number | null;
  artworkHeight?: number | null;
  thumbnailUrl?: string | null;
  sourceJobId?: string | null;
};

type Tab = 'history' | 'favourites';
type HistoryCategory = 'ai' | 'phone' | 'catalog';
type HistoryFilter = 'all' | HistoryCategory;

export default function LibraryScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('history');
  /** Empty / only 'all' = show everything. Otherwise multi-select AI / PHONE / CATALOG. */
  const [historyFilters, setHistoryFilters] = useState<Set<HistoryFilter>>(() => new Set(['all']));
  /** Dedicated History filter: soft-archived items (unarchive from select dock). */
  const [showArchived, setShowArchived] = useState(false);
  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [archivedList, setArchivedList] = useState<Media[]>([]);
  const [favorites, setFavorites] = useState<Artwork[]>([]);
  const [frames, setFrames] = useState<FrameRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null);
  const [sendArtworkItems, setSendArtworkItems] = useState<Artwork[]>([]);

  // Selection mode state
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [aspectRatios, setAspectRatios] = useState<Record<string, number>>({});

  const cardGap = 12;
  const colWidth = (width - 40 - cardGap) / 2;

  const recordAspectRatio = useCallback((id: string, width: number, height: number) => {
    if (width > 0 && height > 0) {
      const ratio = width / height;
      setAspectRatios((prev) => {
        if (Math.abs((prev[id] || 0) - ratio) < 0.01) return prev;
        return { ...prev, [id]: ratio };
      });
    }
  }, []);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    let cloudAsMedia: Media[] = [];
    let cloudArchivedAsMedia: Media[] = [];
    let hidden = new Set<string>();
    let archived = new Set<string>();

    const toMedia = (item: Awaited<ReturnType<typeof listLibraryItems>>[number]): Media => ({
      id: item.id,
      mime: item.mime,
      url: item.url,
      kind: item.kind || 'ai',
      createdAt: item.createdAt,
      prompt: item.prompt,
      title: item.title,
      thumbnailUrl: item.thumbnailUrl ?? null,
      sourceJobId: item.sourceJobId ?? null,
    });

    // Supabase AI / favourites path must work on any internet â€” never blocked by Express.
    try {
      const [cloudAi, cloudArchived, hiddenIds, archivedIds] = await Promise.all([
        user ? listLibraryItems({ kind: 'ai' }) : Promise.resolve([]),
        user ? listLibraryItems({ archivedOnly: true }) : Promise.resolve([]),
        getHiddenLibraryIds(),
        getArchivedLibraryIds(),
      ]);
      hidden = hiddenIds;
      archived = archivedIds;
      cloudAsMedia = cloudAi.map(toMedia);
      cloudArchivedAsMedia = cloudArchived.map(toMedia);
      setMediaList(
        cloudAsMedia
          .filter((m) => !hidden.has(m.id) && !archived.has(m.id))
          .sort((a, b) => b.createdAt - a.createdAt),
      );
      setArchivedList(cloudArchivedAsMedia.sort((a, b) => b.createdAt - a.createdAt));
    } catch (e: any) {
      console.warn('[library] Supabase load failed', e?.message || e);
      // Keep prior list if any; only clear when we have nothing to show yet.
    } finally {
      setLoading(false);
    }

    // Express phone/catalog is lab Wiâ€‘Fi only â€” short timeout; never blocks Supabase AI.
    let expressList: Media[] = [];
    if (shouldAttemptExpress()) {
      const data = await apiOptional<{ media: Media[] }>('/api/media/library');
      expressList = data?.media || [];
      if (!data && EXPRESS_IS_PRIVATE_LAN) {
        console.log('[library] Express unreachable (expected off home Wiâ€‘Fi)');
      }
    }

    console.log('[library] loadMedia', {
      cloudAi: cloudAsMedia.length,
      cloudArchived: cloudArchivedAsMedia.length,
      express: expressList.length,
      signedIn: !!user,
      expressAttempted: shouldAttemptExpress(),
    });

    const cloudIds = new Set(cloudAsMedia.map((m) => m.id));
    const cloudJobUrls = new Set(cloudAsMedia.map((m) => m.url).filter(Boolean));
    const expressRest = expressList.filter((m) => {
      if (hidden.has(m.id) || archived.has(m.id)) return false;
      if (m.kind === 'ai') {
        if (cloudAsMedia.length === 0) return true;
        return !cloudJobUrls.has(m.url) && !cloudIds.has(m.id);
      }
      return true;
    });

    const list = [...cloudAsMedia, ...expressRest]
      .filter((m) => !hidden.has(m.id) && !archived.has(m.id))
      .sort((a, b) => b.createdAt - a.createdAt);
    setMediaList(list);

    const archivedCloudIds = new Set(cloudArchivedAsMedia.map((m) => m.id));
    const archivedCloudUrls = new Set(cloudArchivedAsMedia.map((m) => m.url));
    const expressArchived = expressList.filter((m) => {
      if (hidden.has(m.id)) return false;
      if (!archived.has(m.id)) return false;
      if (archivedCloudIds.has(m.id) || archivedCloudUrls.has(m.url)) return false;
      return true;
    });
    const archivedMerged = [...cloudArchivedAsMedia, ...expressArchived].sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    setArchivedList(archivedMerged);

    [...list, ...archivedMerged].forEach((m) => {
      if (m.artworkWidth && m.artworkHeight && m.artworkWidth > 0 && m.artworkHeight > 0) {
        recordAspectRatio(m.id, m.artworkWidth, m.artworkHeight);
      } else if (!m.mime.startsWith('video/')) {
        const uri = resolveLibraryDisplayUrl(m) || '';
        if (!uri || uri.includes('192.168.') || /\/\/10\./.test(uri)) return;
        void getLibraryImageSize(uri).then((size) => {
          if (size) recordAspectRatio(m.id, size.width, size.height);
        });
      }
    });
  }, [recordAspectRatio, user]);

  function toggleHistoryFilter(next: HistoryFilter) {
    setShowArchived(false);
    setHistoryFilters((prev) => {
      if (next === 'all') return new Set(['all']);
      const withoutAll = new Set([...prev].filter((f) => f !== 'all')) as Set<HistoryFilter>;
      if (withoutAll.has(next)) withoutAll.delete(next);
      else withoutAll.add(next);
      if (withoutAll.size === 0) return new Set(['all']);
      // All three categories â‰ˆ All
      if (withoutAll.has('ai') && withoutAll.has('phone') && withoutAll.has('catalog')) {
        return new Set(['all']);
      }
      return withoutAll;
    });
  }

  function toggleArchivedFilter() {
    setShowArchived((prev) => {
      const next = !prev;
      if (next) {
        setHistoryFilters(new Set(['all']));
        exitSelectMode();
      }
      return next;
    });
  }

  const showAllHistory = historyFilters.has('all');
  const showAi = showAllHistory || historyFilters.has('ai');
  const showPhone = showAllHistory || historyFilters.has('phone');
  const showCatalog = showAllHistory || historyFilters.has('catalog');

  function filterChipActive(f: HistoryFilter) {
    if (f === 'all') return showAllHistory;
    return !showAllHistory && historyFilters.has(f);
  }

  async function openLibraryItem(item: Media) {
    if (item.kind === 'catalog') {
      const artTarget = item.artworkId || item.id;
      router.push(`/art/${encodeURIComponent(artTarget)}` as any);
      return;
    }
    if (item.kind === 'ai') {
      router.push(`/ai/${encodeURIComponent(item.id)}` as any);
      return;
    }
    router.push(`/media/${encodeURIComponent(item.id)}` as any);
  }

  const loadFavs = useCallback(async () => {
    const favs = await getFavorites();
    setFavorites(favs);

    favs.forEach((f) => {
      if (f.width && f.height && f.width > 0 && f.height > 0) {
        recordAspectRatio(f.id, f.width, f.height);
      } else {
        const uri = f.imageUrlLarge || f.imageUrl;
        if (uri) {
          Image.getSize(
            uri,
            (w, h) => recordAspectRatio(f.id, w, h),
            () => {},
          );
        }
      }
    });
  }, [recordAspectRatio]);

  useFocusEffect(
    useCallback(() => {
      loadMedia();
      loadFavs();
      listFramesForSend()
        .then(setFrames)
        .catch(() => setFrames([]));
    }, [loadMedia, loadFavs]),
  );

  async function handlePickAndUpload() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Please enable media library access in device settings.');
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.9,
      allowsMultipleSelection: true,
      selectionLimit: 5,
    });

    if (res.canceled || !res.assets?.length) return;

    setUploading(true);
    try {
      for (const asset of res.assets) {
        const form = new FormData();
        const uri = asset.uri;
        const filename = uri.split('/').pop() || 'upload.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';

        form.append('file', {
          uri,
          name: filename,
          type: asset.type === 'video' ? 'video/mp4' : type,
        } as any);

        await api('/api/media/upload', {
          method: 'POST',
          formData: form,
        });
      }

      await loadMedia();
      Alert.alert('Vault updated', 'Media successfully added to your phone uploads.');
    } catch (e: any) {
      Alert.alert('Upload error', e.message || 'Could not upload media');
    } finally {
      setUploading(false);
    }
  }

  // Multi-select handlers
  const selectedCount = Object.values(selectedIds).filter(Boolean).length;

  function toggleSelectMode() {
    if (isSelectMode) {
      exitSelectMode();
    } else {
      setIsSelectMode(true);
      setSelectedIds({});
    }
  }

  function toggleSelectId(id: string) {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleLongPressCard(id: string) {
    if (!isSelectMode) {
      setIsSelectMode(true);
      setSelectedIds({ [id]: true });
    }
  }

  function exitSelectMode() {
    setIsSelectMode(false);
    setSelectedIds({});
  }

  async function executeDelete(ids: string[]) {
    try {
      await softDeleteLibraryItems(ids);
      for (const id of ids) {
        await api(`/api/media/${id}`, { method: 'DELETE' }).catch(() => {});
      }
      // Optimistic remove so UI updates even if Express is offline
      setMediaList((prev) => prev.filter((m) => !ids.includes(m.id)));
      exitSelectMode();
      await loadMedia();
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || 'Could not delete selected items');
      } else {
        Alert.alert('Error', e.message || 'Could not delete selected items');
      }
    }
  }

  async function executeArchive(ids: string[]) {
    try {
      await archiveLibraryItems(ids);
      setMediaList((prev) => prev.filter((m) => !ids.includes(m.id)));
      exitSelectMode();
      Alert.alert(
        'Archived',
        `${ids.length} item${ids.length === 1 ? '' : 's'} archived from Library. Open the Archived filter to restore them. Manage Frame still shows whatâ€™s live on the canvas.`,
      );
      await loadMedia();
    } catch (e: any) {
      Alert.alert('Archive failed', e.message || 'Could not archive items');
    }
  }

  async function executeUnarchive(ids: string[]) {
    try {
      await unarchiveLibraryItems(ids);
      setArchivedList((prev) => prev.filter((m) => !ids.includes(m.id)));
      exitSelectMode();
      Alert.alert(
        'Restored',
        `${ids.length} item${ids.length === 1 ? '' : 's'} back in Library History.`,
      );
      await loadMedia();
    } catch (e: any) {
      Alert.alert('Unarchive failed', e.message || 'Could not restore items');
    }
  }

  async function handleDeleteSelected() {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return;

    if (Platform.OS === 'web') {
      const ok = typeof window !== 'undefined' && window.confirm
        ? window.confirm(`Remove ${ids.length} selected item${ids.length === 1 ? '' : 's'} from your Library?`)
        : true;
      if (ok) await executeDelete(ids);
      return;
    }

    Alert.alert(
      'Delete from Library',
      `Remove ${ids.length} selected item${ids.length === 1 ? '' : 's'} from your Library? This does not change whatâ€™s currently on the frame â€” use Manage Frame for the live playlist.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => executeDelete(ids),
        },
      ],
    );
  }

  async function handleArchiveSelected() {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return;
    await executeArchive(ids);
  }

  async function handleUnarchiveSelected() {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return;
    await executeUnarchive(ids);
  }

  async function handleBatchUnfavorite() {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return;

    for (const id of ids) {
      const fav = favorites.find((f) => f.id === id);
      if (fav) await toggleFavorite(fav);
    }
    exitSelectMode();
    loadFavs();
  }

  const handleRemoveFavoritesSelected = handleBatchUnfavorite;

  function handleAddToPlaylistSelected() {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return;
    Alert.alert('Playlist', `${ids.length} item${ids.length === 1 ? '' : 's'} queued for canvas rotation.`);
    exitSelectMode();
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

  function getMediaRatio(item: Media): number {
    if (aspectRatios[item.id]) {
      return Math.max(0.45, Math.min(2.2, aspectRatios[item.id]));
    }
    if (item.artworkWidth && item.artworkHeight && item.artworkWidth > 0 && item.artworkHeight > 0) {
      return Math.max(0.45, Math.min(2.2, item.artworkWidth / item.artworkHeight));
    }
    if (item.artworkOrientation === 'landscape') return 16 / 10;
    if (item.artworkOrientation === 'portrait') return 9 / 14;
    if (item.artworkOrientation === 'square') return 1;
    if (item.mime?.startsWith('video/')) return 16 / 9;

    const p = (item.prompt || '').toLowerCase();
    if (p.includes('portrait') || p.includes('9:16') || p.includes('9/16') || p.includes('tall')) return 9 / 16;
    if (p.includes('landscape') || p.includes('16:9') || p.includes('16/9') || p.includes('wide')) return 16 / 9;
    if (p.includes('square') || p.includes('1:1')) return 1;

    // Default for catalog works if not measured
    if (item.kind === 'catalog') return 0.78;

    // Default for phone photos before probe: standard photo 4:3
    return 1.33;
  }

  function splitIntoColumns<T>(items: T[], getRatio: (item: T) => number): [T[], T[]] {
    const col1: T[] = [];
    const col2: T[] = [];
    let h1 = 0;
    let h2 = 0;

    for (const item of items) {
      const ratio = getRatio(item);
      const hUnit = 1 / ratio;
      if (h1 <= h2) {
        col1.push(item);
        h1 += hUnit;
      } else {
        col2.push(item);
        h2 += hUnit;
      }
    }

    return [col1, col2];
  }

  // 3 distinct history categories
  const aiMedia = useMemo(() => {
    return mediaList.filter((m) => m.kind === 'ai');
  }, [mediaList]);

  const phoneMedia = useMemo(() => {
    return mediaList.filter((m) => m.kind !== 'ai' && m.kind !== 'catalog');
  }, [mediaList]);

  const catalogMedia = useMemo(() => {
    return mediaList.filter((m) => m.kind === 'catalog');
  }, [mediaList]);

  const aiMasonry = useMemo(() => splitIntoColumns<Media>(aiMedia, getMediaRatio), [aiMedia, aspectRatios]);
  const phoneMasonry = useMemo(() => splitIntoColumns<Media>(phoneMedia, getMediaRatio), [phoneMedia, aspectRatios]);
  const catalogMasonry = useMemo(() => splitIntoColumns<Media>(catalogMedia, getMediaRatio), [catalogMedia, aspectRatios]);
  const archivedMasonry = useMemo(
    () => splitIntoColumns<Media>(archivedList, getMediaRatio),
    [archivedList, aspectRatios],
  );
  const favsMasonry = useMemo(() => splitIntoColumns<Artwork>(favorites, getArtworkRatio), [favorites, aspectRatios]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        stickyHeaderIndices={[1]}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 16) + (isSelectMode ? 120 : 72),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header - Index 0 */}
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: 11,
                letterSpacing: 2,
                color: colors.muted,
                textTransform: 'uppercase',
              }}
            >
              LIBRARY
            </Text>

            {/* Select Mode Toggle Button */}
            <Pressable
              onPress={() => {
                if (isSelectMode) exitSelectMode();
                else setIsSelectMode(true);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 2,
                backgroundColor: isSelectMode ? colors.goldMuted : colors.elevated,
                borderWidth: 1,
                borderColor: isSelectMode ? colors.gold : colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 10,
                  fontWeight: '500',
                  letterSpacing: 1,
                  color: isSelectMode ? colors.gold : colors.text,
                  textTransform: 'uppercase',
                }}
              >
                {isSelectMode ? 'DONE' : 'SELECT'}
              </Text>
            </Pressable>
          </View>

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
            Your collection.
          </Text>
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 13,
              lineHeight: 18,
              color: colors.muted,
              marginTop: 6,
            }}
          >
            Browse AI creations and uploads on this phone. The live canvas is under Devices â†’ Manage Frame.
          </Text>
        </View>

        {/* Sticky Options Bar (Sub-Tabs & Categories) - Index 1 */}
        <View style={{ backgroundColor: colors.bg, zIndex: 10 }}>
          {/* Sub-Tabs: HISTORY | FAVOURITES */}
          <View
            style={{
              flexDirection: 'row',
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              paddingHorizontal: 20,
              paddingTop: 4,
              marginBottom: tab === 'history' ? 12 : 16,
              backgroundColor: colors.bg,
            }}
          >
            <Pressable
              onPress={() => setTab('history')}
              style={{
                paddingBottom: 10,
                marginRight: 24,
                borderBottomWidth: 2,
                borderBottomColor: tab === 'history' ? colors.gold : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  letterSpacing: 1.5,
                  fontWeight: '500',
                  color: tab === 'history' ? colors.gold : colors.muted,
                  textTransform: 'uppercase',
                }}
              >
                HISTORY
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('favourites')}
              style={{
                paddingBottom: 10,
                marginRight: 24,
                borderBottomWidth: 2,
                borderBottomColor: tab === 'favourites' ? colors.gold : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  letterSpacing: 1.5,
                  fontWeight: '500',
                  color: tab === 'favourites' ? colors.gold : colors.muted,
                  textTransform: 'uppercase',
                }}
              >
                FAVOURITES ({favorites.length})
              </Text>
            </Pressable>
          </View>

          {/* Filters: All, or multi-select AI / Phone / Catalog; Archived is exclusive */}
          {tab === 'history' && (
            <View
              style={{
                flexDirection: 'row',
                paddingHorizontal: 20,
                paddingBottom: 12,
                backgroundColor: colors.bg,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              {(
                [
                  { key: 'all' as const, label: `ALL (${mediaList.length})` },
                  { key: 'ai' as const, label: `AI (${aiMedia.length})` },
                  { key: 'phone' as const, label: `PHONE (${phoneMedia.length})` },
                  { key: 'catalog' as const, label: `CATALOG (${catalogMedia.length})` },
                ] as const
              ).map((chip) => {
                const active = !showArchived && filterChipActive(chip.key);
                return (
                  <Pressable
                    key={chip.key}
                    onPress={() => toggleHistoryFilter(chip.key)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      backgroundColor: active ? colors.text : 'transparent',
                      borderWidth: 1,
                      borderColor: active ? colors.text : colors.border,
                      borderRadius: 2,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 10,
                        fontWeight: '500',
                        letterSpacing: 1,
                        color: active ? colors.bg : colors.muted,
                        textTransform: 'uppercase',
                      }}
                    >
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={toggleArchivedFilter}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  backgroundColor: showArchived ? colors.text : 'transparent',
                  borderWidth: 1,
                  borderColor: showArchived ? colors.text : colors.border,
                  borderRadius: 2,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 10,
                    fontWeight: '500',
                    letterSpacing: 1,
                    color: showArchived ? colors.bg : colors.muted,
                    textTransform: 'uppercase',
                  }}
                >
                  {`ARCHIVED (${archivedList.length})`}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Content - Index 2 */}
        {tab === 'history' && (
          <View>
            {loading ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator color={colors.gold} size="small" />
              </View>
            ) : null}
            {showArchived ? (
              archivedList.length === 0 ? (
                <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 28 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 4,
                      backgroundColor: colors.elevated,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Ionicons name="archive-outline" size={22} color={colors.muted} />
                  </View>
                  <Text
                    style={{
                      fontFamily: 'serif',
                      fontSize: 18,
                      color: colors.text,
                      textAlign: 'center',
                      marginBottom: 6,
                    }}
                  >
                    Nothing archived
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 13,
                      color: colors.muted,
                      textAlign: 'center',
                      lineHeight: 18,
                    }}
                  >
                    Select items in History and tap Archive. Restore them here with Unarchive.
                  </Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', paddingHorizontal: 14, gap: 8 }}>
                  {archivedMasonry.map((colItems, colIdx) => (
                    <View key={colIdx} style={{ flex: 1 }}>
                      {colItems.map((item) => {
                        const mediaUri =
                          resolveLibraryDisplayUrl(item) ||
                          (item.url.startsWith('http') ? item.url : `${API_BASE}${item.url}`);
                        const isSelected = !!selectedIds[item.id];
                        const ratio = getMediaRatio(item);
                        return (
                          <Pressable
                            key={item.id}
                            onPress={() => {
                              if (isSelectMode) {
                                toggleSelectId(item.id);
                              } else {
                                void openLibraryItem(item);
                              }
                            }}
                            onLongPress={() => handleLongPressCard(item.id)}
                            style={{
                              marginBottom: 8,
                              opacity: isSelectMode && !isSelected ? 0.7 : 1,
                            }}
                          >
                            <View
                              style={{
                                width: '100%',
                                aspectRatio: ratio,
                                backgroundColor: colors.elevated,
                                borderWidth: isSelected ? 2 : 1,
                                borderColor: isSelected ? colors.gold : colors.border,
                                borderRadius: 3,
                                overflow: 'hidden',
                                position: 'relative',
                              }}
                            >
                              {item.mime.startsWith('video/') ? (
                                <VideoPoster uri={mediaUri} accessibilityLabel={item.title || item.prompt || 'Archived'} />
                              ) : (
                                <LibraryImage
                                  uri={mediaUri}
                                  style={{ width: '100%', height: '100%' }}
                                  resizeMode="cover"
                                  accessibilityLabel={item.title || item.prompt || 'Archived'}
                                  onLoadSize={(w, h) => recordAspectRatio(item.id, w, h)}
                                />
                              )}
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
                                    color: colors.gold,
                                  }}
                                >
                                  ARCHIVED
                                </Text>
                              </View>
                              {isSelectMode && (
                                <View
                                  style={{
                                    position: 'absolute',
                                    top: 6,
                                    right: 6,
                                    width: 22,
                                    height: 22,
                                    borderRadius: 11,
                                    backgroundColor: isSelected ? colors.gold : 'rgba(0,0,0,0.6)',
                                    borderWidth: 1,
                                    borderColor: isSelected ? colors.gold : '#FFF',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {isSelected && <Ionicons name="checkmark" size={14} color="#0B0B09" />}
                                </View>
                              )}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              )
            ) : null}
            {!showArchived && showAi && (
              /* AI GENERATED LIST */
              aiMedia.length === 0 ? (
                showAllHistory ? null : (
                <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 28 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 4,
                      backgroundColor: colors.elevated,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Ionicons name="sparkles-outline" size={22} color={colors.muted} />
                  </View>
                  <Text
                    style={{
                      fontFamily: 'serif',
                      fontSize: 18,
                      color: colors.text,
                      textAlign: 'center',
                      marginBottom: 6,
                    }}
                  >
                    No AI masterworks synthesized yet.
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 13,
                      color: colors.muted,
                      textAlign: 'center',
                      lineHeight: 18,
                      marginBottom: 16,
                    }}
                  >
                    Open Create Studio to curate custom artwork with generative AI.
                  </Text>
                  <Pressable
                    onPress={() => router.push('/(tabs)/create')}
                    style={{
                      backgroundColor: colors.gold,
                      paddingHorizontal: 16,
                      paddingVertical: 10,
                      borderRadius: 3,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 10.5,
                        fontWeight: '500',
                        letterSpacing: 1.2,
                        color: '#0B0B09',
                        textTransform: 'uppercase',
                      }}
                    >
                      OPEN CREATE STUDIO
                    </Text>
                  </Pressable>
                </View>
              )
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    paddingHorizontal: 14,
                    gap: 8,
                  }}
                >
                  {aiMasonry.map((colItems, colIdx) => (
                    <View key={colIdx} style={{ flex: 1 }}>
                      {colItems.map((item) => {
                        const mediaUri =
                          resolveLibraryDisplayUrl(item) ||
                          (item.url.startsWith('http') ? item.url : `${API_BASE}${item.url}`);
                        const isSelected = !!selectedIds[item.id];
                        const ratio = getMediaRatio(item);
                        return (
                          <Pressable
                            key={item.id}
                            onPress={() => {
                              if (isSelectMode) {
                                toggleSelectId(item.id);
                              } else {
                                void openLibraryItem(item);
                              }
                            }}
                            onLongPress={() => handleLongPressCard(item.id)}
                            style={{
                              marginBottom: 8,
                              opacity: isSelectMode && !isSelected ? 0.7 : 1,
                            }}
                          >
                            <View
                              style={{
                                width: '100%',
                                aspectRatio: ratio,
                                backgroundColor: colors.elevated,
                                borderWidth: isSelected ? 2 : 1,
                                borderColor: isSelected ? colors.gold : colors.border,
                                borderRadius: 3,
                                overflow: 'hidden',
                                position: 'relative',
                              }}
                            >
                              {item.mime.startsWith('video/') ? (
                                <VideoPoster uri={mediaUri} accessibilityLabel={item.prompt || 'AI Video'} />
                              ) : (
                                <LibraryImage
                                  uri={mediaUri}
                                  style={{ width: '100%', height: '100%' }}
                                  resizeMode="cover"
                                  accessibilityLabel={item.prompt || 'AI'}
                                  onLoadSize={(w, h) => recordAspectRatio(item.id, w, h)}
                                />
                              )}

                              {/* AI Pill Badge */}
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
                                    color: colors.gold,
                                  }}
                                >
                                  AI Â· {item.mime.startsWith('video/') ? 'VIDEO' : 'IMAGE'}
                                </Text>
                              </View>

                              {/* Selection Checkmark */}
                              {isSelectMode && (
                                <View
                                  style={{
                                    position: 'absolute',
                                    top: 6,
                                    right: 6,
                                    width: 22,
                                    height: 22,
                                    borderRadius: 11,
                                    backgroundColor: isSelected ? colors.gold : 'rgba(0,0,0,0.6)',
                                    borderWidth: 1,
                                    borderColor: isSelected ? colors.gold : '#FFF',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {isSelected && <Ionicons name="checkmark" size={14} color="#0B0B09" />}
                                </View>
                              )}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              )
            )}
            {!showArchived && showPhone && (
              /* PHONE UPLOADS LIST â€” account vault on this phone, not the live frame playlist */
              phoneMedia.length === 0 ? (
                showAllHistory ? null : (
                <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 28 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 4,
                      backgroundColor: colors.elevated,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Ionicons name="phone-portrait-outline" size={22} color={colors.muted} />
                  </View>
                  <Text
                    style={{
                      fontFamily: 'serif',
                      fontSize: 18,
                      color: colors.text,
                      textAlign: 'center',
                      marginBottom: 6,
                    }}
                  >
                    No personal uploads yet.
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 13,
                      color: colors.muted,
                      textAlign: 'center',
                      lineHeight: 18,
                      marginBottom: 16,
                    }}
                  >
                    Upload photos and videos from this phone. Whatâ€™s on the canvas is managed under Devices â†’ Manage Frame.
                  </Text>
                  <Pressable
                    onPress={handlePickAndUpload}
                    disabled={uploading}
                    style={{
                      backgroundColor: colors.gold,
                      paddingHorizontal: 16,
                      paddingVertical: 10,
                      borderRadius: 3,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Ionicons name="add" size={16} color="#0B0B09" style={{ marginRight: 6 }} />
                    <Text
                      style={{
                        fontFamily: fonts.mono,
                        fontSize: 10.5,
                        fontWeight: '500',
                        letterSpacing: 1.2,
                        color: '#0B0B09',
                        textTransform: 'uppercase',
                      }}
                    >
                      UPLOAD FROM PHONE
                    </Text>
                  </Pressable>
                </View>
              )
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    paddingHorizontal: 14,
                    gap: 8,
                  }}
                >
                  {phoneMasonry.map((colItems, colIdx) => (
                    <View key={colIdx} style={{ flex: 1 }}>
                      {colItems.map((item) => {
                        const mediaUri =
                          resolveLibraryDisplayUrl(item) ||
                          (item.url.startsWith('http') ? item.url : `${API_BASE}${item.url}`);
                        const isSelected = !!selectedIds[item.id];
                        const ratio = getMediaRatio(item);
                        return (
                          <Pressable
                            key={item.id}
                            onPress={() => {
                              if (isSelectMode) {
                                toggleSelectId(item.id);
                              } else {
                                void openLibraryItem(item);
                              }
                            }}
                            onLongPress={() => handleLongPressCard(item.id)}
                            style={{
                              marginBottom: 8,
                              opacity: isSelectMode && !isSelected ? 0.7 : 1,
                            }}
                          >
                            <View
                              style={{
                                width: '100%',
                                aspectRatio: ratio,
                                backgroundColor: colors.elevated,
                                borderWidth: isSelected ? 2 : 1,
                                borderColor: isSelected ? colors.gold : colors.border,
                                borderRadius: 3,
                                overflow: 'hidden',
                                position: 'relative',
                              }}
                            >
                              {item.mime.startsWith('video/') ? (
                                <VideoPoster uri={mediaUri} accessibilityLabel={item.title || 'Video'} />
                              ) : (
                                <LibraryImage
                                  uri={mediaUri}
                                  style={{ width: '100%', height: '100%' }}
                                  resizeMode="cover"
                                  accessibilityLabel={item.title || 'Photo'}
                                  onLoadSize={(w, h) => recordAspectRatio(item.id, w, h)}
                                />
                              )}

                              {item.mime.startsWith('video/') && (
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
                                    }}
                                  >
                                    VIDEO
                                  </Text>
                                </View>
                              )}

                              {/* Selection Checkmark */}
                              {isSelectMode && (
                                <View
                                  style={{
                                    position: 'absolute',
                                    top: 6,
                                    right: 6,
                                    width: 22,
                                    height: 22,
                                    borderRadius: 11,
                                    backgroundColor: isSelected ? colors.gold : 'rgba(0,0,0,0.6)',
                                    borderWidth: 1,
                                    borderColor: isSelected ? colors.gold : '#FFF',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {isSelected && <Ionicons name="checkmark" size={14} color="#0B0B09" />}
                                </View>
                              )}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              )
            )}
            {!showArchived && showCatalog && (
              /* CATALOG HISTORY LIST */
              catalogMedia.length === 0 ? (
                showAllHistory ? null : (
                <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 28 }}>
                  <Text
                    style={{
                      fontFamily: 'serif',
                      fontSize: 18,
                      color: colors.text,
                      textAlign: 'center',
                      marginBottom: 6,
                    }}
                  >
                    No catalog items sent yet.
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 13,
                      color: colors.muted,
                      textAlign: 'center',
                    }}
                  >
                    Browse museum masterworks in Discover and send them to your wall.
                  </Text>
                </View>
              )
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    paddingHorizontal: 14,
                    gap: 8,
                  }}
                >
                  {catalogMasonry.map((colItems, colIdx) => (
                    <View key={colIdx} style={{ flex: 1 }}>
                      {colItems.map((item) => {
                        const isSelected = !!selectedIds[item.id];
                        const ratio = getMediaRatio(item);
                        return (
                          <Pressable
                            key={item.id}
                            onPress={() => {
                              if (isSelectMode) {
                                toggleSelectId(item.id);
                              } else {
                                void openLibraryItem(item);
                              }
                            }}
                            onLongPress={() => handleLongPressCard(item.id)}
                            style={{
                              marginBottom: 8,
                              opacity: isSelectMode && !isSelected ? 0.7 : 1,
                            }}
                          >
                            <View
                              style={{
                                width: '100%',
                                aspectRatio: ratio,
                                backgroundColor: colors.elevated,
                                borderWidth: isSelected ? 2 : 1,
                                borderColor: isSelected ? colors.gold : colors.border,
                                borderRadius: 3,
                                overflow: 'hidden',
                                position: 'relative',
                              }}
                            >
                              <LibraryImage
                                uri={
                                  resolveLibraryDisplayUrl(item) ||
                                  (item.url.startsWith('http') ? item.url : `${API_BASE}${item.url}`)
                                }
                                style={{ width: '100%', height: '100%' }}
                                resizeMode="cover"
                                accessibilityLabel={item.title || 'Catalog'}
                                onLoadSize={(w, h) => recordAspectRatio(item.id, w, h)}
                              />

                              {/* Selection Checkmark */}
                              {isSelectMode && (
                                <View
                                  style={{
                                    position: 'absolute',
                                    top: 6,
                                    right: 6,
                                    width: 22,
                                    height: 22,
                                    borderRadius: 11,
                                    backgroundColor: isSelected ? colors.gold : 'rgba(0,0,0,0.6)',
                                    borderWidth: 1,
                                    borderColor: isSelected ? colors.gold : '#FFF',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {isSelected && <Ionicons name="checkmark" size={14} color="#0B0B09" />}
                                </View>
                              )}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              )
            )}
          </View>
        )}

        {/* FAVOURITES TAB */}
        {tab === 'favourites' && (
          <View>
            {favorites.length === 0 ? (
              <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 28 }}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 4,
                    backgroundColor: colors.elevated,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Ionicons name="heart-outline" size={22} color={colors.muted} />
                </View>
                <Text
                  style={{
                    fontFamily: 'serif',
                    fontSize: 18,
                    color: colors.text,
                    textAlign: 'center',
                    marginBottom: 6,
                  }}
                >
                  No favourites yet.
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 13,
                    color: colors.muted,
                    textAlign: 'center',
                    lineHeight: 18,
                  }}
                >
                  Tap the heart icon on any masterwork in Discover to curate your private collection.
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
                {favsMasonry.map((colItems, colIdx) => (
                  <View key={colIdx} style={{ flex: 1 }}>
                    {colItems.map((fav) => {
                      const isSelected = !!selectedIds[fav.id];
                      const ratio = getArtworkRatio(fav);
                      return (
                        <Pressable
                          key={fav.id}
                          onPress={() => {
                            if (isSelectMode) {
                              toggleSelectId(fav.id);
                            } else {
                              router.push(`/art/${encodeURIComponent(fav.id)}` as any);
                            }
                          }}
                          onLongPress={() => handleLongPressCard(fav.id)}
                          style={{
                            marginBottom: 8,
                            opacity: isSelectMode && !isSelected ? 0.7 : 1,
                          }}
                        >
                          <View
                            style={{
                              width: '100%',
                              aspectRatio: ratio,
                              backgroundColor: colors.elevated,
                              borderWidth: isSelected ? 2 : 1,
                              borderColor: isSelected ? colors.gold : colors.border,
                              borderRadius: 3,
                              overflow: 'hidden',
                              position: 'relative',
                            }}
                          >
                            <Image
                              source={{ uri: fav.imageUrlLarge || fav.imageUrl }}
                              style={{ width: '100%', height: '100%' }}
                              resizeMode="cover"
                              onLoad={(e) => {
                                const { width: w, height: h } = e.nativeEvent.source;
                                if (w && h) recordAspectRatio(fav.id, w, h);
                              }}
                            />

                            {/* Selection Checkmark */}
                            {isSelectMode && (
                              <View
                                style={{
                                  position: 'absolute',
                                  top: 6,
                                  right: 6,
                                  width: 22,
                                  height: 22,
                                  borderRadius: 11,
                                  backgroundColor: isSelected ? colors.gold : 'rgba(0,0,0,0.6)',
                                  borderWidth: 1,
                                  borderColor: isSelected ? colors.gold : '#FFF',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {isSelected && <Ionicons name="checkmark" size={14} color="#0B0B09" />}
                              </View>
                            )}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Floating Squarish Gold Upload Button (When not in Select Mode) */}
      {!isSelectMode && (
        <Pressable
          onPress={handlePickAndUpload}
          disabled={uploading}
          style={{
            position: 'absolute',
            bottom: Math.max(insets.bottom, 16) + 72,
            right: 20,
            width: 48,
            height: 48,
            backgroundColor: colors.gold,
            borderRadius: 4,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
            elevation: 6,
          }}
          accessibilityLabel="Upload Media"
        >
          {uploading ? (
            <ActivityIndicator color="#0B0B09" size="small" />
          ) : (
            <Ionicons name="add" size={26} color="#0B0B09" />
          )}
        </Pressable>
      )}

      {/* Multi-Select Floating Action Dock (DELETE, HIDE ON FRAME, ADD TO PLAYLIST, CANCEL) */}
      {isSelectMode && (
        <View
          style={{
            position: 'absolute',
            bottom: Math.max(insets.bottom, 12) + 60,
            left: 16,
            right: 16,
            backgroundColor: colors.panel,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 4,
            padding: 12,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 10,
            elevation: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontFamily: fonts.mono, fontSize: 10.5, letterSpacing: 1, color: colors.gold, textTransform: 'uppercase', fontWeight: '500' }}>
              {selectedCount} ITEM{selectedCount === 1 ? '' : 'S'} SELECTED
            </Text>
            <Pressable onPress={exitSelectMode}>
              <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: colors.muted, textTransform: 'uppercase' }}>
                CANCEL
              </Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {tab === 'favourites' ? (
              <>
                {/* Remove from Favourites */}
                <Pressable
                  onPress={handleRemoveFavoritesSelected}
                  disabled={selectedCount === 0}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(229, 115, 115, 0.12)',
                    borderWidth: 1,
                    borderColor: colors.danger,
                    paddingVertical: 10,
                    borderRadius: 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: selectedCount === 0 ? 0.4 : 1,
                  }}
                >
                  <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, letterSpacing: 0.8, color: colors.danger, textTransform: 'uppercase', fontWeight: '500' }}>
                    UNFAVORITE
                  </Text>
                </Pressable>

                {/* Add to Playlist */}
                <Pressable
                  onPress={handleAddToPlaylistSelected}
                  disabled={selectedCount === 0}
                  style={{
                    flex: 1.2,
                    backgroundColor: colors.goldMuted,
                    borderWidth: 1,
                    borderColor: colors.gold,
                    paddingVertical: 10,
                    borderRadius: 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: selectedCount === 0 ? 0.4 : 1,
                  }}
                >
                  <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, letterSpacing: 0.8, color: colors.gold, textTransform: 'uppercase', fontWeight: '500' }}>
                    + PLAYLIST
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                {/* Delete */}
                <Pressable
                  onPress={handleDeleteSelected}
                  disabled={selectedCount === 0}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(229, 115, 115, 0.12)',
                    borderWidth: 1,
                    borderColor: colors.danger,
                    paddingVertical: 10,
                    borderRadius: 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: selectedCount === 0 ? 0.4 : 1,
                  }}
                >
                  <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, letterSpacing: 0.8, color: colors.danger, textTransform: 'uppercase', fontWeight: '500' }}>
                    DELETE
                  </Text>
                </Pressable>

                {/* Archive or Unarchive depending on History filter */}
                <Pressable
                  onPress={showArchived ? handleUnarchiveSelected : handleArchiveSelected}
                  disabled={selectedCount === 0}
                  style={{
                    flex: 1.2,
                    backgroundColor: showArchived ? colors.goldMuted : colors.elevated,
                    borderWidth: 1,
                    borderColor: showArchived ? colors.gold : colors.border,
                    paddingVertical: 10,
                    borderRadius: 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: selectedCount === 0 ? 0.4 : 1,
                  }}
                >
                  <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, letterSpacing: 0.8, color: showArchived ? colors.gold : colors.text, textTransform: 'uppercase', fontWeight: '500' }}>
                    {showArchived ? 'UNARCHIVE' : 'ARCHIVE'}
                  </Text>
                </Pressable>

                {/* Add to Playlist */}
                <Pressable
                  onPress={handleAddToPlaylistSelected}
                  disabled={selectedCount === 0 || showArchived}
                  style={{
                    flex: 1.2,
                    backgroundColor: colors.goldMuted,
                    borderWidth: 1,
                    borderColor: colors.gold,
                    paddingVertical: 10,
                    borderRadius: 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: selectedCount === 0 || showArchived ? 0.4 : 1,
                  }}
                >
                  <Text style={{ fontFamily: fonts.mono, fontSize: 9.5, letterSpacing: 0.8, color: colors.gold, textTransform: 'uppercase', fontWeight: '500' }}>
                    + PLAYLIST
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      )}

      {/* Send Media Sheet */}
      <SendMediaToFrameSheet
        visible={!!selectedMedia}
        onClose={() => setSelectedMedia(null)}
        mediaId={selectedMedia?.id || null}
        resultUrl={
          selectedMedia?.url
            ? selectedMedia.url.startsWith('http')
              ? selectedMedia.url
              : `${API_BASE}${selectedMedia.url.startsWith('/') ? '' : '/'}${selectedMedia.url}`
            : null
        }
        mime={selectedMedia?.mime}
        frames={frames}
      />

      {/* Send Artwork Sheet */}
      <SendToFrameSheet
        visible={sendArtworkItems.length > 0}
        onClose={() => setSendArtworkItems([])}
        artworks={sendArtworkItems}
        frames={frames}
      />
    </View>
  );
}
