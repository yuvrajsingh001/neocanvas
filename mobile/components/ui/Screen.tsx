import { type ReactNode } from 'react';
import { Text, View, useWindowDimensions, type ViewProps } from 'react-native';
import { useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGridLayout } from '../../lib/useGridLayout';
import { brandWordmarkStyle, scriptHeadlineStyle } from '../../lib/typography';
import { Atmosphere } from './Atmosphere';
import { BrandMark } from './BrandMark';

type Props = ViewProps & {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  brand?: boolean;
  /** Use Borel for the page title (marketing headlines only). Default: Space Grotesk. */
  titleScript?: boolean;
  /** Right of the title â€” credits, actions */
  trailing?: ReactNode;
  className?: string;
};

/**
 * Page shell.
 * Borel = wordmark (+ optional marketing title). Body / names stay sans or display.
 */
export function Screen({
  title,
  subtitle,
  eyebrow,
  brand = true,
  titleScript = false,
  trailing,
  children,
  className = '',
  ...rest
}: Props) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { horizontalPadding } = useGridLayout(windowWidth);
  const segments = useSegments();
  const inTabs = segments[0] === '(tabs)';

  return (
    <View
      className={`relative flex-1 bg-frame-bg ${className}`}
      style={{ paddingTop: 0 }}
      {...rest}
    >
      <Atmosphere />
      <View
        className="relative z-10 mx-auto w-full min-h-0 flex-1 pt-3"
        style={{ paddingHorizontal: horizontalPadding }}
      >
        {brand ? (
          <View style={{ marginBottom: 4 }}>
            <BrandMark variant="horizontal" size="sm" />
          </View>
        ) : null}
        {eyebrow ? (
          <Text
            className={`font-mono text-[11px] uppercase tracking-[1.5px] text-frame-muted ${
              brand ? 'mt-3' : 'mt-1'
            }`}
          >
            {eyebrow}
          </Text>
        ) : null}
        {title ? (
          <View className="mt-3 mb-3 flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text
                className={
                  titleScript
                    ? 'font-serif text-[30px] text-frame-ink font-bold'
                    : 'font-serif text-[30px] tracking-[-0.5px] text-frame-ink font-bold'
                }
                style={{ lineHeight: 36, paddingBottom: 2 }}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text className="mt-1 max-w-md font-sans text-[14px] leading-5 text-frame-muted">
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {trailing}
          </View>
        ) : null}
        {children}
      </View>
    </View>
  );
}
