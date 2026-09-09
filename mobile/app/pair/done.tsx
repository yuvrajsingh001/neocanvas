import { useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { localUploadAsset } from '../../lib/localFrameClient';
import { getLocalFrame } from '../../lib/localFrames';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { Button } from '../../components/ui/Button';
import { userFacingFrameError } from '../../lib/userFacingError';
import { hapticSuccess, hapticWarning } from '../../lib/haptics';

export default function PairDoneSheet() {
  const { colors } = useTheme();
  const { deviceId, name } = useLocalSearchParams<{ deviceId: string; name: string }>();
  const [busy, setBusy] = useState(false);
  const displayName = name || 'Your frame';

  async function sendTestPhoto() {
    if (!deviceId) return;
    const paired = await getLocalFrame(String(deviceId));
    if (!paired) {
      await hapticWarning();
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      if (Platform.OS === 'web') {
        window.alert('Allow photo access to send a test image.');
      } else {
        Alert.alert('Permission needed', 'Allow photo access to send a test image.');
      }
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;

    setBusy(true);
    try {
      await localUploadAsset(paired, res.assets[0], {
        caption: 'Test photo',
        from: 'companion',
      });
      await hapticSuccess();
      if (Platform.OS === 'web') {
        router.replace(`/frame/${paired.deviceId}` as any);
        return;
      }
      Alert.alert('Sent', 'Test photo is on your frame.', [
        { text: 'Open frame', onPress: () => router.replace(`/frame/${paired.deviceId}` as any) },
        { text: 'Done', onPress: () => router.replace('/(tabs)/devices') },
      ]);
    } catch (e: any) {
      await hapticWarning();
      if (Platform.OS === 'web') {
        window.alert(userFacingFrameError(e));
      } else {
        Alert.alert('Upload failed', userFacingFrameError(e));
      }
    } finally {
      setBusy(false);
    }
  }

  function finishWithoutTest() {
    if (!deviceId) {
      router.replace('/(tabs)/devices');
      return;
    }
    router.replace(`/frame/${deviceId}` as any);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.muted, marginBottom: 16, lineHeight: 20 }}>
          Send a test photo over Wi‑Fi — no account needed.
        </Text>
        <View
          style={{
            borderWidth: 1,
            borderColor: 'rgba(76, 175, 80, 0.35)',
            backgroundColor: 'rgba(76, 175, 80, 0.08)',
            borderRadius: 12,
            borderCurve: 'continuous',
            padding: 14,
          }}
        >
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 18, color: colors.text }}>{displayName}</Text>
          <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginTop: 4 }}>
            Connected on this Wi‑Fi
          </Text>
        </View>
      </View>

      <View style={{ gap: 10, paddingBottom: 24 }}>
        <Button label={busy ? 'Sending…' : 'Send test photo'} disabled={busy} onPress={sendTestPhoto} />
        <Button label="Skip for now" variant="ghost" onPress={finishWithoutTest} />
      </View>
    </View>
  );
}
