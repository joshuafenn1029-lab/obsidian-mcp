import { useDeferredValue, useState } from 'react';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** How far the map moves before React hears about it. */
const STRIDE = 150;

/** Roughly where the map is scrolled to. Changes seldom, and never holds up a finger. */
export function useAround(scroll: SharedValue<number>, start: number): number {
  const [around, setAround] = useState(start);
  useAnimatedReaction(
    () => Math.round(scroll.get() / STRIDE) * STRIDE,
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setAround, now);
    },
  );
  return useDeferredValue(around);
}
