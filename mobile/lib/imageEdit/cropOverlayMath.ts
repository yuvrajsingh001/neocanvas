import type { CropRect } from './cropMath';

export type Rect = { x: number; y: number; width: number; height: number };

/** Edit-area pixel size: original = image aspect; framed = crop aspect. Fits within max bounds. */
export function editAreaDimensions(
  maxW: number,
  maxH: number,
  cropAspect: number | null,
  imageAspect: number,
): { width: number; height: number } {
  if (!maxW || !maxH) return { width: 0, height: 0 };
  const aspect = cropAspect ?? imageAspect;
  if (!aspect) return { width: 0, height: 0 };

  if (maxW / maxH > aspect) {
    return { width: maxH * aspect, height: maxH };
  }
  return { width: maxW, height: maxW / aspect };
}

/** Map image pixel crop to on-screen image placement inside the edit area. */
export function imageDisplayFromCrop(
  editArea: { width: number; height: number },
  cropRect: CropRect,
  rotW: number,
  rotH: number,
): Rect {
  if (!cropRect.width || !cropRect.height || !rotW || !rotH || !editArea.width) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const scale = editArea.width / cropRect.width;
  return {
    x: -cropRect.originX * scale,
    y: -cropRect.originY * scale,
    width: rotW * scale,
    height: rotH * scale,
  };
}

export function orientedSize(imgW: number, imgH: number, rotation: number) {
  if (rotation === 90 || rotation === 270) return { width: imgH, height: imgW };
  return { width: imgW, height: imgH };
}
