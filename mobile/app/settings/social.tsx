import { Linking, Text, View } from 'react-native';
import { SettingsRow } from '../../components/ui/SettingsRow';
import { Screen } from '../../components/ui/Screen';

export default function SocialSettings() {
  return (
    <Screen brand={false} eyebrow="Social" title="Stay connected" subtitle="Follow neoCanvas for drops and tips.">
      <View>
        <SettingsRow
          label="Instagram"
          value="@neocanvas"
          onPress={() => Linking.openURL('https://instagram.com')}
        />
        <SettingsRow
          label="YouTube"
          onPress={() => Linking.openURL('https://youtube.com')}
        />
        <SettingsRow
          label="X / Twitter"
          onPress={() => Linking.openURL('https://x.com')}
        />
      </View>
      <Text className="mt-6 font-sans text-[13px] text-frame-subtle">
        Links are placeholders until official handles are live.
      </Text>
    </Screen>
  );
}
