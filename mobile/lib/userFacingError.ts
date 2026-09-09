/**
 * Map raw network / API errors to short consumer-facing messages.
 * Never surfaces URLs, HTTP codes, paths, or lab hostnames.
 */
export function userFacingError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('network') ||
    lower.includes('failed to fetch') ||
    lower.includes('network request failed') ||
    lower.includes('timeout') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('unable to resolve') ||
    lower.includes('unresolved') ||
    lower.includes('unknownhost') ||
    lower.includes('no address associated')
  ) {
    return 'Couldn’t reach neoCanvas services. Check your internet connection.';
  }

  if (lower.includes('websocket') || lower.includes('native websocket')) {
    return 'AI service is updating. Please try again in a moment.';
  }

  if (lower.includes('fal') && (lower.includes('key') || lower.includes('auth'))) {
    return 'AI provider isn’t available right now. Try again later.';
  }

  if (lower.includes('insufficient')) {
    return 'Not enough credits for this generation.';
  }

  if (
    lower.includes('same wi') ||
    lower.includes('frame') && (lower.includes('reach') || lower.includes('store') || lower.includes('upload'))
  ) {
    if (lower.includes('wi') || lower.includes('frame')) {
      return 'Couldn’t reach your frame. Stay on the same Wi‑Fi and try again.';
    }
  }

  if (lower.includes('unauthorized') || lower.includes('401') || lower.includes('forbidden') || lower.includes('403')) {
    return 'Please sign in again.';
  }

  if (lower.includes('pin') || lower.includes('pair')) {
    if (lower.includes('invalid') || lower.includes('wrong')) return 'That code didn’t work. Check the frame and try again.';
    if (lower.includes('429') || lower.includes('too many') || lower.includes('rate')) {
      return 'Too many attempts. Wait a moment and try again.';
    }
  }

  // Strip technical payloads — never show raw HTTP/API text to users.
  if (
    /^HTTP\s*\d/i.test(raw) ||
    /https?:\/\//i.test(raw) ||
    /\/api\//i.test(raw) ||
    lower.includes('backend') ||
    lower.includes('express') ||
    lower.includes('mdns') ||
    lower.includes('ktor')
  ) {
    return fallback;
  }

  // Short, clean product messages are OK to pass through.
  if (raw.length > 0 && raw.length < 120 && !/[{\\[\]`]/.test(raw) && !/\d{3}/.test(raw)) {
    return raw;
  }

  return fallback;
}

export function userFacingFrameError(err: unknown): string {
  return userFacingError(err, 'Couldn’t reach your frame. Stay on the same Wi‑Fi and try again.');
}
