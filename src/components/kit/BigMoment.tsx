import { useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { juice, type JuiceEvent } from '../../audio';
import { useCalm } from '../../progression';
import { MAX_WIDTH, Txt, color, space } from '../../theme';
import { RUINS } from '../scenery/shapes';
import { Glow } from './Glow';
import { mix, veil } from './ink';
import { COVER } from './layout';
import { Sunburst } from './Sunburst';

export interface BigMomentProps {
  kind: 'arrival' | 'toppled' | 'victory' | 'phase';
  title: string;
  subtitle?: string;
  /** Called when it ends or is tapped away. */
  onDone: () => void;
  /** One line from the narrator, under everything else. */
  story?: string;
  /** Plays no sound of its own. */
  quiet?: boolean;
  /** An arrival that begins in the dark, instead of the dark closing in first. */
  cut?: boolean;
}

/** Milliseconds: coming in, staying, going. */
const TIMES = { arrival: [900, 1500, 750], toppled: [900, 1150, 350], victory: [700, 1300, 400], phase: [600, 1150, 350] } as const;
const SOUNDS: Record<BigMomentProps['kind'], JuiceEvent> = { arrival: 'arrival', toppled: 'toppled', victory: 'victory', phase: 'boss-phase' };
const INKS = { arrival: color.lanternGlow, toppled: color.waxBright, victory: color.lanternGlow, phase: color.bone } as const;

/** One wide, slow title over everything. */
export function BigMoment({ kind, title, subtitle, story, quiet = false, cut = false, onDone }: BigMomentProps) {
  const calm = useCalm();
  const enter = useSharedValue(calm ? 1 : 0);
  const exit = useSharedValue(0);
  const over = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;
  const [coming, staying, going] = TIMES[kind];

  const finish = useCallback(
    (fast: boolean) => {
      if (over.current) return;
      over.current = true;
      if (calm) {
        done.current();
        return;
      }
      const time = fast ? Math.min(going, 260) : going;
      exit.set(withTiming(1, { duration: time, easing: Easing.inOut(Easing.cubic) }));
      setTimeout(() => done.current(), time);
    },
    [calm, exit, going],
  );

  useEffect(() => {
    if (!quiet) juice(SOUNDS[kind]);
    AccessibilityInfo.announceForAccessibility([title, subtitle, story].filter(Boolean).join('. '));
    if (!calm) enter.set(withTiming(1, { duration: coming, easing: Easing.out(Easing.cubic) }));
    const timer = setTimeout(() => finish(false), coming + staying + (story ? 900 : 0));
    return () => clearTimeout(timer);
    // Plays once, from the moment it appears.
  }, []);

  const title_ = useAnimatedStyle(() => ({
    opacity: interpolate(enter.get(), [0.1, 0.7], [0, 1], 'clamp') * interpolate(exit.get(), [0, 0.5], [1, 0], 'clamp'),
    transform: [{ translateY: interpolate(enter.get(), [0, 1], [14, 0]) }, { scale: interpolate(enter.get(), [0, 1], [0.94, 1]) }],
  }));
  const after = useAnimatedStyle(() => ({
    opacity: interpolate(enter.get(), [0.6, 1], [0, 1], 'clamp') * interpolate(exit.get(), [0, 0.5], [1, 0], 'clamp'),
  }));
  const rule = useAnimatedStyle(() => ({
    opacity: interpolate(exit.get(), [0, 0.5], [1, 0], 'clamp'),
    transform: [{ scaleX: interpolate(enter.get(), [0.3, 1], [0, 1], 'clamp') }],
  }));

  return (
    <View style={styles.cover} accessibilityViewIsModal>
      {kind === 'arrival' ? <Doors enter={enter} exit={exit} cut={cut || calm} /> : <Dark kind={kind} enter={enter} exit={exit} />}
      <Pressable
        style={styles.touch}
        onPress={() => finish(true)}
        accessibilityRole="button"
        accessibilityLabel={[title, subtitle, story].filter(Boolean).join('. ')}
        accessibilityHint="Goes on"
      >
        <View style={styles.column}>
          {kind === 'toppled' ? <FallingPawn enter={enter} exit={exit} /> : null}
          <Animated.View style={title_}>
            <Txt variant="banner" tint={INKS[kind]} center>
              {title}
            </Txt>
          </Animated.View>
          <Animated.View style={[styles.rule, rule]}>
            <View style={[styles.line, { backgroundColor: veil(INKS[kind], 0.5) }]} />
            <View style={[styles.square, { backgroundColor: INKS[kind] }]} />
            <View style={[styles.line, { backgroundColor: veil(INKS[kind], 0.5) }]} />
          </Animated.View>
          {subtitle ? (
            <Animated.View style={after}>
              <Txt variant="name" tint={color.bone} center>
                {subtitle}
              </Txt>
            </Animated.View>
          ) : null}
          {story ? (
            <Animated.View style={[styles.story, after]}>
              <Txt variant="story" tint={color.boneDim} center>
                {story}
              </Txt>
            </Animated.View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

interface Phase {
  enter: SharedValue<number>;
  exit: SharedValue<number>;
}

/** Everything is dark, and then the dark opens down the middle. */
function Doors({ enter, exit, cut }: Phase & { cut: boolean }) {
  const { width } = useWindowDimensions();
  const left = useAnimatedStyle(() => ({ opacity: cut ? 1 : Math.min(1, enter.get() * 3), transform: [{ translateX: -exit.get() * (width / 2 + 4) }] }));
  const right = useAnimatedStyle(() => ({ opacity: cut ? 1 : Math.min(1, enter.get() * 3), transform: [{ translateX: exit.get() * (width / 2 + 4) }] }));
  const seam = useAnimatedStyle(() => ({ opacity: interpolate(exit.get(), [0, 0.08, 1], [0, 1, 0.2]) }));
  return (
    <>
      <Animated.View style={[styles.door, { left: 0, width: width / 2 + 1 }, left]}>
        <Animated.View style={[styles.seam, { right: 0 }, seam]} />
      </Animated.View>
      <Animated.View style={[styles.door, { right: 0, width: width / 2 + 1 }, right]}>
        <Animated.View style={[styles.seam, { left: 0 }, seam]} />
      </Animated.View>
    </>
  );
}

function Dark({ kind, enter, exit }: Phase & { kind: Exclude<BigMomentProps['kind'], 'arrival'> }) {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width * 1.75, 800);
  const shade = kind === 'toppled' ? mix(color.lampblack, color.waxDeep, 0.28) : color.lampblack;
  const dark = useAnimatedStyle(() => ({ opacity: interpolate(enter.get(), [0, 0.45], [0, 0.92], 'clamp') * (1 - exit.get()) }));
  const burst = useAnimatedStyle(() => ({
    opacity: interpolate(enter.get(), [0.15, 1], [0, 1], 'clamp') * (1 - exit.get()),
    transform: [{ scale: interpolate(enter.get(), [0, 1], [0.6, 1]) + exit.get() * 0.1 }, { rotate: `${interpolate(enter.get(), [0, 1], [-14, 0])}deg` }],
  }));
  const slash = useAnimatedStyle(() => ({
    opacity: 1 - exit.get(),
    transform: [{ rotate: '-7deg' }, { scaleX: interpolate(enter.get(), [0, 0.6], [0, 1], 'clamp') }, { scaleY: interpolate(enter.get(), [0.2, 1], [0.4, 1], 'clamp') }],
  }));
  return (
    <>
      <Animated.View style={[styles.cover, { backgroundColor: shade }, dark]} />
      {kind === 'victory' ? (
        <Animated.View style={[styles.free, { width: size, height: size, left: (width - size) / 2, top: (height - size) / 2 }, burst]}>
          <Glow width={size} tint={color.lantern} strength={0.38} style={styles.cover} />
          <Sunburst size={size} opacity={0.32} />
        </Animated.View>
      ) : null}
      {kind === 'phase' ? <Animated.View style={[styles.slash, { top: height / 2 - 120, left: -width * 0.15, width: width * 1.3 }, slash]} /> : null}
    </>
  );
}

/** You, going over. */
function FallingPawn({ enter, exit }: Phase) {
  const fall = useSharedValue(0);
  const calm = useCalm();
  useEffect(() => {
    fall.set(calm ? 1 : withDelay(260, withTiming(1, { duration: 760, easing: Easing.bounce })));
  }, [fall, calm]);
  const falling = useAnimatedStyle(() => ({
    opacity: interpolate(enter.get(), [0, 0.3], [0, 1], 'clamp') * (1 - exit.get()),
    transform: [{ translateX: -fall.get() * 58 }, { rotate: `${fall.get() * 84}deg` }],
  }));
  return (
    <Animated.View style={[styles.pawn, falling]}>
      <Svg width={72} height={108} viewBox="16 56 84 146">
        <Path d={RUINS.p.body} fill={color.waxBright} transform="translate(2.4 -1)" />
        <Path d={RUINS.p.body} fill={mix(color.waxDeep, color.lampblack, 0.35)} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { ...COVER, zIndex: 50 },
  free: { position: 'absolute', zIndex: 50 },
  touch: { ...COVER, zIndex: 51, alignItems: 'center', justifyContent: 'center' },
  column: { width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: space.xl, alignItems: 'center' },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: space.m },
  line: { width: 74, height: 1 },
  square: { width: 7, height: 7, transform: [{ rotate: '45deg' }] },
  story: { marginTop: space.l, maxWidth: 380 },
  door: { position: 'absolute', top: 0, bottom: 0, backgroundColor: color.lampblack, zIndex: 50 },
  seam: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: color.lanternGlow },
  slash: { position: 'absolute', height: 240, backgroundColor: mix(color.waxDeep, color.lampblack, 0.2), borderTopWidth: 2, borderBottomWidth: 2, borderColor: color.wax, zIndex: 50 },
  pawn: { marginBottom: space.l, transformOrigin: 'bottom right' },
});
