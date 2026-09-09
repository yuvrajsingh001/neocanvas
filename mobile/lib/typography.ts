import { Platform, type TextStyle } from 'react-native';

const androidFont = Platform.OS === 'android' ? { includeFontPadding: true as const } : null;

/** Borel wordmark — extra top padding avoids ascender clipping. */
export const brandWordmarkStyle: TextStyle = {
  lineHeight: 44,
  paddingTop: 8,
  paddingBottom: 2,
  ...androidFont,
};

/** Borel marketing / tab headlines. */
export const scriptHeadlineStyle: TextStyle = {
  lineHeight: 42,
  paddingTop: 10,
  paddingBottom: 4,
  ...androidFont,
};
