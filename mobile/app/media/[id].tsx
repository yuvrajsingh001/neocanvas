import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getEdit, previewUriForEdit } from '../../lib/imageEdit/editStore';
import { probeImageDimensions } from '../../lib/imageEdit/editDefaults';
import { openImageEditor } from '../../lib/imageEdit/navigate';
import type { ImageEditState } from '../../lib/imageEdit/types';
import { api, API_BASE } from '../../lib/api';
import { getFavorites, toggleFavorite } from '../../lib/libraryStore';
import { listLibraryItems } from '../../lib/libraryItems';
import { resolveLibraryDisplayUrl } from '../../lib/sendMedia';
import type { Artwork } from '../../lib/artic';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import { MediaVideo } from '../../components/ui/MediaVideo';
import { LibraryImage } from '../../components/ui/LibraryImage';
import { SendMediaToFrameSheet } from '../../components/ui/SendMediaToFrameSheet';
import { listFramesForSend } from '../../lib/frames';
import type { FrameRef } from '../../lib/sendArt';

type Media = {
  id: string;
  mime: string;
  url: string;
  kind: string;
  frameDeviceId?: string | null;
  createdAt?: number;
  prompt?: string | null;
  title?: string | null;
  thumbnailUrl?: string | null;
};

export default function MediaDetailScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const rawId = useLocalSearchParams<{ id: string | string[] }>().id;
  const id = decodeURIComponent(Array.isArray(rawId) ? rawId[0] : rawId || '');
  const [media, setMedia] = useState<Media | null>(null);
  const [frames, setFrames] = useState<FrameRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendOpen, setSendOpen] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const [editState, setEditState] = useState<ImageEditState | null>(null);
  const [aspectRatio, setAspectRatio] = useState(3 / 4);
  const [copied, setCopied] = useState(false);
  const [isFav, setIsFav] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mediaRes, cloudItems, userFrames, favs] = await Promise.all([
        api<{ media: Media[] }>('/api/media/library').catch(() => ({ media: [] as Media[] })),
        listLibraryItems().catch(() => []),
        listFramesForSend().catch(() => [] as FrameRef[]),
        getFavorites(),
      ]);
      const fromExpress = mediaRes.media.find((m) => m.id === id) || null;
      const fromCloud = cloudItems.find((m) => m.id === id || m.sourceJobId === id) || null;
      const item: Media | null = fromExpress
        ? fromExpress
        : fromCloud
          ? {
              id: fromCloud.id,
              mime: fromCloud.mime,
              url: fromCloud.url,
              kind: fromCloud.kind,
              createdAt: fromCloud.createdAt,
              prompt: fromCloud.prompt,
              title: fromCloud.title,
              thumbnailUrl: fromCloud.thumbnailUrl,
            }
          : null;
      if (!item) {
        Alert.alert('Not found', 'This media could not be located in your library.');
        router.back();
        return;
      }
      setMedia(item);
      setFrames(userFrames);
      setIsFav(favs.some((f) => f.id === item.id));
      const edit = await getEdit('media', item.id);
      setEdited(!!edit);
      setPreviewUri(edit ? previewUriForEdit(edit) : null);
      setEditState(edit?.state ?? null);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not load media');
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const frameName = media?.frameDeviceId
    ? frames.find((f) => f.deviceId === media.frameDeviceId)?.name || 'Canvas'
    : null;
  const uri =
    previewUri ||
    resolveLibraryDisplayUrl(media || {}) ||
    (media?.url != null
      ? media.url.startsWith('http')
        ? media.url
        : `${API_BASE}${media.url}`
      : '');
  const isVideo = !!media?.mime?.startsWith('video/');
  const displayUri = uri;

  useEffect(() => {
    if (!media || !displayUri || isVideo) return;
    let alive = true;
    probeImageDimensions(displayUri)
      .then((dims) => {
        if (alive && dims && dims.h > 0) setAspectRatio(dims.w / dims.h);
      })
      .catch(() => {
        /* keep default aspect */
      });
    return () => {
      alive = false;
    };
  }, [media, displayUri, isVideo]);

  async function handleToggleFavorite() {
    if (!media) return;
    const asArtwork: Artwork = {
      id: media.id,
      aicId: 0,
      title: media.title || (media.kind === 'ai' ? 'AI Masterwork' : 'Personal Media'),
      artist: media.kind === 'ai' ? 'NeoCanvas AI' : 'Vault Upload',
      imageUrl: displayUri,
      imageUrlLarge: displayUri,
      date: new Date(media.createdAt || Date.now()).getFullYear().toString(),
      medium: isVideo ? 'Video' : 'Digital',
      department: media.kind === 'ai' ? 'AI Studio' : 'Phone Vault',
      place: 'Studio',
      type: media.kind === 'ai' ? 'AI Art' : 'Photography',
      credit: 'Private Collection',
      sourceUrl: displayUri,
      sourceName: 'NeoCanvas Vault',
    };
    const next = await toggleFavorite(asArtwork);
    setIsFav(next.some((f) => f.id === media.id));
  }

  async function handleDelete() {
    if (!media) return;
    Alert.alert(
      'Remove Media',
      'Are you sure you want to remove this piece from your vault?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await api(`/api/media/${media.id}`, { method: 'DELETE' });
              router.back();
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Could not remove media');
            }
          },
        },
      ],
    );
  }

  function handleCopyPrompt() {
    if (!media?.prompt) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    Alert.alert('Prompt Copied', 'Prompt copied to clipboard.');
  }

  const kindLabel = isVideo
    ? 'Video vault'
    : media?.kind === 'ai'
      ? 'AI generation'
      : media?.kind === 'catalog'
        ? 'Catalog piece'
        : 'Phone vault';


  if (loading || !media) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={colors.gold} size="small" />
      </View>
    );
  }

  const frameBorderColor = scheme === 'dark' ? '#EDE9E0' : '#C4A265';
  const innerMatBorderColor = scheme === 'dark' ? 'rgba(237, 233, 224, 0.45)' : 'rgba(196, 162, 101, 0.55)';
  const frameBg = scheme === 'dark' ? '#141412' : '#F7F5F0';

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
          }}
        >
          Media
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <IconButton
            icon={isFav ? 'heart' : 'heart-outline'}
            onPress={() => {
              void handleToggleFavorite();
            }}
            accessibilityLabel={isFav ? 'Unfavorite' : 'Favorite'}
          />
          <IconButton
            icon="trash-outline"
            tone="danger"
            onPress={() => {
              void handleDelete();
            }}
            accessibilityLabel="Delete"
          />
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={{
            fontFamily: fonts.mono,
            letterSpacing: 2,
            color: colors.muted,
            textTransform: 'uppercase',
            marginBottom: 12,
          }}
        >
          {kindLabel}
        </Text>

        <View
          style={{
            width: '100%',
            backgroundColor: frameBg,
            borderRadius: 4,
            borderWidth: 2,
            borderColor: frameBorderColor,
            padding: 10,
            overflow: 'hidden',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: scheme === 'dark' ? 0.45 : 0.15,
            shadowRadius: 16,
            elevation: 8,
          }}
        >
          <View
            style={{
              borderWidth: 1,
              borderColor: innerMatBorderColor,
              borderRadius: 2,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isVideo ? (
              <MediaVideo uri={uri} accessibilityLabel="Generated video" crop={editState} />
            ) : (
              <LibraryImage
                uri={displayUri}
                style={{ width: '100%', aspectRatio, maxHeight: 460 }}
                resizeMode="contain"
                accessibilityLabel="Media preview"
              />
            )}
          </View>
        </View>

        {edited ? (
          <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="sparkles" size={12} color={colors.gold} style={{ marginRight: 6 }} />
            <Text
              style={{
                fontFamily: fonts.mono,
                color: colors.gold,
                letterSpacing: 1,
                textTransform: 'uppercase',
              }}
            >
              Custom crop & color profile applied
            </Text>
          </View>
        ) : null}

        <View style={{ marginTop: 20, marginBottom: 16 }}>
          <Text style={{ fontFamily: 'serif', fontWeight: '700', color: colors.text }}>
            {media.kind === 'ai'
              ? media.title || 'AI Masterwork'
              : media.kind === 'catalog'
                ? media.title || 'Museum Piece'
                : isVideo
                  ? media.title || 'Personal Video'
                  : media.title || 'Personal Photo'}
          </Text>
          <Text style={{ fontFamily: fonts.mono, color: colors.muted, marginTop: 6 }}>
            {frameName ? `Active on ${frameName}` : 'Stored in private vault'}
            {media.createdAt
              ? ` · ${new Date(media.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}`
              : ''}
          </Text>
        </View>

        {media.kind === 'ai' && media.prompt ? (
          <View
            style={{
              backgroundColor: colors.panel,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              padding: 14,
              marginBottom: 20,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
                flexWrap: 'wrap',
                gap: 8,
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
                Synthesis prompt
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Button
                  label="See chat"
                  variant="ghost"
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/create',
                      params: { prompt: media.prompt || '', mediaId: media.id },
                    })
                  }
                  style={{ paddingVertical: 8, paddingHorizontal: 10 }}
                />
                <Button
                  label={copied ? 'Copied' : 'Copy'}
                  variant="ghost"
                  onPress={handleCopyPrompt}
                  style={{ paddingVertical: 8, paddingHorizontal: 10 }}
                />
              </View>
            </View>
            <Text style={{ fontFamily: fonts.sans, lineHeight: 18, color: colors.text }}>
              {media.prompt}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View
        style={{
          backgroundColor: colors.panel,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 14),
          gap: 10,
        }}
      >
        <Button
          label={frameName ? `On canvas (${frameName})` : 'Send to canvas'}
          variant={frameName ? 'outline-gold' : 'primary'}
          onPress={() => setSendOpen(true)}
        />
        <Button
          label="Edit"
          onPress={() =>
            openImageEditor({
              sourceType: 'media',
              sourceId: media.id,
              imageUrl: uri,
              title: isVideo ? 'Your video' : 'Your upload',
              mediaKind: isVideo ? 'video' : 'image',
            })
          }
        />
      </View>

      <SendMediaToFrameSheet
        visible={sendOpen}
        mediaId={media.id}
        mediaLabel={media.prompt || media.title || undefined}
        resultUrl={
          media.url
            ? /^https?:\/\//i.test(media.url)
              ? media.url
              : `${API_BASE}${media.url.startsWith('/') ? media.url : `/${media.url}`}`
            : null
        }
        mime={media.mime}
        frames={frames}
        onClose={() => setSendOpen(false)}
        onSent={() => {
          setSendOpen(false);
          load();
        }}
      />
    </View>
  );
}
