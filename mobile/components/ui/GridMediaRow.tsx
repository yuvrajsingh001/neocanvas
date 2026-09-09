import type { ReactNode } from 'react';
import { View } from 'react-native';
import { GRID_GAP } from '../../lib/layout';

type Item = { id: string };

type Props<T extends Item> = {
  row: T[];
  columns: number;
  cardWidth: number;
  gridWidth: number;
  renderCard: (item: T) => ReactNode;
};

export function GridMediaRow<T extends Item>({
  row,
  columns,
  cardWidth,
  gridWidth,
  renderCard,
}: Props<T>) {
  const slots = [
    ...row.map((item) => ({ key: item.id, item })),
    ...Array.from({ length: Math.max(0, columns - row.length) }).map((_, i) => ({
      key: `pad-${i}`,
      item: null as T | null,
    })),
  ];

  return (
    <View
      style={{
        width: gridWidth,
        maxWidth: '100%',
        flexDirection: 'row',
        flexWrap: 'nowrap',
        overflow: 'hidden',
        marginBottom: GRID_GAP,
      }}
    >
      {slots.map((slot, index) => (
        <View
          key={slot.key}
          style={{
            width: cardWidth,
            flexShrink: 0,
            marginRight: index < columns - 1 ? GRID_GAP : 0,
          }}
        >
          {slot.item ? renderCard(slot.item) : null}
        </View>
      ))}
    </View>
  );
}
