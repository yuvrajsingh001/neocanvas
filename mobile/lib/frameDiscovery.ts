import { Platform } from 'react-native';

export const NEOCanvas_MDNS_TYPE = 'neocanvas';
export const NEOCanvas_MDNS_PROTOCOL = 'tcp';
/** Full DNS-SD type advertised by the frame NSD service. */
export const NEOCanvas_SERVICE_TYPE = '_neocanvas._tcp.';
export const DEFAULT_LOCAL_PORT = 7410;

export type DiscoveredFrame = {
  /** mDNS service name (usually the frame display name) */
  name: string;
  host: string;
  port: number;
  /** Prefer IPv4 LAN address */
  addresses: string[];
  baseUrl: string;
};

function pickIpv4(addresses: string[] | undefined, host: string): string {
  const list = addresses || [];
  const v4 = list.find((a) => /^\d+\.\d+\.\d+\.\d+$/.test(a));
  if (v4) return v4;
  if (host && /^\d+\.\d+\.\d+\.\d+$/.test(host)) return host;
  // Drop trailing dot from .local hostnames for URL use
  return host.replace(/\.$/, '');
}

export function buildLocalBaseUrl(hostOrIp: string, port = DEFAULT_LOCAL_PORT): string {
  const host = hostOrIp.replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/\.$/, '');
  const withPort = host.includes(':') ? host : `${host}:${port}`;
  return `http://${withPort}`;
}

export function normalizeManualBaseUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) throw new Error('Enter the frame IP address');
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/\/$/, '');
  }
  if (trimmed.includes(':')) {
    return `http://${trimmed}`;
  }
  return buildLocalBaseUrl(trimmed, DEFAULT_LOCAL_PORT);
}

type ScanHandlers = {
  onFound: (frame: DiscoveredFrame) => void;
  onError?: (message: string) => void;
};

/**
 * Browse `_neocanvas._tcp.` on the LAN via expo-zeroconf (Android NsdManager / iOS Bonjour).
 * Requires a native build (not Expo Go / web). Manual IP entry remains available.
 * Returns a stop function.
 */
export function startFrameDiscovery(handlers: ScanHandlers): () => void {
  if (Platform.OS === 'web') {
    handlers.onError?.('Frame discovery isn’t available here. Enter the frame address manually.');
    return () => undefined;
  }

  let cancelled = false;
  const seen = new Set<string>();
  let stream: AsyncGenerator<any, void, undefined> | null = null;

  (async () => {
    let scanStream: typeof import('expo-zeroconf').scanStream;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      scanStream = require('expo-zeroconf').scanStream;
    } catch {
      if (!cancelled) {
        handlers.onError?.('Couldn’t scan this Wi‑Fi. Rebuild the app or enter the frame address manually.');
      }
      return;
    }

    try {
      // expo-zeroconf takes type without leading underscore / protocol suffix, e.g. "neocanvas"
      stream = scanStream(NEOCanvas_MDNS_TYPE, {
        timeoutMs: 60_000,
        protocol: 'tcp',
      });

      for await (const service of stream) {
        if (cancelled) break;
        const port = service.port || DEFAULT_LOCAL_PORT;
        const ip = pickIpv4(service.addresses, service.host || service.name || '');
        if (!ip) continue;
        const baseUrl = buildLocalBaseUrl(ip, port);
        if (seen.has(baseUrl)) continue;
        seen.add(baseUrl);
        handlers.onFound({
          name: service.name || 'neoCanvas',
          host: ip,
          port,
          addresses: service.addresses || [ip],
          baseUrl,
        });
      }
    } catch (e: any) {
      if (cancelled) return;
      handlers.onError?.(
        typeof e?.message === 'string' && e.message.length < 80 && !/mdns/i.test(e.message)
          ? e.message
          : 'Couldn’t scan this Wi‑Fi. Try again or enter the frame address.',
      );
    }
  })();

  return () => {
    cancelled = true;
    void stream?.return?.(undefined);
  };
}
