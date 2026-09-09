/**
 * neoCanvas palettes — dark: museum obsidian gallery; light: warm off-white (#F0ECE3).
 */

export type ThemePreference = 'system' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

export type ThemeColors = {
  bg: string;
  panel: string;
  elevated: string;
  mutedSurface: string;
  text: string;
  muted: string;
  subtle: string;
  accent: string;
  accentSoft: string;
  gold: string;
  goldMuted: string;
  /** Ink on gold CTAs / active chips — always dark museum ink */
  onGold: string;
  ink: string;
  danger: string;
  border: string;
  line: string;
};

export const darkColors: ThemeColors = {
  bg: '#0B0B09',
  panel: '#111110',
  elevated: '#161614',
  mutedSurface: '#1A1A17',
  text: '#EDE9E0',
  muted: '#706A5F',
  subtle: '#8B8579',
  accent: '#C4A265',
  accentSoft: '#D8B97C',
  gold: '#C4A265',
  goldMuted: 'rgba(196, 162, 101, 0.15)',
  onGold: '#0B0B09',
  ink: '#EDE9E0',
  danger: '#B84040',
  border: 'rgba(255, 255, 255, 0.07)',
  line: 'rgba(255, 255, 255, 0.05)',
};

export const lightColors: ThemeColors = {
  bg: '#F0ECE3', // Official Figma brand warm off-white
  panel: '#FAF8F5',
  elevated: '#E6E1D6',
  mutedSurface: '#DCD6C9',
  text: '#0B0B09',
  muted: '#706A5F',
  subtle: '#8E887E',
  accent: '#C4A265',
  accentSoft: '#D8B97C',
  gold: '#C4A265',
  goldMuted: 'rgba(196, 162, 101, 0.15)',
  onGold: '#0B0B09',
  ink: '#0B0B09',
  danger: '#B84040',
  border: 'rgba(11, 11, 9, 0.10)',
  line: 'rgba(11, 11, 9, 0.06)',
};

export const fonts = {
  brand: 'Borel_400Regular',
  display: 'SpaceGrotesk_500Medium',
  displayBold: 'SpaceGrotesk_600SemiBold',
  serif: 'serif',
  sans: 'IBMPlexSans_400Regular',
  sansMedium: 'IBMPlexSans_500Medium',
  sansBold: 'IBMPlexSans_600SemiBold',
  mono: 'IBMPlexMono_400Regular',
} as const;

export const FRAME_LOCATIONS = [
  'Living Room',
  'Study',
  'Primary Bedroom',
  'Guest Bedroom',
  'Dining Room',
  'Office',
  'Kitchen',
  'Hallway',
  'Other',
] as const;

/** NativeWind CSS-variable map for a palette. */
export function themeVars(c: ThemeColors) {
  return {
    '--frame-bg': c.bg,
    '--frame-panel': c.panel,
    '--frame-elevated': c.elevated,
    '--frame-mutedSurface': c.mutedSurface,
    '--frame-text': c.text,
    '--frame-muted': c.muted,
    '--frame-subtle': c.subtle,
    '--frame-accent': c.accent,
    '--frame-accentSoft': c.accentSoft,
    '--frame-gold': c.gold,
    '--frame-goldMuted': c.goldMuted,
    '--frame-onGold': c.onGold,
    '--frame-ink': c.ink,
    '--frame-danger': c.danger,
    '--frame-border': c.border,
    '--frame-line': c.line,
  } as const;
}
