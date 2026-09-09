import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupabaseConfigured, supabase } from './supabase';

/** Options sent with generate (and stored on user messages for Retry). */
export type ChatGenOptions = {
  mode?: 'auto' | 'pro';
  outputType?: 'Image' | 'Video';
  orientation?: 'Landscape' | 'Portrait' | 'Square';
  /** fal parseGenOptions `style` */
  style?: string;
  /** Video duration seconds as string: '5' | '10' */
  duration?: '5' | '10';
  /** Legacy local label; prefer `style` for API */
  artStyle?: string;
};

export type ChatMessage = {
  id: string;
  sender: 'user' | 'assistant';
  text?: string;
  status?: 'generating' | 'done' | 'failed';
  statusText?: string;
  /** Azure AI job id — kept while generating so poll can resume after unmount. */
  jobId?: string;
  /** Snapshot of generate options used for this user prompt (Retry). */
  genOptions?: ChatGenOptions;
  /** Reference photo shown on the user bubble (local URI or remote URL). */
  refImageUri?: string;
  /** Credits expected/charged for this generate (sticky on generating bubble). */
  creditsCharged?: number;
  media?: {
    id: string;
    url: string;
    mime: string;
    prompt?: string;
    kind?: string;
    aspectRatio?: string;
    /** fal CDN / absolute URL for local frame download-url */
    resultUrl?: string;
  };
  error?: string;
  createdAt: number;
};

export type ChatSession = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  options?: ChatGenOptions;
};

const CHAT_SESSIONS_KEY = '@neocanvas_chat_sessions_v2';

async function currentUserId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

function hasUserMessage(session: ChatSession) {
  return Boolean(session.messages?.some((m) => m.sender === 'user'));
}

async function readLocal(): Promise<ChatSession[]> {
  try {
    const raw = await AsyncStorage.getItem(CHAT_SESSIONS_KEY);
    if (!raw) return [];
    const sessions = JSON.parse(raw) as ChatSession[];
    return sessions
      .filter((s) => hasUserMessage(s))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

async function writeLocal(sessions: ChatSession[]) {
  await AsyncStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(sessions));
}

function rowToSession(row: {
  id: string;
  title: string;
  messages: ChatMessage[] | null;
  options?: ChatSession['options'] | null;
  created_at: string;
  updated_at: string;
}): ChatSession {
  return {
    id: row.id,
    title: row.title || 'New Session',
    messages: Array.isArray(row.messages) ? row.messages : [],
    options: row.options || undefined,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

export async function getChatSessions(): Promise<ChatSession[]> {
  const userId = await currentUserId();
  if (userId) {
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('id, title, messages, options, created_at, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (!error && data) {
      const cloud = data.map(rowToSession).filter(hasUserMessage);
      if (cloud.length === 0) {
        // One-time migrate device-local chats onto the account
        const local = await readLocal();
        for (const s of local) {
          await saveChatSession(s);
        }
        if (local.length) {
          const again = await supabase
            .from('chat_sessions')
            .select('id, title, messages, options, created_at, updated_at')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false });
          if (!again.error && again.data) {
            const migrated = again.data.map(rowToSession).filter(hasUserMessage);
            await writeLocal(migrated);
            return migrated;
          }
        }
      }
      // Preserve in-flight generating+jobId bubbles that may only exist locally
      const local = await readLocal();
      const merged = cloud.map((c) => {
        const loc = local.find((l) => l.id === c.id);
        if (!loc) return c;
        const pending = (loc.messages || []).filter(
          (m) => m.status === 'generating' && m.jobId,
        );
        if (!pending.length) return c;
        const ids = new Set(c.messages.map((m) => m.id));
        const extras = pending.filter((m) => !ids.has(m.id));
        // Replace same-id stubs / merge jobId onto cloud copies
        const messages = c.messages.map((m) => {
          const p = pending.find((x) => x.id === m.id);
          return p ? { ...m, ...p } : m;
        });
        return {
          ...c,
          messages: extras.length ? [...messages, ...extras] : messages,
          updatedAt: Math.max(c.updatedAt, loc.updatedAt),
        };
      });
      await writeLocal(merged);
      return merged;
    }
  }
  return readLocal();
}

export async function getChatSession(sessionId: string): Promise<ChatSession | null> {
  const sessions = await getChatSessions();
  return sessions.find((s) => s.id === sessionId) || null;
}

/**
 * Patch a session from the device-local cache only (avoids cloud round-trip that
 * can drop in-flight generating bubbles before jobId is attached).
 */
export async function patchLocalChatSession(
  sessionId: string,
  updater: (session: ChatSession) => ChatSession,
): Promise<ChatSession | null> {
  const local = await readLocal();
  const idx = local.findIndex((s) => s.id === sessionId);
  if (idx < 0) return null;
  const next = updater(local[idx]);
  await saveChatSession(next);
  return next;
}

export async function saveChatSession(session: ChatSession): Promise<void> {
  if (!hasUserMessage(session)) return;

  const updated: ChatSession = { ...session, updatedAt: Date.now() };

  // Local cache always
  const local = await readLocal();
  const index = local.findIndex((s) => s.id === updated.id);
  if (index >= 0) local[index] = updated;
  else local.unshift(updated);
  await writeLocal(local);

  const userId = await currentUserId();
  if (!userId) return;

  // Drop ephemeral generating bubbles unless they have a jobId (needed to resume)
  const messages = updated.messages.filter(
    (m) => m.status !== 'generating' || Boolean(m.jobId),
  );

  const { error } = await supabase.from('chat_sessions').upsert(
    {
      id: updated.id,
      user_id: userId,
      title: updated.title,
      messages,
      options: updated.options || null,
      created_at: new Date(updated.createdAt).toISOString(),
      updated_at: new Date(updated.updatedAt).toISOString(),
    },
    { onConflict: 'id' },
  );
  if (error) {
    console.warn('[chatStore] cloud save failed', error.message);
  }
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  const local = await readLocal();
  await writeLocal(local.filter((s) => s.id !== sessionId));

  const userId = await currentUserId();
  if (!userId) return;
  const { error } = await supabase
    .from('chat_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', userId);
  if (error) console.warn('[chatStore] cloud delete failed', error.message);
}

export function createNewSession(initialTitle = 'New Session'): ChatSession {
  return {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: initialTitle,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [
      {
        id: `msg_welcome_${Date.now()}`,
        sender: 'assistant',
        text: 'Welcome to Neo Studio. Describe any scene, historic era, or abstract composition to curate for your wall.',
        createdAt: Date.now(),
      },
    ],
    options: {
      mode: 'auto',
      outputType: 'Image',
      orientation: 'Landscape',
      style: 'cinematic',
      duration: '5',
    },
  };
}
