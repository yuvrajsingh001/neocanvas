import { View, type ViewStyle } from 'react-native';
import { useTheme } from '../../lib/ThemeContext';
import { BrandMark } from './BrandMark';

/** neoCanvas official horizontal lockup wordmark */
export function BrandWordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <BrandMark variant="horizontal" size={size} />;
}

/** Full-width brand strip; matches the themed page field. */
export function BrandBanner({
  horizontalPadding,
  style,
}: {
  horizontalPadding: number;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();

  return (
    <View
      className="w-full border-b border-frame-line pb-2 pt-3"
      style={[
        {
          backgroundColor: 'transparent',
          paddingHorizontal: horizontalPadding,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      <BrandMark variant="horizontal" size="sm" />
    </View>
  );
}
