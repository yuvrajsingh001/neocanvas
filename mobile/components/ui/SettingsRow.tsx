import { Pressable, Text, View } from 'react-native';

type Props = {
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
};

export function SettingsRow({ label, value, onPress, danger }: Props) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between border-b border-frame-line py-4 active:opacity-70"
    >
      <Text className={`font-sans text-[15px] ${danger ? 'text-frame-danger' : 'text-frame-ink'}`}>
        {label}
      </Text>
      <View className="max-w-[55%] flex-row items-center gap-2">
        {value ? (
          <Text className="font-sans text-[14px] text-frame-muted" numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        <Text className="font-sans text-frame-subtle">â€º</Text>
      </View>
    </Pressable>
  );
}
