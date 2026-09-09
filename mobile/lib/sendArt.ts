import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { api, API_BASE } from './api';
import { pickArtFrameDownloadUrl } from './artCatalog';
import type { Artwork } from './artic';
import { uploadAndConfirm } from './frameMediaSync';
import { getEdit } from './imageEdit/editStore';
import { appendLocalImage } from './mediaUpload';

export type FrameRef = {
  deviceId: string;
  name?: string;
  localBaseUrl?: string;
  localToken?: string;
  panelSize?: 'full' | 'hd';
};

function isLocalFrame(frame: FrameRef): boolean {
  return !!(frame.localBaseUrl && frame.localToken);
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

async function downloadArtToCache(url: string, artId: string): Promise<string> {
  const base = FileSystem.cacheDirectory;
  if (!base) throw new Error('No cache directory available');
  const dest = `${base}nc-art-${artId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}.jpg`;
  const absolute = /^https?:\/\//i.test(url)
    ? url
    : `${API_BASE}${url.startsWith('/') ? url : `/${url}`}`;
  const result = await FileSystem.downloadAsync(absolute, dest);
  if (result.status !== 200) {
    throw new Error(`Could not download artwork (HTTP ${result.status})`);
  }
  return result.uri;
}

async function uploadEditedToFrame(
  localUri: string,
  frame: FrameRef,
  filename: string,
  opts?: { artworkId?: string; replaceMediaId?: string },
) {
  if (isLocalFrame(frame)) {
    await uploadAndConfirm(asStored(frame), localUri, filename, {
      id: opts?.artworkId || opts?.replaceMediaId,
      caption: opts?.artworkId,
      from: 'companion',
    });
    return true;
  }

  const form = new FormData();
  await appendLocalImage(form, 'file', localUri, filename);
  form.append('frameDeviceId', frame.deviceId);
  if (opts?.artworkId) form.append('artworkId', opts.artworkId);
  if (opts?.replaceMediaId) form.append('replaceMediaId', opts.replaceMediaId);
  const data = await api<{ duplicate?: boolean; replaced?: boolean }>('/api/media/upload', {
    method: 'POST',
    formData: form,
  });
  return !data.duplicate;
}

/**
 * Local frames: phone downloads art (phone TLS) → raw /upload → confirm GET /sync.
 * Frame HTTPS download-url fails on many OEM frames (missing CA trust).
 * Cloud frames: Express /api/media/from-catalog.
 */
export async function sendArtworksToFrames(
  items: Artwork[],
  frames: FrameRef[],
): Promise<{ count: number }> {
  if (!items.length) throw new Error('No artworks selected');
  if (!frames.length) throw new Error('No frames selected');

  const catalogIds: string[] = [];
  let editedCount = 0;
  let localCount = 0;

  for (const art of items) {
    const edit = await getEdit('art', art.id);
    if (edit?.localUri) {
      for (const frame of frames) {
        const sent = await uploadEditedToFrame(edit.localUri, frame, `edited-${art.id}.jpg`, {
          artworkId: art.id,
        });
        if (sent) editedCount += 1;
      }
      continue;
    }

    const localFrames = frames.filter(isLocalFrame);
    const cloudFrames = frames.filter((f) => !isLocalFrame(f));

    for (const frame of localFrames) {
      if (Platform.OS === 'web') {
        throw new Error('Send catalog art from the native companion on the same Wi‑Fi as the frame.');
      }
      const panel = frame.panelSize || 'full';
      const url =
        pickArtFrameDownloadUrl(art, panel) || art.imageUrlLarge || art.imageUrl;
      if (!url) {
        if (!cloudFrames.length) {
          throw new Error(`No downloadable image for ${art.title || art.id}`);
        }
        continue;
      }
      const cached = await downloadArtToCache(url, art.id);
      await uploadAndConfirm(asStored(frame), cached, `${art.id}.jpg`, {
        id: art.id,
        mime: 'image/jpeg',
        caption: art.title || art.id,
        from: 'catalog',
      });
      localCount += 1;
    }

    if (cloudFrames.length) {
      catalogIds.push(art.id);
    }
  }

  let catalogCount = 0;
  if (catalogIds.length) {
    const cloudFrames = frames.filter((f) => !isLocalFrame(f));
    const data = await api<{ ok: boolean; count: number; skipped?: number }>('/api/media/from-catalog', {
      method: 'POST',
      json: {
        artworkIds: [...new Set(catalogIds)],
        frameDeviceIds: cloudFrames.map((f) => f.deviceId),
      },
    });
    catalogCount = data.count || 0;
    if (!catalogCount && !editedCount && !localCount && (data.skipped || 0) > 0) {
      throw new Error('Already on the selected frame(s)');
    }
  }

  const count = catalogCount + editedCount + localCount;
  if (!count) throw new Error('Already on the selected frame(s)');

  return { count };
}

export function artDownloadUrlForFrame(
  art: Artwork,
  panel: 'full' | 'hd' = 'full',
): { url: string; mime: string; id: string; caption: string; from: string } | null {
  const url = pickArtFrameDownloadUrl(art, panel);
  if (!url) return null;
  return {
    url,
    mime: 'image/jpeg',
    id: art.id,
    caption: art.title || art.id,
    from: 'catalog',
  };
}
