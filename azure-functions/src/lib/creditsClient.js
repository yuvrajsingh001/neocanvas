/**
 * Credit + job persistence via Supabase REST (service role).
 * Uses fetch only — avoids supabase-js Realtime/WebSocket on Node 20.
 */
let _base;
let _key;

function config() {
  if (_base && _key) return { base: _base, key: _key };
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const err = new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured');
    err.status = 500;
    throw err;
  }
  _base = url.replace(/\/$/, '');
  _key = key;
  return { base: _base, key: _key };
}

function headers(extra = {}) {
  const { key } = config();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function readJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function rpc(name, params) {
  const { base } = config();
  const res = await fetch(`${base}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(params),
  });
  const data = await readJsonSafe(res);
  if (!res.ok) {
    const msg =
      (data && (data.message || data.error || data.hint)) ||
      `RPC ${name} failed (${res.status})`;
    const err = new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    err.status = res.status >= 400 && res.status < 600 ? res.status : 502;
    throw err;
  }
  return data;
}

function mapJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    prompt: row.prompt,
    status: row.status,
    provider: row.provider,
    providerJobId: row.provider_job_id,
    resultUrl: row.result_url,
    thumbnailUrl: row.thumbnail_url,
    mediaType: row.media_type,
    error: row.error,
    creditsCharged: row.credits_charged,
    kind: row.kind,
    modelId: row.model_id,
    options: row.options,
    sourceUrl: row.source_url,
  };
}

export function getSupabaseAdmin() {
  // Kept for any legacy import; prefer REST helpers below.
  throw new Error('Use REST helpers in creditsClient (no supabase-js admin)');
}

export async function fetchUser(userId) {
  const { base } = config();
  const res = await fetch(
    `${base}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,display_name,credits`,
    { headers: headers({ Accept: 'application/json' }) },
  );
  const data = await readJsonSafe(res);
  if (!res.ok) {
    const err = new Error((data && data.message) || 'Profile fetch failed');
    err.status = 502;
    throw err;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.display_name,
    credits: row.credits,
  };
}

export async function chargeCredits({ userId, credits, jobId, kind }) {
  try {
    const balance = await rpc('charge_credits', {
      p_user_id: userId,
      p_credits: credits,
      p_job_id: jobId,
      p_kind: kind || null,
    });
    return { balance };
  } catch (e) {
    const msg = e.message || 'Charge failed';
    const insufficient = /insufficient/i.test(msg);
    const err = new Error(insufficient ? 'Insufficient credits' : msg);
    err.status = insufficient ? 402 : e.status || 502;
    err.data = { required: credits };
    throw err;
  }
}

export async function refundCredits({ userId, credits, jobId }) {
  const balance = await rpc('refund_credits', {
    p_user_id: userId,
    p_credits: credits,
    p_job_id: jobId,
  });
  return { balance };
}

export async function upsertJob(job) {
  const { base } = config();
  const row = {
    id: job.id,
    user_id: job.userId,
    prompt: job.prompt ?? '',
    source_url: job.sourceUrl || job.sourceMediaId || null,
    status: job.status,
    provider: job.provider || 'fal',
    provider_job_id: job.providerJobId || null,
    result_url: job.resultUrl || null,
    thumbnail_url: job.thumbnailUrl || null,
    media_type: job.mediaType || null,
    error: job.error || null,
    credits_charged: job.creditsCharged ?? 0,
    kind: job.kind || null,
    model_id: job.modelId || null,
    options: job.options || null,
    updated_at: new Date().toISOString(),
  };

  const res = await fetch(`${base}/rest/v1/ai_jobs`, {
    method: 'POST',
    headers: headers({
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    const data = await readJsonSafe(res);
    const err = new Error((data && data.message) || 'Job upsert failed');
    err.status = 502;
    throw err;
  }
  return { ok: true };
}

export async function getJob(jobId, userId) {
  const { base } = config();
  let q = `${base}/rest/v1/ai_jobs?id=eq.${encodeURIComponent(jobId)}&select=*`;
  if (userId) q += `&user_id=eq.${encodeURIComponent(userId)}`;
  const res = await fetch(q, { headers: headers({ Accept: 'application/vnd.pgrst.object+json' }) });
  if (res.status === 406 || res.status === 404) {
    return { job: null };
  }
  const data = await readJsonSafe(res);
  if (!res.ok) {
    const err = new Error((data && data.message) || 'Job fetch failed');
    err.status = 502;
    throw err;
  }
  return { job: mapJob(data) };
}

export async function upsertLibraryItem(item) {
  const { base } = config();
  const row = {
    user_id: item.userId,
    kind: item.kind || 'ai',
    mime: item.mime || 'image/jpeg',
    url: item.url,
    thumbnail_url: item.thumbnailUrl || null,
    prompt: item.prompt || null,
    title: item.title || null,
    source_job_id: item.sourceJobId || null,
    deleted_at: null,
  };

  if (item.sourceJobId) {
    const findRes = await fetch(
      `${base}/rest/v1/library_items?user_id=eq.${encodeURIComponent(item.userId)}&source_job_id=eq.${encodeURIComponent(item.sourceJobId)}&deleted_at=is.null&select=id`,
      { headers: headers({ Accept: 'application/json' }) },
    );
    const found = await readJsonSafe(findRes);
    const existingId = Array.isArray(found) && found[0]?.id ? found[0].id : null;
    if (existingId) {
      const res = await fetch(`${base}/rest/v1/library_items?id=eq.${encodeURIComponent(existingId)}`, {
        method: 'PATCH',
        headers: headers({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          url: row.url,
          mime: row.mime,
          thumbnail_url: row.thumbnail_url,
          prompt: row.prompt,
          title: row.title,
          deleted_at: null,
        }),
      });
      if (!res.ok) {
        const data = await readJsonSafe(res);
        const err = new Error((data && data.message) || 'Library update failed');
        err.status = 502;
        throw err;
      }
      return { ok: true, id: existingId };
    }
  }

  const res = await fetch(`${base}/rest/v1/library_items`, {
    method: 'POST',
    headers: headers({ Prefer: 'return=minimal' }),
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    const data = await readJsonSafe(res);
    if (res.status === 409 || /duplicate|unique/i.test(String(data?.message || ''))) {
      return { ok: true };
    }
    const err = new Error((data && data.message) || 'Library insert failed');
    err.status = 502;
    throw err;
  }
  return { ok: true };
}

