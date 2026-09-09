/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}', './lib/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        frame: {
          bg: 'var(--frame-bg)',
          panel: 'var(--frame-panel)',
          elevated: 'var(--frame-elevated)',
          mutedSurface: 'var(--frame-mutedSurface)',
          text: 'var(--frame-text)',
          muted: 'var(--frame-muted)',
          subtle: 'var(--frame-subtle)',
          accent: 'var(--frame-accent)',
          accentSoft: 'var(--frame-accentSoft)',
          gold: 'var(--frame-gold)',
          goldMuted: 'var(--frame-goldMuted)',
          onGold: 'var(--frame-onGold)',
          ink: 'var(--frame-ink)',
          danger: 'var(--frame-danger)',
          border: 'var(--frame-border)',
          line: 'var(--frame-line)',
        },
      },
      fontFamily: {
        brand: ['Borel_400Regular'],
        display: ['SpaceGrotesk_500Medium'],
        'display-bold': ['SpaceGrotesk_600SemiBold'],
        serif: ['serif'],
        sans: ['IBMPlexSans_400Regular'],
        'sans-medium': ['IBMPlexSans_500Medium'],
        'sans-bold': ['IBMPlexSans_600SemiBold'],
        mono: ['IBMPlexMono_400Regular'],
      },
      borderRadius: {
        frame: '16px',
        pill: '999px',
      },
    },
  },
  plugins: [],
};
