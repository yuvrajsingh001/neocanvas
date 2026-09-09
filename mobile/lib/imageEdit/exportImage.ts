import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { computeCropRect } from './cropMath';
import { buildCssFilter } from './filters';
import {
  FRAME_MAT_COLORS,
  frameMatInsetsPx,
  getExportSize,
  isFramedPreset,
} from './framePresets';
import type { EditSourceType, ImageEditState } from './types';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not encode edited image'));
    reader.readAsDataURL(blob);
  });
}

async function loadImage(sourceUri: string): Promise<HTMLImageElement> {
  let src = sourceUri;
  let revoke: string | null = null;

  if (sourceUri.startsWith('http')) {
    const res = await fetch(sourceUri, { mode: 'cors' });
    if (!res.ok) throw new Error('Could not load image for export');
    const blob = await res.blob();
    revoke = URL.createObjectURL(blob);
    src = revoke;
  }

  try {
    return await new Promise((resolve, reject) => {
      const img = document.createElement('img');
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not load image'));
      img.src = src;
    });
  } finally {
    if (revoke) URL.revokeObjectURL(revoke);
  }
}

async function exportOnWeb(sourceUri: string, state: ImageEditState): Promise<string> {
  const img = await loadImage(sourceUri);
  const crop = computeCropRect(img.naturalWidth, img.naturalHeight, state);
  const exportSize = getExportSize(state.framePreset, state.frameOrientation ?? 'landscape');
  const filter = buildCssFilter(
    state.filter,
    state.brightness,
    state.contrast,
    state.saturation,
  );

  const innerW = exportSize?.width ?? crop.width;
  const innerH = exportSize?.height ?? crop.height;
  const framed = isFramedPreset(state.framePreset);
  const mat = framed
    ? frameMatInsetsPx(state.framePreset, state.frameOrientation ?? 'landscape', innerW, innerH)
    : { horizontal: 0, vertical: 0 };
  const outW = Math.round(innerW + mat.horizontal * 2);
  const outH = Math.round(innerH + mat.vertical * 2);

  const oriented = document.createElement('canvas');
  oriented.width = state.rotation === 90 || state.rotation === 270 ? img.naturalHeight : img.naturalWidth;
  oriented.height = state.rotation === 90 || state.rotation === 270 ? img.naturalWidth : img.naturalHeight;
  const octx = oriented.getContext('2d');
  if (!octx) throw new Error('Canvas unavailable');
  octx.save();
  octx.translate(oriented.width / 2, oriented.height / 2);
  if (state.rotation) octx.rotate((state.rotation * Math.PI) / 180);
  octx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
  octx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  octx.restore();

  const cropped = document.createElement('canvas');
  cropped.width = crop.width;
  cropped.height = crop.height;
  const cctx = cropped.getContext('2d');
  if (!cctx) throw new Error('Canvas unavailable');
  cctx.drawImage(
    oriented,
    crop.originX,
    crop.originY,
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height,
  );

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const outCtx = out.getContext('2d');
  if (!outCtx) throw new Error('Canvas unavailable');
  if (framed) {
    outCtx.fillStyle = FRAME_MAT_COLORS[state.frameMatColor ?? 'black'];
    outCtx.fillRect(0, 0, outW, outH);
  }
  if (filter) outCtx.filter = filter;
  outCtx.drawImage(
    cropped,
    0,
    0,
    crop.width,
    crop.height,
    Math.round(mat.horizontal),
    Math.round(mat.vertical),
    innerW,
    innerH,
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    out.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), 'image/jpeg', 0.92);
  });
  return blobToDataUrl(blob);
}

function editsDirectory(): Directory {
  const editsDir = new Directory(Paths.document, 'edits');
  if (!editsDir.exists) {
    editsDir.create({ intermediates: true, idempotent: true });
  }
  return editsDir;
}

/** Remove prior native edit files for this source so saves always replace the previous render. */
export function removePriorNativeEdits(sourceType: EditSourceType, sourceId: string) {
  const editsDir = editsDirectory();
  const prefix = `${sourceType}-${sourceId}`;
  try {
    for (const entry of editsDir.list()) {
      if (entry instanceof File && entry.name.startsWith(prefix)) {
        try {
          entry.delete();
        } catch {
          /* ignore */
        }
      }
    }
  } catch {
    /* directory empty / missing */
  }
}

async function exportOnNative(
  sourceUri: string,
  state: ImageEditState,
  sourceType: EditSourceType,
  sourceId: string,
): Promise<string> {
  const probe = await ImageManipulator.manipulateAsync(sourceUri, [], {
    format: ImageManipulator.SaveFormat.JPEG,
  });
  const crop = computeCropRect(probe.width, probe.height, state);
  const exportSize = getExportSize(state.framePreset, state.frameOrientation ?? 'landscape');

  const actions: ImageManipulator.Action[] = [];
  if (state.rotation) actions.push({ rotate: state.rotation });
  if (state.flipH) actions.push({ flip: ImageManipulator.FlipType.Horizontal });
  if (state.flipV) actions.push({ flip: ImageManipulator.FlipType.Vertical });
  actions.push({
    crop: {
      originX: crop.originX,
      originY: crop.originY,
      width: crop.width,
      height: crop.height,
    },
  });
  if (exportSize) {
    actions.push({ resize: { width: exportSize.width, height: exportSize.height } });
  }

  const result = await ImageManipulator.manipulateAsync(sourceUri, actions, {
    compress: 0.92,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  removePriorNativeEdits(sourceType, sourceId);
  const dest = new File(editsDirectory(), `${sourceType}-${sourceId}-${Date.now()}.jpg`);
  new File(result.uri).copy(dest);
  return dest.uri;
}

/** Render edit state to a persistent local JPEG URI (data URL on web, file on native). */
export async function exportEditedImage(
  sourceUri: string,
  state: ImageEditState,
  meta?: { sourceType: EditSourceType; sourceId: string },
): Promise<string> {
  if (Platform.OS === 'web') return exportOnWeb(sourceUri, state);
  if (!meta?.sourceType || !meta?.sourceId) {
    throw new Error('Missing edit id for native export');
  }
  return exportOnNative(sourceUri, state, meta.sourceType, meta.sourceId);
}
