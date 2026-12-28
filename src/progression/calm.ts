/** The phone's own reduced-motion setting, followed live. Asked for at start-up, so it is known before the first screen. */
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

let reduced = false;
const listeners = new Set<() => void>();

function update(value: boolean): void {
  if (value === reduced) return;
  reduced = value;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

AccessibilityInfo.isReduceMotionEnabled().then(update, () => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', update);

export const usePhoneIsCalm = (): boolean => useSyncExternalStore(subscribe, () => reduced, () => false);
