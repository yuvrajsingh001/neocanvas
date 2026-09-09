import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FramePresetId } from './framePresets';

const KEY = 'neocanvas:default_frame_preset';

export async function getDefaultFramePreset(): Promise<FramePresetId> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw === 'original' || raw === '10.1' || raw === '15.6') return raw;
  return '10.1';
}

export async function setDefaultFramePreset(id: FramePresetId): Promise<void> {
  await AsyncStorage.setItem(KEY, id);
}

export function parseFramePreset(value: unknown): FramePresetId | null {
  if (value === 'original' || value === '10.1' || value === '15.6') return value;
  return null;
}
