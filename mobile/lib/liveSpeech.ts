import Constants, { ExecutionEnvironment } from 'expo-constants';

type SpeechMod = typeof import('expo-speech-recognition');

let cached: SpeechMod | null | undefined;

export function isExpoGo() {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

export function getSpeechModule(): SpeechMod | null {
  if (cached !== undefined) return cached;
  if (isExpoGo()) {
    cached = null;
    return null;
  }
  try {
    // Native module is missing in Expo Go; require would crash Create if imported at top level.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-speech-recognition') as SpeechMod;
    return cached;
  } catch {
    cached = null;
    return null;
  }
}

export function liveSpeechAvailable() {
  const speech = getSpeechModule();
  try {
    return Boolean(speech?.ExpoSpeechRecognitionModule.isRecognitionAvailable());
  } catch {
    return false;
  }
}
