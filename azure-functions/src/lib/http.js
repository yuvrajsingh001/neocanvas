import jwt from 'jsonwebtoken';

export function json(status, body) {
  return {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, content-type, x-supabase-auth',
    },
    body: JSON.stringify(body),
  };
}

export function getBearer(request) {
  const headers = request.headers;
  const candidates = [
    headers.get('authorization') || headers.get('Authorization'),
    headers.get('x-supabase-auth') || headers.get('X-Supabase-Auth'),
  ];
  for (const header of candidates) {
    if (!header) continue;
    if (header.startsWith('Bearer ')) return header.slice(7).trim();
    if (header.length > 20) return header.trim();
  }
  return null;
}

/**
 * Validate Supabase access token via Auth /user endpoint (works with HS256 + new signing keys).
 */
async function verifyViaSupabaseAuth(token) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: key,
    },
  });

  if (!res.ok) return null;
  const user = await res.json().catch(() => null);
  if (!user?.id) return null;
  return {
    id: String(user.id),
    email: user.email || null,
  };
}

/**
 * Verify Supabase Auth access token (preferred), else legacy Express JWT_SECRET.
 */
export async function verifyUserJwt(token) {
  if (!token) {
    const err = new Error('Unauthorized');
    err.status = 401;
    throw err;
  }

  try {
    const viaAuth = await verifyViaSupabaseAuth(token);
    if (viaAuth) return viaAuth;
  } catch {
    // fall through
  }

  const secret = process.env.SUPABASE_JWT_SECRET || process.env.JWT_SECRET;
  if (secret) {
    try {
      const payload = jwt.verify(token, secret);
      const id = payload.sub || payload.user_id;
      // Reject service_role / anon API keys used as "user" tokens
      if (id && payload.role === 'authenticated') {
        return { id: String(id), email: payload.email || null };
      }
      if (id && !payload.role) {
        return { id: String(id), email: payload.email || null };
      }
    } catch {
      // ignore
    }
  }

  const err = new Error('Unauthorized');
  err.status = 401;
  throw err;
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
