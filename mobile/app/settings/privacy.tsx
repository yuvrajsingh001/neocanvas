import { Linking, ScrollView, Text } from 'react-native';
import { Screen } from '../../components/ui/Screen';
import { Button } from '../../components/ui/Button';

/** Public URL for App Store / Play listing fields. */
export const PRIVACY_POLICY_URL = 'https://neocanvas.com/privacy';

export default function PrivacySettings() {
  return (
    <Screen
      brand={false}
      eyebrow="Legal"
      title="Privacy"
      subtitle="How neoCanvas handles your data."
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>
        <Text className="mb-4 font-sans text-[14px] leading-6 text-frame-muted">
          Last updated: September 6, 2026{'\n\n'}
          neoCanvas is a digital canvas and a free companion app. You can pair your phone to your
          frame over home Wiâ€‘Fi. An account is optional for local photo sync and is required for AI
          credits and purchases.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">What we collect</Text>
          {'\n'}
          â€¢ Account email when you sign up{'\n'}
          â€¢ Photos and videos you choose to send to your frame{'\n'}
          â€¢ A secure link between this phone and your frame after you enter the PIN{'\n'}
          â€¢ Purchase records for credit packs{'\n'}
          â€¢ Prompts when you use Create{'\n'}
          â€¢ Diagnostics if you contact support{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">On your Wiâ€‘Fi</Text>
          {'\n'}
          Pairing and uploads stay on your home network. We do not require cloud upload for free
          local sync, and we do not sell your personal data or use private photos for ads or
          training.
          {'\n\n'}
          <Text className="font-sans-medium text-frame-ink">Partners</Text>
          {'\n'}
          Apple and Google (billing), AI providers (generation), and hosting partners process data
          only as needed for features you use.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">Your choices</Text>
          {'\n'}
          Pair without an account; remove media from the frame when connected; request account
          deletion via support@neocanvas.app; revoke OS permissions anytime.
        </Text>
        <Button
          label="Open privacy policy"
          onPress={() => Linking.openURL(PRIVACY_POLICY_URL).catch(() => undefined)}
        />
      </ScrollView>
    </Screen>
  );
}
