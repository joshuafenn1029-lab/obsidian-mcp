/** How any boss takes a hit, throws one, winds up, changes and falls. Shared by all of them. */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Easing, isSharedValue, useDerivedValue, useSharedValue, withDelay, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useCalm } from '../../../progression';
import type { Mood } from '../../../types/lesson';

export interface BlowProps {
  mood: Mood;
  hits?: number;
  strikes?: number;
  secondPhase?: boolean;
  windup?: number | SharedValue<number>;
  toppled?: boolean;
}

export interface Blows {
  /** 1 at the moment of impact, springing back to 0. */
  hit: SharedValue<number>;
  /** White flash, 1 to 0. */
  flash: SharedValue<number>;
  /** Below 0 it draws back, at 1 it is on top of you. */
  strike: SharedValue<number>;
  /** 0 to 1. */
  wind: SharedValue<number>;
  /** 0 to 1: second phase. */
  rage: SharedValue<number>;
  /** 0 standing, 1 lying down. */
  down: SharedValue<number>;
  /** What the face does right now, which may not be the mood it was given. */
  mood: Mood;
  /** In the second phase and still standing. */
  angry: boolean;
  fallen: boolean;
}

/** Calls back when a counter goes up, but not for the value it starts with. */
function useRise(count: number | undefined, onRise: () => void) {
  const last = useRef(count ?? 0);
  const run = useRef(onRise);
  run.current = onRise;
  useEffect(() => {
    if ((count ?? 0) > last.current) run.current();
    last.current = count ?? 0;
  }, [count]);
}

export function useBlows({ mood, hits, strikes, secondPhase = false, windup = 0, toppled = false }: BlowProps): Blows {
  const calm = useCalm();
  const hit = useSharedValue(0);
  const flash = useSharedValue(0);
  const strike = useSharedValue(0);
  const rage = useSharedValue(secondPhase ? 1 : 0);
  const down = useSharedValue(toppled ? 1 : 0);
  const [face, setFace] = useState<Mood | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pull = (next: Mood, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    setFace(next);
    timer.current = setTimeout(() => setFace(null), ms);
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useRise(hits, () => {
    pull('shocked', 750);
    if (calm) return;
    hit.value = withSequence(withTiming(1, { duration: 55 }), withSpring(0, { mass: 1, stiffness: 170, damping: 8 }));
    flash.value = withSequence(withTiming(0.9, { duration: 40 }), withTiming(0, { duration: 260 }));
  });
  useRise(strikes, () => {
    pull('excited', 650);
    if (calm) return;
    strike.value = withSequence(
      withTiming(-0.45, { duration: 110, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 120, easing: Easing.in(Easing.cubic) }),
      withDelay(90, withSpring(0, { mass: 1.2, stiffness: 120, damping: 13 })),
    );
  });

  useEffect(() => {
    rage.value = calm ? Number(secondPhase) : withTiming(Number(secondPhase), { duration: 900, easing: Easing.inOut(Easing.quad) });
  }, [calm, rage, secondPhase]);
  const fallen = useRef(toppled);
  useEffect(() => {
    if (fallen.current === toppled) return;
    fallen.current = toppled;
    if (calm || !toppled) {
      down.value = calm ? Number(toppled) : withTiming(0, { duration: 300 });
      return;
    }
    // A wobble, a moment of dignity, then the floor, and one small bounce.
    down.value = withSequence(
      withTiming(-0.07, { duration: 240, easing: Easing.out(Easing.quad) }),
      withTiming(0.1, { duration: 320, easing: Easing.inOut(Easing.quad) }),
      withTiming(1, { duration: 620, easing: Easing.in(Easing.cubic) }),
      withTiming(0.94, { duration: 110, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 130, easing: Easing.in(Easing.quad) }),
    );
  }, [calm, down, toppled]);

  const given = useSharedValue(0);
  const driven = isSharedValue<number>(windup) ? windup : given;
  const target = isSharedValue<number>(windup) ? null : windup;
  useEffect(() => {
    if (target === null) return;
    const falling = target < given.value;
    given.value = withTiming(Math.min(1, Math.max(0, target)), { duration: falling ? 220 : 140, easing: Easing.linear });
  }, [given, target]);
  const wind = useDerivedValue(() => (down.value > 0.05 ? 0 : Math.min(1, Math.max(0, driven.value))));

  const now = toppled ? 'sad' : face ?? mood;
  const angry = secondPhase && !toppled;
  // The same object until the face or the phase changes, so a ticking wind-up never redraws the boss.
  return useMemo(() => ({ hit, flash, strike, wind, rage, down, mood: now, angry, fallen: toppled }), [hit, flash, strike, wind, rage, down, now, angry, toppled]);
}
