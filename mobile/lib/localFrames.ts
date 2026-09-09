import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FrameRef } from './sendArt';

/**
 * SecureStore key scheme (tokens never go in AsyncStorage on native):
 * - `neocanvas.local.frames.v1` — JSON array of paired local frames (includes `nct_` tokens)
 *
 * Web fallback uses AsyncStorage (SecureStore is unavailable in browsers).
 */
export const LOCAL_FRAMES_SECURE_KEY = 'neocanvas.local.frames.v1';

export type StoredLocalFrame = {
  deviceId: string;
  name: string;
  /** e.g. http://192.168.1.50:7410 */
  baseUrl: string;
  /** Bearer token from POST /pair (`nct_…`) */
  token: string;
  location?: string;
  companionName?: string;
  pairedAt: number;
  panelSize?: 'full' | 'hd';
};

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return AsyncStorage.getItem(key);
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return AsyncStorage.getItem(key);
  }
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    await AsyncStorage.removeItem(key);
  }
}

async function readAll(): Promise<StoredLocalFrame[]> {
  try {
    const raw = await getItem(LOCAL_FRAMES_SECURE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredLocalFrame[];
    return Array.isArray(parsed) ? parsed.filter((f) => f?.deviceId && f?.token && f?.baseUrl) : [];
  } catch {
    return [];
  }
}

async function writeAll(frames: StoredLocalFrame[]): Promise<void> {
  if (!frames.length) {
    await deleteItem(LOCAL_FRAMES_SECURE_KEY);
    return;
  }
  await setItem(LOCAL_FRAMES_SECURE_KEY, JSON.stringify(frames));
}

export async function listLocalFrames(): Promise<StoredLocalFrame[]> {
  const frames = await readAll();
  return frames.sort((a, b) => b.pairedAt - a.pairedAt);
}

export async function getLocalFrame(deviceId: string): Promise<StoredLocalFrame | null> {
  const frames = await readAll();
  return frames.find((f) => f.deviceId === deviceId) || null;
}

export async function upsertLocalFrame(frame: StoredLocalFrame): Promise<StoredLocalFrame> {
  const frames = await readAll();
  const idx = frames.findIndex((f) => f.deviceId === frame.deviceId);
  if (idx >= 0) frames[idx] = frame;
  else frames.push(frame);
  await writeAll(frames);
  return frame;
}

export async function removeLocalFrame(deviceId: string): Promise<StoredLocalFrame | null> {
  const frames = await readAll();
  const found = frames.find((f) => f.deviceId === deviceId) || null;
  if (!found) return null;
  await writeAll(frames.filter((f) => f.deviceId !== deviceId));
  return found;
}

export async function hasLocalFrames(): Promise<boolean> {
  const frames = await readAll();
  return frames.length > 0;
}

/** Map stored local frame → FrameRef used by send helpers. */
export function localFrameToRef(frame: StoredLocalFrame): FrameRef {
  return {
    deviceId: frame.deviceId,
    name: frame.name,
    localBaseUrl: frame.baseUrl,
    localToken: frame.token,
    panelSize: frame.panelSize || 'full',
  };
}

export async function listLocalFrameRefs(): Promise<FrameRef[]> {
  const frames = await listLocalFrames();
  return frames.map(localFrameToRef);
}
