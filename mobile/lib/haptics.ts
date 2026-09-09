import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Success feedback after pairing, sign-in, or send. No-op on web. */
export async function hapticSuccess() {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Device may not support haptics
  }
}

export async function hapticWarning() {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    // ignore
  }
}
