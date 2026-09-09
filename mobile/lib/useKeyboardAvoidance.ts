import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Keyboard overlap for a bottom composer.
 * Tracks show + frame changes so Android suggestion/copy-paste bars are included.
 */
export function useKeyboardHeight() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const apply = (e: { endCoordinates?: { height?: number } }) => {
      const h = e.endCoordinates?.height ?? 0;
      if (h > 80) setHeight(h);
    };
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const changeEvent = Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidChangeFrame';
    const onShow = Keyboard.addListener(showEvent, apply);
    const onChange = Keyboard.addListener(changeEvent, apply);
    const onHide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      onShow.remove();
      onChange.remove();
      onHide.remove();
    };
  }, []);

  return height;
}
