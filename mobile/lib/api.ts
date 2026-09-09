import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userFacingError } from './userFacingError';

const extra = Constants.expoConfig?.extra as {
  apiBaseUrl?: string;
  aiApiBaseUrl?: string;
  artCatalogUrl?: string;
} | undefined;

const PRODUCTION_API = 'https://api.neocanvas.com';
/** Lab Express — media dogfood only; AI uses aiApiBaseUrl (Azure Function). */
const LAB_API = 'http://192.168.1.104:3000';
const AI_HOST = 'https://neocanvas-ai.azurewebsites.net';

const DEFAULT_API_TIMEOUT_MS = 12_000;
const LAN_API_TIMEOUT_MS = 2_500;

function resolveApiBase(): string {
  const fromEnv =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_API_BASE?.trim() : undefined;
  const fromExtra = extra?.apiBaseUrl?.trim();
  const raw = fromEnv || fromExtra || LAB_API;
  return raw.replace(/\/$/, '');
}

function resolveAiApiBase(): string {
  const fromEnv =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_AI_API_BASE?.trim() : undefined;
  const fromExtra = extra?.aiApiBaseUrl?.trim();
  const raw = fromEnv || fromExtra || AI_HOST;
  return raw.replace(/\/$/, '');
}

/** Lab Express (optional legacy media). */
export const API_BASE = resolveApiBase();

/** Azure Function AI host. */
export const AI_API_BASE = resolveAiApiBase();

/** RFC1918 / link-local / localhost — unreachable on cellular. */
export function isPrivateLanUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname.endsWith('.local')
    ) {
      return true;
    }
    if (/^10\.\d+\.\d+\.\d+$/.test(hostname)) return true;
    if (/^192\.168\.\d+\.\d+$/.test(hostname)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(hostname)) return true;
    return false;
  } catch {
    return false;
  }
}

export const EXPRESS_IS_PRIVATE_LAN = isPrivateLanUrl(API_BASE);

/**
 * Whether to attempt lab Express. Always allowed when API_BASE is set;
 * private LAN uses a short timeout so cellular never hangs (Library paints Supabase first).
 */
export function shouldAttemptExpress(): boolean {
  return Boolean(API_BASE);
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const TOKEN_KEY = 'frame_token';
export const USER_ID_KEY = 'neocanvas:user_id';

export async function setCachedUserId(userId: string | null) {
  if (userId) await AsyncStorage.setItem(USER_ID_KEY, userId);
  else await AsyncStorage.removeItem(USER_ID_KEY);
}

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

/** Prefer live Supabase session; fall back to cached token. */
export async function getAccessToken(): Promise<string | null> {
  try {
    const { supabase } = await import('./supabase');
    const { data } = await supabase.auth.getSession();
    const live = data.session?.access_token ?? null;
    if (live) {
      await setToken(live);
      return live;
    }
  } catch {
    // fall through
  }
  return getToken();
}

export async function setToken(token: string | null) {
  if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function api<T = any>(
  path: string,
  options: RequestInit & { json?: unknown; formData?: FormData; timeoutMs?: number } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  const token = await getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body = options.body;
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.json);
  }
  if (options.formData) {
    body = options.formData;
    delete headers['Content-Type'];
  }

  const timeoutMs =
    options.timeoutMs ??
    (EXPRESS_IS_PRIVATE_LAN ? LAN_API_TIMEOUT_MS : DEFAULT_API_TIMEOUT_MS);

  const { timeoutMs: _t, json: _j, formData: _f, ...rest } = options;

  let res: Response;
  try {
    res = await fetchWithTimeout(
      `${API_BASE}${path}`,
      { ...rest, headers, body },
      timeoutMs,
    );
  } catch (e: unknown) {
    throw new Error(
      userFacingError(e, "Couldn't reach neoCanvas services. Check your internet connection."),
    );
  }

  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    const msg = data.message || data.error;
    throw new Error(
      typeof msg === 'string' && msg.length < 120 && !/^HTTP/i.test(msg)
        ? msg
        : userFacingError(`HTTP ${res.status}`, 'Something went wrong. Please try again.'),
    );
  }
  return data as T;
}

/** Soft Express call — returns null on network/timeout/HTTP error (never throws). */
export async function apiOptional<T = any>(
  path: string,
  options: RequestInit & { json?: unknown; formData?: FormData; timeoutMs?: number } = {},
): Promise<T | null> {
  if (!API_BASE) return null;
  try {
    return await api<T>(path, {
      ...options,
      timeoutMs:
        options.timeoutMs ??
        (EXPRESS_IS_PRIVATE_LAN ? LAN_API_TIMEOUT_MS : DEFAULT_API_TIMEOUT_MS),
    });
  } catch {
    return null;
  }
}
