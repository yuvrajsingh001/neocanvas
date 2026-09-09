import { Image, Platform } from 'react-native';
import type { FrameOrientation } from './framePresets';
import type { ImageEditState } from './types';
import { DEFAULT_EDIT_STATE } from './types';
import { getDefaultFramePreset } from './frameSettings';

export type EditInitHints = {
  catalogOrientation?: string | null;
  catalogWidth?: number | null;
  catalogHeight?: number | null;
};

export function orientationFromDimensions(w: number, h: number): FrameOrientation {
  return w >= h ? 'landscape' : 'portrait';
}

export function orientationFromCatalogMeta(
  orientation?: string | null,
  width?: number | null,
  height?: number | null,
): FrameOrientation {
  if (orientation === 'portrait' || orientation === 'landscape') return orientation;
  if (width && height) return orientationFromDimensions(width, height);
  return 'landscape';
}

/** Strip cache-bust query from file URIs; leave data:/blob: intact. */
function probeableUri(uri: string): string {
  if (!uri) return uri;
  if (uri.startsWith('data:') || uri.startsWith('blob:')) return uri;
  const q = uri.indexOf('?');
  return q >= 0 ? uri.slice(0, q) : uri;
}

export async function probeImageDimensions(uri: string): Promise<{ w: number; h: number } | null> {
  if (!uri || uri.includes('undefined') || uri.includes('null')) return null;
  const src = probeableUri(uri);
  try {
    if (Platform.OS === 'web') {
      return await new Promise((resolve) => {
        const img = document.createElement('img');
        // crossOrigin breaks some local / same-origin file URLs; only set for remote http(s)
        if (src.startsWith('http://') || src.startsWith('https://')) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          resolve(w > 0 && h > 0 ? { w, h } : null);
        };
        img.onerror = () => resolve(null);
        img.src = src;
      });
    }
    return await new Promise((resolve) => {
      Image.getSize(
        src,
        (w, h) => resolve(w > 0 && h > 0 ? { w, h } : null),
        () => resolve(null),
      );
    });
  } catch {
    return null;
  }
}

export async function buildInitialEditState(
  saved: Partial<ImageEditState> | null | undefined,
  imageUrl: string | undefined,
  hints?: EditInitHints,
): Promise<ImageEditState> {
  const defaultPreset = await getDefaultFramePreset();

  if (saved && Object.keys(saved).length) {
    return {
      ...DEFAULT_EDIT_STATE,
      framePreset: defaultPreset,
      ...saved,
      frameOrientation: saved.frameOrientation ?? 'landscape',
      frameMatColor: saved.frameMatColor ?? DEFAULT_EDIT_STATE.frameMatColor,
    };
  }

  let frameOrientation: FrameOrientation = 'landscape';
  if (hints?.catalogOrientation || hints?.catalogWidth) {
    frameOrientation = orientationFromCatalogMeta(
      hints.catalogOrientation,
      hints.catalogWidth,
      hints.catalogHeight,
    );
  } else if (imageUrl) {
    const dims = await probeImageDimensions(imageUrl);
    if (dims) frameOrientation = orientationFromDimensions(dims.w, dims.h);
  }

  return {
    ...DEFAULT_EDIT_STATE,
    framePreset: defaultPreset,
    frameOrientation,
  };
}
