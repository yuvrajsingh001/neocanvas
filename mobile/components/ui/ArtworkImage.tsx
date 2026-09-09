import { Image as RNImage, Platform, type ImageStyle, type StyleProp, View } from 'react-native';

type Props = {
  uri: string;
  style?: StyleProp<ImageStyle>;
  resizeMode?: 'cover' | 'contain';
  accessibilityLabel?: string;
};

/** AIC IIIF URLs include commas; RN-web CSS background url() breaks on them — use <img> on web. */
export function ArtworkImage({ uri, style, resizeMode = 'cover', accessibilityLabel }: Props) {
  if (Platform.OS === 'web') {
    return (
      <View style={[{ overflow: 'hidden', backgroundColor: 'transparent' }, style as object]}>
        <img
          key={uri}
          src={uri}
          alt={accessibilityLabel || ''}
          style={{
            width: '100%',
            height: '100%',
            objectFit: resizeMode,
            display: 'block',
          }}
        />
      </View>
    );
  }

  return (
    <RNImage
      key={uri}
      source={{ uri }}
      style={style}
      resizeMode={resizeMode}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
