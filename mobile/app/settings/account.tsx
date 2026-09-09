import { ScrollView, Text } from 'react-native';
import { useAuth } from '../../lib/auth';
import { router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { SettingsRow } from '../../components/ui/SettingsRow';

export default function AccountSettings() {
  const { user } = useAuth();
  return (
    <Screen brand={false} eyebrow="Account" title="Your account" subtitle={user?.email}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <Text className="font-sans text-[15px] leading-6 text-frame-muted">
          Name: {user?.name || 'â€”'}
        </Text>
        <Text className="mt-2 font-sans text-[15px] leading-6 text-frame-muted">
          Credits: {user?.credits ?? 0}
        </Text>
        <Text className="mt-6 font-sans text-[14px] leading-6 text-frame-subtle">
          Email change and password reset will land here once account APIs are wired.
        </Text>

        <Text className="mb-1 mt-8 font-mono text-[11px] uppercase tracking-[1px] text-frame-subtle">
          Legal
        </Text>
        <SettingsRow
          label="Terms & Conditions"
          onPress={() => router.push('/settings/terms')}
        />
        <SettingsRow
          label="Credits & attributions"
          onPress={() => router.push('/settings/attributions')}
        />

        <Text className="mt-8 font-sans text-[12px] leading-5 text-frame-subtle">
          Catalog art courtesy of the Art Institute of Chicago API. Built with Expo, React Native,
          Borel, Space Grotesk, and IBM Plex.
        </Text>
      </ScrollView>
    </Screen>
  );
}
