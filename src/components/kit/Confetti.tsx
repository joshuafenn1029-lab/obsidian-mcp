import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useCalm } from '../../progression';
import { color } from '../../theme';
import { dice } from './dice';
import { COVER } from './layout';

const PIECES = 42;
const SECONDS = 2.6;

interface Scrap {
  x: number;
  y: number;
  /** Launch speed, in screen heights per second. */
  vx: number;
  vy: number;
  spin: number;
  flutter: number;
  phase: number;
  width: number;
  height: number;
  tint: string;
  round: boolean;
  delay: number;
}

const LEAF = [color.lantern, color.lanternGlow, color.lanternGlow, color.lantern, color.bone, color.waxBright];

function throwScraps(seed: number): Scrap[] {
  const roll = dice(seed * 977 + 13);
  return Array.from({ length: PIECES }, (_, i) => {
    const spark = i % 3 === 0;
    const left = i % 2 === 0;
    const size = spark ? roll(3, 5.5) : roll(7, 13);
    return {
      x: left ? roll(0.02, 0.2) : roll(0.8, 0.98),
      y: roll(0.5, 0.62),
      vx: (left ? 1 : -1) * roll(0.03, 0.46),
      vy: -roll(0.62, 1.22),
      spin: roll(-260, 260),
      flutter: roll(5, 11),
      phase: roll(0, Math.PI * 2),
      width: size,
      height: spark ? size : size * roll(0.45, 0.8),
      tint: LEAF[Math.floor(roll(0, LEAF.length))]!,
      round: spark,
      delay: roll(0, 0.22),
    };
  });
}

/** Sparks and scraps of gold leaf. Plays once each time `run` goes up. */
export const Confetti = memo(function Confetti({ run }: { run: number }) {
  const calm = useCalm();
  const before = useRef(0);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (run > before.current && !calm) setBurst(run);
    before.current = run;
  }, [run, calm]);

  if (!burst || calm) return null;
  return <Burst key={burst} seed={burst} onOver={setBurst} />;
});

function Burst({ seed, onOver }: { seed: number; onOver: (none: number) => void }) {
  const scraps = useMemo(() => throwScraps(seed), [seed]);
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(
      withTiming(SECONDS, { duration: SECONDS * 1000, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onOver, 0);
      }),
    );
  }, [clock, onOver]);
  return (
    <View pointerEvents="none" style={styles.cover}>
      {scraps.map((scrap, i) => (
        <Flake key={i} scrap={scrap} clock={clock} />
      ))}
    </View>
  );
}

function Flake({ scrap, clock }: { scrap: Scrap; clock: SharedValue<number> }) {
  const { width, height } = useWindowDimensions();
  const flying = useAnimatedStyle(() => {
    const t = Math.max(0, clock.get() - scrap.delay);
    const drag = (1 - Math.exp(-1.7 * t)) / 1.7;
    const y = scrap.y + scrap.vy * drag + 0.2 * t * t;
    const x = scrap.x + scrap.vx * drag * (height / width) + Math.sin(t * 3 + scrap.phase) * 0.012;
    const end = SECONDS - scrap.delay;
    return {
      opacity: t === 0 ? 0 : t > end - 0.7 ? Math.max(0, (end - t) / 0.7) : 1,
      transform: [{ translateX: x * width }, { translateY: y * height }, { rotate: `${scrap.spin * t}deg` }, { scaleY: scrap.round ? 1 : Math.cos(t * scrap.flutter + scrap.phase) }],
    };
  });
  return <Animated.View style={[styles.scrap, { width: scrap.width, height: scrap.height, backgroundColor: scrap.tint, borderRadius: scrap.round ? scrap.width : 1.5 }, flying]} />;
}

const styles = StyleSheet.create({
  cover: { ...COVER, overflow: 'hidden', zIndex: 60 },
  scrap: { position: 'absolute', left: 0, top: 0 },
});
