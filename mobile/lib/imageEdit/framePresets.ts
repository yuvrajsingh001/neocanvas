export type FramePresetId = 'original' | '10.1' | '15.6';

export type FrameOrientation = 'landscape' | 'portrait';

export type FramePreset = {
  id: FramePresetId;
  label: string;
  /** Display aspect for crop window (landscape). Null = full image / container. */
  aspect: number | null;
  /** Export width (landscape). Null = source dimensions. */
  width: number | null;
  height: number | null;
};

/** 10.1″ panel visible area (landscape), in cm. */
export const PANEL_10_1_CM = { widthCm: 21.5, heightCm: 13.5 };

/** 15.6″ panel — keep 16:9-style export until physical size is confirmed. */
export const PANEL_15_6 = { aspect: 16 / 9, width: 1920, height: 1080 };

const EXPORT_W_10_1 = 1280;
const EXPORT_H_10_1 = Math.round(EXPORT_W_10_1 * (PANEL_10_1_CM.heightCm / PANEL_10_1_CM.widthCm));

/** Original first, then frame presets matched to physical panel aspect. */
export const FRAME_PRESETS: FramePreset[] = [
  { id: 'original', label: 'Original', aspect: null, width: null, height: null },
  {
    id: '10.1',
    label: '10.1″',
    aspect: PANEL_10_1_CM.widthCm / PANEL_10_1_CM.heightCm,
    width: EXPORT_W_10_1,
    height: EXPORT_H_10_1,
  },
  {
    id: '15.6',
    label: '15.6″',
    aspect: PANEL_15_6.aspect,
    width: PANEL_15_6.width,
    height: PANEL_15_6.height,
  },
];

export function getFramePreset(id: FramePresetId): FramePreset {
  return FRAME_PRESETS.find((p) => p.id === id) ?? FRAME_PRESETS[0];
}

/** Crop aspect ratio for the selected preset + orientation. Null = full image. */
export function getCropAspect(
  presetId: FramePresetId,
  orientation: FrameOrientation,
): number | null {
  const frame = getFramePreset(presetId);
  if (!frame.aspect) return null;
  return orientation === 'landscape' ? frame.aspect : 1 / frame.aspect;
}

/** Export pixel size. Null = use cropped region size (original). */
export function getExportSize(
  presetId: FramePresetId,
  orientation: FrameOrientation,
): { width: number; height: number } | null {
  const frame = getFramePreset(presetId);
  if (!frame.width || !frame.height) return null;
  if (orientation === 'landscape') {
    return { width: frame.width, height: frame.height };
  }
  return { width: frame.height, height: frame.width };
}

export function isFramedPreset(presetId: FramePresetId): boolean {
  return presetId !== 'original';
}

export type FrameMatColor = 'black' | 'white' | 'tan';

export const FRAME_MAT_COLORS: Record<FrameMatColor, string> = {
  black: '#000000',
  white: '#FFFFFF',
  tan: '#C4A574',
};

/** Mat/bezel width on each side (cm). */
export const FRAME_MAT_WIDTH_CM = 1.5;

/** Approximate 15.6″ 16:9 visible area (cm) — height derived from width so mat scale stays uniform. */
const PANEL_15_6_WIDTH_CM = 34.5;
export const PANEL_15_6_CM = {
  widthCm: PANEL_15_6_WIDTH_CM,
  heightCm: PANEL_15_6_WIDTH_CM / PANEL_15_6.aspect,
};

export function panelCm(
  presetId: FramePresetId,
  orientation: FrameOrientation,
): { widthCm: number; heightCm: number } | null {
  if (presetId === '10.1') {
    return orientation === 'landscape'
      ? { widthCm: PANEL_10_1_CM.widthCm, heightCm: PANEL_10_1_CM.heightCm }
      : { widthCm: PANEL_10_1_CM.heightCm, heightCm: PANEL_10_1_CM.widthCm };
  }
  if (presetId === '15.6') {
    return orientation === 'landscape'
      ? { widthCm: PANEL_15_6_CM.widthCm, heightCm: PANEL_15_6_CM.heightCm }
      : { widthCm: PANEL_15_6_CM.heightCm, heightCm: PANEL_15_6_CM.widthCm };
  }
  return null;
}

/** Uniform mat thickness (px) — same on all sides; scales with panel cm, not mixed axes. */
export function frameMatPx(
  presetId: FramePresetId,
  orientation: FrameOrientation,
  innerWidth: number,
  innerHeight: number,
): number {
  const panel = panelCm(presetId, orientation);
  if (!panel || !innerWidth || !innerHeight) return 0;
  const scaleW = innerWidth / panel.widthCm;
  const scaleH = innerHeight / panel.heightCm;
  return FRAME_MAT_WIDTH_CM * Math.min(scaleW, scaleH);
}

/** Mat inset in screen/export pixels for each axis. */
export function frameMatInsetsPx(
  presetId: FramePresetId,
  orientation: FrameOrientation,
  innerWidth: number,
  innerHeight: number,
): { horizontal: number; vertical: number } {
  const matPx = frameMatPx(presetId, orientation, innerWidth, innerHeight);
  return { horizontal: matPx, vertical: matPx };
}

/** Short label for the crop segmented control. */
export function frameCropLabel(id: FramePresetId): string {
  if (id === 'original') return 'Original';
  return getFramePreset(id).label;
}
