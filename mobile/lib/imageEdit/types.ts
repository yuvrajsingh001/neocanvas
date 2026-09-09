import type { FrameMatColor, FramePresetId, FrameOrientation } from './framePresets';

export type EditFilterId = 'none' | 'mono' | 'sepia' | 'warm' | 'cool' | 'vivid';

export type ImageEditState = {
  framePreset: FramePresetId;
  frameOrientation: FrameOrientation;
  /** Mat/bezel around framed crop (10.1″ / 15.6″) */
  frameMatColor: FrameMatColor;
  /** Smaller crop window = zoom in; image preview stays fixed size */
  zoom: number;
  /** -1 … 1 pan selection within image */
  panX: number;
  panY: number;
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  brightness: number;
  contrast: number;
  saturation: number;
  filter: EditFilterId;
};

export const DEFAULT_EDIT_STATE: ImageEditState = {
  framePreset: 'original',
  frameOrientation: 'landscape',
  frameMatColor: 'black',
  zoom: 1,
  panX: 0,
  panY: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  filter: 'none',
};

export function editStatesEqual(a: ImageEditState, b: ImageEditState): boolean {
  return (
    a.framePreset === b.framePreset &&
    a.frameOrientation === b.frameOrientation &&
    a.frameMatColor === b.frameMatColor &&
    a.zoom === b.zoom &&
    a.panX === b.panX &&
    a.panY === b.panY &&
    a.rotation === b.rotation &&
    a.flipH === b.flipH &&
    a.flipV === b.flipV &&
    a.brightness === b.brightness &&
    a.contrast === b.contrast &&
    a.saturation === b.saturation &&
    a.filter === b.filter
  );
}

export type EditSourceType = 'art' | 'media';

export type SavedImageEdit = {
  sourceType: EditSourceType;
  sourceId: string;
  originalUri: string;
  localUri: string;
  previewUri: string;
  state: ImageEditState;
  updatedAt: number;
  /** Video edits store crop/rotate only — localUri stays the original file. */
  mediaKind?: 'image' | 'video';
};
