/**
 * How every figure is put together. All art is drawn in a 200 x 200 box, y down, standing on y = 196.
 * `Ink` draws and never moves. `Rig` moves whatever is inside it and never draws, so all motion is
 * transforms and opacity on whole layers.
 */
import { createContext, memo, useContext, useEffect, useId, useMemo, useRef, type PropsWithChildren, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing, cancelAnimation, useSharedValue, withRepeat, withSpring, withTiming,
  type AnimatedStyle, type SharedValue,
} from 'react-native-reanimated';
import Svg, { LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useCalm } from '../../progression';
import type { Mood } from '../../types/lesson';
import type { Pt } from './feather';

/** What every member of the cast is drawn from. */
export interface FigureProps {
  mood: Mood;
  talking?: boolean;
  /** No idle movement, for lists. */
  still?: boolean;
}

export const BOX = 200;
export type Frame = readonly [x: number, y: number, width: number, height: number];
/** The art box with room around it for plumes, hats and swinging things. */
export const ROOMY: Frame = [-50, -60, 300, 270];

interface Canvas {
  /** Points per art unit. */
  k: number;
  /** Large enough for engraved lines, rivets and scratches. */
  fine: boolean;
}
const CanvasContext = createContext<Canvas>({ k: 1, fine: true });
export const useCanvas = () => useContext(CanvasContext);

/** The box a figure stands in. */
export function Stage({ size, children, style }: PropsWithChildren<{ size: number; style?: StyleProp<ViewStyle> }>) {
  const canvas = useMemo(() => ({ k: size / BOX, fine: size >= 104 }), [size]);
  return (
    <CanvasContext.Provider value={canvas}>
      <View style={[{ width: size, height: size, pointerEvents: 'none' }, style]}>{children}</View>
    </CanvasContext.Provider>
  );
}

/** Moves its children around `origin`, given in art units. */
export function Rig({ origin = [100, 100], style, children }: PropsWithChildren<{ origin?: Pt; style?: StyleProp<AnimatedStyle<ViewStyle>> }>) {
  return <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: `${origin[0] / 2}% ${origin[1] / 2}%` }, style]}>{children}</Animated.View>;
}

/** A still drawing covering `frame` of the art box. */
export const Ink = memo(function Ink({ frame = ROOMY, children }: { frame?: Frame; children: ReactNode }) {
  const { k } = useCanvas();
  const [x, y, w, h] = frame;
  return (
    <Svg viewBox={`${x} ${y} ${w} ${h}`} width={w * k} height={h * k} style={{ position: 'absolute', left: x * k, top: y * k }}>
      {children}
    </Svg>
  );
});

/** Gradient ids have to be unique across the page on the web. */
export function useInkId(): string {
  return `ink${useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
}

export interface Tone {
  /** Top and bottom of the silhouette. */
  body: readonly [string, string];
  rim: string;
  /** Engraved lines on the dark side. */
  line: string;
}

/** Vertical fade for a silhouette, so its foot sinks into the dark. */
export function Fade({ id, tone, from = 20, to = 196 }: { id: string; tone: Pick<Tone, 'body'>; from?: number; to?: number }) {
  return (
    <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={from} x2={0} y2={to}>
      <Stop offset={0} stopColor={tone.body[0]} />
      <Stop offset={1} stopColor={tone.body[1]} />
    </LinearGradient>
  );
}

/** A round glow that dies out at its edge. */
export function Glow({ id, at, r, color, strength = 0.6 }: { id: string; at: Pt; r: number; color: string; strength?: number }) {
  return (
    <RadialGradient id={id} gradientUnits="userSpaceOnUse" cx={at[0]} cy={at[1]} r={r}>
      <Stop offset={0} stopColor={color} stopOpacity={strength} />
      <Stop offset={0.45} stopColor={color} stopOpacity={strength * 0.35} />
      <Stop offset={1} stopColor={color} stopOpacity={0} />
    </RadialGradient>
  );
}

/**
 * A backlit solid. The shape is laid down once in the colour of the light and again, a hair to the right
 * and down, in the dark: what is left showing is a rim that is thick where the edge faces the light.
 */
export function Solid({ d, fill, rim, light = 2.2, transform }: { d: string; fill: string; rim: string; light?: number; transform?: string }) {
  return (
    <>
      <Path d={d} fill={rim} transform={transform} />
      <Path d={d} fill={fill} transform={`translate(${light} ${light * 0.7})${transform ? ` ${transform}` : ''}`} />
    </>
  );
}

/* ---------------------------------------------------------------- motion */

/** One loop drives every idle movement of a figure. Every period used with `wave` divides it, so it never jumps. */
const LOOP = 24;

export interface Pulse {
  /** Seconds into the loop. */
  t: SharedValue<number>;
  /** 1 while the figure is alive, 0 in calm mode. */
  live: SharedValue<number>;
  /** Keeps two figures side by side from moving in step. */
  offset: number;
}

export function usePulse(still = false): Pulse {
  const calm = useCalm() || still;
  const t = useSharedValue(0);
  const live = useSharedValue(calm ? 0 : 1);
  const id = useId();
  let hash = 7;
  for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;

  useEffect(() => {
    if (calm) {
      cancelAnimation(t);
      live.value = 0;
      return;
    }
    live.value = withTiming(1, { duration: 500 });
    t.value = 0;
    t.value = withRepeat(withTiming(LOOP, { duration: LOOP * 1000, easing: Easing.linear }), -1);
    return () => cancelAnimation(t);
  }, [calm, live, t]);

  return { t, live, offset: (hash % 240) / 10 };
}

/** -1 to 1 and back every `period` seconds. Use periods that divide 24. */
export function wave(pulse: Pulse, period: number, lag = 0): number {
  'worklet';
  return Math.sin(((pulse.t.value + pulse.offset) / period - lag) * Math.PI * 2) * pulse.live.value;
}

/** 0 with the eyes open, 1 when shut. A blink, a blink, a double blink, at uneven distances. */
export function blink(pulse: Pulse): number {
  'worklet';
  const now = (pulse.t.value + pulse.offset) % LOOP;
  const at = [1.9, 6.2, 6.55, 11.4, 16.8, 21.1];
  for (let i = 0; i < at.length; i++) {
    const into = now - at[i]!;
    if (into >= 0 && into < 0.18) return Math.sin((into / 0.18) * Math.PI) * pulse.live.value;
  }
  return 0;
}

/** Where idle eyes wander, -1 to 1: they rest, then dart, then rest. */
export function glance(pulse: Pulse): number {
  'worklet';
  const now = (pulse.t.value + pulse.offset) % LOOP;
  const ease = (from: number, to: number) => Math.min(1, Math.max(0, (now - from) / (to - from)));
  const left = ease(4, 4.12) - ease(5.6, 5.72);
  const right = ease(13, 13.12) - ease(15.2, 15.32);
  return (right - left) * pulse.live.value;
}

/** Syllables: opens and shuts unevenly while someone talks. 0 to 1. */
export function chatter(pulse: Pulse): number {
  'worklet';
  const now = pulse.t.value + pulse.offset;
  return Math.abs(Math.sin(now * Math.PI * 3.5) * 0.7 + Math.sin(now * Math.PI * 5.5) * 0.3);
}

export const SPRY = { mass: 1, stiffness: 190, damping: 11 } as const;
export const HEAVY = { mass: 1.4, stiffness: 120, damping: 13 } as const;

/** A value that springs to `target` whenever it changes, or jumps there in calm mode. */
export function useSprung(target: number, config: { mass: number; stiffness: number; damping: number } = SPRY, still = false): SharedValue<number> {
  const calm = useCalm() || still;
  const value = useSharedValue(target);
  useEffect(() => {
    value.value = calm ? target : withSpring(target, config);
  }, [calm, config, target, value]);
  return value;
}

/** Kicks from 1 back to 0 each time `key` changes. Hides the swap between two drawings of a mood. */
export function useKick(key: string | number, config: { mass: number; stiffness: number; damping: number } = SPRY, still = false): SharedValue<number> {
  const calm = useCalm() || still;
  const value = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (calm) return;
    value.value = 1;
    value.value = withSpring(0, config);
  }, [calm, config, key, value]);
  return value;
}

/** 1 while talking, eased at both ends so a mouth never snaps shut. */
export function useTalk(talking: boolean): SharedValue<number> {
  const amount = useSharedValue(0);
  useEffect(() => {
    amount.value = withTiming(talking ? 1 : 0, { duration: 140 });
  }, [amount, talking]);
  return amount;
}
