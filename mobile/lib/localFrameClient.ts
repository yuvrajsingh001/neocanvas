import type { ImagePickerAsset } from 'expo-image-picker';
import { postFrameDownloadUrl, type DownloadUrlBody } from './frameDownload';
import type { StoredLocalFrame } from './localFrames';

export type FrameInfo = {
  name: string;
  location?: string;
  deviceId: string;
  needsPairing?: boolean;
  companionCount?: number;
  port?: number;
  localMode?: boolean;
};

export type PairResult = {
  token: string;
  frameName: string;
  deviceId: string;
  companionName?: string;
};

export type LocalSyncItem = {
  id: string;
  mime: string;
  createdAt: number;
  caption?: string;
  from?: string;
  /** Relative `/media/{id}` or absolute when present */
  url?: string;
  /** ai | phone | catalog — from upload meta */
  kind?: string;
};

export type DisplayMode = 'focus' | 'slideshow';

export type LocalSettings = {
  frameName?: string;
  frameLocation?: string;
  displayFilter?: string;
  showClock?: boolean;
  showCaption?: boolean;
  showWeather?: boolean;
  displayTextSize?: string;
  intervalSeconds?: number;
  imageScale?: string;
  autoplay?: boolean;
  displayMode?: DisplayMode;
  pinnedMediaId?: string | null;
  brightness?: number;
  sleepEnabled?: boolean;
  sleepStartHour?: number;
  wakeHour?: number;
  sleepIdleSeconds?: number;
  cloudSyncEnabled?: boolean;
  [key: string]: unknown;
};

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };
}

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    if (res.status === 429) {
      throw new Error('Too many attempts. Wait a minute and try again.');
    }
    if (res.status === 401) {
      throw new Error('Couldn’t reach your frame. Stay on the same Wi‑Fi and try again.');
    }
    const msg = data.message || data.error;
    if (typeof msg === 'string' && msg.length < 100 && !/^HTTP/i.test(msg) && !/https?:\/\//i.test(msg)) {
      throw new Error(msg);
    }
    throw new Error('Couldn’t reach your frame. Stay on the same Wi‑Fi and try again.');
  }
  return data as T;
}

function baseOf(frame: { baseUrl: string } | string): string {
  const b = typeof frame === 'string' ? frame : frame.baseUrl;
  return b.replace(/\/$/, '');
}

/**
 * Absolute URL for on-frame media (Image/Video). Uses query token because
 * React Native Image cannot send Authorization headers.
 */
export function localMediaFileUrl(
  frame: StoredLocalFrame,
  mediaId: string,
): string {
  const base = baseOf(frame);
  return `${base}/media/${encodeURIComponent(mediaId)}?token=${encodeURIComponent(frame.token)}`;
}

/** Resolve sync item url → absolute fetchable URI for the companion. */
export function resolveLocalSyncMediaUrl(
  frame: StoredLocalFrame,
  item: { id: string; url?: string },
): string {
  if (item.url && /^https?:\/\//i.test(item.url)) return item.url;
  if (item.url && item.url.startsWith('/')) {
    return `${baseOf(frame)}${item.url}?token=${encodeURIComponent(frame.token)}`;
  }
  return localMediaFileUrl(frame, item.id);
}

/** GET /info — public */
export async function getFrameInfo(baseUrl: string): Promise<FrameInfo> {
  const res = await fetch(`${baseOf(baseUrl)}/info`, {
    headers: { Accept: 'application/json' },
  });
  return parseJson<FrameInfo>(res);
}

/** POST /pair — public, rate-limited 3/min */
export async function pairWithPin(
  baseUrl: string,
  pin: string,
  deviceName?: string,
): Promise<PairResult> {
  const res = await fetch(`${baseOf(baseUrl)}/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      pin: pin.trim(),
      ...(deviceName ? { deviceName } : {}),
    }),
  });
  return parseJson<PairResult>(res);
}

/** GET /sync */
export async function localSync(frame: StoredLocalFrame): Promise<{ media: LocalSyncItem[]; frameName?: string }> {
  const res = await fetch(`${baseOf(frame)}/sync`, {
    headers: authHeaders(frame.token),
  });
  return parseJson(res);
}

/** DELETE /media/{id} */
export async function localDeleteMedia(frame: StoredLocalFrame, mediaId: string): Promise<void> {
  const res = await fetch(`${baseOf(frame)}/media/${encodeURIComponent(mediaId)}`, {
    method: 'DELETE',
    headers: authHeaders(frame.token),
  });
  await parseJson(res);
}

/** GET /settings */
export async function localGetSettings(frame: StoredLocalFrame): Promise<LocalSettings> {
  const res = await fetch(`${baseOf(frame)}/settings`, {
    headers: authHeaders(frame.token),
  });
  return parseJson(res);
}

/** PUT /settings */
export async function localPutSettings(
  frame: StoredLocalFrame,
  patch: LocalSettings,
): Promise<LocalSettings> {
  const res = await fetch(`${baseOf(frame)}/settings`, {
    method: 'PUT',
    headers: { ...authHeaders(frame.token), 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  return parseJson(res);
}

/** POST /download-url */
export async function localDownloadUrl(
  frame: StoredLocalFrame,
  body: DownloadUrlBody,
): Promise<{ status: string; id: string }> {
  return postFrameDownloadUrl(
    { baseUrl: frame.baseUrl, token: frame.token },
    body,
  ) as Promise<{ status: string; id: string }>;
}

export type LocalUploadOpts = {
  id?: string;
  caption?: string;
  from?: string;
  mime?: string;
};

/**
 * POST /upload as raw body (Content-Type + bytes).
 * Avoids React Native multipart, which Ktor rejects ("Unsupported FormDataPart").
 */
async function rawUpload(
  frame: StoredLocalFrame,
  body: Blob | ArrayBuffer,
  mime: string,
  opts: LocalUploadOpts = {},
): Promise<{ ok: boolean; id: string; mime: string }> {
  const headers: Record<string, string> = {
    ...authHeaders(frame.token),
    'Content-Type': mime || 'application/octet-stream',
  };
  if (opts.id) headers['X-Media-Id'] = opts.id;
  if (opts.caption) headers['X-Caption'] = opts.caption;
  if (opts.from) headers['X-From'] = opts.from;

  const res = await fetch(`${baseOf(frame)}/upload`, {
    method: 'POST',
    headers,
    body,
  });
  return parseJson(res);
}

async function uriToBlob(uri: string, mime: string): Promise<Blob> {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`Could not read local file (HTTP ${res.status})`);
  const blob = await res.blob();
  if (blob.type && blob.type !== 'application/octet-stream') return blob;
  return new Blob([blob], { type: mime });
}

/** POST /upload — image picker asset */
export async function localUploadAsset(
  frame: StoredLocalFrame,
  asset: ImagePickerAsset,
  opts: LocalUploadOpts = {},
): Promise<{ ok: boolean; id: string; mime: string }> {
  const isVideo = (asset.mimeType || '').startsWith('video') || asset.type === 'video';
  const mime = opts.mime || asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg');
  const blob = await uriToBlob(asset.uri, mime);
  return rawUpload(frame, blob, mime, opts);
}

/** POST /upload — local file URI (edited image, cached download, etc.) */
export async function localUploadUri(
  frame: StoredLocalFrame,
  uri: string,
  filename: string,
  opts: LocalUploadOpts = {},
): Promise<{ ok: boolean; id: string; mime: string }> {
  const isVideo = (opts.mime || '').startsWith('video/') || /\.mp4$/i.test(filename);
  const mime =
    opts.mime ||
    (isVideo ? 'video/mp4' : /\.png$/i.test(filename) ? 'image/png' : 'image/jpeg');
  const blob = await uriToBlob(uri, mime);
  return rawUpload(frame, blob, mime, {
    ...opts,
    id: opts.id || filename.replace(/\.[^.]+$/, ''),
  });
}

/**
 * Best-effort revoke on the frame (endpoint may not exist yet).
 * Always safe to call; ignores network / 404 failures.
 */
export async function tryRevokeCompanion(frame: StoredLocalFrame): Promise<boolean> {
  const attempts: Array<() => Promise<Response>> = [
    () =>
      fetch(`${baseOf(frame)}/companion`, {
        method: 'DELETE',
        headers: authHeaders(frame.token),
      }),
    () =>
      fetch(`${baseOf(frame)}/unpair`, {
        method: 'POST',
        headers: { ...authHeaders(frame.token), 'Content-Type': 'application/json' },
        body: '{}',
      }),
  ];
  for (const run of attempts) {
    try {
      const res = await run();
      if (res.ok) return true;
    } catch {
      /* try next */
    }
  }
  return false;
}
