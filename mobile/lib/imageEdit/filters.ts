import { Platform } from 'react-native';
import type { EditFilterId } from './types';

/** CSS filter chain for preview + canvas export (web). */
export function buildCssFilter(
  filter: EditFilterId,
  brightness: number,
  contrast: number,
  saturation: number,
): string | undefined {
  const parts: string[] = [];

  if (brightness !== 0) parts.push(`brightness(${100 + brightness}%)`);
  if (contrast !== 0) parts.push(`contrast(${100 + contrast}%)`);
  if (saturation !== 0) parts.push(`saturate(${100 + saturation}%)`);

  switch (filter) {
    case 'mono':
      parts.push('grayscale(100%)');
      break;
    case 'sepia':
      parts.push('sepia(80%)');
      break;
    case 'warm':
      parts.push('sepia(30%)', 'saturate(120%)', 'brightness(105%)');
      break;
    case 'cool':
      parts.push('saturate(85%)', 'hue-rotate(180deg)', 'brightness(102%)');
      break;
    case 'vivid':
      parts.push('saturate(160%)', 'contrast(112%)');
      break;
    default:
      break;
  }

  return parts.length ? parts.join(' ') : undefined;
}

/** Web-only style object for RN views / wrappers. */
export function filterStyle(
  filter: EditFilterId,
  brightness: number,
  contrast: number,
  saturation: number,
): object | undefined {
  if (Platform.OS !== 'web') return undefined;
  const css = buildCssFilter(filter, brightness, contrast, saturation);
  return css ? ({ filter: css, WebkitFilter: css } as object) : undefined;
}

export const FILTER_OPTIONS: { id: EditFilterId; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'mono', label: 'B&W' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'vivid', label: 'Vivid' },
];
