import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { computeCropRect, panZoomFromCropRect } from '../../lib/imageEdit/cropMath';
import {
  editAreaDimensions,
  imageDisplayFromCrop,
  orientedSize,
} from '../../lib/imageEdit/cropOverlayMath';
import { filterStyle } from '../../lib/imageEdit/filters';
import {
  FRAME_MAT_COLORS,
  frameMatInsetsPx,
  getCropAspect,
  isFramedPreset,
  type FrameOrientation,
  type FramePresetId,
} from '../../lib/imageEdit/framePresets';
import type { ImageEditState } from '../../lib/imageEdit/types';
import { ensureVideoStill, peekVideoStill, rememberVideoSize } from '../../lib/videoStillCache';
import { ArtworkImage } from '../ui/ArtworkImage';
import { VideoView } from 'expo-video/build/VideoView';
import { useVideoPlayer } from 'expo-video/build/VideoPlayer';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const PREVIEW_FRAME_PAD = 14;
const VIDEO_FALLBACK_SIZE = { w: 1920, h: 1080 };

function fitEditArea(
  maxW: number,
  maxH: number,
  cropAspect: number | null,
  imageAspect: number,
  framed: boolean,
  presetId: FramePresetId,
  orientation: FrameOrientation,
) {
  const pad = framed ? PREVIEW_FRAME_PAD : 8;
  const innerW = Math.max(0, maxW - pad * 2);
  const innerH = Math.max(0, maxH - pad * 2);
  let editArea = editAreaDimensions(innerW, innerH, cropAspect, imageAspect);
  if (!framed || !editArea.width || !editArea.height) return editArea;

  const mat = frameMatInsetsPx(presetId, orientation, editArea.width, editArea.height);
  const framedW = editArea.width + mat.horizontal * 2;
  const framedH = editArea.height + mat.vertical * 2;
  if (framedW > innerW || framedH > innerH) {
    const scale = Math.min(innerW / framedW, innerH / framedH);
    editArea = {
      width: editArea.width * scale,
      height: editArea.height * scale,
    };
  }
  return editArea;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function touchDistance(touches: { pageX: number; pageY: number }[]) {
  if (touches.length < 2) return 0;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
}

function layerTransform(
  display: { x: number; y: number; width: number; height: number },
  editW: number,
  editH: number,
) {
  return [
    { translateX: display.x },
    { translateY: display.y },
    { scaleX: editW ? display.width / editW : 1 },
    { scaleY: editH ? display.height / editH : 1 },
  ];
}

type Props = {
  imageUrl: string;
  state: ImageEditState;
  onChange: (patch: Partial<Pick<ImageEditState, 'panX' | 'panY' | 'zoom'>>) => void;
  mediaKind?: 'image' | 'video';
};

function NativePausedFrame({
  uri,
  onSize,
}: {
  uri: string;
  onSize: (w: number, h: number) => void;
}) {
  const reported = useRef(false);
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
    p.loop = false;
    p.pause();
  });
  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status }: { status: string }) => {
      if (status !== 'readyToPlay') return;
      player.currentTime = 0;
      player.pause();
      if (reported.current) return;
      const size = player.videoTrack?.size;
      if (size?.width && size?.height) {
        reported.current = true;
        onSize(size.width, size.height);
      }
    });
    return () => sub.remove();
  }, [player, onSize]);
  return (
    <VideoView
      player={player}
      nativeControls={false}
      contentFit="cover"
      pointerEvents="none"
      style={{ width: '100%', height: '100%', backgroundColor: '#000' }}
    />
  );
}

export function CropSelectionPreview({ imageUrl, state, onChange, mediaKind = 'image' }: Props) {
  const { height: windowH } = useWindowDimensions();
  const maxPreviewH = Math.round(clamp(windowH * 0.34, 240, 420));

  const cached = mediaKind === 'video' ? peekVideoStill(imageUrl) : null;
  const [containerW, setContainerW] = useState(0);
  const [imgSize, setImgSize] = useState(() =>
    cached ? { w: cached.width, h: cached.height } : { w: 0, h: 0 },
  );
  const [webSrc, setWebSrc] = useState<string | null>(null);
  const [videoStillUri, setVideoStillUri] = useState<string | null>(cached?.stillUri ?? null);

  const overlayRef = useRef<View>(null);
  const layerRef = useRef<View>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const pendingRef = useRef<Partial<Pick<ImageEditState, 'panX' | 'panY' | 'zoom'>> | null>(null);
  const wheelFlush = useRef<ReturnType<typeof setTimeout> | null>(null);

  const gestureRef = useRef({
    mode: 'none' as 'none' | 'drag' | 'pinch',
    startPage: { x: 0, y: 0 },
    startCrop: { originX: 0, originY: 0, width: 0, height: 0 },
    startPinchDist: 0,
    startZoom: 1,
  });

  const layoutRef = useRef({
    imgSize: { w: 0, h: 0 },
    editArea: { width: 0, height: 0 },
    cropRect: { originX: 0, originY: 0, width: 0, height: 0 },
    scale: 1,
    rotW: 0,
    rotH: 0,
  });

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const setSizeIfChanged = useCallback((w: number, h: number) => {
    setImgSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
  }, []);

  useEffect(() => {
    if (!imageUrl) return;
    let alive = true;

    if (mediaKind === 'video') {
      ensureVideoStill(imageUrl).then((still) => {
        if (!alive) return;
        setSizeIfChanged(still.width, still.height);
        layoutRef.current.imgSize = { w: still.width, h: still.height };
        setVideoStillUri(still.stillUri);
      });
      return () => {
        alive = false;
      };
    }

    if (Platform.OS === 'web') {
      setWebSrc(imageUrl);
      const img = new window.Image();
      if (imageUrl.startsWith('http')) img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!alive) return;
        setSizeIfChanged(img.naturalWidth, img.naturalHeight);
        layoutRef.current.imgSize = { w: img.naturalWidth, h: img.naturalHeight };
      };
      img.onerror = () => {
        if (alive) setImgSize({ w: 0, h: 0 });
      };
      img.src = imageUrl;
    } else {
      Image.getSize(
        imageUrl,
        (w, h) => {
          if (!alive) return;
          setSizeIfChanged(w, h);
          layoutRef.current.imgSize = { w, h };
        },
        () => {
          if (alive) setImgSize({ w: 0, h: 0 });
        },
      );
    }

    return () => {
      alive = false;
    };
  }, [imageUrl, mediaKind, setSizeIfChanged]);

  const framed = isFramedPreset(state.framePreset);
  const orientation = state.frameOrientation ?? 'landscape';
  const cropAspect = getCropAspect(state.framePreset, orientation);
  const srcW = imgSize.w || (mediaKind === 'video' ? VIDEO_FALLBACK_SIZE.w : 0);
  const srcH = imgSize.h || (mediaKind === 'video' ? VIDEO_FALLBACK_SIZE.h : 0);
  const { width: rotW, height: rotH } = orientedSize(srcW, srcH, state.rotation);
  const imageAspect = rotW && rotH ? rotW / rotH : 1;
  const editArea = fitEditArea(
    containerW,
    maxPreviewH,
    cropAspect,
    imageAspect,
    framed,
    state.framePreset,
    orientation,
  );
  const cropRect = computeCropRect(srcW, srcH, state);
  const imageDisplay = imageDisplayFromCrop(editArea, cropRect, rotW, rotH);
  const matInsets = framed
    ? frameMatInsetsPx(state.framePreset, orientation, editArea.width, editArea.height)
    : { horizontal: 0, vertical: 0 };
  const matColor = FRAME_MAT_COLORS[state.frameMatColor ?? 'black'];
  const previewPad = framed ? PREVIEW_FRAME_PAD : 8;
  const transform = layerTransform(imageDisplay, editArea.width, editArea.height);

  layoutRef.current.editArea = editArea;
  layoutRef.current.cropRect = cropRect;
  layoutRef.current.scale = cropRect.width > 0 ? editArea.width / cropRect.width : 1;
  layoutRef.current.rotW = rotW;
  layoutRef.current.rotH = rotH;
  layoutRef.current.imgSize = { w: srcW, h: srcH };

  const previewFilterStyle = useMemo(
    () => filterStyle(state.filter, state.brightness, state.contrast, state.saturation),
    [state.filter, state.brightness, state.contrast, state.saturation],
  );

  function applyLayerFromCrop(next: {
    originX: number;
    originY: number;
    width: number;
    height: number;
  }) {
    const { imgSize: size, editArea: area, rotW: rw, rotH: rh } = layoutRef.current;
    layoutRef.current.cropRect = next;
    const mapped = panZoomFromCropRect(size.w, size.h, stateRef.current, next);
    pendingRef.current = mapped;
    const display = imageDisplayFromCrop(area, next, rw, rh);
    layerRef.current?.setNativeProps({
      transform: layerTransform(display, area.width, area.height),
    });
  }

  function flushPending() {
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    onChangeRef.current(pending);
  }

  function moveImageBy(dx: number, dy: number, baseCrop: typeof cropRect) {
    const { scale: s, rotW: rw, rotH: rh } = layoutRef.current;
    const originX = clamp(baseCrop.originX - dx / s, 0, Math.max(0, rw - baseCrop.width));
    const originY = clamp(baseCrop.originY - dy / s, 0, Math.max(0, rh - baseCrop.height));
    applyLayerFromCrop({ ...baseCrop, originX, originY });
  }

  function zoomImage(scaleFactor: number, baseZoom: number) {
    const { rotW: rw, rotH: rh } = layoutRef.current;
    const s = stateRef.current;
    const nextZoom = clamp(baseZoom * scaleFactor, MIN_ZOOM, MAX_ZOOM);
    const nextCrop = computeCropRect(layoutRef.current.imgSize.w, layoutRef.current.imgSize.h, {
      ...s,
      zoom: nextZoom,
    });
    const centerImgX = layoutRef.current.cropRect.originX + layoutRef.current.cropRect.width / 2;
    const centerImgY = layoutRef.current.cropRect.originY + layoutRef.current.cropRect.height / 2;
    applyLayerFromCrop({
      originX: clamp(centerImgX - nextCrop.width / 2, 0, Math.max(0, rw - nextCrop.width)),
      originY: clamp(centerImgY - nextCrop.height / 2, 0, Math.max(0, rh - nextCrop.height)),
      width: nextCrop.width,
      height: nextCrop.height,
    });
  }

  const handlersRef = useRef({ moveImageBy, zoomImage });
  handlersRef.current = { moveImageBy, zoomImage };

  function beginGesture(evt: GestureResponderEvent) {
    const touches = evt.nativeEvent.touches;
    const g = gestureRef.current;
    g.startCrop = { ...layoutRef.current.cropRect };
    if (touches.length >= 2) {
      g.mode = 'pinch';
      g.startPinchDist = touchDistance(touches);
      g.startZoom = stateRef.current.zoom;
    } else {
      g.mode = 'drag';
      g.startPage = { x: evt.nativeEvent.pageX, y: evt.nativeEvent.pageY };
    }
  }

  function moveGesture(evt: GestureResponderEvent) {
    const touches = evt.nativeEvent.touches;
    const g = gestureRef.current;
    if (touches.length >= 2) {
      if (g.mode !== 'pinch') {
        g.mode = 'pinch';
        g.startPinchDist = touchDistance(touches);
        g.startZoom = stateRef.current.zoom;
      }
      const dist = touchDistance(touches);
      if (g.startPinchDist > 0) {
        handlersRef.current.zoomImage(dist / g.startPinchDist, g.startZoom);
      }
      return;
    }
    if (g.mode === 'pinch') return;
    handlersRef.current.moveImageBy(
      evt.nativeEvent.pageX - g.startPage.x,
      evt.nativeEvent.pageY - g.startPage.y,
      g.startCrop,
    );
  }

  function endGesture() {
    gestureRef.current.mode = 'none';
    flushPending();
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => beginGesture(evt),
      onPanResponderMove: (evt) => moveGesture(evt),
      onPanResponderRelease: () => endGesture(),
      onPanResponderTerminate: () => endGesture(),
    }),
  ).current;

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = overlayRef.current as unknown as HTMLElement | null;
    if (!node) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.08;
      handlersRef.current.zoomImage(factor, pendingRef.current?.zoom ?? stateRef.current.zoom);
      if (wheelFlush.current) clearTimeout(wheelFlush.current);
      wheelFlush.current = setTimeout(() => {
        wheelFlush.current = null;
        flushPending();
      }, 80);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      node.removeEventListener('wheel', onWheel);
      if (wheelFlush.current) clearTimeout(wheelFlush.current);
    };
  }, [editArea.width, editArea.height]);

  function onLayout(e: LayoutChangeEvent) {
    const w = e.nativeEvent.layout.width;
    setContainerW((prev) => (prev === w ? prev : w));
  }

  const displaySrc = Platform.OS === 'web' ? webSrc ?? imageUrl : imageUrl;
  const showNativeVideoFrame = mediaKind === 'video' && Platform.OS !== 'web' && !videoStillUri;

  const cropWindow =
    editArea.width > 0 && editArea.height > 0 ? (
      <View
        style={{ width: editArea.width, height: editArea.height, overflow: 'hidden' }}
        collapsable={false}
      >
        <View
          ref={layerRef}
          pointerEvents="none"
          collapsable={false}
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              width: editArea.width,
              height: editArea.height,
              transformOrigin: 'top left',
              transform,
            },
            mediaKind === 'video' ? null : previewFilterStyle,
          ]}
        >
          {mediaKind === 'video' ? (
            videoStillUri ? (
              <ArtworkImage
                uri={videoStillUri}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            ) : showNativeVideoFrame ? (
              <NativePausedFrame
                uri={imageUrl}
                onSize={(w, h) => {
                  rememberVideoSize(imageUrl, w, h);
                  setSizeIfChanged(w, h);
                }}
              />
            ) : (
              <View style={{ width: '100%', height: '100%', backgroundColor: '#000' }} />
            )
          ) : Platform.OS === 'web' && displaySrc ? (
            <img
              src={displaySrc}
              alt=""
              draggable={false}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'fill',
                display: 'block',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            />
          ) : (
            <ArtworkImage
              uri={imageUrl}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          )}
        </View>
        <View
          ref={overlayRef}
          collapsable={false}
          style={StyleSheet.absoluteFill}
          {...(Platform.OS === 'web'
            ? panResponder.panHandlers
            : {
                onTouchStart: beginGesture,
                onTouchMove: moveGesture,
                onTouchEnd: endGesture,
                onTouchCancel: endGesture,
              })}
        />
      </View>
    ) : null;

  return (
    <View onLayout={onLayout} style={{ width: '100%' }}>
      <View
        style={{
          width: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: previewPad,
          paddingVertical: previewPad,
        }}
      >
        {cropWindow ? (
          framed ? (
            <View
              style={{
                backgroundColor: matColor,
                paddingLeft: matInsets.horizontal,
                paddingRight: matInsets.horizontal,
                paddingTop: matInsets.vertical,
                paddingBottom: matInsets.vertical,
              }}
            >
              {cropWindow}
            </View>
          ) : (
            cropWindow
          )
        ) : null}
      </View>
      <Text className="mt-2 text-center font-sans text-[12px] text-frame-muted">
        Drag to move · pinch or scroll to zoom
      </Text>
    </View>
  );
}
