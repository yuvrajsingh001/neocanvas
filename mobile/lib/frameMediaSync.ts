import type { StoredLocalFrame } from './localFrames';
import { localSync, localUploadUri } from './localFrameClient';

/**
 * After a local send, confirm the frame's MediaStore actually has the id.
 * Frame is source of truth (GET /sync); phone must not trust fire-and-forget download-url.
 */
export async function waitForFrameMedia(
  frame: StoredLocalFrame,
  mediaId: string,
  opts: { attempts?: number; delayMs?: number } = {},
): Promise<boolean> {
  const attempts = opts.attempts ?? 8;
  const delayMs = opts.delayMs ?? 400;
  for (let i = 0; i < attempts; i++) {
    try {
      const data = await localSync(frame);
      if ((data.media || []).some((m) => m.id === mediaId)) return true;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

/** Upload bytes already on the phone, then confirm they landed on the frame. */
export async function uploadAndConfirm(
  frame: StoredLocalFrame,
  localUri: string,
  filename: string,
  opts: { id?: string; mime?: string; caption?: string; from?: string },
): Promise<void> {
  const res = await localUploadUri(frame, localUri, filename, opts);
  const id = res.id || opts.id;
  if (!id) return;
  const ok = await waitForFrameMedia(frame, id);
  if (!ok) {
    throw new Error(
      'Frame did not store the file. Stay on the same Wi‑Fi and try Send again.',
    );
  }
}
