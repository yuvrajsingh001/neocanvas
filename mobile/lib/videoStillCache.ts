import { Platform } from 'react-native';

export type VideoStill = {
  stillUri: string | null;
  width: number;
  height: number;
};

const cache = new Map<string, VideoStill>();
const inflight = new Map<string, Promise<VideoStill>>();

const MAX_STILL_EDGE = 720;

export function peekVideoStill(uri: string): VideoStill | null {
  return cache.get(uri) ?? null;
}

export function rememberVideoSize(uri: string, width: number, height: number) {
  const prev = cache.get(uri);
  if (prev && prev.width === width && prev.height === height) return;
  cache.set(uri, { stillUri: prev?.stillUri ?? null, width, height });
}

export function ensureVideoStill(uri: string): Promise<VideoStill> {
  const hit = cache.get(uri);
  if (hit?.stillUri || (hit && Platform.OS !== 'web')) return Promise.resolve(hit);
  if (Platform.OS !== 'web') {
    const fallback = hit ?? { stillUri: null, width: 1920, height: 1080 };
    cache.set(uri, fallback);
    return Promise.resolve(fallback);
  }
  const pending = inflight.get(uri);
  if (pending) return pending;
  const task = captureWeb(uri)
    .then((still) => {
      cache.set(uri, still);
      inflight.delete(uri);
      return still;
    })
    .catch(() => {
      inflight.delete(uri);
      const fallback = { stillUri: null, width: 1920, height: 1080 };
      cache.set(uri, fallback);
      return fallback;
    });
  inflight.set(uri, task);
  return task;
}

function captureWeb(uri: string): Promise<VideoStill> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      resolve({ stillUri: null, width: 1920, height: 1080 });
      return;
    }
    const v = document.createElement('video');
    v.preload = 'auto';
    v.muted = true;
    v.playsInline = true;
    v.crossOrigin = 'anonymous';
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const width = v.videoWidth || 1920;
      const height = v.videoHeight || 1080;
      const scale = Math.min(1, MAX_STILL_EDGE / Math.max(width, height));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      try {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')?.drawImage(v, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            v.removeAttribute('src');
            v.load();
            if (!blob) {
              resolve({ stillUri: null, width, height });
              return;
            }
            resolve({ stillUri: URL.createObjectURL(blob), width, height });
          },
          'image/jpeg',
          0.72,
        );
      } catch {
        v.removeAttribute('src');
        v.load();
        resolve({ stillUri: null, width, height });
      }
    };
    v.onloadeddata = () => {
      v.currentTime = Math.min(0.08, (v.duration || 1) * 0.02);
    };
    v.onseeked = finish;
    v.onerror = () => reject(new Error('video still failed'));
    v.src = uri;
  });
}
