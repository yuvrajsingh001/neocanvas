import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { Button } from '../../components/ui/Button';

export default function PairConfirmSheet() {
  const { colors } = useTheme();
  const { baseUrl, name } = useLocalSearchParams<{ baseUrl: string; name: string }>();
  const displayName = name || 'neoCanvas';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.muted, marginBottom: 16, lineHeight: 20 }}>
          Check the name matches what you see on the wall.
        </Text>
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.panel,
            borderRadius: 12,
            borderCurve: 'continuous',
            padding: 16,
          }}
        >
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 20, color: colors.text }}>{displayName}</Text>
          <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginTop: 6 }}>
            On this Wi‑Fi
          </Text>
        </View>
      </View>

      <View style={{ gap: 10, paddingBottom: 24 }}>
        <Button
          label="Yes, continue"
          onPress={() =>
            router.push({
              pathname: '/pair/pin',
              params: { baseUrl: String(baseUrl || ''), name: displayName },
            })
          }
        />
        <Button label="Back to scan" variant="ghost" onPress={() => router.back()} />
      </View>
    </View>
  );
}
