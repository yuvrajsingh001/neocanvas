import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Appearance, type ColorSchemeName } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vars } from 'nativewind';
import {
  darkColors,
  lightColors,
  themeVars,
  type ColorScheme,
  type ThemeColors,
  type ThemePreference,
} from './theme';

const STORAGE_KEY = 'neocanvas_theme_preference';

type ThemeContextValue = {
  preference: ThemePreference;
  scheme: ColorScheme;
  colors: ThemeColors;
  ready: boolean;
  setPreference: (next: ThemePreference) => Promise<void>;
  /** NativeWind vars style for the app root */
  varsStyle: ReturnType<typeof vars>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveScheme(preference: ThemePreference, system: ColorSchemeName): ColorScheme {
  if (preference === 'light' || preference === 'dark') return preference;
  return system === 'light' ? 'light' : 'dark';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('light');
  const [system, setSystem] = useState<ColorSchemeName>(Appearance.getColorScheme());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (alive && (raw === 'system' || raw === 'light' || raw === 'dark')) {
          setPreferenceState(raw);
        }
      } finally {
        if (alive) setReady(true);
      }
    })();
    const sub = Appearance.addChangeListener(({ colorScheme }) => setSystem(colorScheme));
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const setPreference = useCallback(async (next: ThemePreference) => {
    setPreferenceState(next);
    await AsyncStorage.setItem(STORAGE_KEY, next);
  }, []);

  const scheme = resolveScheme(preference, system);
  const colors = scheme === 'light' ? lightColors : darkColors;
  const varsStyle = useMemo(() => vars(themeVars(colors)), [colors]);

  const value = useMemo(
    () => ({ preference, scheme, colors, ready, setPreference, varsStyle }),
    [preference, scheme, colors, ready, setPreference, varsStyle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
