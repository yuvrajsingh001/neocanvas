import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VideoView } from 'expo-video/build/VideoView';
import { useVideoPlayer } from 'expo-video/build/VideoPlayer';
import type { ImageEditState } from '../../lib/imageEdit/types';
import { mediaCropLayout } from '../../lib/imageEdit/mediaCropLayout';

type Props = {
  uri: string;
  accessibilityLabel?: string;
  crop?: ImageEditState | null;
};

export function MediaVideo({ uri, accessibilityLabel, crop }: Props) {
  if (Platform.OS === 'web') {
    return <WebMediaVideo uri={uri} accessibilityLabel={accessibilityLabel} crop={crop} />;
  }
  return <NativeMediaVideo uri={uri} accessibilityLabel={accessibilityLabel} crop={crop} />;
}

function WebMediaVideo({ uri, accessibilityLabel, crop }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [srcSize, setSrcSize] = useState<{ w: number; h: number } | null>(null);
  const layout =
    crop && box.w && srcSize ? mediaCropLayout(box.w, box.h, srcSize.w, srcSize.h, crop) : null;

  function onLayout(e: LayoutChangeEvent) {
    const w = e.nativeEvent.layout.width;
    const h = e.nativeEvent.layout.height;
    setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
  }

  return (
    <View
      className="w-full overflow-hidden bg-black"
      style={{ aspectRatio: 16 / 9 }}
      onLayout={onLayout}
    >
      <CroppedVideoLayer layout={layout} box={box}>
        <video
          ref={videoRef}
          key={uri}
          src={uri}
          autoPlay
          muted={muted}
          playsInline
          loop
          controls={false}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onLoadedMetadata={(e: { currentTarget: { videoWidth: number; videoHeight: number } }) => {
            const w = e.currentTarget.videoWidth;
            const h = e.currentTarget.videoHeight;
            if (w && h) setSrcSize((prev) => (prev?.w === w && prev?.h === h ? prev : { w, h }));
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: layout ? 'fill' : 'contain',
            background: '#000',
            pointerEvents: 'none',
          }}
          aria-label={accessibilityLabel || 'Video'}
        />
      </CroppedVideoLayer>
      <VideoChrome
        visible={showControls}
        playing={playing}
        muted={muted}
        onToggleBar={() => setShowControls((v) => !v)}
        onPlayPause={() => {
          const el = videoRef.current;
          if (!el) return;
          if (el.paused) void el.play();
          else el.pause();
        }}
        onMute={() => {
          const el = videoRef.current;
          if (!el) return;
          el.muted = !el.muted;
          setMuted(el.muted);
        }}
        onFullscreen={() => {
          const el = videoRef.current;
          if (!el) return;
          if (el.requestFullscreen) void el.requestFullscreen();
          else (el as { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
        }}
      />
    </View>
  );
}

function NativeMediaVideo({ uri, accessibilityLabel, crop }: Props) {
  const viewRef = useRef<VideoView>(null);
  const [showControls, setShowControls] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [srcSize, setSrcSize] = useState<{ w: number; h: number } | null>(null);
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    const ready = player.addListener('statusChange', ({ status }: { status: string }) => {
      if (status !== 'readyToPlay') return;
      try {
        player.play();
      } catch {
        /* native player may already be released */
      }
      const size = player.videoTrack?.size;
      if (size?.width && size?.height) {
        setSrcSize((prev) =>
          prev?.w === size.width && prev?.h === size.height
            ? prev
            : { w: size.width, h: size.height },
        );
      }
    });
    const playingSub = player.addListener(
      'playingChange',
      ({ isPlaying }: { isPlaying: boolean }) => setPlaying(isPlaying),
    );
    const mutedSub = player.addListener('mutedChange', ({ muted: next }: { muted: boolean }) =>
      setMuted(next),
    );
    return () => {
      ready.remove();
      playingSub.remove();
      mutedSub.remove();
      try {
        player.pause();
      } catch {
        /* ignore */
      }
    };
  }, [player]);

  const layout =
    crop && box.w && srcSize ? mediaCropLayout(box.w, box.h, srcSize.w, srcSize.h, crop) : null;

  return (
    <View
      className="w-full overflow-hidden bg-black"
      style={{ aspectRatio: 16 / 9 }}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        const h = e.nativeEvent.layout.height;
        setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }}
    >
      <CroppedVideoLayer layout={layout} box={box}>
        <VideoView
          ref={viewRef}
          player={player}
          style={{ width: '100%', height: '100%', backgroundColor: '#000' }}
          nativeControls={false}
          contentFit={layout ? 'fill' : 'contain'}
          fullscreenOptions={{ enable: true }}
          surfaceType="textureView"
          accessibilityLabel={accessibilityLabel || 'Video'}
        />
      </CroppedVideoLayer>
      <VideoChrome
        visible={showControls}
        playing={playing}
        muted={muted}
        onToggleBar={() => setShowControls((v) => !v)}
        onPlayPause={() => {
          if (player.playing) player.pause();
          else player.play();
        }}
        onMute={() => {
          player.muted = !player.muted;
        }}
        onFullscreen={() => {
          void viewRef.current?.enterFullscreen();
        }}
      />
    </View>
  );
}

function VideoChrome({
  visible,
  playing,
  muted,
  onToggleBar,
  onPlayPause,
  onMute,
  onFullscreen,
}: {
  visible: boolean;
  playing: boolean;
  muted: boolean;
  onToggleBar: () => void;
  onPlayPause: () => void;
  onMute: () => void;
  onFullscreen: () => void;
}) {
  return (
    <>
      <Pressable
        onPress={onToggleBar}
        style={StyleSheet.absoluteFill}
        accessibilityLabel={visible ? 'Hide playback controls' : 'Show playback controls'}
      />
      {visible ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: 'rgba(0,0,0,0.55)',
          }}
        >
          <Pressable onPress={onPlayPause} hitSlop={8} accessibilityLabel={playing ? 'Pause' : 'Play'}>
            <Ionicons name={playing ? 'pause' : 'play'} size={22} color="#FFFFFF" />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Pressable onPress={onMute} hitSlop={8} accessibilityLabel={muted ? 'Unmute' : 'Mute'}>
              <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={22} color="#FFFFFF" />
            </Pressable>
            <Pressable onPress={onFullscreen} hitSlop={8} accessibilityLabel="Fullscreen">
              <Ionicons name="expand-outline" size={22} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      ) : null}
    </>
  );
}

function CroppedVideoLayer({
  layout,
  box,
  children,
}: {
  layout: ReturnType<typeof mediaCropLayout> | null;
  box: { w: number; h: number };
  children: ReactNode;
}) {
  if (!layout) {
    return <View style={{ width: '100%', height: '100%' }}>{children}</View>;
  }

  const left = Math.max(0, (box.w - layout.viewW) / 2);
  const top = Math.max(0, (box.h - layout.viewH) / 2);

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left,
        top,
        width: layout.viewW,
        height: layout.viewH,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: layout.display.x,
          top: layout.display.y,
          width: layout.display.width,
          height: layout.display.height,
        }}
      >
        {children}
      </View>
    </View>
  );
}
