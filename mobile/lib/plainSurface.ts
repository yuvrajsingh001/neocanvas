import type { ColorScheme, ThemeColors } from './theme';
import { darkColors, lightColors } from './theme';

/** Themed surfaces for chrome / sticky headers — panel + ink, not pure black/white. */
export function plainSurfaceBg(scheme: ColorScheme, colors?: ThemeColors) {
  const c = colors || (scheme === 'dark' ? darkColors : lightColors);
  return c.panel;
}

export function plainSurfaceInk(scheme: ColorScheme, colors?: ThemeColors) {
  const c = colors || (scheme === 'dark' ? darkColors : lightColors);
  return c.ink;
}
