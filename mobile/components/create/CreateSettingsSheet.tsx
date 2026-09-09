import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Chip } from '../ui/Chip';
import { useTheme } from '../../lib/ThemeContext';

export type StyleId =
  | 'cinematic'
  | 'photoreal'
  | 'fantasy'
  | 'enchanted'
  | 'illustration'
  | 'anime'
  | 'vintage';

export const IMAGE_ASPECTS = [
  { value: '21:9', label: 'Ultra-wide' },
  { value: '16:9', label: 'Landscape' },
  { value: '4:3', label: 'Classic' },
  { value: '3:2', label: 'Photo' },
  { value: '1:1', label: 'Square' },
  { value: '2:3', label: 'Tall photo' },
  { value: '3:4', label: 'Portrait 3:4' },
  { value: '9:16', label: 'Portrait' },
  { value: '9:21', label: 'Ultra-tall' },
] as const;

export const VIDEO_ASPECTS = [
  { value: '16:9', label: 'Landscape' },
  { value: '1:1', label: 'Square' },
  { value: '9:16', label: 'Portrait' },
] as const;

export type AspectRatio = (typeof IMAGE_ASPECTS)[number]['value'];

export const GUIDANCE_PRESETS = [
  { value: 2, label: 'Loose' },
  { value: 3.5, label: 'Balanced' },
  { value: 7, label: 'Strict' },
] as const;

export const CFG_PRESETS = [
  { value: 0.3, label: 'Loose' },
  { value: 0.5, label: 'Balanced' },
  { value: 0.8, label: 'Strict' },
] as const;

type Props = {
  visible: boolean;
  onClose: () => void;
  mode: 'image' | 'video';
  aspectRatio: string;
  onAspectRatio: (v: string) => void;
  duration: '5' | '10';
  onDuration: (v: '5' | '10') => void;
  style: StyleId;
  onStyle: (v: StyleId) => void;
  mood: 'classic' | 'mysterious' | 'cheerful' | 'academic';
  onMood: (v: 'classic' | 'mysterious' | 'cheerful' | 'academic') => void;
  motion: 'subtle' | 'active';
  onMotion: (v: 'subtle' | 'active') => void;
  guidanceScale: number;
  onGuidanceScale: (v: number) => void;
  cfgScale: number;
  onCfgScale: (v: number) => void;
  enhancePrompt: boolean;
  onEnhancePrompt: (v: boolean) => void;
};

const STYLES: { value: StyleId; label: string }[] = [
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'photoreal', label: 'Photoreal' },
  { value: 'fantasy', label: 'Fantasy' },
  { value: 'enchanted', label: 'Enchanted' },
  { value: 'illustration', label: 'Illustration' },
  { value: 'anime', label: 'Anime' },
  { value: 'vintage', label: 'Vintage' },
];

function Label({ children }: { children: string }) {
  return (
    <Text className="mb-1 mt-2.5 font-mono text-[10px] uppercase tracking-[1px] text-frame-muted">
      {children}
    </Text>
  );
}

export function CreateSettingsSheet({
  visible,
  onClose,
  mode,
  aspectRatio,
  onAspectRatio,
  duration,
  onDuration,
  style,
  onStyle,
  mood,
  onMood,
  motion,
  onMotion,
  guidanceScale,
  onGuidanceScale,
  cfgScale,
  onCfgScale,
  enhancePrompt,
  onEnhancePrompt,
}: Props) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable className="flex-1 justify-start bg-black/35 pt-24" onPress={onClose}>
        <Pressable
          className="mx-4 overflow-hidden rounded-2xl border border-frame-border bg-frame-bg"
          style={{ maxHeight: Math.min(height * 0.72, 560), elevation: 8, shadowOpacity: 0.18, shadowRadius: 16 }}
          onPress={(e) => e.stopPropagation()}
        >
          <View className="flex-row items-center justify-between px-4 pt-3">
            <Text className="font-display text-[17px] text-frame-ink">Look</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close options">
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
          >

          <Label>Shape</Label>
          <View className="flex-row flex-wrap gap-1.5">
            {(mode === 'video' ? VIDEO_ASPECTS : IMAGE_ASPECTS).map((a) => (
              <Chip
                compact
                key={a.value}
                label={`${a.label} ${a.value}`}
                active={aspectRatio === a.value}
                onPress={() => onAspectRatio(a.value)}
              />
            ))}
          </View>

          {mode === 'video' ? (
            <View className="flex-row gap-4">
              <View className="flex-1">
                <Label>Length</Label>
                <View className="flex-row flex-wrap gap-1.5">
                  <Chip compact label="5s" active={duration === '5'} onPress={() => onDuration('5')} />
                  <Chip compact label="10s" active={duration === '10'} onPress={() => onDuration('10')} />
                </View>
              </View>
              <View className="flex-1">
                <Label>Motion</Label>
                <View className="flex-row flex-wrap gap-1.5">
                  <Chip compact label="Subtle" active={motion === 'subtle'} onPress={() => onMotion('subtle')} />
                  <Chip compact label="Active" active={motion === 'active'} onPress={() => onMotion('active')} />
                </View>
              </View>
            </View>
          ) : null}

          <Label>Style</Label>
          <View className="flex-row flex-wrap gap-1.5">
            {STYLES.map((s) => (
              <Chip compact key={s.value} label={s.label} active={style === s.value} onPress={() => onStyle(s.value)} />
            ))}
          </View>

          {mode === 'image' ? (
            <>
              <Label>Prompt match</Label>
              <View className="flex-row flex-wrap gap-1.5">
                {GUIDANCE_PRESETS.map((g) => (
                  <Chip
                    compact
                    key={g.value}
                    label={g.label}
                    active={guidanceScale === g.value}
                    onPress={() => onGuidanceScale(g.value)}
                  />
                ))}
              </View>
              <Label>Model polish</Label>
              <View className="flex-row flex-wrap gap-1.5">
                <Chip compact label="On" active={enhancePrompt} onPress={() => onEnhancePrompt(true)} />
                <Chip compact label="Off" active={!enhancePrompt} onPress={() => onEnhancePrompt(false)} />
              </View>
            </>
          ) : (
            <>
              <Label>Prompt match</Label>
              <View className="flex-row flex-wrap gap-1.5">
                {CFG_PRESETS.map((g) => (
                  <Chip
                    compact
                    key={g.value}
                    label={g.label}
                    active={cfgScale === g.value}
                    onPress={() => onCfgScale(g.value)}
                  />
                ))}
              </View>
            </>
          )}

          <Label>Mood</Label>
          <View className="flex-row flex-wrap gap-1.5">
            <Chip compact label="Classic" active={mood === 'classic'} onPress={() => onMood('classic')} />
            <Chip compact label="Mysterious" active={mood === 'mysterious'} onPress={() => onMood('mysterious')} />
            <Chip compact label="Cheerful" active={mood === 'cheerful'} onPress={() => onMood('cheerful')} />
            <Chip compact label="Academic" active={mood === 'academic'} onPress={() => onMood('academic')} />
          </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
