import { Text } from 'react-native';
import { Screen } from '../../components/ui/Screen';

export default function WifiSettings() {
  return (
    <Screen
      brand={false}
      eyebrow="Network"
      title="Wiâ€‘Fi & connectivity"
      subtitle="How this phone reaches your canvases."
    >
      <Text className="font-sans text-[15px] leading-6 text-frame-muted">
        Keep your phone on the same Wiâ€‘Fi as your neoCanvas to pair and send photos. Frame Wiâ€‘Fi
        setup is done on the canvas itself under Settings.
      </Text>
      <Text className="mt-4 font-sans text-[14px] leading-6 text-frame-subtle">
        Account features like AI credits need an internet connection. Local pairing does not.
      </Text>
    </Screen>
  );
}
