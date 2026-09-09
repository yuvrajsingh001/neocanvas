import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { getArtwork, type Artwork } from '../../lib/artic';
import { getEdit, previewUriForEdit } from '../../lib/imageEdit/editStore';
import { openImageEditor } from '../../lib/imageEdit/navigate';
import { getFavorites, toggleFavorite } from '../../lib/libraryStore';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import { SendToFrameSheet } from '../../components/ui/SendToFrameSheet';
import { listFramesForSend } from '../../lib/frames';
import type { FrameRef } from '../../lib/sendArt';

export default function ArtDetailScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const rawId = useLocalSearchParams<{ id: string | string[] }>().id;
  const id = decodeURIComponent(Array.isArray(rawId) ? rawId[0] : rawId || '');
  const [art, setArt] = useState<Artwork | null>(null);
  const [loading, setLoading] = useState(true);
  const [fav, setFav] = useState(false);
  const [frames, setFrames] = useState<FrameRef[]>([]);
  const [sendOpen, setSendOpen] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const [onFrameNames, setOnFrameNames] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        try {
          const piece = await getArtwork(id);
          if (!alive) return;
          setArt(piece);
          const favs = await getFavorites();
          setFav(favs.some((a) => a.id === piece.id));
          const edit = await getEdit('art', piece.id);
          setEdited(!!edit);
          setPreviewUri(edit ? previewUriForEdit(edit) : null);
          try {
            const [userFrames, mediaRes] = await Promise.all([
              listFramesForSend().catch(() => [] as FrameRef[]),
              api<{ media: Array<{ id: string; artworkId?: string | null; frameDeviceId?: string | null }> }>('/api/media/library').catch(() => ({ media: [] })),
            ]);
            if (alive) {
              setFrames(userFrames);
              const matching = (mediaRes.media || []).filter(
                (m) => m.artworkId === piece.id || m.id === piece.id,
              );
              const names: string[] = [];
              for (const m of matching) {
                if (m.frameDeviceId) {
                  const f = userFrames.find((fr) => fr.deviceId === m.frameDeviceId);
                  names.push(f?.name || f?.deviceId || 'Canvas');
                }
              }
              setOnFrameNames(names.length > 0 ? names : matching.length > 0 ? ['Canvas'] : []);
            }
          } catch {
            if (alive) setFrames([]);
          }
        } catch (e: any) {
          if (alive) Alert.alert('Error', e.message || 'Could not load artwork');
        } finally {
          if (alive) setLoading(false);
        }
      })();
      return () => {
        alive = false;
      };
    }, [id]),
  );

  async function onFavorite() {
    if (!art) return;
    const next = await toggleFavorite(art);
    setFav(next.some((a) => a.id === art.id));
  }


  const orientationLabel =
    art?.orientation && art.orientation !== 'unknown'
      ? art.orientation.charAt(0).toUpperCase() + art.orientation.slice(1)
      : null;

  if (loading || !art) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={colors.gold} size="small" />
      </View>
    );
  }

  const displayImageUri = previewUri || art.imageUrlLarge || art.imageUrl;
  const imageAspect =
    art.width && art.height && art.height > 0
      ? art.width / art.height
      : art.orientation === 'landscape'
        ? 4 / 3
        : art.orientation === 'square'
          ? 1
          : 3 / 4;

  const frameBorderColor = scheme === 'dark' ? '#EDE9E0' : '#C4A265';
  const innerMatBorderColor = scheme === 'dark' ? 'rgba(237, 233, 224, 0.45)' : 'rgba(196, 162, 101, 0.55)';
  const frameBg = scheme === 'dark' ? '#141412' : '#F7F5F0';
  const onCanvas = onFrameNames.length > 0;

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
          Artwork
        </Text>
        <IconButton
          icon={fav ? 'heart' : 'heart-outline'}
          onPress={() => {
            void onFavorite();
          }}
          accessibilityLabel="Favourite"
        />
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
          {art.type || 'Museum masterwork'}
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
            <Image
              source={{ uri: displayImageUri }}
              style={{
                width: '100%',
                aspectRatio: imageAspect,
                maxHeight: 460,
              }}
              resizeMode="contain"
            />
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
            {art.title}
          </Text>
          <Text
            style={{
              fontFamily: fonts.mono,
              color: colors.gold,
              marginTop: 6,
              letterSpacing: 0.5,
            }}
          >
            {art.artist} {art.date ? `· ${art.date}` : ''}
          </Text>
        </View>

        <View
          style={{
            backgroundColor: colors.panel,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 16,
            gap: 10,
            marginBottom: 20,
          }}
        >
          {orientationLabel ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.mono, color: colors.muted, textTransform: 'uppercase' }}>
                Orientation
              </Text>
              <Text style={{ fontFamily: fonts.sans, color: colors.text }}>
                {orientationLabel}
              </Text>
            </View>
          ) : null}

          {art.medium ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.mono, color: colors.muted, textTransform: 'uppercase' }}>
                Medium
              </Text>
              <Text
                style={{ fontFamily: fonts.sans, color: colors.text, maxWidth: '65%', textAlign: 'right' }}
              >
                {art.medium}
              </Text>
            </View>
          ) : null}

          {art.department ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.mono, color: colors.muted, textTransform: 'uppercase' }}>
                Department
              </Text>
              <Text
                style={{ fontFamily: fonts.sans, color: colors.text, maxWidth: '65%', textAlign: 'right' }}
              >
                {art.department}
              </Text>
            </View>
          ) : null}

          {art.place ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.mono, color: colors.muted, textTransform: 'uppercase' }}>
                Origin
              </Text>
              <Text style={{ fontFamily: fonts.sans, color: colors.text }}>
                {art.place}
              </Text>
            </View>
          ) : null}

          {art.credit ? (
            <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 }}>
              <Text
                style={{
                  fontFamily: fonts.mono,
                  color: colors.muted,
                  textTransform: 'uppercase',
                  marginBottom: 3,
                }}
              >
                Credit line
              </Text>
              <Text style={{ fontFamily: fonts.sans, lineHeight: 16, color: colors.muted }}>
                {art.credit}
              </Text>
            </View>
          ) : null}
        </View>

        <Button
          label={`View in ${art.sourceName || 'Art Institute of Chicago'}`}
          onPress={() => Linking.openURL(art.sourceUrl)}
        />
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
          label={
            onCanvas
              ? `On canvas (${onFrameNames.join(', ')})`
              : 'Send to canvas'
          }
          variant={onCanvas ? 'outline-gold' : 'primary'}
          onPress={() => setSendOpen(true)}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            style={{ flex: 1 }}
            label="Edit"
            onPress={() =>
              openImageEditor({
                sourceType: 'art',
                sourceId: art.id,
                imageUrl: art.imageUrlLarge || art.imageUrl,
                title: art.title,
                hints: {
                  catalogOrientation: art.orientation,
                  catalogWidth: art.width ?? undefined,
                  catalogHeight: art.height ?? undefined,
                },
              })
            }
          />
          <Button
            style={{ flex: 1 }}
            variant={fav ? 'outline-gold' : 'secondary'}
            label={fav ? 'Favourited' : 'Favourite'}
            onPress={() => {
              void onFavorite();
            }}
          />
        </View>
      </View>

      <SendToFrameSheet
        visible={sendOpen}
        artworks={[art]}
        frames={frames}
        onClose={() => setSendOpen(false)}
      />
    </View>
  );
}
