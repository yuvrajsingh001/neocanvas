import { Platform, type ViewStyle } from 'react-native';

/** Uniform grid tile aspect — art detail uses true orientation instead. */
export const CARD_ASPECT = 4 / 5;
/** Fixed caption block — 2-line title + 2-line subtitle; keeps every tile the same height. */
export const CARD_FOOTER_HEIGHT = 88;
export const GRID_GAP = 10;
/** Base edge inset (matches former `px-5`). */
export const SCREEN_PAD = 20;
export const MIN_CARD_WIDTH = 140;
/** Cards never grow wider than this — extra width becomes columns + side margin. */
export const MAX_CARD_WIDTH = 200;
export const MAX_GRID_COLUMNS = 4;

export type GridLayout = {
  columns: number;
  cardWidth: number;
  gridWidth: number;
  horizontalPadding: number;
};

function gridWidthFor(columns: number, cardWidth: number) {
  return columns * cardWidth + GRID_GAP * (columns - 1);
}

/** Grid columns + capped card size; surplus width goes to left/right margin. */
export function computeGridLayout(windowWidth: number): GridLayout {
  const basePad = SCREEN_PAD;
  const inner = Math.max(Math.floor(windowWidth) - basePad * 2, 0);

  let columns = 1;
  let cardWidth = MAX_CARD_WIDTH;
  let gridWidth = 0;

  // 1) Most columns that fit at max card width.
  for (let n = MAX_GRID_COLUMNS; n >= 1; n--) {
    if (gridWidthFor(n, MAX_CARD_WIDTH) <= inner) {
      columns = n;
      cardWidth = MAX_CARD_WIDTH;
      gridWidth = gridWidthFor(n, MAX_CARD_WIDTH);
      break;
    }
  }

  // 2) Widen to multi-column with smaller cards when only one max-width column fits.
  if (columns === 1 && gridWidth > 0) {
    for (let n = MAX_GRID_COLUMNS; n >= 2; n--) {
      const shrunk = Math.floor((inner - GRID_GAP * (n - 1)) / n);
      if (shrunk >= MIN_CARD_WIDTH && gridWidthFor(n, shrunk) <= inner) {
        columns = n;
        cardWidth = shrunk;
        gridWidth = gridWidthFor(n, shrunk);
        break;
      }
    }
  }

  // 3) Ultra-narrow: single column shrunk to fit.
  if (gridWidth === 0) {
    columns = 1;
    cardWidth = Math.max(80, inner);
    gridWidth = gridWidthFor(1, cardWidth);
  }

  const extraMargin = Math.max(0, Math.floor((inner - gridWidth) / 2));

  return {
    columns,
    cardWidth,
    gridWidth,
    horizontalPadding: basePad + extraMargin,
  };
}

export function chunkGridRows<T>(items: T[], columns: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
  return rows;
}

/**
 * Bleed the list to the screen edge so the scrollbar sits outside the cards,
 * while content padding keeps the same visual margins as the page shell.
 */
export function gridListBleedStyle(horizontalPadding: number) {
  return { marginHorizontal: -horizontalPadding } as const;
}

export function gridListContentPad(horizontalPadding: number) {
  return { paddingHorizontal: horizontalPadding } as const;
}

/** Hide scroll indicators on native; pair with `scrollbar-hide` class on web. */
export const hiddenScrollProps = {
  showsVerticalScrollIndicator: false,
  showsHorizontalScrollIndicator: false,
} as const;

/** Clip horizontal bleed on web without blocking vertical scroll. */
export const scrollClipHorizontalStyle: ViewStyle =
  Platform.OS === 'web' ? ({ overflowX: 'hidden', overflowY: 'auto' } as any) : {};
