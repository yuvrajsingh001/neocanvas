import { Text, View } from 'react-native';
import type { WidgetKind } from '../../lib/catalog';
import {
  widgetFontFamily,
  widgetInkForBg,
  type WidgetConfig,
} from '../../lib/libraryStore';

type Props = {
  kind: WidgetKind;
  config: WidgetConfig;
  /** Compact banner for Discover cards */
  compact?: boolean;
};

/**
 * Aesthetic canvas mock — used as the Discover banner “screenshot”
 * and as the live preview while editing.
 */
export function WidgetPreview({ kind, config, compact }: Props) {
  const slice = config[kind];
  const style = slice.style;
  const ink = widgetInkForBg(style.bgColor);
  const muted = ink === '#FAFAFA' ? 'rgba(250,250,250,0.62)' : 'rgba(14,20,25,0.55)';
  const family = widgetFontFamily(style.font);
  const height = compact ? 132 : 220;

  return (
    <View
      className="w-full overflow-hidden"
      style={{ height, backgroundColor: style.bgColor }}
      accessibilityRole="image"
      accessibilityLabel={`${kind} widget preview`}
    >
      <View className="flex-1 justify-between px-4 py-3.5">
        <Text
          style={{
            fontFamily: family,
            fontSize: compact ? 11 : 12,
            letterSpacing: 1.2,
            textTransform: 'uppercase',
            color: muted,
          }}
        >
          {style.headline}
        </Text>

        {kind === 'tasks' ? (
          <View className="gap-2">
            {config.tasks.items.slice(0, compact ? 3 : 5).map((item) => (
              <View key={item} className="flex-row items-center gap-2.5">
                <View
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    borderWidth: 1.5,
                    borderColor: ink,
                    opacity: 0.85,
                  }}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontFamily: family,
                    fontSize: compact ? 14 : 16,
                    color: ink,
                  }}
                >
                  {item}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {kind === 'weather' ? (
          <View>
            <Text
              style={{
                fontFamily: family,
                fontSize: compact ? 40 : 56,
                lineHeight: compact ? 44 : 60,
                color: ink,
              }}
            >
              {config.weather.units === 'c'
                ? `${Math.round(config.weather.tempC)}°`
                : `${Math.round((config.weather.tempC * 9) / 5 + 32)}°`}
            </Text>
            <Text
              style={{
                marginTop: 2,
                fontFamily: family,
                fontSize: compact ? 13 : 15,
                color: muted,
              }}
              numberOfLines={1}
            >
              {config.weather.condition} · {config.weather.location}
            </Text>
          </View>
        ) : null}

        {kind === 'quotes' ? (
          <View>
            <Text
              numberOfLines={compact ? 3 : 4}
              style={{
                fontFamily: family,
                fontSize: compact ? 15 : 20,
                lineHeight: compact ? 21 : 28,
                color: ink,
              }}
            >
              “{config.quotes.body}”
            </Text>
            <Text
              style={{
                marginTop: 8,
                fontFamily: 'IBMPlexMono_400Regular',
                fontSize: 10,
                letterSpacing: 0.8,
                textTransform: 'uppercase',
                color: muted,
              }}
            >
              — {config.quotes.attribution}
            </Text>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between">
          <Text
            style={{
              fontFamily: 'IBMPlexMono_400Regular',
              fontSize: 9,
              letterSpacing: 1,
              textTransform: 'uppercase',
              color: muted,
            }}
          >
            neoCanvas
          </Text>
          <View
            style={{
              width: 28,
              height: 2,
              borderRadius: 1,
              backgroundColor: ink,
              opacity: 0.35,
            }}
          />
        </View>
      </View>
    </View>
  );
}
