import { useEffect, useState } from 'react';
import {
  Image as RNImage,
  Platform,
  View,
  type ImageStyle,
  type StyleProp,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAccessToken } from '../../lib/api';
import { mediaUrlNeedsAuth } from '../../lib/sendMedia';

type Props = {
  uri: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  resizeMode?: 'cover' | 'contain';
  accessibilityLabel?: string;
  onLoadSize?: (width: number, height: number) => void;
};

/**
 * Library/grid image that sends Bearer auth for Express `/api/media/...` URLs
 * and soft-fails to a muted placeholder instead of rendering error JSON ("Unauthorized").
 */
export function LibraryImage({
  uri,
  style,
  resizeMode = 'cover',
  accessibilityLabel,
  onLoadSize,
}: Props) {
  const [headers, setHeaders] = useState<Record<string, string> | undefined>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    setHeaders(undefined);
    if (!uri) {
      setFailed(true);
      return () => {
        alive = false;
      };
    }
    if (mediaUrlNeedsAuth(uri)) {
      void getAccessToken().then((t) => {
        if (!alive) return;
        if (t) setHeaders({ Authorization: `Bearer ${t}` });
        else setFailed(true);
      });
    }
    return () => {
      alive = false;
    };
  }, [uri]);

  if (!uri || failed) {
    return (
      <View
        style={[
          {
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#1A1A18',
          },
          style as object,
        ]}
        accessibilityLabel={accessibilityLabel || 'Preview unavailable'}
      >
        <Ionicons name="image-outline" size={28} color="rgba(255,255,255,0.35)" />
      </View>
    );
  }

  // Wait for auth headers before fetching gated URLs
  if (mediaUrlNeedsAuth(uri) && !headers) {
    return (
      <View
        style={[
          { width: '100%', height: '100%', backgroundColor: '#1A1A18' },
          style as object,
        ]}
      />
    );
  }

  const source = headers ? { uri, headers } : { uri };

  if (Platform.OS === 'web') {
    return (
      <View style={[{ overflow: 'hidden', backgroundColor: 'transparent' }, style as object]}>
        <img
          key={uri}
          src={uri}
          alt={accessibilityLabel || ''}
          onError={() => setFailed(true)}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth && img.naturalHeight) {
              onLoadSize?.(img.naturalWidth, img.naturalHeight);
            }
          }}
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
      key={uri + (headers ? '-auth' : '')}
      source={source}
      style={style}
      resizeMode={resizeMode}
      accessibilityLabel={accessibilityLabel}
      onError={() => setFailed(true)}
      onLoad={(e) => {
        const { width: w, height: h } = e.nativeEvent.source;
        if (w && h) onLoadSize?.(w, h);
      }}
    />
  );
}

/** Measure image size; uses auth headers when URL is Express-gated. */
export async function getLibraryImageSize(
  uri: string,
): Promise<{ width: number; height: number } | null> {
  try {
    if (mediaUrlNeedsAuth(uri)) {
      const token = await getAccessToken();
      if (!token) return null;
      return await new Promise((resolve) => {
        RNImage.getSizeWithHeaders(
          uri,
          { Authorization: `Bearer ${token}` },
          (width, height) => resolve({ width, height }),
          () => resolve(null),
        );
      });
    }
    return await new Promise((resolve) => {
      RNImage.getSize(
        uri,
        (width, height) => resolve({ width, height }),
        () => resolve(null),
      );
    });
  } catch {
    return null;
  }
}
