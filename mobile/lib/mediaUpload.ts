import { Platform } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';

/**
 * Build multipart FormData that works on both native (RN file uri) and web (File/Blob).
 * Multer rejects RN-style { uri, name, type } objects when running in the browser.
 */
export async function appendPickerAsset(
  form: FormData,
  fieldName: string,
  asset: ImagePickerAsset
) {
  const isVideo = (asset.mimeType || '').startsWith('video') || asset.type === 'video';
  const name = asset.fileName || (isVideo ? 'clip.mp4' : 'photo.jpg');
  const type = asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg');

  if (Platform.OS === 'web') {
    const res = await fetch(asset.uri);
    const blob = await res.blob();
    const file = new File([blob], name, { type: blob.type || type });
    form.append(fieldName, file);
  } else {
    form.append(fieldName, {
      uri: asset.uri,
      name,
      type,
    } as any);
  }
}

/** Attach a local edited JPEG (web blob URL or native file URI). */
export async function appendLocalImage(
  form: FormData,
  fieldName: string,
  uri: string,
  name = 'edited.jpg',
) {
  const type = 'image/jpeg';

  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    const file = new File([blob], name, { type: blob.type || type });
    form.append(fieldName, file);
  } else {
    form.append(fieldName, {
      uri,
      name,
      type,
    } as any);
  }
}

/** Attach a recorded audio clip (m4a/caf/webm). */
export async function appendLocalAudio(
  form: FormData,
  fieldName: string,
  uri: string,
  name = 'prompt.m4a',
  type = 'audio/m4a',
) {
  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    const file = new File([blob], name, { type: blob.type || type });
    form.append(fieldName, file);
  } else {
    form.append(fieldName, {
      uri,
      name,
      type,
    } as any);
  }
}
