import '../global.css';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Borel_400Regular } from '@expo-google-fonts/borel';
import {
  useFonts,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
} from '@expo-google-fonts/space-grotesk';
import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
} from '@expo-google-fonts/ibm-plex-sans';
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from '../lib/auth';
import { ThemeProvider, useTheme } from '../lib/ThemeContext';
import { darkColors } from '../lib/theme';
import { resumePendingAiJobs } from '../lib/aiJobRunner';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { colors, scheme, varsStyle } = useTheme();
  const insets = useSafeAreaInsets();

  // Keep AI poll alive even when Create tab is not focused
  useEffect(() => {
    void resumePendingAiJobs();
    const t = setInterval(() => {
      void resumePendingAiJobs();
    }, 15_000);
    return () => clearInterval(t);
  }, []);

  return (
    <View style={[{ flex: 1, backgroundColor: colors.bg }, varsStyle]}>
      {/* Spare space for phone's status bar on top of the entire app - NOT inside scroll view */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} backgroundColor={colors.bg} translucent={false} />
      <View style={{ height: insets.top, backgroundColor: colors.bg }} />

      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="frame/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="pair" options={{ headerShown: false }} />
          <Stack.Screen name="credits" options={{ headerShown: false }} />
          <Stack.Screen name="jobs" options={{ headerShown: false }} />
          <Stack.Screen name="widget/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="art/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="ai/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="media/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="editor" options={{ headerShown: false }} />
          <Stack.Screen name="settings/account" options={{ headerShown: false }} />
          <Stack.Screen name="settings/language" options={{ headerShown: false }} />
          <Stack.Screen name="settings/wifi" options={{ headerShown: false }} />
          <Stack.Screen name="settings/support" options={{ headerShown: false }} />
          <Stack.Screen name="settings/about" options={{ headerShown: false }} />
          <Stack.Screen name="settings/attributions" options={{ headerShown: false }} />
          <Stack.Screen name="settings/terms" options={{ headerShown: false }} />
          <Stack.Screen name="settings/privacy" options={{ headerShown: false }} />
          <Stack.Screen name="settings/social" options={{ headerShown: false }} />
          <Stack.Screen name="settings/redeem" options={{ headerShown: false }} />
        </Stack>
      </View>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Borel_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexMono_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: darkColors.bg }}>
        <ActivityIndicator color={darkColors.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
