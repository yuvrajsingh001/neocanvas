import { Pressable, Text } from 'react-native';
import { useTheme } from '../../lib/ThemeContext';

type Props = {
  label: string;
  active?: boolean;
  onPress?: () => void;
  compact?: boolean;
};

export function Chip({ label, active, onPress, compact }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-pill border ${compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'}`}
      style={{
        borderColor: active ? colors.accent : colors.border,
        backgroundColor: active ? colors.accent : colors.elevated,
      }}
    >
      <Text
        className={`font-mono uppercase ${compact ? 'text-[10px] tracking-[0.6px]' : 'text-[11px] tracking-[1px]'}`}
        style={{ color: active ? colors.onGold : colors.muted }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
