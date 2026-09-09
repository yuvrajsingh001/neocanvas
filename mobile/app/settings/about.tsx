import { Text } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { SettingsRow } from '../../components/ui/SettingsRow';

export default function AboutSettings() {
  return (
    <Screen brand={false} eyebrow="About" title="neoCanvas" subtitle="Phone to wall â€” quietly.">
      <Text className="font-sans text-[15px] leading-6 text-frame-muted">
        Version 0.1.0{'\n'}
        Companion for your digital canvas.{'\n\n'}
        Discover public art and widgets, keep a personal library, create with AI credits, and manage
        every frame in the house.
      </Text>
      <Text className="mb-1 mt-8 font-mono text-[11px] uppercase tracking-[1px] text-frame-subtle">
        Legal
      </Text>
      <SettingsRow
        label="Credits & attributions"
        onPress={() => router.push('/settings/attributions')}
      />
      <SettingsRow label="Terms & Conditions" onPress={() => router.push('/settings/terms')} />
    </Screen>
  );
}
