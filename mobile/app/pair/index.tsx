import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import {
  DiscoveredFrame,
  normalizeManualBaseUrl,
  startFrameDiscovery,
} from '../../lib/frameDiscovery';
import { getFrameInfo } from '../../lib/localFrameClient';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { userFacingFrameError } from '../../lib/userFacingError';
import { hapticWarning } from '../../lib/haptics';

export default function PairDiscoverScreen() {
  const { colors } = useTheme();
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [found, setFound] = useState<DiscoveredFrame[]>([]);
  const [manualIp, setManualIp] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const stopScan = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setScanning(false);
  }, []);

  const startScan = useCallback(() => {
    stopScan();
    setScanError(null);
    setFound([]);
    setScanning(true);
    stopRef.current = startFrameDiscovery({
      onFound: (frame) => {
        setFound((prev) => {
          if (prev.some((p) => p.baseUrl === frame.baseUrl)) return prev;
          return [...prev, frame];
        });
      },
      onError: (message) => setScanError(message),
    });
  }, [stopScan]);

  useEffect(() => {
    startScan();
    return () => stopScan();
  }, [startScan, stopScan]);

  async function goConfirm(baseUrl: string, fallbackName: string) {
    setBusy(true);
    setFormError(null);
    try {
      const info = await getFrameInfo(baseUrl);
      stopScan();
      router.push({
        pathname: '/pair/confirm',
        params: {
          baseUrl,
          name: info.name || fallbackName,
        },
      });
    } catch (e: any) {
      setFormError(userFacingFrameError(e));
      await hapticWarning();
    } finally {
      setBusy(false);
    }
  }

  async function selectDiscovered(frame: DiscoveredFrame) {
    await goConfirm(frame.baseUrl, frame.name);
  }

  async function useManualIp() {
    try {
      const baseUrl = normalizeManualBaseUrl(manualIp);
      await goConfirm(baseUrl, 'neoCanvas');
    } catch (e: any) {
      setFormError(e?.message || 'Enter a valid frame address.');
      await hapticWarning();
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 8 }}>
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 14,
            lineHeight: 20,
            color: colors.muted,
            marginBottom: 14,
          }}
        >
          Keep this phone on the same Wi‑Fi as your neoCanvas.
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 }}>
          {scanning ? <ActivityIndicator color={colors.gold} size="small" /> : null}
          <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.muted, flex: 1 }}>
            {scanning ? 'Scanning…' : 'Scan stopped'}
          </Text>
          <Pressable onPress={startScan} hitSlop={8} accessibilityRole="button">
            <Text style={{ fontFamily: fonts.mono, fontSize: 11, color: colors.gold, letterSpacing: 1 }}>
              RESCAN
            </Text>
          </Pressable>
        </View>

        {scanError ? (
          <Text selectable style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.danger, marginBottom: 10 }}>
            {scanError}
          </Text>
        ) : null}
        {formError ? (
          <Text selectable style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.danger, marginBottom: 10 }}>
            {formError}
          </Text>
        ) : null}

        <View style={{ flex: 1, minHeight: 160, marginBottom: 12 }}>
          <FlashList
            data={found}
            keyExtractor={(item) => item.baseUrl}
            contentContainerStyle={{ paddingBottom: 8 }}
            ListEmptyComponent={
              <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.muted, paddingVertical: 16 }}>
                No frames found yet. Make sure the frame shows a PIN pairing screen.
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => selectDiscovered(item)}
                disabled={busy}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 14,
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 10,
                  borderCurve: 'continuous',
                  backgroundColor: colors.panel,
                  opacity: busy ? 0.6 : 1,
                }}
              >
                <Ionicons name="tv-outline" size={20} color={colors.gold} style={{ marginRight: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansMedium, fontSize: 16, color: colors.text }}>
                    {item.name}
                  </Text>
                  <Text style={{ fontFamily: fonts.mono, fontSize: 10, color: colors.muted, marginTop: 2 }}>
                    On this Wi‑Fi
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.muted} />
              </Pressable>
            )}
          />
        </View>

        <Text
          style={{
            fontFamily: fonts.mono,
            fontSize: 10,
            letterSpacing: 1.5,
            color: colors.muted,
            marginBottom: 8,
            textTransform: 'uppercase',
          }}
        >
          Or enter address
        </Text>
        <Input
          placeholder="Frame address on your Wi‑Fi"
          value={manualIp}
          onChangeText={(t) => {
            setManualIp(t);
            if (formError) setFormError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={useManualIp}
        />
        <Button
          style={{ marginTop: 12, marginBottom: 20 }}
          label={busy ? '…' : 'Connect'}
          disabled={busy || !manualIp.trim()}
          onPress={useManualIp}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
