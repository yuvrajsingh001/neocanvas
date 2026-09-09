import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { USER_ID_KEY } from '../api';
import type { EditInitHints } from './editDefaults';
import { buildInitialEditState } from './editDefaults';
import type { EditSourceType, ImageEditState, SavedImageEdit } from './types';
import { DEFAULT_EDIT_STATE } from './types';

const KEY_PREFIX = 'neocanvas:image-edits:v1';

function editKey(sourceType: EditSourceType, sourceId: string) {
  return `${sourceType}:${sourceId}`;
}

async function storageKey(): Promise<string> {
  const userId = await AsyncStorage.getItem(USER_ID_KEY);
  return userId ? `${KEY_PREFIX}:${userId}` : KEY_PREFIX;
}

async function readAll(): Promise<Record<string, SavedImageEdit>> {
  const raw = await AsyncStorage.getItem(await storageKey());
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, SavedImageEdit>;
  } catch {
    return {};
  }
}

async function writeAll(map: Record<string, SavedImageEdit>) {
  await AsyncStorage.setItem(await storageKey(), JSON.stringify(map));
}

function deleteNativeEditFiles(sourceType: EditSourceType, sourceId: string) {
  if (Platform.OS === 'web') return;
  try {
    const editsDir = new Directory(Paths.document, 'edits');
    if (!editsDir.exists) return;
    const prefix = `${sourceType}-${sourceId}`;
    for (const entry of editsDir.list()) {
      if (entry instanceof File && entry.name.startsWith(prefix)) {
        try {
          entry.delete();
        } catch {
          /* ignore */
        }
      }
    }
  } catch {
    /* ignore */
  }
}

export async function getEdit(
  sourceType: EditSourceType,
  sourceId: string,
): Promise<SavedImageEdit | null> {
  const map = await readAll();
  return map[editKey(sourceType, sourceId)] ?? null;
}

export async function hasEdit(sourceType: EditSourceType, sourceId: string): Promise<boolean> {
  return !!(await getEdit(sourceType, sourceId));
}

export async function saveEdit(edit: SavedImageEdit): Promise<void> {
  const map = await readAll();
  const key = editKey(edit.sourceType, edit.sourceId);
  // Replace any prior save for this source (per-user only — never mutates catalog).
  map[key] = {
    ...edit,
    updatedAt: edit.updatedAt || Date.now(),
  };
  await writeAll(map);
}

export async function clearEdit(sourceType: EditSourceType, sourceId: string): Promise<void> {
  const map = await readAll();
  delete map[editKey(sourceType, sourceId)];
  await writeAll(map);
  deleteNativeEditFiles(sourceType, sourceId);
}

/** Load saved edit or build defaults (frame preset + image orientation). */
export async function resolveEditState(
  sourceType: EditSourceType,
  sourceId: string,
  imageUrl?: string,
  hints?: EditInitHints,
): Promise<ImageEditState> {
  const saved = await getEdit(sourceType, sourceId);
  if (saved?.state) {
    return {
      ...DEFAULT_EDIT_STATE,
      ...saved.state,
      frameMatColor: saved.state.frameMatColor ?? DEFAULT_EDIT_STATE.frameMatColor,
    };
  }
  return buildInitialEditState(null, imageUrl, hints);
}

export async function getEditState(
  sourceType: EditSourceType,
  sourceId: string,
  imageUrl?: string,
  hints?: EditInitHints,
): Promise<ImageEditState> {
  return resolveEditState(sourceType, sourceId, imageUrl, hints);
}

/** Prefer saved edit preview on cards; fall back to catalog/upload URL. */
export async function getDisplayImageUri(
  sourceType: EditSourceType,
  sourceId: string,
  fallbackUri: string,
): Promise<string> {
  const saved = await getEdit(sourceType, sourceId);
  if (!saved?.previewUri) return fallbackUri;
  if (saved.previewUri.startsWith('blob:')) return fallbackUri;
  if (saved.previewUri.startsWith('data:')) return saved.previewUri;
  return `${saved.previewUri}${saved.previewUri.includes('?') ? '&' : '?'}v=${saved.updatedAt}`;
}

/** Display URI for a saved edit (with cache-bust so re-saves refresh Image). */
export function previewUriForEdit(edit: SavedImageEdit): string {
  if (edit.previewUri.startsWith('data:') || edit.previewUri.startsWith('blob:')) {
    return edit.previewUri;
  }
  return `${edit.previewUri}${edit.previewUri.includes('?') ? '&' : '?'}v=${edit.updatedAt}`;
}
