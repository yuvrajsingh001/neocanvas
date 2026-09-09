import type { ImageEditState } from './types';
import { computeCropRect } from './cropMath';
import { imageDisplayFromCrop, orientedSize } from './cropOverlayMath';

/** Place the source inside a clip box using the same crop/zoom as the editor. */
export function mediaCropLayout(
  boxW: number,
  boxH: number,
  sourceW: number,
  sourceH: number,
  state: ImageEditState,
) {
  if (!boxW || !boxH || !sourceW || !sourceH) {
    return {
      viewW: boxW,
      viewH: boxH,
      display: { x: 0, y: 0, width: boxW, height: boxH },
    };
  }

  const crop = computeCropRect(sourceW, sourceH, state);
  const { width: rotW, height: rotH } = orientedSize(sourceW, sourceH, state.rotation);
  const cropAspect = crop.width / Math.max(1, crop.height);

  let viewW = boxW;
  let viewH = boxW / cropAspect;
  if (viewH > boxH) {
    viewH = boxH;
    viewW = boxH * cropAspect;
  }

  return {
    viewW,
    viewH,
    display: imageDisplayFromCrop({ width: viewW, height: viewH }, crop, rotW, rotH),
  };
}
