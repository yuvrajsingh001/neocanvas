import { apiOptional } from './api';
import { listLocalFrameRefs, listLocalFrames, type StoredLocalFrame } from './localFrames';
import { getFrameInfo } from './localFrameClient';
import type { FrameRef } from './sendArt';

export type CloudFrame = {
  id?: string;
  deviceId: string;
  name: string;
  location?: string | null;
  online?: boolean;
  panelPreset?: string | null;
};

export type DeviceListItem = {
  deviceId: string;
  name: string;
  location?: string | null;
  /** local Wi‑Fi companion vs cloud/friend-code */
  kind: 'local' | 'remote';
  online?: boolean;
  localBaseUrl?: string;
  localToken?: string;
  panelSize?: 'full' | 'hd';
  pairedAt?: number;
};

/** Quick reachability probe for a local frame (same Wi‑Fi). */
export async function pingLocalFrame(
  frame: Pick<StoredLocalFrame, 'baseUrl'>,
  timeoutMs = 2500,
): Promise<boolean> {
  try {
    await Promise.race([
      getFrameInfo(frame.baseUrl),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
    ]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Frames for Send sheets: local companions first, then cloud frames
 * (deduped by deviceId — local wins).
 */
export async function listFramesForSend(): Promise<FrameRef[]> {
  const local = await listLocalFrameRefs();
  const localIds = new Set(local.map((f) => f.deviceId));

  const data = await apiOptional<{ frames: CloudFrame[] }>('/api/frames/mine');
  const cloud: FrameRef[] = (data?.frames || [])
    .filter((f) => f.deviceId && !localIds.has(f.deviceId))
    .map((f) => ({
      deviceId: f.deviceId,
      name: f.name,
    }));

  return [...local, ...cloud];
}

/** Devices tab: local + remote with kind badges. Pings local frames for live ACTIVE/OFFLINE. */
export async function listAllDevices(): Promise<DeviceListItem[]> {
  const localStored = await listLocalFrames();
  const localReach = await Promise.all(
    localStored.map(async (f) => ({
      frame: f,
      online: await pingLocalFrame(f),
    })),
  );
  const local: DeviceListItem[] = localReach.map(({ frame: f, online }) => ({
    deviceId: f.deviceId,
    name: f.name,
    location: f.location || null,
    kind: 'local' as const,
    online,
    localBaseUrl: f.baseUrl,
    localToken: f.token,
    panelSize: f.panelSize,
    pairedAt: f.pairedAt,
  }));
  const localIds = new Set(local.map((f) => f.deviceId));

  const data = await apiOptional<{ frames: CloudFrame[] }>('/api/frames/mine');
  const remote: DeviceListItem[] = (data?.frames || [])
    .filter((f) => f.deviceId && !localIds.has(f.deviceId))
    .map((f) => ({
      deviceId: f.deviceId,
      name: f.name,
      location: f.location,
      kind: 'remote' as const,
      online: f.online !== false,
    }));

  return [...local, ...remote];
}
