/**
 * Frame local HTTP helpers for CDN / fal download-url enqueue.
 * Contract: POST /download-url `{ url, mime?, id?, caption?, from? }` → `{ status: "downloading", id }`
 */
export type FrameDownloadTarget = {
  /** e.g. http://192.168.1.50:7410 */
  baseUrl: string;
  /** Bearer token from POST /pair */
  token: string;
};

export type DownloadUrlBody = {
  url: string;
  mime?: string;
  id?: string;
  caption?: string;
  from?: string;
  /** @deprecated mapped to `id` when id omitted */
  filename?: string;
  /** @deprecated mapped to `id` / caption helpers */
  artworkId?: string;
};

/**
 * Ask the frame to pull a trusted CDN URL (R2 art host or fal.ai) into local storage.
 */
export async function postFrameDownloadUrl(
  frame: FrameDownloadTarget,
  body: DownloadUrlBody,
): Promise<{ status: string; id: string; ok?: boolean }> {
  const base = frame.baseUrl.replace(/\/$/, '');
  const id = body.id || body.artworkId || undefined;
  const payload: Record<string, string> = { url: body.url };
  if (body.mime) payload.mime = body.mime;
  if (id) payload.id = id;
  if (body.caption) payload.caption = body.caption;
  else if (body.artworkId) payload.caption = body.artworkId;
  if (body.from) payload.from = body.from;

  const res = await fetch(`${base}/download-url`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${frame.token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let data: { status?: string; id?: string; ok?: boolean; error?: string } = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${res.status}` };
  }
  if (!res.ok) {
    throw new Error(data.error || `download-url failed (${res.status})`);
  }
  return {
    status: data.status || 'downloading',
    id: data.id || id || '',
    ok: data.ok !== false,
  };
}
