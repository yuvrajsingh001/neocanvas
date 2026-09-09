import { useMemo } from 'react';
import { computeGridLayout } from './layout';

/** Responsive grid from window width — cards cap at MAX_CARD_WIDTH. */
export function useGridLayout(windowWidth: number) {
  return useMemo(() => computeGridLayout(windowWidth), [windowWidth]);
}
