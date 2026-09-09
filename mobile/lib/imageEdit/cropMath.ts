import type { ImageEditState } from './types';
import { getCropAspect } from './framePresets';

export type CropRect = { originX: number; originY: number; width: number; height: number };

function rotatedSize(width: number, height: number, rotation: number) {
  if (rotation === 90 || rotation === 270) return { width: height, height: width };
  return { width, height };
}

function clampOrigin(origin: number, crop: number, total: number) {
  const max = Math.max(0, total - crop);
  return Math.max(0, Math.min(max, origin));
}

/** Compute pixel crop on the oriented (pre-rotate) bitmap. */
export function computeCropRect(
  imageWidth: number,
  imageHeight: number,
  state: ImageEditState,
): CropRect {
  const { width: rotW, height: rotH } = rotatedSize(imageWidth, imageHeight, state.rotation);
  const zoom = Math.max(1, state.zoom);
  const targetAspect = getCropAspect(state.framePreset, state.frameOrientation ?? 'landscape');

  let cropW: number;
  let cropH: number;

  if (!targetAspect) {
    cropW = rotW / zoom;
    cropH = rotH / zoom;
  } else if (rotW / rotH > targetAspect) {
    cropH = rotH / zoom;
    cropW = cropH * targetAspect;
  } else {
    cropW = rotW / zoom;
    cropH = cropW / targetAspect;
  }

  cropW = Math.min(cropW, rotW);
  cropH = Math.min(cropH, rotH);

  const maxPanX = Math.max(0, rotW - cropW);
  const maxPanY = Math.max(0, rotH - cropH);
  const originX = maxPanX * ((state.panX + 1) / 2);
  const originY = maxPanY * ((state.panY + 1) / 2);

  return {
    originX: Math.round(clampOrigin(originX, cropW, rotW)),
    originY: Math.round(clampOrigin(originY, cropH, rotH)),
    width: Math.round(Math.max(1, cropW)),
    height: Math.round(Math.max(1, cropH)),
  };
}

export function panZoomFromCropRect(
  imageWidth: number,
  imageHeight: number,
  state: Pick<ImageEditState, 'framePreset' | 'frameOrientation' | 'rotation'>,
  cropRect: CropRect,
): { panX: number; panY: number; zoom: number } {
  const { width: rotW, height: rotH } = rotatedSize(imageWidth, imageHeight, state.rotation);
  const targetAspect = getCropAspect(state.framePreset, state.frameOrientation ?? 'landscape');

  let zoom = 1;
  if (!targetAspect) {
    zoom = rotW / Math.max(cropRect.width, 1);
  } else if (rotW / rotH > targetAspect) {
    zoom = rotH / Math.max(cropRect.height, 1);
  } else {
    zoom = rotW / Math.max(cropRect.width, 1);
  }
  zoom = Math.max(1, Math.min(3, zoom));

  let cropW: number;
  let cropH: number;
  if (!targetAspect) {
    cropW = rotW / zoom;
    cropH = rotH / zoom;
  } else if (rotW / rotH > targetAspect) {
    cropH = rotH / zoom;
    cropW = cropH * targetAspect;
  } else {
    cropW = rotW / zoom;
    cropH = cropW / targetAspect;
  }

  const maxPanX = Math.max(0, rotW - cropW);
  const maxPanY = Math.max(0, rotH - cropH);

  return {
    panX: maxPanX > 0 ? (cropRect.originX / maxPanX) * 2 - 1 : 0,
    panY: maxPanY > 0 ? (cropRect.originY / maxPanY) * 2 - 1 : 0,
    zoom,
  };
}
