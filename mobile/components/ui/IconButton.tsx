import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/ThemeContext';
import { plainSurfaceBg, plainSurfaceInk } from '../../lib/plainSurface';

type Props = PressableProps & {
  icon: keyof typeof Ionicons.glyphMap;
  /** danger = red trash treatment */
  tone?: 'default' | 'danger' | 'onMedia';
  size?: 'sm' | 'md';
  busy?: boolean;
  accessibilityLabel: string;
};

/** Compact circular icon control for remove / secondary actions. */
export function IconButton({
  icon,
  tone = 'default',
  size = 'md',
  busy,
  disabled,
  accessibilityLabel,
  style,
  ...rest
}: Props) {
  const { colors, scheme } = useTheme();
  const dim = size === 'sm' ? 32 : 40;
  const iconSize = size === 'sm' ? 16 : 18;

  const bg =
    tone === 'onMedia'
      ? 'rgba(0,0,0,0.55)'
      : tone === 'danger'
        ? scheme === 'dark'
          ? 'rgba(255,77,109,0.16)'
          : 'rgba(232,69,90,0.12)'
        : plainSurfaceBg(scheme, colors);

  const fg =
    tone === 'onMedia'
      ? '#FFFFFF'
      : tone === 'danger'
        ? colors.danger
        : plainSurfaceInk(scheme, colors);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled || busy}
      hitSlop={8}
      className="items-center justify-center active:opacity-80"
      style={(state) => [
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: bg,
          borderWidth: tone === 'default' ? 1 : 0,
          borderColor: colors.border,
          opacity: disabled || busy ? 0.45 : 1,
        },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {busy ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <Ionicons name={icon} size={iconSize} color={fg} />
      )}
    </Pressable>
  );
}
