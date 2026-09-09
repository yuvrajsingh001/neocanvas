import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  children: ReactNode;
};

/** Bottom action bar with safe-area padding — avoids vertical overflow on detail screens. */
export function DetailActionFooter({ children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="gap-2 pt-2"
      style={{
        backgroundColor: 'transparent',
        paddingBottom: Math.max(insets.bottom, 8) + 4,
      }}
    >
      {children}
    </View>
  );
}
