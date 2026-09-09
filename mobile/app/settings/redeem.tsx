import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { useAuth } from '../../lib/auth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Screen } from '../../components/ui/Screen';

export default function RedeemSettings() {
  const { refresh } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  async function redeem() {
    if (!code.trim()) return Alert.alert('Enter a code');
    setBusy(true);
    try {
      await new Promise((r) => setTimeout(r, 400));
      await refresh();
      Alert.alert('Redeem', 'Gift and promo codes will appear here soon.');
      setCode('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      brand={false}
      eyebrow="Redeem"
      title="Enter a code"
      subtitle="Gift cards and promo credits. App Store and Google Play packs are purchased separately."
    >
      <Input
        autoCapitalize="characters"
        placeholder="XXXX-XXXX"
        value={code}
        onChangeText={setCode}
      />
      <Button className="mt-4" label={busy ? 'â€¦' : 'Redeem'} disabled={busy} onPress={redeem} />
      <Text className="mt-4 font-sans text-[13px] text-frame-subtle">
        Codes are case-insensitive. Unused codes stay valid until their expiry date.
      </Text>
    </Screen>
  );
}
