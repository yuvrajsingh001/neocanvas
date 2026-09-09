import { View } from 'react-native';
import { useTheme } from '../../lib/ThemeContext';

/**
 * Luxury museum gallery atmosphere — warm off-white (light) or obsidian (dark)
 * with subtle top ambient warm gold reflection.
 */
export function Atmosphere() {
  const { colors, scheme } = useTheme();

  return (
    <View
      pointerEvents="none"
      className="absolute inset-0 z-0 overflow-hidden"
      style={{ backgroundColor: colors.bg }}
    >
      {/* Subtle top ambient gold glow for luxury depth */}
      <View
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[36rem] h-64 rounded-full"
        style={{
          backgroundColor: scheme === 'dark' ? 'rgba(196, 162, 101, 0.04)' : 'rgba(196, 162, 101, 0.06)',
        }}
      />
    </View>
  );
}
