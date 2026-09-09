import type { ReactNode } from 'react';
import { View } from 'react-native';

type Props = {
  horizontalPadding: number;
  children: ReactNode;
};

/** Centers a fixed-width grid row inside full-bleed scroll content. */
export function GridRowInset({ horizontalPadding, children }: Props) {
  return (
    <View
      style={{
        width: '100%',
        paddingHorizontal: horizontalPadding,
        alignItems: 'center',
      }}
    >
      {children}
    </View>
  );
}
