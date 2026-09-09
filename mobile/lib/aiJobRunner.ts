import { AI_API_BASE, getAccessToken } from './api';
import {
  getChatSessions,
  patchLocalChatSession,
  type ChatMessage,
  type ChatSession,
} from './chatStore';
import { upsertAiLibraryItem } from './libraryItems';
import { userFacingError } from './userFacingError';

export type AiJobContext = {
  sessionId: string;
  assistantMsgId: string;
  prompt: string;
  outputType: 'Image' | 'Video';
  orientation: 'Landscape' | 'Portrait';
  expectedCredits: number;
};

type Listener = (session: ChatSession) => void;

const inflight = new Map<string, Promise<void>>();
const listeners = new Set<Listener>();

export function subscribeAiJobSessions(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(session: ChatSession) {
  for (const l of listeners) {
    try {
      l(session);
    } catch {
      /* ignore */
    }
  }
}

async function patchAssistant(
  sessionId: string,
  assistantMsgId: string,
  patch: Partial<ChatMessage>,
): Promise<ChatSession | null> {
  const next = await patchLocalChatSession(sessionId, (session) => {
    const messages = session.messages.map((m) =>
      m.id === assistantMsgId ? { ...m, ...patch } : m,
    );
    return { ...session, messages, updatedAt: Date.now() };
  });
  if (next) notify(next);
  return next;
}

function extractResultUrl(final: any): string | undefined {
  const candidates = [
    final?.resultUrl,
    final?.job?.resultUrl,
    final?.job?.outputUrl,
    final?.outputUrl,
  ];
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim();
  }
  return undefined;
}

async function pollJobUntilDone(jobId: string, token: string): Promise<any> {
  let final: any = { status: 'queued', jobId };
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const poll = await fetch(`${AI_API_BASE}/api/ai/jobs/${encodeURIComponent(jobId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Supabase-Auth': `Bearer ${token}`,
      },
    });
    const pollJson = await poll.json().catch(() => ({}));
    if (!poll.ok) throw new Error(pollJson.error || 'Job status failed');
    if (pollJson.status === 'completed' || pollJson.status === 'failed') {
      return pollJson;
    }
    final = pollJson;
  }
  if (final.status === 'queued' || final.status === 'running') {
    throw new Error('Generation is taking too long. Try again shortly.');
  }
  return final;
}

async function finalizeSuccess(ctx: AiJobContext, final: any, resultUrl: string) {
  const absoluteCdn = /^https?:\/\//i.test(resultUrl) ? resultUrl : undefined;
  const mime =
    final.mediaType === 'video' || ctx.outputType === 'Video' ? 'video/mp4' : 'image/png';
  const jobId = final.jobId || final.job?.id || null;
  const mediaId = final.job?.mediaId || final.mediaId || jobId || `ai_${Date.now()}`;

  await patchAssistant(ctx.sessionId, ctx.assistantMsgId, {
    status: 'done',
    statusText: undefined,
    error: undefined,
    jobId: jobId || undefined,
    creditsCharged:
      typeof final.creditsCharged === 'number' ? final.creditsCharged : ctx.expectedCredits,
    media: {
      id: String(mediaId),
      url: absoluteCdn || resultUrl,
      mime,
      prompt: ctx.prompt,
      kind: 'ai',
      aspectRatio: ctx.orientation,
      resultUrl: absoluteCdn || resultUrl,
    },
  });

  try {
    await upsertAiLibraryItem({
      jobId,
      url: absoluteCdn || resultUrl,
      mime: mime.includes('video') ? 'video/mp4' : 'image/jpeg',
      prompt: ctx.prompt,
      thumbnailUrl: final.thumbnailUrl || final.job?.thumbnailUrl || null,
      title: ctx.prompt.slice(0, 80),
    });
  } catch (libErr) {
    console.warn('[aiJobRunner] library upsert failed', libErr);
  }
}

async function finalizeFailure(ctx: AiJobContext, err: unknown) {
  const raw =
    typeof (err as any)?.message === 'string'
      ? (err as any).message
      : typeof err === 'string'
        ? err
        : 'Could not complete synthesis. Please try again.';
  await patchAssistant(ctx.sessionId, ctx.assistantMsgId, {
    status: 'failed',
    statusText: undefined,
    error: userFacingError(raw, 'Could not complete synthesis. Please try again.'),
  });
}

/**
 * Continue polling / finalizing a queued job even if Create unmounts.
 * Idempotent per jobId.
 */
export function ensureAiJobPolling(jobId: string, ctx: AiJobContext): Promise<void> {
  const existing = inflight.get(jobId);
  if (existing) return existing;

  const run = (async () => {
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Please sign in again.');

      await patchAssistant(ctx.sessionId, ctx.assistantMsgId, {
        status: 'generating',
        jobId,
        statusText: `Synthesizing ${ctx.outputType.toLowerCase()} (${ctx.orientation})...`,
        creditsCharged: ctx.expectedCredits,
      });

      const final = await pollJobUntilDone(jobId, token);
      if (final.status === 'failed') {
        throw new Error(final.error || 'Generation failed');
      }
      const resultUrl = extractResultUrl(final);
      if (!resultUrl) throw new Error(final.error || 'AI generation encountered an issue.');
      await finalizeSuccess(ctx, final, resultUrl);
    } catch (e) {
      await finalizeFailure(ctx, e);
    } finally {
      inflight.delete(jobId);
    }
  })();

  inflight.set(jobId, run);
  return run;
}

/**
 * Persist immediate (non-queued) generate result — always writes chat + library.
 */
export async function completeAiJobSync(ctx: AiJobContext, final: any): Promise<void> {
  try {
    const resultUrl = extractResultUrl(final);
    if (!resultUrl) throw new Error(final?.error || 'AI generation encountered an issue.');
    await finalizeSuccess(ctx, final, resultUrl);
  } catch (e) {
    await finalizeFailure(ctx, e);
  }
}

export async function failAiJob(ctx: AiJobContext, err: unknown): Promise<void> {
  await finalizeFailure(ctx, err);
}

/** Scan sessions for generating messages with jobIds and resume polling. */
export async function resumePendingAiJobs(): Promise<void> {
  const sessions = await getChatSessions();
  for (const s of sessions) {
    for (const m of s.messages || []) {
      if (m.sender !== 'assistant' || m.status !== 'generating' || !m.jobId) continue;
      if (inflight.has(m.jobId)) continue;
      const priorUser = [...(s.messages || [])]
        .reverse()
        .find((x) => x.sender === 'user' && x.createdAt <= m.createdAt);
      const outputType =
        priorUser?.genOptions?.outputType === 'Video' ? 'Video' : 'Image';
      const orientation =
        priorUser?.genOptions?.orientation === 'Portrait' ? 'Portrait' : 'Landscape';
      void ensureAiJobPolling(m.jobId, {
        sessionId: s.id,
        assistantMsgId: m.id,
        prompt: priorUser?.text || m.media?.prompt || s.title || '',
        outputType,
        orientation,
        expectedCredits: m.creditsCharged || (outputType === 'Video' ? 15 : 2),
      });
    }
  }
}

export function findChatIdForLibraryItem(opts: {
  sessions: ChatSession[];
  mediaId?: string | null;
  sourceJobId?: string | null;
  url?: string | null;
}): string | null {
  return findAiItemChatContext(opts)?.chatId ?? null;
}

/** Locate the source Create chat + prompt/ref/credits for a library AI item. */
export function findAiItemChatContext(opts: {
  sessions: ChatSession[];
  mediaId?: string | null;
  sourceJobId?: string | null;
  url?: string | null;
}): {
  chatId: string;
  prompt?: string;
  refImageUri?: string;
  creditsCharged?: number;
  style?: string;
  outputType?: string;
} | null {
  const mediaId = opts.mediaId || null;
  const jobId = opts.sourceJobId || null;
  const url = opts.url || null;
  for (const s of opts.sessions) {
    const messages = s.messages || [];
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (m.sender !== 'assistant' || !m.media) continue;
      const hit =
        (jobId && (m.jobId === jobId || m.media.id === jobId)) ||
        (mediaId && m.media.id === mediaId) ||
        (url && (m.media.url === url || m.media.resultUrl === url));
      if (!hit) continue;
      const priorUser = [...messages.slice(0, i)]
        .reverse()
        .find((x) => x.sender === 'user');
      return {
        chatId: s.id,
        prompt: priorUser?.text || m.media.prompt || s.title || undefined,
        refImageUri: priorUser?.refImageUri,
        creditsCharged: m.creditsCharged ?? priorUser?.creditsCharged,
        style: priorUser?.genOptions?.style || priorUser?.genOptions?.artStyle,
        outputType: priorUser?.genOptions?.outputType,
      };
    }
  }
  return null;
}
