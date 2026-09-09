import type { ReactNode } from 'react';
import { Pressable, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ArtworkImage } from './ArtworkImage';
import { CARD_ASPECT, CARD_FOOTER_HEIGHT, computeGridLayout } from '../../lib/layout';
import { useTheme } from '../../lib/ThemeContext';

type Props = {
  imageUrl: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  selected?: boolean;
  overlay?: ReactNode;
  /** Replaces the still image (e.g. video first frame). */
  preview?: ReactNode;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Pass measured container width so tiles match the scroll column on desktop. */
  cardWidth?: number;
  /** Saved edit exists — shows badge on tile. */
  edited?: boolean;
  onEdit?: () => void;
  onSend?: () => void;
};

/** Uniform Discover/Library tile — fixed width + 4:5 image; detail uses true orientation. */
export function ArtGridCard({
  imageUrl,
  title,
  subtitle,
  onPress,
  onLongPress,
  selected,
  overlay,
  preview,
  footer,
  style,
  cardWidth: cardWidthProp,
  edited,
  onEdit,
  onSend,
}: Props) {
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const width = cardWidthProp ?? computeGridLayout(windowWidth).cardWidth;

  return (
    <View style={[{ width }, style]}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        className={`box-border overflow-hidden rounded-frame border bg-frame-panel active:opacity-90 ${
          selected ? 'border-frame-accent' : 'border-frame-border'
        }`}
      >
        <View
          className="relative overflow-hidden"
          style={{ width, aspectRatio: CARD_ASPECT }}
        >
          {preview ? (
            <View className="h-full w-full">{preview}</View>
          ) : imageUrl ? (
            <ArtworkImage
              uri={imageUrl}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
              accessibilityLabel={title}
            />
          ) : null}
          {overlay}
          {edited ? (
            <View className="absolute bottom-2 left-2 rounded-full bg-frame-accent/90 px-2 py-0.5">
              <Text className="font-mono text-[9px] uppercase tracking-[0.6px] text-white">
                Edited
              </Text>
            </View>
          ) : null}

          {onEdit ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onEdit();
              }}
              hitSlop={8}
              className="absolute bottom-2 right-2 rounded bg-black/60 p-1.5 border border-white/10"
              accessibilityLabel="Edit"
            >
              <Ionicons name="create-outline" size={13} color="#EDE9E0" />
            </Pressable>
          ) : null}
        </View>
        <View className="px-2.5 py-2.5" style={{ height: CARD_FOOTER_HEIGHT }}>
          <Text
            className="font-serif text-[13px] leading-[17px] font-semibold text-frame-ink"
            numberOfLines={1}
            maxFontSizeMultiplier={1.15}
          >
            {title}
          </Text>
          <Text
            className="mt-0.5 font-mono text-[10px] leading-[14px] text-frame-muted"
            numberOfLines={1}
            maxFontSizeMultiplier={1.15}
          >
            {subtitle || '\u00A0'}
          </Text>
        </View>
      </Pressable>
      {footer}
    </View>
  );
}
