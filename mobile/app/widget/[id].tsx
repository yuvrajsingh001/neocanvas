import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { WIDGETS, type WidgetKind } from '../../lib/catalog';
import {
  WIDGET_BG_PRESETS,
  WIDGET_FONT_OPTIONS,
  getWidgetConfig,
  isWidgetInLibrary,
  removeWidgetFromLibrary,
  saveWidgetToLibrary,
  setWidgetConfig,
  type WidgetConfig,
  type WidgetFontId,
  type WidgetStyle,
} from '../../lib/libraryStore';
import { hiddenScrollProps } from '../../lib/layout';
import { useTheme } from '../../lib/ThemeContext';
import { fonts } from '../../lib/theme';
import { WidgetPreview } from '../../components/widgets/WidgetPreview';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { OptionList, OptionSection, UnderlineTabs } from '../../components/ui/OptionControls';
import { Input } from '../../components/ui/Input';
import { Screen } from '../../components/ui/Screen';

function patchStyle(cfg: WidgetConfig, kind: WidgetKind, style: Partial<WidgetStyle>): WidgetConfig {
  return {
    ...cfg,
    [kind]: {
      ...cfg[kind],
      style: { ...cfg[kind].style, ...style },
    },
  };
}

export default function WidgetConfigScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const kind = (id || 'tasks') as WidgetKind;
  const def = WIDGETS.find((w) => w.id === kind);
  const { colors } = useTheme();
  const [cfg, setCfg] = useState<WidgetConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [inLibrary, setInLibrary] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getWidgetConfig().then(setCfg);
      isWidgetInLibrary(kind).then(setInLibrary);
    }, [kind]),
  );

  if (!cfg || !def) {
    return (
      <Screen brand={false} title="Widget">
        <Text style={{ fontFamily: fonts.sans, color: colors.muted }}>Loading…</Text>
      </Screen>
    );
  }

  const style = cfg[kind].style;

  async function save() {
    if (!cfg || saving) return;
    setSaving(true);
    try {
      const enabled = {
        ...cfg,
        [kind]: { ...cfg[kind], enabled: true },
      };
      await setWidgetConfig(enabled);
      await saveWidgetToLibrary(kind, def!.title, enabled);
      setCfg(enabled);
      setInLibrary(true);
      Alert.alert(
        inLibrary ? 'Updated' : 'Saved to Library',
        `${def!.title} is in Library → Favourites.`,
      );
      if (!inLibrary) router.push('/(tabs)/library');
    } catch (e: any) {
      Alert.alert('Save failed', e.message || 'Could not save widget');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (saving) return;
    setSaving(true);
    try {
      await removeWidgetFromLibrary(kind);
      setInLibrary(false);
      Alert.alert('Removed', `${def!.title} is no longer in Favourites.`);
      router.push('/(tabs)/library');
    } catch (e: any) {
      Alert.alert('Remove failed', e.message || 'Could not remove widget');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen brand={false} title={def.title}>
      <View className="min-h-0 flex-1">
        {def.blurb ? (
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 14,
              color: colors.muted,
              marginBottom: 12,
              lineHeight: 20,
            }}
          >
            {def.blurb}
          </Text>
        ) : null}

        <Text
          style={{
            marginBottom: 8,
            fontFamily: fonts.mono,
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: 1,
            color: colors.muted,
          }}
        >
          Live preview
        </Text>
        <View
          style={{
            marginBottom: 12,
            overflow: 'hidden',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <WidgetPreview kind={kind} config={cfg} compact />
        </View>

        <ScrollView
          className="scrollbar-hide min-h-0 flex-1"
          {...hiddenScrollProps}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          <OptionSection label="On canvas">
            <UnderlineTabs
              options={[
                { value: 'on' as const, label: 'On' },
                { value: 'off' as const, label: 'Off' },
              ]}
              value={cfg[kind].enabled ? 'on' : 'off'}
              onChange={(v) =>
                setCfg({
                  ...cfg,
                  [kind]: { ...cfg[kind], enabled: v === 'on' },
                })
              }
            />
          </OptionSection>

          <Text style={{ marginBottom: 8, fontFamily: fonts.sans, fontSize: 13, color: colors.muted }}>
            Headline
          </Text>
          <Input
            className="mb-4"
            value={style.headline}
            onChangeText={(headline) => setCfg(patchStyle(cfg, kind, { headline }))}
            placeholder="Label on the canvas"
          />

          {kind === 'tasks' ? (
            <>
              <Text
                style={{
                  marginBottom: 8,
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Tasks (one per line)
              </Text>
              <Input
                className="mb-4 min-h-[120px]"
                multiline
                value={cfg.tasks.items.join('\n')}
                onChangeText={(t) =>
                  setCfg({
                    ...cfg,
                    tasks: {
                      ...cfg.tasks,
                      items: t
                        .split('\n')
                        .map((x) => x.trim())
                        .filter(Boolean),
                    },
                  })
                }
                textAlignVertical="top"
              />
            </>
          ) : null}

          {kind === 'weather' ? (
            <>
              <Text
                style={{
                  marginBottom: 8,
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Location
              </Text>
              <Input
                className="mb-4"
                value={cfg.weather.location}
                onChangeText={(location) =>
                  setCfg({ ...cfg, weather: { ...cfg.weather, location } })
                }
                placeholder="City"
              />
              <Text
                style={{
                  marginBottom: 8,
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Condition text
              </Text>
              <Input
                className="mb-4"
                value={cfg.weather.condition}
                onChangeText={(condition) =>
                  setCfg({ ...cfg, weather: { ...cfg.weather, condition } })
                }
                placeholder="Partly clear"
              />
              <Text
                style={{
                  marginBottom: 8,
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Temperature (°C)
              </Text>
              <Input
                className="mb-4"
                keyboardType="number-pad"
                value={String(cfg.weather.tempC)}
                onChangeText={(t) =>
                  setCfg({
                    ...cfg,
                    weather: { ...cfg.weather, tempC: Number(t) || 0 },
                  })
                }
              />
              <OptionSection label="Units">
                <UnderlineTabs
                  options={[
                    { value: 'c' as const, label: '°C' },
                    { value: 'f' as const, label: '°F' },
                  ]}
                  value={cfg.weather.units}
                  onChange={(units) => setCfg({ ...cfg, weather: { ...cfg.weather, units } })}
                />
              </OptionSection>
            </>
          ) : null}

          {kind === 'quotes' ? (
            <>
              <Text
                style={{
                  marginBottom: 8,
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Quote text
              </Text>
              <Input
                className="mb-4 min-h-[100px]"
                multiline
                value={cfg.quotes.body}
                onChangeText={(body) => setCfg({ ...cfg, quotes: { ...cfg.quotes, body } })}
                textAlignVertical="top"
              />
              <Text
                style={{
                  marginBottom: 8,
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Attribution
              </Text>
              <Input
                className="mb-4"
                value={cfg.quotes.attribution}
                onChangeText={(attribution) =>
                  setCfg({ ...cfg, quotes: { ...cfg.quotes, attribution } })
                }
              />
              <OptionSection label="Theme">
                <OptionList
                  options={['Calm', 'Wit', 'Family', 'Artwork'].map((theme) => ({
                    value: theme === 'Artwork' ? 'Art' : theme,
                    label: theme,
                  }))}
                  value={cfg.quotes.theme}
                  onChange={(theme) => setCfg({ ...cfg, quotes: { ...cfg.quotes, theme } })}
                />
              </OptionSection>
              <Text
                style={{
                  marginBottom: 8,
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Refresh every (hours)
              </Text>
              <Input
                className="mb-4"
                keyboardType="number-pad"
                value={String(cfg.quotes.refreshHours)}
                onChangeText={(t) =>
                  setCfg({
                    ...cfg,
                    quotes: { ...cfg.quotes, refreshHours: Math.max(1, Number(t) || 1) },
                  })
                }
              />
            </>
          ) : null}

          <Text
            style={{
              marginBottom: 8,
              fontFamily: fonts.mono,
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: 1,
              color: colors.muted,
            }}
          >
            Background
          </Text>
          <View style={{ marginBottom: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {WIDGET_BG_PRESETS.map((hex) => {
              const active = style.bgColor.toLowerCase() === hex.toLowerCase();
              return (
                <Pressable
                  key={hex}
                  onPress={() => setCfg(patchStyle(cfg, kind, { bgColor: hex }))}
                  accessibilityLabel={`Background ${hex}`}
                  style={{
                    height: 40,
                    width: 40,
                    borderRadius: 20,
                    borderWidth: 2,
                    borderColor: active ? colors.gold : colors.border,
                    backgroundColor: hex,
                  }}
                />
              );
            })}
          </View>
          <Input
            className="mb-5"
            value={style.bgColor}
            onChangeText={(bgColor) => setCfg(patchStyle(cfg, kind, { bgColor }))}
            placeholder="#121214"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <OptionSection label="Font">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {WIDGET_FONT_OPTIONS.map((f) => (
                <Chip
                  key={f.id}
                  compact
                  label={f.label}
                  active={style.font === f.id}
                  onPress={() => setCfg(patchStyle(cfg, kind, { font: f.id as WidgetFontId }))}
                />
              ))}
            </View>
          </OptionSection>
        </ScrollView>

        {inLibrary ? (
          <View className="mt-3 gap-2">
            <Button label={saving ? 'Updating…' : 'Update'} disabled={saving} onPress={save} />
            <Button
              variant="ghost"
              label={saving ? 'Removing…' : 'Remove from Favourites'}
              disabled={saving}
              onPress={remove}
            />
          </View>
        ) : (
          <Button
            className="mt-3"
            label={saving ? 'Saving…' : 'Save to Library'}
            disabled={saving}
            onPress={save}
          />
        )}
      </View>
    </Screen>
  );
}
