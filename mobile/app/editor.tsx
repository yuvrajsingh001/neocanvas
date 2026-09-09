import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EditorActionRow,
  EditorOptionList,
  EditorSection,
  EditorStepper,
  EditorTabBar,
  EditorTextButton,
  SegmentedControl,
  UnderlineTabs,
} from '../components/editor/EditorControls';
import { CropSelectionPreview } from '../components/editor/CropSelectionPreview';
import { clearEdit, resolveEditState, saveEdit } from '../lib/imageEdit/editStore';
import { pushSavedEditToFrames, pushVideoEditToFrames } from '../lib/sendMedia';
import { exportEditedImage } from '../lib/imageEdit/exportImage';
import { FILTER_OPTIONS } from '../lib/imageEdit/filters';
import { isFramedPreset, frameCropLabel, type FramePresetId } from '../lib/imageEdit/framePresets';
import type { EditSourceType, ImageEditState } from '../lib/imageEdit/types';
import { DEFAULT_EDIT_STATE, editStatesEqual } from '../lib/imageEdit/types';
import { buildInitialEditState } from '../lib/imageEdit/editDefaults';
import { useTheme } from '../lib/ThemeContext';
import { fonts } from '../lib/theme';
import { Button } from '../components/ui/Button';

type Tab = 'frame' | 'transform' | 'adjust' | 'filters';

const EDITOR_TABS: { id: Tab; label: string }[] = [
  { id: 'frame', label: 'Crop' },
  { id: 'transform', label: 'Rotate' },
  { id: 'adjust', label: 'Light' },
  { id: 'filters', label: 'Filter' },
];

const VIDEO_EDITOR_TABS: { id: Tab; label: string }[] = [
  { id: 'frame', label: 'Crop' },
  { id: 'transform', label: 'Rotate' },
];

const CROP_OPTIONS: { value: FramePresetId; label: string }[] = [
  { value: 'original', label: frameCropLabel('original') },
  { value: '10.1', label: frameCropLabel('10.1') },
  { value: '15.6', label: frameCropLabel('15.6') },
];

export default function ImageEditorScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    sourceType?: string;
    sourceId?: string;
    imageUrl?: string;
    title?: string;
    catalogOrientation?: string;
    catalogWidth?: string;
    catalogHeight?: string;
    mediaKind?: string;
  }>();

  const sourceType = (params.sourceType || 'art') as EditSourceType;
  const sourceId = String(params.sourceId || '');
  const imageUrl = decodeURIComponent(String(params.imageUrl || ''));
  const isVideo = params.mediaKind === 'video';
  const title = params.title
    ? decodeURIComponent(String(params.title))
    : isVideo
      ? 'Edit video'
      : 'Edit photo';

  const [state, setState] = useState<ImageEditState>(DEFAULT_EDIT_STATE);
  const [baseline, setBaseline] = useState<ImageEditState | null>(null);
  const [tab, setTab] = useState<Tab>('frame');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sourceId || !imageUrl) return;
    let alive = true;
    (async () => {
      const hints = {
        catalogOrientation: params.catalogOrientation,
        catalogWidth: params.catalogWidth ? Number(params.catalogWidth) : undefined,
        catalogHeight: params.catalogHeight ? Number(params.catalogHeight) : undefined,
      };
      const saved = await resolveEditState(sourceType, sourceId, imageUrl, hints);
      if (!alive) return;
      setBaseline(saved);
      setState(saved);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [sourceId, sourceType, imageUrl, params.catalogOrientation, params.catalogWidth, params.catalogHeight]);

  const patch = useCallback((next: Partial<ImageEditState>) => {
    setState((prev) => ({ ...prev, ...next }));
  }, []);

  async function onSave() {
    if (!sourceId || !imageUrl || saving) return;

    // No changes since opening â€” leave as-is (don't mark unedited images as Edited).
    if (baseline && editStatesEqual(state, baseline)) {
      router.back();
      return;
    }

    setSaving(true);
    try {
      if (isVideo) {
        await saveEdit({
          sourceType,
          sourceId,
          originalUri: imageUrl,
          localUri: imageUrl,
          previewUri: imageUrl,
          state: { ...state },
          updatedAt: Date.now(),
          mediaKind: 'video',
        });
        if (sourceType === 'media') {
          try {
            await pushVideoEditToFrames(sourceId, state);
          } catch {
            /* local save succeeded; frame picks up on next Send/sync */
          }
        }
        router.back();
        return;
      }

      const localUri = await exportEditedImage(imageUrl, state, { sourceType, sourceId });
      const updatedAt = Date.now();
      await saveEdit({
        sourceType,
        sourceId,
        originalUri: imageUrl,
        localUri,
        previewUri: localUri,
        state: { ...state },
        updatedAt,
      });
      // Update existing frame slots in place (no duplicate).
      try {
        await pushSavedEditToFrames({ sourceType, sourceId, localUri });
      } catch {
        // Local save succeeded; frame sync can retry on next Send.
      }
      router.back();
    } catch (e: any) {
      Alert.alert('Save failed', e.message || 'Could not export edit');
    } finally {
      setSaving(false);
    }
  }

  async function onReset() {
    const doReset = async () => {
      await clearEdit(sourceType, sourceId);
      const fresh = await buildInitialEditState(null, imageUrl, {
        catalogOrientation: params.catalogOrientation,
        catalogWidth: params.catalogWidth ? Number(params.catalogWidth) : undefined,
        catalogHeight: params.catalogHeight ? Number(params.catalogHeight) : undefined,
      });
      setState(fresh);
      router.back();
    };

    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm(isVideo ? 'Reset edits and restore the original video?' : 'Reset edits and restore the original image?')
      ) {
        try {
          await doReset();
        } catch (e: any) {
          Alert.alert('Reset failed', e.message || 'Could not clear edit');
        }
      }
      return;
    }

    Alert.alert('Reset edits?', isVideo ? 'Restore the original video on this card.' : 'Restore the original image on this card.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          doReset().catch((e: any) => {
            Alert.alert('Reset failed', e.message || 'Could not clear edit');
          });
        },
      },
    ]);
  }

  if (!sourceId || !imageUrl) {
    return (
      <View className="flex-1 items-center justify-center bg-frame-bg px-6">
        <Text className="text-center font-sans text-frame-muted">
          {isVideo ? 'Missing video to edit.' : 'Missing image to edit.'}
        </Text>
        <Button className="mt-4" label="Go back" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 0 }}>
      {/* Top Bar */}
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
            maxWidth: '55%',
          }}
          numberOfLines={1}
        >
          {title}
        </Text>

        <Pressable
          onPress={onSave}
          disabled={saving}
          style={{
            backgroundColor: colors.gold,
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 3,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: saving ? 0.5 : 1,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: 11,
              letterSpacing: 1.2,
              fontWeight: '500',
              color: '#0B0B09',
              textTransform: 'uppercase',
            }}
          >
            {saving ? 'SAVINGâ€¦' : 'SAVE'}
          </Text>
        </Pressable>
      </View>

      <View className="min-h-0 flex-1" style={{ minHeight: 0 }}>
        <View className="px-4 pt-4">
          <CropSelectionPreview
            imageUrl={imageUrl}
            state={state}
            onChange={patch}
            mediaKind={isVideo ? 'video' : 'image'}
          />
        </View>

        <View className="mt-3 px-4">
          <EditorTabBar tabs={isVideo ? VIDEO_EDITOR_TABS : EDITOR_TABS} active={tab} onChange={setTab} />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.ink} className="mt-8" />
        ) : (
          <ScrollView
            className="scrollbar-hide mt-3 min-h-0 flex-1 px-4"
            style={{ flex: 1, minHeight: 0 }}
            contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
          {tab === 'frame' ? (
            <View>
              <EditorSection label="Aspect ratio">
                <UnderlineTabs
                  options={CROP_OPTIONS}
                  value={state.framePreset}
                  onChange={(preset) =>
                    patch({ framePreset: preset, zoom: 1, panX: 0, panY: 0 })
                  }
                />
              </EditorSection>

              {isFramedPreset(state.framePreset) ? (
                <>
                  <EditorSection label="Orientation">
                    <SegmentedControl
                      options={[
                        { value: 'landscape' as const, label: 'Landscape' },
                        { value: 'portrait' as const, label: 'Portrait' },
                      ]}
                      value={state.frameOrientation}
                      onChange={(orientation) =>
                        patch({ frameOrientation: orientation, zoom: 1, panX: 0, panY: 0 })
                      }
                    />
                  </EditorSection>
                  <EditorSection label="Frame preview">
                    <SegmentedControl
                      options={[
                        { value: 'black' as const, label: 'Black' },
                        { value: 'white' as const, label: 'White' },
                        { value: 'tan' as const, label: 'Tan' },
                      ]}
                      value={state.frameMatColor}
                      onChange={(frameMatColor) => patch({ frameMatColor })}
                    />
                  </EditorSection>
                </>
              ) : null}

              <Text className="font-sans text-[13px] leading-5 text-frame-muted">
                {isVideo
                  ? 'Playback uses this crop. Send keeps the original file and applies the same view on the frame.'
                  : 'Drag to move the photo. Pinch or scroll to zoom. The edit window is what sends to your frame.'}
              </Text>
            </View>
          ) : null}

          {tab === 'transform' ? (
            <EditorSection>
              <EditorActionRow
                actions={[
                  {
                    icon: 'arrow-undo-outline',
                    label: 'Left',
                    onPress: () =>
                      patch({
                        rotation: ((state.rotation + 270) % 360) as ImageEditState['rotation'],
                      }),
                  },
                  {
                    icon: 'arrow-redo-outline',
                    label: 'Right',
                    onPress: () =>
                      patch({
                        rotation: ((state.rotation + 90) % 360) as ImageEditState['rotation'],
                      }),
                  },
                  ...(isVideo
                    ? []
                    : [
                        {
                          icon: 'swap-horizontal-outline' as const,
                          label: 'Flip H',
                          active: state.flipH,
                          onPress: () => patch({ flipH: !state.flipH }),
                        },
                        {
                          icon: 'swap-vertical-outline' as const,
                          label: 'Flip V',
                          active: state.flipV,
                          onPress: () => patch({ flipV: !state.flipV }),
                        },
                      ]),
                ]}
              />
            </EditorSection>
          ) : null}

          {tab === 'adjust' && !isVideo ? (
            <View>
              <EditorStepper
                label="Brightness"
                value={state.brightness}
                min={-50}
                max={50}
                onChange={(brightness) => patch({ brightness })}
              />
              <EditorStepper
                label="Contrast"
                value={state.contrast}
                min={-50}
                max={50}
                onChange={(contrast) => patch({ contrast })}
              />
              <EditorStepper
                label="Saturation"
                value={state.saturation}
                min={-50}
                max={50}
                onChange={(saturation) => patch({ saturation })}
              />
              {Platform.OS !== 'web' ? (
                <Text className="font-sans text-[13px] text-frame-muted">
                  Full color export is available on web. Device export includes crop and rotation.
                </Text>
              ) : null}
            </View>
          ) : null}

          {tab === 'filters' && !isVideo ? (
            <EditorOptionList
              options={FILTER_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
              value={state.filter}
              onChange={(filter) => patch({ filter })}
            />
          ) : null}

          <EditorTextButton label="Reset all edits" tone="danger" onPress={onReset} />
          </ScrollView>
        )}
      </View>

      {saving ? <ActivityIndicator color={colors.ink} className="mb-2" /> : null}
    </View>
  );
}
