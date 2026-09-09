import { TextInput, type TextInputProps } from 'react-native';
import { useTheme } from '../../lib/ThemeContext';

type Props = TextInputProps & { className?: string };

export function Input({ className = '', ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <TextInput
      placeholderTextColor={colors.subtle}
      className={`rounded-frame border border-frame-border bg-frame-panel px-4 py-3.5 font-sans text-base text-frame-ink ${className}`}
      {...rest}
    />
  );
}
