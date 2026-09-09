import { Stack } from 'expo-router';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';

export default function PairLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.bg },
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: {
          color: colors.text,
          fontFamily: fonts.sansMedium,
          fontSize: 18,
          fontWeight: '500',
        },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Add frame',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="confirm"
        options={{
          title: 'Confirm',
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.42, 0.65],
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="pin"
        options={{
          title: 'Enter PIN',
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.48, 0.72],
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="done"
        options={{
          title: 'Connected',
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.48, 0.7],
          headerShown: true,
          headerBackVisible: false,
        }}
      />
    </Stack>
  );
}
