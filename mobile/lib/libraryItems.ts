import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupabaseConfigured, supabase } from './supabase';

export type LibraryItem = {
  id: string;
  mime: string;
  url: string;
  kind: string;
  createdAt: number;
  prompt?: string | null;
  title?: string | null;
  thumbnailUrl?: string | null;
  sourceJobId?: string | null;
};

const HIDDEN_KEY = '@neocanvas_library_hidden_v1';
const ARCHIVED_KEY = '@neocanvas_library_archived_v1';

async function currentUserId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

async function readIdSet(key: string): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

async function writeIdSet(key: string, ids: Set<string>) {
  await AsyncStorage.setItem(key, JSON.stringify([...ids]));
}

async function addToIdSet(key: string, ids: string[]) {
  const set = await readIdSet(key);
  for (const id of ids) set.add(id);
  await writeIdSet(key, set);
  return set;
}

async function removeFromIdSet(key: string, ids: string[]) {
  const set = await readIdSet(key);
  for (const id of ids) set.delete(id);
  await writeIdSet(key, set);
  return set;
}

function mapRow(row: any): LibraryItem {
  return {
    id: row.id,
    mime: row.mime,
    url: row.url,
    kind: row.kind,
    createdAt: new Date(row.created_at).getTime(),
    prompt: row.prompt ?? null,
    title: row.title ?? null,
    thumbnailUrl: row.thumbnail_url ?? null,
    sourceJobId: row.source_job_id ?? null,
  };
}

function isUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

function applyLocalFilters(
  items: LibraryItem[],
  hidden: Set<string>,
  archivedLocal: Set<string>,
  opts?: { includeArchived?: boolean; archivedOnly?: boolean },
): LibraryItem[] {
  return items
    .filter((item) => !hidden.has(item.id) && !(item.sourceJobId && hidden.has(item.sourceJobId)))
    .filter((item) => {
      const isArchived =
        archivedLocal.has(item.id) || Boolean(item.sourceJobId && archivedLocal.has(item.sourceJobId));
      if (opts?.archivedOnly) return isArchived;
      if (opts?.includeArchived) return true;
      return !isArchived;
    });
}

async function listJobsAsLibrary(
  userId: string,
  hidden: Set<string>,
  archivedLocal: Set<string>,
): Promise<LibraryItem[]> {
  const { data: jobs, error: jobErr } = await supabase
    .from('ai_jobs')
    .select('id, prompt, result_url, thumbnail_url, media_type, created_at')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .not('result_url', 'is', null)
    .order('created_at', { ascending: false });
  if (jobErr) {
    console.warn('[libraryItems] ai_jobs fallback failed', jobErr.message);
    return [];
  }
  return (jobs || [])
    .map((j: any) => ({
      id: j.id,
      mime: j.media_type === 'video' ? 'video/mp4' : 'image/jpeg',
      url: j.result_url,
      kind: 'ai',
      createdAt: new Date(j.created_at).getTime(),
      prompt: j.prompt ?? null,
      title: j.prompt ? String(j.prompt).slice(0, 80) : null,
      thumbnailUrl: j.thumbnail_url ?? null,
      sourceJobId: j.id,
    }))
    .filter((item) => !hidden.has(item.id) && !archivedLocal.has(item.id));
}

function mergeUnique(primary: LibraryItem[], extras: LibraryItem[]): LibraryItem[] {
  const seen = new Set<string>();
  const out: LibraryItem[] = [];
  for (const item of [...primary, ...extras]) {
    const keys = [item.id, item.sourceJobId, item.url].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) continue;
    for (const k of keys) seen.add(k);
    out.push(item);
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * List non-deleted library items. Default hides archived (DB archived_at + local archive set).
 * On a successful library_items query, returns those rows (even if empty after filters) and
 * merges missing completed ai_jobs for AI — never replaces a successful empty cloud list
 * with jobs-only when other kinds were requested.
 */
export async function listLibraryItems(opts?: {
  kind?: string;
  includeArchived?: boolean;
  /** Only rows with archived_at set (or local archive id set). */
  archivedOnly?: boolean;
}): Promise<LibraryItem[]> {
  const userId = await currentUserId();
  if (!userId) {
    console.warn('[libraryItems] list skipped — not signed in');
    return [];
  }

  const hidden = await readIdSet(HIDDEN_KEY);
  const archivedLocal = await readIdSet(ARCHIVED_KEY);

  let q = supabase
    .from('library_items')
    .select('id, mime, url, kind, prompt, title, thumbnail_url, source_job_id, created_at, archived_at')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (opts?.archivedOnly) q = q.not('archived_at', 'is', null);
  else if (!opts?.includeArchived) q = q.is('archived_at', null);
  if (opts?.kind) q = q.eq('kind', opts.kind);

  const { data, error } = await q;

  const finishCloud = async (rows: any[], note: string) => {
    const mapped = applyLocalFilters(rows.map(mapRow), hidden, archivedLocal, opts);
    console.log('[libraryItems]', note, {
      userId: userId.slice(0, 8),
      raw: rows.length,
      afterFilter: mapped.length,
      kind: opts?.kind || 'all',
      archivedOnly: !!opts?.archivedOnly,
      hidden: hidden.size,
      archivedLocal: archivedLocal.size,
    });

    // Successful cloud read: optionally supplement AI from jobs (deduped), never replace.
    if (!opts?.archivedOnly && (!opts?.kind || opts.kind === 'ai')) {
      const jobs = await listJobsAsLibrary(userId, hidden, archivedLocal);
      const aiCloud = opts?.kind === 'ai' ? mapped : mapped.filter((m) => m.kind === 'ai');
      const mergedAi = mergeUnique(aiCloud, jobs);
      if (opts?.kind === 'ai') return mergedAi;
      const nonAi = mapped.filter((m) => m.kind !== 'ai');
      return mergeUnique([...mergedAi, ...nonAi], []);
    }
    return mapped;
  };

  if (!error && data) {
    return finishCloud(data, 'cloud ok');
  }

  // Column archived_at may be missing — retry without it; use local archive set
  if (error && /archived_at/i.test(error.message)) {
    console.warn('[libraryItems] archived_at missing — retry without column; run 003_library_archive.sql');
    const retry = await supabase
      .from('library_items')
      .select('id, mime, url, kind, prompt, title, thumbnail_url, source_job_id, created_at')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (!retry.error && retry.data) {
      let rows = retry.data;
      if (opts?.kind) rows = rows.filter((r: any) => r.kind === opts.kind);
      return finishCloud(rows, 'cloud retry ok');
    }
    console.warn('[libraryItems] retry failed', retry.error?.message);
  } else if (error) {
    console.warn('[libraryItems] list failed', error.message, { kind: opts?.kind });
  }

  if (opts?.archivedOnly) {
    return [];
  }

  // Query error only: fall back to ai_jobs for AI views
  if (!opts?.kind || opts.kind === 'ai') {
    const jobs = await listJobsAsLibrary(userId, hidden, archivedLocal);
    console.log('[libraryItems] jobs-only fallback', { count: jobs.length });
    return jobs;
  }
  return [];
}

/** Upsert AI art into library (idempotent on source_job_id when provided). */
export async function upsertAiLibraryItem(input: {
  jobId?: string | null;
  url: string;
  mime: string;
  prompt?: string | null;
  thumbnailUrl?: string | null;
  title?: string | null;
}): Promise<LibraryItem | null> {
  const userId = await currentUserId();
  if (!userId || !input.url) return null;

  if (input.jobId) {
    const { data: existing } = await supabase
      .from('library_items')
      .select('id')
      .eq('user_id', userId)
      .eq('source_job_id', input.jobId)
      .is('deleted_at', null)
      .maybeSingle();

    if (existing?.id) {
      const { data, error } = await supabase
        .from('library_items')
        .update({
          url: input.url,
          mime: input.mime,
          prompt: input.prompt ?? null,
          thumbnail_url: input.thumbnailUrl ?? null,
          title: input.title ?? null,
          deleted_at: null,
          archived_at: null,
        })
        .eq('id', existing.id)
        .select('id, mime, url, kind, prompt, title, thumbnail_url, source_job_id, created_at')
        .single();
      if (error) {
        console.warn('[libraryItems] update failed', error.message);
        return null;
      }
      return mapRow(data);
    }
  }

  const { data, error } = await supabase
    .from('library_items')
    .insert({
      user_id: userId,
      kind: 'ai',
      mime: input.mime,
      url: input.url,
      thumbnail_url: input.thumbnailUrl ?? null,
      prompt: input.prompt ?? null,
      title: input.title ?? null,
      source_job_id: input.jobId || null,
    })
    .select('id, mime, url, kind, prompt, title, thumbnail_url, source_job_id, created_at')
    .single();

  if (error) {
    if (input.jobId && /duplicate|unique/i.test(error.message)) {
      const items = await listLibraryItems({ kind: 'ai' });
      return items.find((i) => i.sourceJobId === input.jobId) || null;
    }
    console.warn('[libraryItems] insert failed', error.message);
    return null;
  }
  return mapRow(data);
}

/**
 * Remove from Library permanently (soft-delete in Supabase + local hide for job fallbacks).
 */
export async function softDeleteLibraryItems(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await addToIdSet(HIDDEN_KEY, ids);

  const userId = await currentUserId();
  if (!userId) return;

  const uuidIds = ids.filter(isUuid);
  if (!uuidIds.length) return;

  const byId = await supabase
    .from('library_items')
    .update({ deleted_at: new Date().toISOString() })
    .eq('user_id', userId)
    .in('id', uuidIds);
  if (byId.error) console.warn('[libraryItems] soft delete by id failed', byId.error.message);

  const byJob = await supabase
    .from('library_items')
    .update({ deleted_at: new Date().toISOString() })
    .eq('user_id', userId)
    .in('source_job_id', uuidIds);
  if (byJob.error) console.warn('[libraryItems] soft delete by job failed', byJob.error.message);
}

/**
 * Archive in Library (hide from main History; not on the frame playlist).
 */
export async function archiveLibraryItems(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await addToIdSet(ARCHIVED_KEY, ids);

  const userId = await currentUserId();
  if (!userId) return;

  const uuidIds = ids.filter(isUuid);
  if (!uuidIds.length) return;

  const stamp = new Date().toISOString();
  const byId = await supabase
    .from('library_items')
    .update({ archived_at: stamp })
    .eq('user_id', userId)
    .in('id', uuidIds);
  if (byId.error && !/archived_at/i.test(byId.error.message)) {
    console.warn('[libraryItems] archive by id failed', byId.error.message);
  }

  const byJob = await supabase
    .from('library_items')
    .update({ archived_at: stamp })
    .eq('user_id', userId)
    .in('source_job_id', uuidIds);
  if (byJob.error && !/archived_at/i.test(byJob.error.message)) {
    console.warn('[libraryItems] archive by job failed', byJob.error.message);
  }
}

/**
 * Restore archived Library items (clear archived_at + local archive set).
 */
export async function unarchiveLibraryItems(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await removeFromIdSet(ARCHIVED_KEY, ids);

  const userId = await currentUserId();
  if (!userId) return;

  const uuidIds = ids.filter(isUuid);
  if (!uuidIds.length) return;

  const byId = await supabase
    .from('library_items')
    .update({ archived_at: null })
    .eq('user_id', userId)
    .in('id', uuidIds);
  if (byId.error && !/archived_at/i.test(byId.error.message)) {
    console.warn('[libraryItems] unarchive by id failed', byId.error.message);
  }

  const byJob = await supabase
    .from('library_items')
    .update({ archived_at: null })
    .eq('user_id', userId)
    .in('source_job_id', uuidIds);
  if (byJob.error && !/archived_at/i.test(byJob.error.message)) {
    console.warn('[libraryItems] unarchive by job failed', byJob.error.message);
  }
}

/** Ids currently archived on-device (for filtering Express-only rows). */
export async function getArchivedLibraryIds(): Promise<Set<string>> {
  return readIdSet(ARCHIVED_KEY);
}

export async function getHiddenLibraryIds(): Promise<Set<string>> {
  return readIdSet(HIDDEN_KEY);
}
