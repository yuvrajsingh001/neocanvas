import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ArtworkImage } from './ArtworkImage';
import { ensureVideoStill, peekVideoStill } from '../../lib/videoStillCache';

type Props = {
  uri: string;
  accessibilityLabel?: string;
};

/** First-frame poster & video thumbnail renderer */
export function VideoPoster({ uri, accessibilityLabel }: Props) {
  const cached = peekVideoStill(uri);
  const [stillUri, setStillUri] = useState<string | null>(cached?.stillUri ?? null);

  useEffect(() => {
    let alive = true;
    if (Platform.OS === 'web') {
      ensureVideoStill(uri).then((still) => {
        if (alive && still.stillUri) setStillUri(still.stillUri);
      });
    }
    return () => {
      alive = false;
    };
  }, [uri]);

  if (stillUri) {
    return (
      <View style={{ width: '100%', height: '100%', backgroundColor: '#000' }}>
        <ArtworkImage
          uri={stillUri}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
          accessibilityLabel={accessibilityLabel || 'Video'}
        />
      </View>
    );
  }

  if (Platform.OS === 'web') {
    return (
      <View style={{ width: '100%', height: '100%', backgroundColor: '#000', overflow: 'hidden' }}>
        <video
          src={uri}
          muted
          autoPlay
          loop
          playsInline
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            pointerEvents: 'none',
          }}
          aria-label={accessibilityLabel || 'Video'}
        />
      </View>
    );
  }

  return (
    <View
      style={{
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#141412',
      }}
      accessibilityLabel={accessibilityLabel || 'Video'}
    >
      <Ionicons name="play-circle-outline" size={32} color="rgba(255,255,255,0.85)" />
    </View>
  );
}
