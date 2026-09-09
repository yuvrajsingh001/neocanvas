import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, API_BASE } from '../../lib/api';
import { findAiItemChatContext } from '../../lib/aiJobRunner';
import { getChatSessions } from '../../lib/chatStore';
import { listLibraryItems } from '../../lib/libraryItems';
import { resolveLibraryDisplayUrl } from '../../lib/sendMedia';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { MediaVideo } from '../../components/ui/MediaVideo';
import { LibraryImage } from '../../components/ui/LibraryImage';
import { SendMediaToFrameSheet } from '../../components/ui/SendMediaToFrameSheet';
import { listFramesForSend } from '../../lib/frames';
import type { FrameRef } from '../../lib/sendArt';
import { probeImageDimensions } from '../../lib/imageEdit/editDefaults';

type AiDetail = {
  id: string;
  mime: string;
  url: string;
  kind: string;
  createdAt?: number;
  prompt?: string | null;
  title?: string | null;
  thumbnailUrl?: string | null;
  sourceJobId?: string | null;
  frameDeviceId?: string | null;
  creditsCharged?: number | null;
  modelId?: string | null;
  jobKind?: string | null;
  sourceUrl?: string | null;
  chatId?: string | null;
  refImageUri?: string | null;
};

function isUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

async function loadAiJobRow(jobId: string) {
  if (!isSupabaseConfigured || !isUuid(jobId)) return null;
  const { data, error } = await supabase
    .from('ai_jobs')
    .select(
      'id, prompt, result_url, thumbnail_url, media_type, credits_charged, kind, model_id, source_url, created_at',
    )
    .eq('id', jobId)
    .maybeSingle();
  if (error) {
    console.warn('[ai detail] ai_jobs lookup failed', error.message);
    return null;
  }
  return data;
}

export default function AiDetailScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const rawId = useLocalSearchParams<{ id: string | string[] }>().id;
  const id = decodeURIComponent(Array.isArray(rawId) ? rawId[0] : rawId || '');
  const [item, setItem] = useState<AiDetail | null>(null);
  const [frames, setFrames] = useState<FrameRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendOpen, setSendOpen] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(3 / 4);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mediaRes, cloudItems, userFrames, sessions] = await Promise.all([
        api<{ media: AiDetail[] }>('/api/media/library').catch(() => ({ media: [] as AiDetail[] })),
        listLibraryItems({ kind: 'ai' }).catch(() => []),
        listFramesForSend().catch(() => [] as FrameRef[]),
        getChatSessions().catch(() => []),
      ]);

      const fromExpress = mediaRes.media.find((m) => m.id === id) || null;
      const fromCloud =
        cloudItems.find((m) => m.id === id || m.sourceJobId === id) || null;

      let detail: AiDetail | null = fromExpress
        ? { ...fromExpress, kind: fromExpress.kind || 'ai' }
        : fromCloud
          ? {
              id: fromCloud.id,
              mime: fromCloud.mime,
              url: fromCloud.url,
              kind: fromCloud.kind || 'ai',
              createdAt: fromCloud.createdAt,
              prompt: fromCloud.prompt,
              title: fromCloud.title,
              thumbnailUrl: fromCloud.thumbnailUrl,
              sourceJobId: fromCloud.sourceJobId,
            }
          : null;

      const jobKey = detail?.sourceJobId || detail?.id || id;
      const job = await loadAiJobRow(jobKey);
      if (!detail && job?.result_url) {
        detail = {
          id: job.id,
          mime: job.media_type === 'video' ? 'video/mp4' : 'image/jpeg',
          url: job.result_url,
          kind: 'ai',
          createdAt: job.created_at ? new Date(job.created_at).getTime() : undefined,
          prompt: job.prompt,
          title: job.prompt ? String(job.prompt).slice(0, 80) : null,
          thumbnailUrl: job.thumbnail_url,
          sourceJobId: job.id,
        };
      }

      if (!detail) {
        Alert.alert('Not found', 'This AI generation could not be located.');
        router.back();
        return;
      }

      if (job) {
        detail = {
          ...detail,
          prompt: detail.prompt || job.prompt || null,
          creditsCharged: job.credits_charged ?? detail.creditsCharged,
          modelId: job.model_id ?? null,
          jobKind: job.kind ?? null,
          sourceUrl: job.source_url ?? null,
          thumbnailUrl: detail.thumbnailUrl || job.thumbnail_url || null,
          sourceJobId: detail.sourceJobId || job.id,
          createdAt:
            detail.createdAt ||
            (job.created_at ? new Date(job.created_at).getTime() : undefined),
        };
      }

      const chatCtx = findAiItemChatContext({
        sessions,
        mediaId: detail.id,
        sourceJobId: detail.sourceJobId,
        url: detail.url,
      });
      if (chatCtx) {
        detail = {
          ...detail,
          chatId: chatCtx.chatId,
          prompt: detail.prompt || chatCtx.prompt || null,
          refImageUri: chatCtx.refImageUri || detail.sourceUrl || null,
          creditsCharged: detail.creditsCharged ?? chatCtx.creditsCharged ?? null,
        };
      } else if (detail.sourceUrl) {
        detail = { ...detail, refImageUri: detail.sourceUrl };
      }

      setItem(detail);
      setFrames(userFrames);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not load AI item');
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

  const frameName = item?.frameDeviceId
    ? frames.find((f) => f.deviceId === item.frameDeviceId)?.name || 'Canvas'
    : null;
  const uri =
    resolveLibraryDisplayUrl(item || {}) ||
    (item?.url != null
      ? item.url.startsWith('http')
        ? item.url
        : `${API_BASE}${item.url}`
      : '');
  const isVideo = !!item?.mime?.startsWith('video/');

  useEffect(() => {
    if (!item || !uri || isVideo) return;
    let alive = true;
    probeImageDimensions(uri)
      .then((dims) => {
        if (alive && dims && dims.h > 0) setAspectRatio(dims.w / dims.h);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [item, uri, isVideo]);

  function openSourceChat() {
    if (!item) return;
    if (item.chatId) {
      router.push(`/(tabs)/create?chatId=${encodeURIComponent(item.chatId)}` as any);
      return;
    }
    router.push({
      pathname: '/(tabs)/create',
      params: {
        prompt: item.prompt || item.title || 'AI generation',
        mediaId: item.id,
        mediaUrl: uri,
      },
    } as any);
  }

  if (loading || !item) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={colors.gold} size="small" />
      </View>
    );
  }

  const frameBorderColor = scheme === 'dark' ? '#EDE9E0' : '#C4A265';
  const innerMatBorderColor = scheme === 'dark' ? 'rgba(237, 233, 224, 0.45)' : 'rgba(196, 162, 101, 0.55)';
  const frameBg = scheme === 'dark' ? '#141412' : '#F7F5F0';
  const modelLabel = item.modelId
    ? item.modelId.includes('/')
      ? item.modelId.split('/').pop()
      : item.modelId
    : null;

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
          {isVideo ? 'AI VIDEO' : 'AI GENERATION'}
        </Text>

        <View style={{ width: 36 }} />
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
              <MediaVideo uri={uri} accessibilityLabel="AI video" />
            ) : (
              <LibraryImage
                uri={uri}
                style={{ width: '100%', aspectRatio, maxHeight: 460 }}
                resizeMode="contain"
                accessibilityLabel="AI preview"
              />
            )}
          </View>
        </View>

        <View style={{ marginTop: 20, marginBottom: 16 }}>
          <Text
            style={{
              fontFamily: 'serif',
              fontSize: 24,
              lineHeight: 30,
              fontWeight: '700',
              color: colors.text,
            }}
          >
            {item.title || 'AI Masterwork'}
          </Text>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              color: colors.muted,
              marginTop: 6,
            }}
          >
            {frameName ? `Active on ${frameName}` : 'Stored in private vault'}
            {item.createdAt
              ? ` · ${new Date(item.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}`
              : ''}
          </Text>
        </View>

        {(item.prompt || item.creditsCharged != null || modelLabel || item.jobKind) && (
          <View
            style={{
              backgroundColor: colors.panel,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 3,
              padding: 14,
              marginBottom: 16,
              gap: 10,
            }}
          >
            {item.prompt ? (
              <View>
                <Text
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: 9.5,
                    letterSpacing: 1.2,
                    color: colors.muted,
                    textTransform: 'uppercase',
                    marginBottom: 8,
                  }}
                >
                  Prompt
                </Text>
                <Text style={{ fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.text }}>
                  {item.prompt}
                </Text>
              </View>
            ) : null}

            {(item.creditsCharged != null && item.creditsCharged > 0) || modelLabel || item.jobKind ? (
              <View
                style={{
                  borderTopWidth: item.prompt ? 1 : 0,
                  borderTopColor: colors.line,
                  paddingTop: item.prompt ? 10 : 0,
                  gap: 8,
                }}
              >
                {item.creditsCharged != null && item.creditsCharged > 0 ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, textTransform: 'uppercase' }}>
                      Credits
                    </Text>
                    <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>
                      {item.creditsCharged}
                    </Text>
                  </View>
                ) : null}
                {item.jobKind ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, textTransform: 'uppercase' }}>
                      Kind
                    </Text>
                    <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.text }}>
                      {item.jobKind}
                    </Text>
                  </View>
                ) : null}
                {modelLabel ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, textTransform: 'uppercase' }}>
                      Model
                    </Text>
                    <Text
                      style={{
                        fontFamily: fonts.sans,
                        fontSize: 13,
                        color: colors.text,
                        maxWidth: '65%',
                        textAlign: 'right',
                      }}
                      numberOfLines={2}
                    >
                      {modelLabel}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        )}

        {item.refImageUri ? (
          <View style={{ marginBottom: 8 }}>
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: 9.5,
                letterSpacing: 1.2,
                color: colors.muted,
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              Reference
            </Text>
            <Image
              source={{ uri: item.refImageUri }}
              style={{
                width: 96,
                height: 96,
                borderRadius: 3,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.elevated,
              }}
              resizeMode="cover"
              accessibilityLabel="Reference image"
            />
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
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: scheme === 'dark' ? 0.4 : 0.08,
          shadowRadius: 12,
          elevation: 10,
        }}
      >
        <Pressable
          onPress={() => setSendOpen(true)}
          style={{
            backgroundColor: frameName ? colors.goldMuted : colors.gold,
            borderWidth: frameName ? 1 : 0,
            borderColor: colors.gold,
            paddingVertical: 14,
            borderRadius: 4,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
          }}
        >
          <Ionicons
            name={frameName ? 'checkmark-circle' : 'tv-outline'}
            size={16}
            color={frameName ? colors.gold : '#0B0B09'}
            style={{ marginRight: 8 }}
          />
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 12,
              letterSpacing: 1.8,
              fontWeight: '700',
              color: frameName ? colors.gold : '#0B0B09',
              textTransform: 'uppercase',
            }}
          >
            {frameName ? `ON CANVAS (${frameName.toUpperCase()})` : 'SEND TO FRAME'}
          </Text>
        </Pressable>

        <Pressable
          onPress={openSourceChat}
          style={{
            backgroundColor: colors.elevated,
            borderWidth: 1,
            borderColor: colors.border,
            paddingVertical: 12,
            borderRadius: 3,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.text} style={{ marginRight: 6 }} />
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              letterSpacing: 1.2,
              fontWeight: '500',
              color: colors.text,
              textTransform: 'uppercase',
            }}
          >
            OPEN SOURCE CHAT
          </Text>
        </Pressable>
      </View>

      <SendMediaToFrameSheet
        visible={sendOpen}
        mediaId={item.id}
        mediaLabel={item.prompt || item.title || undefined}
        resultUrl={
          item.url
            ? /^https?:\/\//i.test(item.url)
              ? item.url
              : `${API_BASE}${item.url.startsWith('/') ? item.url : `/${item.url}`}`
            : null
        }
        mime={item.mime}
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
