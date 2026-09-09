import { ScrollView, Text } from 'react-native';
import { Screen } from '../../components/ui/Screen';

export default function TermsSettings() {
  return (
    <Screen
      brand={false}
      eyebrow="Legal"
      title="Terms & Conditions"
      subtitle="Boilerplate for early access. Replace with counsel-reviewed terms before launch."
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <Text className="font-sans text-[14px] leading-6 text-frame-muted">
          Last updated: August 9, 2026{'\n\n'}
          These Terms & Conditions (â€œTermsâ€) govern your use of the neoCanvas mobile companion,
          related frame software, and online services (together, the â€œServiceâ€). By creating an
          account or using the Service, you agree to these Terms.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">1. The Service</Text>
          {'\n'}
          neoCanvas lets you browse catalog art, manage a personal library, upload media, and send
          content to paired digital frames. Features may change, pause, or end without notice
          during beta.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">2. Accounts</Text>
          {'\n'}
          You are responsible for your login credentials and for activity under your account. Keep
          your email and password secure. You must be able to form a binding contract in your
          jurisdiction to use the Service.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">3. Content you provide</Text>
          {'\n'}
          You retain rights to photos and other media you upload. You grant neoCanvas a limited
          license to store, process, transmit, and display that content solely to operate the
          Service (including syncing to your frames). Do not upload unlawful, infringing, or
          harmful material.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">4. Third-party catalog art</Text>
          {'\n'}
          Public-domain and openly licensed works may appear via third-party sources (including
          museum APIs). Attribution and license details shown in-app should be respected. neoCanvas
          does not claim ownership of those works.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">5. Credits & purchases</Text>
          {'\n'}
          AI or premium features may consume credits. Credits have no cash value, are
          non-transferable except where required by law, and may expire or be adjusted for fraud,
          error, or abuse.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">6. Acceptable use</Text>
          {'\n'}
          Do not reverse engineer, disrupt, or overload the Service; scrape beyond permitted API
          use; or attempt to access other usersâ€™ data or frames without authorization.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">7. Disclaimer</Text>
          {'\n'}
          THE SERVICE IS PROVIDED â€œAS ISâ€ AND â€œAS AVAILABLE,â€ WITHOUT WARRANTIES OF ANY KIND,
          EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND
          NON-INFRINGEMENT. We do not guarantee uninterrupted or error-free operation, or that
          frames will sync within a specific time.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">8. Limitation of liability</Text>
          {'\n'}
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, NEOCANVAS AND ITS SUPPLIERS ARE NOT LIABLE FOR
          INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF DATA,
          PROFITS, OR GOODWILL, ARISING FROM YOUR USE OF THE SERVICE.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">9. Termination</Text>
          {'\n'}
          You may stop using the Service at any time. We may suspend or terminate access for
          violation of these Terms or to protect the Service and its users.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">10. Changes</Text>
          {'\n'}
          We may update these Terms. Continued use after changes become effective constitutes
          acceptance. If you do not agree, stop using the Service.{'\n\n'}
          <Text className="font-sans-medium text-frame-ink">11. Contact</Text>
          {'\n'}
          Questions about these Terms: support@neocanvas.app (placeholder).
        </Text>
      </ScrollView>
    </Screen>
  );
}
