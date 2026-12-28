import { useCallback, useEffect, useRef } from 'react';
import { Easing, ReduceMotion, cancelAnimation, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

export interface Windup {
  /** 0 to 1, for drawing. */
  level: SharedValue<number>;
  /** How full it is at this very moment. */
  read: () => number;
}

export interface WindupProps {
  /** A new number starts a new wind-up. */
  id: number;
  /** Milliseconds from empty to full. */
  duration: number;
  /** False holds it where it is. */
  running: boolean;
  onFull: () => void;
}

/** The boss's attack building up. It measures only the time it was running, so pauses and a sleeping phone cost nothing. */
export function useWindup({ id, duration, running, onFull }: WindupProps): Windup {
  const level = useSharedValue(0);
  const used = useRef(0);
  const since = useRef<number | null>(null);
  const strike = useRef(onFull);
  useEffect(() => {
    strike.current = onFull;
  });

  const spent = useCallback(() => used.current + (since.current === null ? 0 : performance.now() - since.current), []);

  useEffect(() => {
    used.current = 0;
    level.set(withTiming(0, { duration: 180, reduceMotion: ReduceMotion.Never }));
  }, [id, level]);

  useEffect(() => {
    if (!running) return;
    const left = Math.max(0, duration - used.current);
    since.current = performance.now();
    level.set(used.current / duration);
    // This is information, not decoration: it has to move even for players who asked for less motion.
    level.set(withTiming(1, { duration: left, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
    const timer = setTimeout(() => strike.current(), left);
    return () => {
      clearTimeout(timer);
      used.current = Math.min(duration, spent());
      since.current = null;
      cancelAnimation(level);
      level.set(used.current / duration);
    };
  }, [id, running, duration, level, spent]);

  const read = useCallback(() => Math.min(1, spent() / duration), [spent, duration]);
  return { level, read };
}
