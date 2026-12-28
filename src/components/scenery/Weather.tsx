import { memo, useMemo, type ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useCalm } from '../../progression';
import { color } from '../../theme';
import type { WorldId } from '../../types/lesson';
import { dice } from '../kit/dice';
import { COVER } from '../kit/layout';
import { Crow } from './arena';
import { Leaf } from './library';

export interface WeatherProps {
  world: WorldId;
  width: number;
  height: number;
  /** About half as much of it, for screens where something else matters more. */
  light?: boolean;
  /** Nobody is looking. */
  still?: boolean;
}

/** What is in the air: dust, embers and crows, loose pages and falling stars, snow. Calm players get only what can stand still. */
export const Weather = memo(function Weather({ world, width, height, light = false, still = false }: WeatherProps) {
  const calm = useCalm() || still;
  const parts = useMemo(() => AIR[world]({ width, height, light, calm }), [world, width, height, light, calm]);
  return <View pointerEvents="none" style={styles.cover}>{parts}</View>;
});

interface Air {
  width: number;
  height: number;
  light: boolean;
  calm: boolean;
}

const many = <T,>(count: number, make: (i: number) => T): T[] => Array.from({ length: count }, (_, i) => make(i));

interface MoteProps {
  left: number;
  top: number;
  size: number;
  tint: string;
  /** How far it travels, in points, with a detour halfway. */
  by: readonly [number, number];
  sway: number;
  seconds: number;
  bright: number;
  /** Between 0 and 1: where in its journey it starts. */
  from: number;
  square?: boolean;
}

/** One speck of something, for ever on its way. */
function Mote({ left, top, size, tint, by, sway, seconds, bright, from, square = false }: MoteProps) {
  const [x, y] = by;
  return (
    <Animated.View
      style={{
        position: 'absolute', left, top, width: size, height: size, borderRadius: square ? 0.8 : size / 2, backgroundColor: tint, opacity: 0,
        animationName: {
          '0%': { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }] },
          '18%': { opacity: bright },
          '50%': { opacity: bright * 0.75, transform: [{ translateX: x * 0.5 + sway }, { translateY: y * 0.5 }] },
          '82%': { opacity: bright },
          '100%': { opacity: 0, transform: [{ translateX: x }, { translateY: y }] },
        },
        animationDuration: `${seconds}s`,
        animationDelay: `${-from * seconds}s`,
        animationIterationCount: 'infinite',
        animationTimingFunction: 'linear',
      }}
    />
  );
}

/** Something with a shape that crosses the screen, or hangs halfway across it for calm players. */
function Passing({ from, to, seconds, start, turn = [0, 0], bright = 1, calm, children }: { from: readonly [number, number]; to: readonly [number, number]; seconds: number; start: number; turn?: readonly [number, number]; bright?: number; calm: boolean; children: ReactElement }) {
  const at = (t: number, bow: number) => [
    { translateX: from[0] + (to[0] - from[0]) * t },
    { translateY: from[1] + (to[1] - from[1]) * t + bow },
    { rotate: `${turn[0] + (turn[1] - turn[0]) * t}deg` },
  ];
  if (calm) return <View style={{ position: 'absolute', opacity: bright, transform: at(start, 0) }}>{children}</View>;
  return (
    <Animated.View
      style={{
        position: 'absolute', opacity: bright,
        animationName: { '0%': { transform: at(0, 0) }, '30%': { transform: at(0.3, -14) }, '65%': { transform: at(0.65, 12) }, '100%': { transform: at(1, 0) } },
        animationDuration: `${seconds}s`,
        animationDelay: `${-start * seconds}s`,
        animationIterationCount: 'infinite',
        animationTimingFunction: 'linear',
      }}
    >
      {children}
    </Animated.View>
  );
}

const AIR: Record<WorldId, (air: Air) => ReactElement[]> = {
  'beginner-dungeon': ({ width, height, light, calm }) => {
    if (calm) return [];
    const roll = dice(5);
    return many(light ? 8 : 16, (i) => (
      <Mote key={i} left={roll(0.05, 0.85) * width} top={roll(0.18, 0.8) * height} size={roll(1.8, 3.6)} tint={i % 4 ? '#DCE9C6' : color.lanternGlow} by={[roll(10, 46), -roll(40, 110)]} sway={roll(-22, 22)} seconds={roll(9, 17)} bright={roll(0.35, 0.75)} from={roll()} />
    ));
  },
  'tactical-arena': ({ width, height, light, calm }) => {
    const roll = dice(9);
    const crows = many(light ? 2 : 4, (i) => {
      const size = roll(20, 44);
      const right = i % 2 === 0;
      const y = roll(0.06, 0.34) * height;
      return (
        <Passing key={`crow${i}`} from={[right ? -60 : width + 60, y]} to={[right ? width + 60 : -60, y - roll(-20, 60)]} seconds={roll(26, 42)} start={roll(0.12, 0.88)} turn={right ? [-6, 5] : [6, -5]} bright={0.85} calm={calm}>
          <Crow size={size} tint="#1D0B0D" />
        </Passing>
      );
    });
    if (calm) return crows;
    return [
      ...crows,
      ...many(light ? 8 : 16, (i) => (
        <Mote key={i} left={roll(0, 1) * width} top={roll(0.45, 1.02) * height} size={roll(2, 4.2)} tint={i % 3 ? '#FF9A4A' : '#FFD08A'} by={[roll(-20, 90), -roll(0.3, 0.62) * height]} sway={roll(-34, 34)} seconds={roll(7, 13)} bright={roll(0.5, 0.95)} from={roll()} square />
      )),
    ];
  },
  'opening-wizard': ({ width, height, light, calm }) => {
    const roll = dice(21);
    const pages = many(light ? 3 : 6, (i) => (
      <Passing key={`page${i}`} from={[roll(-0.35, 0.5) * width, -40]} to={[roll(0.4, 1.2) * width, height * roll(0.75, 1.05)]} seconds={roll(20, 34)} start={roll(0.08, 0.7)} turn={[roll(-50, 10), roll(150, 380)]} bright={roll(0.5, 0.9)} calm={calm}>
        <Leaf size={roll(13, 24)} tint="#E6EBFF" />
      </Passing>
    ));
    if (calm) return pages;
    return [...pages, ...many(light ? 1 : 3, (i) => <Falling key={`star${i}`} left={[0.55, 0.12, 0.8][i]! * width} top={[0.04, 0.1, 0.17][i]! * height} seconds={[13, 19, 23][i]!} wait={[3, 9, 15][i]!} />)];
  },
  'grandmaster-citadel': ({ width, height, light, calm }) => {
    if (calm) return [];
    const roll = dice(33);
    return many(light ? 12 : 24, (i) => (
      <Mote key={i} left={roll(-0.1, 1) * width} top={roll(-0.05, 0.62) * height} size={roll(2, 4.6)} tint={i % 5 ? '#FFFFFF' : '#FFE2A6'} by={[roll(-60, 30), roll(0.3, 0.5) * height]} sway={roll(-30, 30)} seconds={roll(10, 19)} bright={roll(0.45, 0.9)} from={roll()} />
    ));
  },
};

/** Gone before anyone has thought of a wish. */
function Falling({ left, top, seconds, wait }: { left: number; top: number; seconds: number; wait: number }) {
  return (
    <Animated.View
      style={{
        position: 'absolute', left, top, width: 74, height: 2, borderRadius: 1, backgroundColor: '#EAF0FF', opacity: 0,
        animationName: {
          '0%': { opacity: 0, transform: [{ rotate: '148deg' }, { translateX: 0 }, { scaleX: 0.2 }] },
          '2%': { opacity: 0.9, transform: [{ rotate: '148deg' }, { translateX: 60 }, { scaleX: 1 }] },
          '7%': { opacity: 0, transform: [{ rotate: '148deg' }, { translateX: 230 }, { scaleX: 0.5 }] },
          '100%': { opacity: 0, transform: [{ rotate: '148deg' }, { translateX: 230 }, { scaleX: 0.5 }] },
        },
        animationDuration: `${seconds}s`,
        animationDelay: `${wait - seconds}s`,
        animationIterationCount: 'infinite',
        animationTimingFunction: 'ease-out',
      }}
    />
  );
}

const styles = StyleSheet.create({ cover: { ...COVER, overflow: 'hidden' } });
