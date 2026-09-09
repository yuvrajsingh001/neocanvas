import { useState } from 'react';
import { Text } from 'react-native';
import { OptionList } from '../../components/ui/OptionControls';
import { Screen } from '../../components/ui/Screen';

const LANGS = ['English', 'ä¸­æ–‡', 'æ—¥æœ¬èªž', 'EspaÃ±ol', 'FranÃ§ais', 'Deutsch'];

export default function LanguageSettings() {
  const [lang, setLang] = useState('English');
  return (
    <Screen brand={false} eyebrow="Language" title="App language" subtitle="Applies to neoCanvas companion labels.">
      <OptionList options={LANGS.map((l) => ({ value: l, label: l }))} value={lang} onChange={setLang} />
      <Text className="mt-4 font-sans text-[14px] text-frame-subtle">Selected: {lang}</Text>
    </Screen>
  );
}
