import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { pairWithPin } from '../../lib/localFrameClient';
import { upsertLocalFrame } from '../../lib/localFrames';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { Button } from '../../components/ui/Button';
import { userFacingError } from '../../lib/userFacingError';
import { hapticSuccess, hapticWarning } from '../../lib/haptics';

export default function PairPinSheet() {
  const { colors } = useTheme();
  const { baseUrl, name } = useLocalSearchParams<{ baseUrl: string; name: string }>();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const displayName = name || 'neoCanvas';

  async function submitPin() {
    setError(null);
    if (!baseUrl || pin.trim().length !== 4) {
      setError('Enter the 4-digit PIN shown on the frame.');
      await hapticWarning();
      return;
    }
    setBusy(true);
    try {
      const result = await pairWithPin(String(baseUrl), pin.trim(), 'Phone');
      const stored = await upsertLocalFrame({
        deviceId: result.deviceId,
        name: result.frameName || displayName,
        baseUrl: String(baseUrl),
        token: result.token,
        companionName: result.companionName,
        pairedAt: Date.now(),
      });
      await hapticSuccess();
      router.replace({
        pathname: '/pair/done',
        params: { deviceId: stored.deviceId, name: stored.name },
      });
    } catch (e: any) {
      setError(userFacingError(e, 'That code didn’t work. Check the frame and try again.'));
      await hapticWarning();
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 8 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.muted, marginBottom: 8, lineHeight: 20 }}>
          4 digits shown on the frame. The code refreshes every 10 minutes.
        </Text>
        <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginBottom: 12 }}>
          Pairing with {displayName}
        </Text>
        <TextInput
          value={pin}
          onChangeText={(t) => {
            setPin(t.replace(/\D/g, '').slice(0, 4));
            if (error) setError(null);
          }}
          keyboardType="number-pad"
          maxLength={4}
          placeholder="••••"
          placeholderTextColor={colors.muted}
          autoFocus
          style={{
            textAlign: 'center',
            fontFamily: fonts.mono,
            fontSize: 36,
            letterSpacing: 12,
            color: colors.text,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.elevated,
            borderRadius: 12,
            borderCurve: 'continuous',
            paddingVertical: 14,
            marginBottom: 12,
          }}
          onSubmitEditing={submitPin}
        />
        {error ? (
          <Text selectable style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' }}>
            {error}
          </Text>
        ) : null}
        <View style={{ gap: 10, marginTop: 'auto', paddingBottom: 24 }}>
          <Button label={busy ? '…' : 'Pair'} disabled={busy || pin.length !== 4} onPress={submitPin} />
          <Button label="Back" variant="ghost" onPress={() => router.back()} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
