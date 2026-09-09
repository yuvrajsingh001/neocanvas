import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { api, API_BASE } from '../../lib/api';
import { userFacingError, userFacingFrameError } from '../../lib/userFacingError';
import { appendPickerAsset } from '../../lib/mediaUpload';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { SegmentedControl } from '../../components/ui/OptionControls';
import { Chip } from '../../components/ui/Chip';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import { Screen } from '../../components/ui/Screen';
import { VideoPoster } from '../../components/ui/VideoPoster';
import { MediaVideo } from '../../components/ui/MediaVideo';
import { LibraryImage } from '../../components/ui/LibraryImage';
import { getLocalFrame, type StoredLocalFrame } from '../../lib/localFrames';
import {
  localDeleteMedia,
  localGetSettings,
  localPutSettings,
  localSync,
  localUploadAsset,
  resolveLocalSyncMediaUrl,
  type DisplayMode,
} from '../../lib/localFrameClient';
type Media = {
  id: string;
  mime: string;
  url: string;
  kind: string;
  createdAt: number;
  artworkId?: string | null;
  artworkOrientation?: string | null;
  artworkWidth?: number | null;
  artworkHeight?: number | null;
  title?: string | null;
  artist?: string | null;
  prompt?: string | null;
};

type HistoryCategory = 'ai' | 'phone' | 'catalog';
type HistoryFilter = 'all' | HistoryCategory;

function inferKind(from?: string | null, kind?: string | null): string {
  if (kind === 'ai' || kind === 'phone' || kind === 'catalog') return kind;
  const f = (from || '').toLowerCase();
  if (f === 'catalog') return 'catalog';
  if (f === 'ai') return 'ai';
  return 'phone';
}

const INTERVAL_OPTIONS = [
  { value: '5', label: '5s' },
  { value: '10', label: '10s' },
  { value: '15', label: '15s' },
  { value: '30', label: '30s' },
  { value: '60', label: '1m' },
  { value: '300', label: '5m' },
] as const;

export default function FrameDetailScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [historyFilters, setHistoryFilters] = useState<Set<HistoryFilter>>(() => new Set(['all']));
  const [localFrame, setLocalFrame] = useState<StoredLocalFrame | null>(null);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('slideshow');
  const [pinnedMediaId, setPinnedMediaId] = useState<string | null>(null);
  const [intervalSeconds, setIntervalSeconds] = useState(12);
  const [savingDisplay, setSavingDisplay] = useState(false);
  const [previewItem, setPreviewItem] = useState<Media | null>(null);

  // Multi-select state
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [aspectRatios, setAspectRatios] = useState<Record<string, number>>({});

  const recordAspectRatio = useCallback((itemId: string, width: number, height: number) => {
    if (width > 0 && height > 0) {
      const ratio = width / height;
      setAspectRatios((prev) => {
        if (Math.abs((prev[itemId] || 0) - ratio) < 0.01) return prev;
        return { ...prev, [itemId]: ratio };
      });
    }
  }, []);

  function toggleSelectMode() {
    if (isSelectMode) exitSelectMode();
    else setIsSelectMode(true);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const local = await getLocalFrame(String(id));
      setLocalFrame(local);

      if (local) {
        const [data, settings] = await Promise.all([
          localSync(local),
          localGetSettings(local).catch(() => null),
        ]);
        if (settings) {
          const mode = settings.displayMode === 'focus' ? 'focus' : 'slideshow';
          setDisplayMode(mode);
          setPinnedMediaId(settings.pinnedMediaId || null);
          if (typeof settings.intervalSeconds === 'number') {
            setIntervalSeconds(settings.intervalSeconds);
          }
        }
        const list: Media[] = (data.media || []).map((m) => {
          const kind = inferKind(m.from, m.kind);
          return {
            id: m.id,
            mime: m.mime || 'image/jpeg',
            url: resolveLocalSyncMediaUrl(local, m),
            kind,
            createdAt: m.createdAt || Date.now(),
            title: m.caption || null,
            prompt: m.from || null,
            artworkId: kind === 'catalog' ? m.id : null,
          };
        });
        setMedia(list);
        list.forEach((m) => {
          if (!m.mime.startsWith('video/') && m.url) {
            Image.getSize(m.url, (w, h) => recordAspectRatio(m.id, w, h), () => {});
          }
        });
        return;
      }

      const data = await api<{ media: Media[] }>(
        `/api/media/library?frameDeviceId=${encodeURIComponent(String(id))}`,
      );
      const list = (data.media || []).map((m) => ({
        ...m,
        kind: inferKind((m as any).from, m.kind),
        url:
          m.url && m.url.startsWith('http')
            ? m.url
            : m.url
              ? `${API_BASE}${m.url.startsWith('/') ? m.url : `/${m.url}`}`
              : '',
      }));
      setMedia(list);

      list.forEach((m) => {
        if (m.artworkWidth && m.artworkHeight && m.artworkWidth > 0 && m.artworkHeight > 0) {
          recordAspectRatio(m.id, m.artworkWidth, m.artworkHeight);
        } else if (!m.mime.startsWith('video/') && m.url) {
          Image.getSize(m.url, (w, h) => recordAspectRatio(m.id, w, h), () => {});
        }
      });
    } catch (e: any) {
      setMedia([]);
      if (Platform.OS !== 'web') {
        Alert.alert('Could not load frame', userFacingFrameError(e));
      }
    } finally {
      setLoading(false);
    }
  }, [id, recordAspectRatio]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function toggleSelectId(itemId: string) {
    setSelectedIds((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  }

  function handleLongPressCard(itemId: string) {
    if (!isSelectMode) {
      setIsSelectMode(true);
      setSelectedIds({ [itemId]: true });
    }
  }

  async function patchDisplay(patch: {
    displayMode?: DisplayMode;
    pinnedMediaId?: string | null;
    intervalSeconds?: number;
  }) {
    if (!localFrame) return;
    setSavingDisplay(true);
    try {
      const next = await localPutSettings(localFrame, patch);
      setDisplayMode(next.displayMode === 'focus' ? 'focus' : 'slideshow');
      setPinnedMediaId(next.pinnedMediaId || null);
      if (typeof next.intervalSeconds === 'number') setIntervalSeconds(next.intervalSeconds);
    } catch (e: any) {
      Alert.alert('Display', userFacingFrameError(e));
    } finally {
      setSavingDisplay(false);
    }
  }

  function setFocusOnItem(itemId: string) {
    if (!localFrame) return;
    if (Platform.OS === 'web') {
      void patchDisplay({ displayMode: 'focus', pinnedMediaId: itemId });
      return;
    }
    Alert.alert('Focus', 'Hold this image on the frame?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Set Focus',
        onPress: () => void patchDisplay({ displayMode: 'focus', pinnedMediaId: itemId }),
      },
    ]);
  }

  function exitSelectMode() {
    setIsSelectMode(false);
    setSelectedIds({});
  }

  async function executeBatchRemove(ids: string[]) {
    try {
      if (localFrame) {
        for (const mediaId of ids) {
          await localDeleteMedia(localFrame, mediaId);
        }
      } else {
        for (const mediaId of ids) {
          await api(`/api/media/${mediaId}/remove-from-frame`, { method: 'POST' }).catch(() => {});
        }
      }
      exitSelectMode();
      load();
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || 'Could not remove selected items');
      } else {
        Alert.alert('Error', userFacingFrameError(e));
      }
    }
  }

  function handleBatchRemove() {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return;

    if (Platform.OS === 'web') {
      const ok = typeof window !== 'undefined' && window.confirm
        ? window.confirm(`Remove ${ids.length} selected item${ids.length === 1 ? '' : 's'} from this frame?`)
        : true;
      if (ok) {
        executeBatchRemove(ids);
      }
      return;
    }

    Alert.alert(
      'Remove from Frame',
      `Remove ${ids.length} selected item${ids.length === 1 ? '' : 's'} from this frame?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => executeBatchRemove(ids),
        },
      ],
    );
  }

  async function handleBatchHide() {
    const ids = Object.keys(selectedIds).filter((k) => selectedIds[k]);
    if (!ids.length) return;

    if (localFrame) {
      // Local frames have no hide — remove instead
      await executeBatchRemove(ids);
      return;
    }

    try {
      for (const mediaId of ids) {
        await api(`/api/media/${mediaId}/hide-on-frame`, { method: 'POST' }).catch(() => {});
      }
      if (Platform.OS === 'web') {
        window.alert(`Hidden ${ids.length} selected item${ids.length === 1 ? '' : 's'} from frame`);
      } else {
        Alert.alert('Hidden', `Hidden ${ids.length} selected item${ids.length === 1 ? '' : 's'} from frame`);
      }
      exitSelectMode();
      load();
    } catch (e: any) {
      if (Platform.OS === 'web') {
        window.alert(e.message || 'Could not hide selected items');
      } else {
        Alert.alert('Error', e.message || 'Could not hide selected items');
      }
    }
  }

  async function handleUpload() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please allow photo access to upload.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.length) return;

    setUploading(true);
    try {
      if (localFrame) {
        for (const asset of res.assets) {
          await localUploadAsset(localFrame, asset, { from: 'companion' });
        }
      } else {
        for (const asset of res.assets) {
          const form = new FormData();
          await appendPickerAsset(form, 'file', asset);
          form.append('frameDeviceId', String(id));
          await api('/api/media/upload', { method: 'POST', formData: form });
        }
      }
      await load();
    } catch (e: any) {
      Alert.alert(
        'Upload failed',
        localFrame ? userFacingFrameError(e) : userFacingError(e),
      );
    } finally {
      setUploading(false);
    }
  }

  function getMediaRatio(item: Media): number {
    if (aspectRatios[item.id]) {
      return Math.max(0.45, Math.min(2.2, aspectRatios[item.id]));
    }
    if (item.artworkWidth && item.artworkHeight && item.artworkWidth > 0 && item.artworkHeight > 0) {
      return Math.max(0.45, Math.min(2.2, item.artworkWidth / item.artworkHeight));
    }
    if (item.mime?.startsWith('video/')) return 16 / 9;

    const p = (item.prompt || '').toLowerCase();
    if (p.includes('portrait') || p.includes('9:16') || p.includes('9/16') || p.includes('tall')) return 9 / 16;
    if (p.includes('landscape') || p.includes('16:9') || p.includes('16/9') || p.includes('wide')) return 16 / 9;
    if (p.includes('square') || p.includes('1:1')) return 1;

    if (item.kind === 'catalog') return 0.78;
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

  function toggleHistoryFilter(next: HistoryFilter) {
    setHistoryFilters((prev) => {
      if (next === 'all') return new Set(['all']);
      const withoutAll = new Set([...prev].filter((f) => f !== 'all')) as Set<HistoryFilter>;
      if (withoutAll.has(next)) withoutAll.delete(next);
      else withoutAll.add(next);
      if (withoutAll.size === 0) return new Set(['all']);
      if (withoutAll.has('ai') && withoutAll.has('phone') && withoutAll.has('catalog')) {
        return new Set(['all']);
      }
      return withoutAll;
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

  const aiMedia = useMemo(() => media.filter((m) => m.kind === 'ai'), [media]);
  const phoneMedia = useMemo(
    () => media.filter((m) => m.kind !== 'ai' && m.kind !== 'catalog'),
    [media],
  );
  const catalogMedia = useMemo(() => media.filter((m) => m.kind === 'catalog'), [media]);

  const list = useMemo(() => {
    return media.filter((m) => {
      if (m.kind === 'ai') return showAi;
      if (m.kind === 'catalog') return showCatalog;
      return showPhone;
    });
  }, [media, showAi, showPhone, showCatalog]);

  const masonryColumns = useMemo(() => {
    return splitIntoColumns<Media>(list, getMediaRatio);
  }, [list, aspectRatios]);

  const selectedCount = Object.values(selectedIds).filter(Boolean).length;


  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{
          paddingHorizontal: 16,
          paddingVertical: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 2,
            backgroundColor: colors.elevated,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.border,
          }}
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text
          style={{
            fontFamily: fonts.mono,
            fontSize: 10,
            letterSpacing: 2,
            color: colors.muted,
            textTransform: 'uppercase',
            flex: 1,
            textAlign: 'center',
          }}
          numberOfLines={1}
        >
          {localFrame?.name || 'Frame'}
        </Text>
        <Pressable onPress={toggleSelectMode} hitSlop={8} accessibilityRole="button">
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              letterSpacing: 1,
              color: isSelectMode ? colors.gold : colors.muted,
            }}
          >
            {isSelectMode ? 'CANCEL' : 'SELECT'}
          </Text>
        </Pressable>
      </View>

      <Screen brand={false} style={{ flex: 1 }}>
        <View style={{ marginBottom: 12, marginTop: 4 }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontWeight: '600',
              letterSpacing: 1.5,
              color: colors.gold,
              textTransform: 'uppercase',
            }}
          >
            {isSelectMode ? `${selectedCount} selected` : 'On this frame'}
          </Text>
        </View>

        {localFrame && !isSelectMode ? (
          <View
            style={{
              marginBottom: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              backgroundColor: colors.elevated,
              gap: 12,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.mono,
                letterSpacing: 1.2,
                color: colors.muted,
                textTransform: 'uppercase',
              }}
            >
              Display
            </Text>
            <SegmentedControl
              options={[
                { value: 'slideshow', label: 'Slideshow' },
                { value: 'focus', label: 'Focus' },
              ]}
              value={displayMode}
              onChange={(mode) => {
                if (mode === 'focus') {
                  const idToPin = pinnedMediaId || media[0]?.id;
                  if (!idToPin) {
                    Alert.alert('Focus', 'Upload a photo first.');
                    return;
                  }
                  void patchDisplay({ displayMode: 'focus', pinnedMediaId: idToPin });
                } else {
                  void patchDisplay({ displayMode: 'slideshow' });
                }
              }}
            />
            {displayMode === 'focus' ? (
              <Text style={{ fontFamily: fonts.sans, color: colors.muted, lineHeight: 18 }}>
                Holding one image on the wall. Tap a photo below to change Focus.
              </Text>
            ) : (
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    fontFamily: fonts.mono,
                    letterSpacing: 1,
                    color: colors.muted,
                    textTransform: 'uppercase',
                  }}
                >
                  Interval
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {INTERVAL_OPTIONS.map((opt) => {
                    const selected = String(intervalSeconds) === opt.value;
                    return (
                      <Chip
                        key={opt.value}
                        compact
                        label={opt.label}
                        active={selected}
                        onPress={() => {
                          if (!savingDisplay) void patchDisplay({ intervalSeconds: Number(opt.value) });
                        }}
                      />
                    );
                  })}
                </View>
              </View>
            )}
            {savingDisplay ? <ActivityIndicator color={colors.gold} /> : null}
          </View>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 12,
          }}
        >
          {(
            [
              { key: 'all' as const, label: `All (${media.length})` },
              { key: 'ai' as const, label: `AI (${aiMedia.length})` },
              { key: 'phone' as const, label: `Phone (${phoneMedia.length})` },
              { key: 'catalog' as const, label: `Catalog (${catalogMedia.length})` },
            ] as const
          ).map((chip) => (
            <Chip
              key={chip.key}
              compact
              label={chip.label}
              active={filterChipActive(chip.key)}
              onPress={() => toggleHistoryFilter(chip.key)}
            />
          ))}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />
        ) : list.length === 0 ? (
          <Text style={{ marginTop: 40, textAlign: 'center', color: colors.muted }}>
            No media on this frame for the selected filters.
          </Text>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: 8,
              paddingBottom: isSelectMode ? 120 : 100,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                paddingHorizontal: 14,
                gap: 8,
              }}
            >
              {masonryColumns.map((colItems, colIdx) => (
                <View key={colIdx} style={{ flex: 1 }}>
                  {colItems.map((item) => {
                    const hasUrl = !!(item.url && item.url.length > 0);
                    const uri = item.url || '';
                    const isVideo = item.mime.startsWith('video/');
                    const fromGallery = item.kind !== 'catalog';
                    const artId = item.artworkId;
                    const isSelected = !!selectedIds[item.id];
                    const ratio = getMediaRatio(item);

                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          if (isSelectMode) {
                            toggleSelectId(item.id);
                          } else if (localFrame && displayMode === 'focus') {
                            setFocusOnItem(item.id);
                          } else if (item.kind === 'catalog') {
                            const artId = item.artworkId || item.id;
                            router.push(`/art/${encodeURIComponent(artId)}`);
                          } else if (item.kind === 'ai') {
                            router.push(`/ai/${encodeURIComponent(item.id)}`);
                          } else if (localFrame) {
                            setPreviewItem(item);
                          } else if (fromGallery) {
                            router.push(`/media/${encodeURIComponent(item.id)}`);
                          } else if (artId) {
                            router.push(`/art/${encodeURIComponent(artId)}`);
                          }
                        }}
                        onLongPress={() => {
                          if (localFrame && displayMode === 'focus' && !isSelectMode) {
                            setFocusOnItem(item.id);
                            return;
                          }
                          handleLongPressCard(item.id);
                        }}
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
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {!hasUrl ? (
                            <View style={{ alignItems: 'center', padding: 8 }}>
                              <Ionicons
                                name={isVideo ? 'videocam-outline' : 'image-outline'}
                                size={28}
                                color={colors.muted}
                              />
                              <Text
                                style={{
                                  fontFamily: fonts.mono,
                                  fontSize: 9,
                                  color: colors.muted,
                                  marginTop: 6,
                                  textAlign: 'center',
                                }}
                                numberOfLines={2}
                              >
                                {item.title || item.id}
                              </Text>
                            </View>
                          ) : isVideo ? (
                            <VideoPoster uri={uri} accessibilityLabel={item.title || item.prompt || 'Video'} />
                          ) : (
                            <LibraryImage
                              uri={uri}
                              style={{ width: '100%', height: '100%' }}
                              resizeMode="cover"
                              accessibilityLabel={item.title || item.prompt || 'Media'}
                              onLoadSize={(w, h) => recordAspectRatio(item.id, w, h)}
                            />
                          )}

                          {isVideo && hasUrl && (
                            <View
                              style={{
                                position: 'absolute',
                                top: 6,
                                left: 6,
                                backgroundColor: 'rgba(0,0,0,0.65)',
                                paddingHorizontal: 5,
                                paddingVertical: 2,
                                borderRadius: 2,
                              }}
                            >
                              <Text
                                style={{
                                  fontFamily: fonts.mono,
                                  fontSize: 7.5,
                                  color: '#EDE9E0',
                                  textTransform: 'uppercase',
                                }}
                              >
                                VIDEO
                              </Text>
                            </View>
                          )}

                          {localFrame && displayMode === 'focus' && pinnedMediaId === item.id && !isSelectMode ? (
                            <View
                              style={{
                                position: 'absolute',
                                top: 6,
                                right: 6,
                                backgroundColor: colors.gold,
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                                borderRadius: 2,
                              }}
                            >
                              <Text
                                style={{
                                  fontFamily: fonts.mono,
                                  fontSize: 8,
                                  color: '#0B0B09',
                                  textTransform: 'uppercase',
                                  fontWeight: '700',
                                }}
                              >
                                Focus
                              </Text>
                            </View>
                          ) : null}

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
          </ScrollView>
        )}
      </Screen>

      {isSelectMode && (
        <View
          style={{
            position: 'absolute',
            bottom: Math.max(insets.bottom, 16) + 8,
            left: 20,
            right: 20,
            backgroundColor: colors.panel,
            borderWidth: 1,
            borderColor: colors.gold,
            borderRadius: 16,
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 100,
            gap: 8,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.mono,
              letterSpacing: 1.2,
              color: colors.gold,
              fontWeight: '600',
              textTransform: 'uppercase',
              flexShrink: 1,
            }}
          >
            {selectedCount} selected
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Button
              label="Remove"
              variant="danger"
              disabled={selectedCount === 0}
              onPress={handleBatchRemove}
              style={{ paddingVertical: 8, paddingHorizontal: 12 }}
            />
            <Button
              label="Hide"
              variant="secondary"
              disabled={selectedCount === 0}
              onPress={() => {
                void handleBatchHide();
              }}
              style={{ paddingVertical: 8, paddingHorizontal: 12 }}
            />
            <IconButton icon="close" size="sm" onPress={exitSelectMode} accessibilityLabel="Cancel selection" />
          </View>
        </View>
      )}

      {!isSelectMode ? (
        <Pressable
          onPress={() => {
            void handleUpload();
          }}
          disabled={uploading}
          accessibilityRole="button"
          accessibilityLabel="Add image from gallery"
          style={{
            position: 'absolute',
            right: 20,
            bottom: Math.max(insets.bottom, 16) + 8,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: colors.gold,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: uploading ? 0.6 : 1,
          }}
        >
          {uploading ? (
            <ActivityIndicator color={colors.onGold} />
          ) : (
            <Ionicons name="add" size={28} color={colors.onGold} />
          )}
        </Pressable>
      ) : null}

      <Modal
        visible={!!previewItem}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewItem(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.92)',
            justifyContent: 'center',
            paddingHorizontal: 16,
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          <IconButton
            icon="close"
            tone="onMedia"
            onPress={() => setPreviewItem(null)}
            accessibilityLabel="Close preview"
            style={{ alignSelf: 'flex-end', marginBottom: 8 }}
          />
          {previewItem?.url ? (
            previewItem.mime.startsWith('video/') ? (
              <MediaVideo uri={previewItem.url} accessibilityLabel={previewItem.title || 'Preview'} />
            ) : (
              <LibraryImage
                uri={previewItem.url}
                style={{ width: '100%', flex: 1, maxHeight: '80%' }}
                resizeMode="contain"
                accessibilityLabel={previewItem.title || 'Preview'}
              />
            )
          ) : null}
          {displayMode === 'focus' && previewItem && localFrame ? (
            <Button
              className="mt-4"
              label="Set focus"
              onPress={() => {
                const idToFocus = previewItem.id;
                setPreviewItem(null);
                setFocusOnItem(idToFocus);
              }}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
