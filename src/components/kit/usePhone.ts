import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

/** Android's back button, while `active`. The handler replaces going back. */
export function useBackButton(active: boolean, onBack: () => void): void {
  const handler = useRef(onBack);
  useEffect(() => {
    handler.current = onBack;
  });
  useEffect(() => {
    if (!active || Platform.OS !== 'android') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      handler.current();
      return true;
    });
    return () => back.remove();
  }, [active]);
}

/** Thinking takes longer than a phone's patience, so the screen stays on. */
export const useAwake: () => void = Platform.OS === 'web' ? () => {} : () => useKeepAwake();
