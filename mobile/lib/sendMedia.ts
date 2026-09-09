import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { api, API_BASE, getToken } from './api';
import { uploadAndConfirm } from './frameMediaSync';
import { getEdit } from './imageEdit/editStore';
import { appendLocalImage } from './mediaUpload';
import type { FrameRef } from './sendArt';
import type { ImageEditState } from './imageEdit/types';

export type SendMediaOpts = {
  /** Absolute CDN / fal / Express URL — phone downloads, then raw-uploads to frame */
  resultUrl?: string | null;
  mime?: string;
  caption?: string;
  from?: string;
  /** Direct file URI when already on device */
  localUri?: string | null;
};

function isLocalFrame(frame: FrameRef): boolean {
  return !!(frame.localBaseUrl && frame.localToken);
}

function isAbsoluteHttpUrl(url: string | null | undefined): url is string {
  return !!url && /^https?:\/\//i.test(url);
}

/** Turn library/API relative paths into absolute download URLs. */
export function resolveMediaDownloadUrl(urlOrPath: string | null | undefined): string | null {
  if (!urlOrPath) return null;
  if (isAbsoluteHttpUrl(urlOrPath)) return urlOrPath;
  if (urlOrPath.startsWith('/')) return `${API_BASE}${urlOrPath}`;
  if (urlOrPath.startsWith('files/')) return `${API_BASE}/${urlOrPath}`;
  return null;
}

/** Prefer thumbnail when present, else primary URL — for Library/History grids. */
export function resolveLibraryDisplayUrl(item: {
  url?: string | null;
  thumbnailUrl?: string | null;
}): string | null {
  const thumb = resolveMediaDownloadUrl(item.thumbnailUrl);
  const primary = resolveMediaDownloadUrl(item.url);
  // Prefer absolute public CDN /files URLs; avoid auth-gated /api/media/.../file for Image.
  const pick = (...cands: (string | null)[]) => {
    for (const c of cands) {
      if (!c) continue;
      if (/^https?:\/\//i.test(c) && !c.includes('/api/media/')) return c;
    }
    for (const c of cands) {
      if (c && c.includes('/files/')) return c;
    }
    return cands.find(Boolean) || null;
  };
  return pick(thumb, primary);
}

/** True when RN Image/Video needs an Authorization header (Express /api/media stream). */
export function mediaUrlNeedsAuth(url: string | null | undefined): boolean {
  if (!url) return false;
  return isApiHostedUrl(url) || url.includes('/api/media/');
}

/** Authenticated Express stream — reliable for companion → local frame uploads. */
export function mediaFileApiUrl(mediaId: string): string {
  return `${API_BASE}/api/media/${encodeURIComponent(mediaId)}/file`;
}

function isApiHostedUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const base = new URL(API_BASE);
    return u.host === base.host;
  } catch {
    return false;
  }
}

function asStored(frame: FrameRef) {
  return {
    deviceId: frame.deviceId,
    name: frame.name || 'Frame',
    baseUrl: frame.localBaseUrl!,
    token: frame.localToken!,
    pairedAt: 0,
  };
}

async function downloadToCache(
  url: string,
  mediaId: string,
  mime: string,
  withAuth = false,
): Promise<string> {
  const base = FileSystem.cacheDirectory;
  if (!base) throw new Error('No cache directory available');
  const ext = mime.includes('video') ? 'mp4' : mime.includes('png') ? 'png' : 'jpg';
  const dest = `${base}nc-send-${mediaId}-${Date.now()}.${ext}`;
  const headers: Record<string, string> = {};
  if (withAuth || isApiHostedUrl(url) || url.includes('/api/media/')) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const result = await FileSystem.downloadAsync(url, dest, {
    headers: Object.keys(headers).length ? headers : undefined,
  });
  if (result.status !== 200) {
    throw new Error(`Could not download media (HTTP ${result.status})`);
  }
  return result.uri;
}

async function downloadFirstOk(
  candidates: string[],
  mediaId: string,
  mime: string,
): Promise<string> {
  const unique = [...new Set(candidates.filter(Boolean))];
  if (!unique.length) {
    throw new Error('Media file URL not found. Open the item and try Send again.');
  }
  let lastErr: Error | null = null;
  for (const url of unique) {
    try {
      return await downloadToCache(
        url,
        mediaId,
        mime,
        isApiHostedUrl(url) || url.includes('/api/media/'),
      );
    } catch (e: any) {
      lastErr = e instanceof Error ? e : new Error(String(e?.message || e));
    }
  }
  throw lastErr || new Error('Could not download media');
}

async function resolveLibraryUrl(mediaId: string): Promise<{ url: string; mime?: string } | null> {
  try {
    const lib = await api<{ media: { id: string; url: string; mime?: string }[] }>('/api/media/library');
    const row = lib.media?.find((m) => m.id === mediaId);
    const fromLib = resolveMediaDownloadUrl(row?.url);
    if (!fromLib) return null;
    return { url: fromLib, mime: row?.mime };
  } catch {
    return null;
  }
}

/**
 * Attach media to a frame.
 * Local: phone downloads (modern TLS) → raw POST /upload → confirm via GET /sync.
 * Frame download-url is unreliable on OEM frames with broken HTTPS trust stores.
 * Remote: Express send/upload APIs.
 */
export async function sendMediaToFrame(
  mediaId: string,
  frame: FrameRef,
  opts: SendMediaOpts = {},
): Promise<void> {
  const edit = await getEdit('media', mediaId);
  const localUri =
    opts.localUri || (edit?.localUri && edit.mediaKind !== 'video' ? edit.localUri : null);
  const resultUrl = opts.resultUrl || null;
  const mime = opts.mime || (edit?.mediaKind === 'video' ? 'video/mp4' : 'image/jpeg');

  if (isLocalFrame(frame)) {
    if (Platform.OS === 'web') {
      throw new Error('Send this media from the native companion app on the same Wi‑Fi as the frame.');
    }

    if (localUri && edit?.mediaKind !== 'video') {
      await uploadAndConfirm(asStored(frame), localUri, `edited-${mediaId}.jpg`, {
        id: mediaId,
        caption: opts.caption,
        from: opts.from || 'companion',
      });
      return;
    }

    const candidates: string[] = [];
    if (mediaId) candidates.push(mediaFileApiUrl(mediaId));
    const resolved = resolveMediaDownloadUrl(resultUrl);
    if (resolved) candidates.push(resolved);
    const fromLib = await resolveLibraryUrl(mediaId);
    if (fromLib?.url) candidates.push(fromLib.url);

    const cached = await downloadFirstOk(candidates, mediaId, fromLib?.mime || mime);
    const useMime = fromLib?.mime || mime;
    const ext = useMime.includes('video') ? 'mp4' : useMime.includes('png') ? 'png' : 'jpg';
    await uploadAndConfirm(asStored(frame), cached, `${mediaId}.${ext}`, {
      id: mediaId,
      mime: useMime,
      caption: opts.caption,
      from: opts.from || 'companion',
    });
    return;
  }

  if (edit?.localUri && edit.mediaKind !== 'video') {
    const form = new FormData();
    await appendLocalImage(form, 'file', edit.localUri, `edited-${mediaId}.jpg`);
    form.append('frameDeviceId', frame.deviceId);
    form.append('replaceMediaId', mediaId);
    await api('/api/media/upload', { method: 'POST', formData: form });
    return;
  }

  await api(`/api/media/${encodeURIComponent(mediaId)}/send`, {
    method: 'POST',
    json: {
      frameDeviceId: frame.deviceId,
      ...(edit?.mediaKind === 'video' ? { edit: edit.state } : {}),
    },
  });
}

export async function pushSavedEditToFrames(opts: {
  sourceType: 'art' | 'media';
  sourceId: string;
  localUri: string;
}): Promise<number> {
  const form = new FormData();
  await appendLocalImage(form, 'file', opts.localUri, `edited-${opts.sourceId}.jpg`);
  if (opts.sourceType === 'media') form.append('mediaId', opts.sourceId);
  else form.append('artworkId', opts.sourceId);
  const data = await api<{ updated?: number }>('/api/media/apply-edit', {
    method: 'POST',
    formData: form,
  });
  return data.updated || 0;
}

export async function pushVideoEditToFrames(mediaId: string, state: ImageEditState): Promise<void> {
  await api('/api/media/apply-edit-state', {
    method: 'POST',
    json: { mediaId, edit: state },
  });
}
