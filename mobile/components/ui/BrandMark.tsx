import { View, Text, type StyleProp, type ViewStyle } from 'react-native';
import { fonts } from '../../lib/theme';
import { useTheme } from '../../lib/ThemeContext';

type Props = {
  variant?: 'wordmark' | 'horizontal' | 'stacked' | 'icon';
  size?: 'sm' | 'md' | 'lg' | 'hero';
  inverted?: boolean;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Architectural Golden Ratio (1.619:1) Canvas Frame Icon
 * Scale floor: Inner mat drops out below 44px for silhouette clarity.
 */
export function PrimaryFrameMark({
  width = 48,
  gold = true,
  inverted = false,
}: {
  width?: number;
  gold?: boolean;
  inverted?: boolean;
}) {
  const height = Math.round(width / 1.619);
  const strokeColor = inverted
    ? '#0B0B09'
    : gold
      ? '#C4A265'
      : '#EDE9E0';
  const showInnerMat = width >= 40;
  const outerBorderWidth = width > 44 ? 2 : 1.5;
  const innerMatPadH = Math.round(width * 0.14);
  const innerMatPadV = Math.round(height * 0.14);

  return (
    <View
      style={{
        width,
        height,
        borderWidth: outerBorderWidth,
        borderColor: strokeColor,
        borderRadius: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
      }}
    >
      {showInnerMat && (
        <View
          style={{
            position: 'absolute',
            left: innerMatPadH,
            right: innerMatPadH,
            top: innerMatPadV,
            bottom: innerMatPadV,
            borderWidth: 1,
            borderColor: strokeColor,
            opacity: 0.65,
            borderRadius: 0.5,
          }}
        />
      )}
    </View>
  );
}

/**
 * Official neoCanvas Brand Lockups based on Figma Brand Identity
 */
export function BrandMark({
  variant = 'horizontal',
  size = 'md',
  inverted = false,
  subtitle,
  style,
}: Props) {
  const { scheme } = useTheme();
  const isLightMode = inverted || scheme === 'light';

  const monoColor = isLightMode ? '#706A5F' : '#C4A265';
  const serifColor = isLightMode ? '#0B0B09' : '#EDE9E0';
  const dividerColor = isLightMode ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.15)';

  const iconWidth = size === 'sm' ? 32 : size === 'md' ? 44 : size === 'lg' ? 60 : 76;
  const neoFontSize = size === 'sm' ? 8.5 : size === 'md' ? 10 : size === 'lg' ? 12 : 14;
  const canvasFontSize = size === 'sm' ? 16 : size === 'md' ? 22 : size === 'lg' ? 28 : 38;
  const canvasLineHeight = size === 'sm' ? 18 : size === 'md' ? 24 : size === 'lg' ? 32 : 42;

  if (variant === 'icon') {
    return (
      <View style={style}>
        <PrimaryFrameMark width={iconWidth} inverted={isLightMode} />
      </View>
    );
  }

  if (variant === 'wordmark') {
    return (
      <View style={[{ alignItems: 'flex-start' }, style]}>
        <Text
          style={{
            fontFamily: fonts.mono,
            fontSize: neoFontSize,
            letterSpacing: 3,
            color: monoColor,
            textTransform: 'uppercase',
            marginBottom: -2,
          }}
        >
          N E O
        </Text>
        <Text
          style={{
            fontFamily: 'serif',
            fontSize: canvasFontSize,
            lineHeight: canvasLineHeight,
            fontWeight: '700',
            color: serifColor,
            letterSpacing: -0.5,
          }}
        >
          Canvas
        </Text>
        {subtitle && (
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 13,
              lineHeight: 18,
              color: isLightMode ? '#706A5F' : '#706A5F',
              marginTop: 6,
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
    );
  }

  if (variant === 'stacked') {
    return (
      <View style={[{ alignItems: 'center' }, style]}>
        <PrimaryFrameMark width={iconWidth} inverted={isLightMode} />
        <View style={{ marginTop: 12, alignItems: 'center' }}>
          <Text
            style={{
              fontFamily: fonts.mono,
              fontSize: neoFontSize,
              letterSpacing: 3.5,
              color: monoColor,
              textTransform: 'uppercase',
              marginBottom: -1,
            }}
          >
            N E O
          </Text>
          <Text
            style={{
              fontFamily: 'serif',
              fontSize: canvasFontSize,
              lineHeight: canvasLineHeight,
              fontWeight: '700',
              color: serifColor,
              letterSpacing: -0.5,
            }}
          >
            Canvas
          </Text>
        </View>
        {subtitle && (
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 13,
              lineHeight: 18,
              color: '#706A5F',
              textAlign: 'center',
              marginTop: 8,
              maxWidth: 280,
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
    );
  }

  // Default: Horizontal Lockup ([Icon] | NEO Canvas)
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      <PrimaryFrameMark width={iconWidth} inverted={isLightMode} />
      <View
        style={{
          width: 1,
          height: iconWidth / 1.619 + 2,
          backgroundColor: dividerColor,
          marginHorizontal: 14,
        }}
      />
      <View style={{ justifyContent: 'center' }}>
        <Text
          style={{
            fontFamily: fonts.mono,
            fontSize: neoFontSize,
            letterSpacing: 2.5,
            color: monoColor,
            textTransform: 'uppercase',
            marginBottom: -2,
          }}
        >
          N E O
        </Text>
        <Text
          style={{
            fontFamily: 'serif',
            fontSize: canvasFontSize,
            lineHeight: canvasLineHeight,
            fontWeight: '700',
            color: serifColor,
            letterSpacing: -0.5,
          }}
        >
          Canvas
        </Text>
      </View>
    </View>
  );
}
