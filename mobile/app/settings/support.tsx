import { Linking, Text } from 'react-native';
import { Button } from '../../components/ui/Button';
import { Screen } from '../../components/ui/Screen';

export default function SupportSettings() {
  return (
    <Screen brand={false} eyebrow="Support" title="Weâ€™re here to help." subtitle="Pairing, sync, and canvas questions.">
      <Text className="mb-4 font-sans text-[15px] leading-6 text-frame-muted">
        Email support@neocanvas.app with your device ID and a short description of the issue.
      </Text>
      <Button
        label="Email support"
        onPress={() => Linking.openURL('mailto:support@neocanvas.app?subject=neoCanvas%20help')}
      />
    </Screen>
  );
}
