import type { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Screen } from '../../components/ui/Screen';

function Credit({
  title,
  body,
  href,
}: {
  title: string;
  body: string;
  href?: string;
}) {
  return (
    <View className="mb-5">
      <Text className="font-display text-[16px] text-frame-ink">{title}</Text>
      <Text className="mt-1 font-sans text-[13px] leading-5 text-frame-muted">{body}</Text>
      {href ? (
        <Pressable onPress={() => Linking.openURL(href)} hitSlop={6} className="mt-1.5 self-start">
          <Text className="font-mono text-[10px] uppercase tracking-[0.8px] text-frame-accent">
            Open source â†’
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function AttributionsSettings() {
  return (
    <Screen
      brand={false}
      eyebrow="Credits"
      title="Attributions"
      subtitle="Quiet thanks to the tools and collections behind neoCanvas."
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <Credit
          title="Art Institute of Chicago"
          body="Public-domain catalog imagery and metadata from the Art Institute of Chicago. Works remain under their stated licenses (often CC0)."
          href="https://www.artic.edu/"
        />
        <Credit
          title="The Metropolitan Museum of Art"
          body="Additional public-domain works from The Met Collection, included in the neoCanvas art gallery."
          href="https://www.metmuseum.org/"
        />
        <Credit
          title="Expo & React Native"
          body="App runtime, navigation, fonts, and device APIs are built on Expo and React Native."
          href="https://expo.dev"
        />
        <Credit
          title="Typefaces"
          body="Borel, Space Grotesk, and IBM Plex Sans / Mono via Google Fonts / Expo Google Fonts packages."
          href="https://fonts.google.com"
        />
        <Credit
          title="Icons"
          body="Interface icons from Ionicons (MIT), distributed with Expo Vector Icons."
          href="https://ionic.io/ionicons"
        />
        <Text className="mt-2 font-sans text-[12px] leading-5 text-frame-subtle">
          neoCanvas is not affiliated with or endorsed by the Art Institute of Chicago. Third-party
          names are trademarks of their respective owners.
        </Text>
      </ScrollView>
    </Screen>
  );
}
