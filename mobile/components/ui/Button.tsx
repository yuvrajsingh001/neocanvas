import { Pressable, Text, type PressableProps, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';

type Props = PressableProps & {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline-gold' | 'ghost' | 'danger';
  className?: string;
  textStyle?: StyleProp<TextStyle>;
};

export function Button({
  label,
  variant = 'primary',
  disabled,
  className = '',
  style,
  textStyle,
  ...rest
}: Props) {
  const { colors, scheme } = useTheme();
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isOutlineGold = variant === 'outline-gold';
  const isDanger = variant === 'danger';
  const isGhost = variant === 'ghost';

  const containerStyle: ViewStyle = {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 3,
    backgroundColor: isPrimary
      ? colors.gold
      : isSecondary
        ? colors.elevated
        : isOutlineGold
          ? colors.goldMuted
          : isDanger
            ? 'rgba(229, 115, 115, 0.1)'
            : 'transparent',
    borderWidth: isSecondary || isOutlineGold || isDanger ? 1 : 0,
    borderColor: isSecondary
      ? colors.border
      : isOutlineGold
        ? colors.gold
        : isDanger
          ? colors.danger
          : 'transparent',
    opacity: disabled ? 0.45 : 1,
  };

  const textColor = isPrimary
    ? '#0B0B09'
    : isSecondary
      ? colors.text
      : isOutlineGold
        ? colors.gold
        : isDanger
          ? colors.danger
          : colors.muted;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      className={`active:opacity-85 ${className}`}
      style={(state) => [
        containerStyle,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      <Text
        style={[
          {
            fontFamily: fonts.mono,
            fontSize: 11,
            fontWeight: '500',
            letterSpacing: 1.5,
            textTransform: 'uppercase',
            color: textColor,
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
