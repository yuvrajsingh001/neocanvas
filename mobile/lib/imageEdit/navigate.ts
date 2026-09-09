import { router } from 'expo-router';
import type { EditInitHints } from './editDefaults';
import type { EditSourceType } from './types';

export function openImageEditor(opts: {
  sourceType: EditSourceType;
  sourceId: string;
  imageUrl: string;
  title?: string;
  hints?: EditInitHints;
  mediaKind?: 'image' | 'video';
}) {
  const params: Record<string, string> = {
    sourceType: opts.sourceType,
    sourceId: opts.sourceId,
    imageUrl: encodeURIComponent(opts.imageUrl),
    title: opts.title ? encodeURIComponent(opts.title) : '',
  };
  if (opts.mediaKind === 'video') {
    params.mediaKind = 'video';
  }
  if (opts.hints?.catalogOrientation) {
    params.catalogOrientation = opts.hints.catalogOrientation;
  }
  if (opts.hints?.catalogWidth != null) {
    params.catalogWidth = String(opts.hints.catalogWidth);
  }
  if (opts.hints?.catalogHeight != null) {
    params.catalogHeight = String(opts.hints.catalogHeight);
  }
  router.push({ pathname: '/editor', params });
}
