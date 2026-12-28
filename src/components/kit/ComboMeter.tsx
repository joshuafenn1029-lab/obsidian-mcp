import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { comboMultiplier, useCalm } from '../../progression';
import { Txt, color } from '../../theme';
import { dice } from './dice';
import { veil } from './ink';
import { COVER } from './layout';
import { Sunburst } from './Sunburst';

/** Where each multiplier starts. */
const STEPS = [0, 3, 6, 10];

const FLAME = 'M12.400 1.800c.8 3.700 5.800 5.900 5.800 11.700a6.200 6.200 0 0 1-12.400 0c0-2.700 1.300-4.300 2.600-5.700.1 1.800.8 2.900 1.800 3.300-.5-3.300.2-6.700 2.200-9.300Z';
const CORE = 'M12.200 11.500c.4 1.600 2.500 2.300 2.500 4.500a2.700 2.700 0 0 1-5.400 0c0-1.900 1.900-2.500 2.900-4.500Z';

export const comboStage = (combo: number): number => STEPS.reduce((stage, from, i) => (combo >= from ? i : stage), 0);

export const multiplierText = (multiplier: number): string => `x${multiplier}`;

function arc(from: number, to: number): string {
  const at = (turn: number) => `${(24 + Math.sin(turn * Math.PI * 2) * 20.5).toFixed(2)} ${(24 - Math.cos(turn * Math.PI * 2) * 20.5).toFixed(2)}`;
  return `M${at(from)}A20.500 20.500 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(to)}`;
}

/** A flame in a ring. The ring fills towards the next multiplier; the flame grows each time it gets there. */
export const ComboMeter = memo(function ComboMeter({ combo, size = 46 }: { combo: number; size?: number }) {
  const calm = useCalm();
  const stage = comboStage(combo);
  const start = STEPS[stage]!;
  const goal = STEPS[stage + 1];
  const parts = goal === undefined ? 1 : goal - start;
  const lit = goal === undefined ? 1 : combo - start;
  const kick = useSharedValue(1);
  const before = useRef(combo);
  const [lost, setLost] = useState(0);

  useEffect(() => {
    const was = before.current;
    before.current = combo;
    if (calm || combo === was) return;
    if (combo > was) kick.set(withSequence(withTiming(comboStage(combo) > comboStage(was) ? 1.45 : 1.16, { duration: 90 }), withSpring(1, { duration: 460, dampingRatio: 0.42 })));
    else if (comboStage(was) > 0) setLost((n) => n + 1);
  }, [combo, calm, kick]);

  const kicking = useAnimatedStyle(() => ({ transform: [{ scale: kick.get() }] }));
  const multiplier = comboMultiplier(combo);
  const flame = size * (stage === 0 ? 0.5 : 0.62 + stage * 0.07);

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={combo === 0 ? 'No combo yet' : `${combo} in a row${multiplier > 1 ? `, XP times ${multiplier}` : ''}`}
      style={[{ width: size, height: size }, kicking]}
    >
      <Svg width={size} height={size} viewBox="0 0 48 48" style={styles.layer}>
        {goal === undefined ? (
          <Circle cx={24} cy={24} r={20.5} stroke={color.lanternGlow} strokeWidth={3.4} fill="none" />
        ) : (
          Array.from({ length: parts }, (_, i) => (
            <Path
              key={`${stage}-${i}`}
              d={arc((i + 0.09) / parts, (i + 0.91) / parts)}
              stroke={i < lit ? color.lantern : color.hairline}
              strokeWidth={3.4}
              strokeLinecap="round"
              fill="none"
            />
          ))
        )}
      </Svg>
      <View style={styles.middle}>
        <Svg width={flame} height={flame} viewBox="0 0 24 24" style={stage ? { marginTop: -size * 0.1 } : null}>
          <Path
            d={FLAME}
            fill={stage === 0 ? (combo ? color.lanternDeep : 'none') : stage === 3 ? color.lanternGlow : color.lantern}
            stroke={combo ? 'none' : color.hairline}
            strokeWidth={1.8}
          />
          {combo ? <Path d={CORE} fill={stage === 0 ? color.lantern : stage === 3 ? '#FFFFFF' : color.lanternGlow} /> : null}
        </Svg>
      </View>
      {stage > 0 ? (
        <View style={styles.tag}>
          <Txt variant="small" tint={color.lampblack} style={styles.tagText} maxFontSizeMultiplier={1}>
            {multiplierText(multiplier)}
          </Txt>
        </View>
      ) : null}
      {lost ? <Smoke key={lost} size={size} /> : null}
    </Animated.View>
  );
});

/** The flame going out. */
function Smoke({ size }: { size: number }) {
  const up = useSharedValue(0);
  useEffect(() => {
    up.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
  }, [up]);
  const rising = useAnimatedStyle(() => ({ opacity: 0.8 * (1 - up.get()), transform: [{ translateY: -up.get() * size * 0.7 }, { scale: 0.7 + up.get() * 0.9 }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.middle, rising]}>
      <Svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24">
        <Path d="M12 20c-5-3 4-6 0-10s2-6 0-8" stroke={color.moon} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

const WORDS: Record<number, string> = { 1.5: 'Three in a row', 2: 'Six in a row', 3: 'Ten in a row' };

/** The multiplier stamped across the screen for a second, whenever a new one is reached. Remount it with a new key. */
export function ComboStamp({ multiplier, top }: { multiplier: number; top: number }) {
  const calm = useCalm();
  const { width } = useWindowDimensions();
  const land = useSharedValue(calm ? 1 : 0);
  const leave = useSharedValue(0);
  useEffect(() => {
    if (!calm) land.set(withSpring(1, { duration: 420, dampingRatio: 0.5 }));
    leave.set(withDelay(1050, withTiming(1, { duration: 260 })));
  }, [land, leave, calm]);
  const number = useAnimatedStyle(() => ({ opacity: Math.min(1, land.get() * 2) * (1 - leave.get()), transform: [{ scale: 2.6 - land.get() * 1.6 }, { rotate: '-6deg' }] }));
  const rays = useAnimatedStyle(() => ({
    opacity: Math.min(1, land.get()) * (1 - leave.get()) * 0.9,
    transform: [{ scale: 0.4 + land.get() * 0.6 + leave.get() * 0.4 }, { rotate: `${land.get() * 24}deg` }],
  }));
  const size = Math.min(width, 420) * (0.84 + multiplier * 0.08);
  return (
    <View pointerEvents="none" style={[styles.stamp, { top: top - size / 2, height: size }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.rays, rays]}>
        <Sunburst size={size} tint={multiplier >= 3 ? color.lanternGlow : color.lantern} opacity={0.85} />
      </Animated.View>
      <Animated.View style={[styles.number, number]}>
        <View style={[styles.medal, { width: size * 0.56, height: size * 0.56, borderRadius: size * 0.28 }]} />
        <Txt variant="banner" tint={color.lanternGlow} style={[styles.big, { fontSize: size * 0.2, lineHeight: size * 0.23 }]}>
          {multiplierText(multiplier)}
        </Txt>
        <Txt variant="name" tint={color.bone} center style={{ maxWidth: size * 0.4 }}>
          {WORDS[multiplier] ?? ''}
        </Txt>
      </Animated.View>
    </View>
  );
}

const EMBERS = (() => {
  const roll = dice(31);
  return Array.from({ length: 18 }, (_, i) => ({
    left: i % 2 === 0,
    inset: roll(1, 26),
    size: roll(3, 6.5),
    reach: roll(0.4, 0.9),
    seconds: roll(3.2, 5.6),
    delay: roll(0, 4),
    sway: roll(-16, 16),
    bright: roll() > 0.5,
  }));
})();

const HEAT = [0, 0.22, 0.36, 0.55];
const SPARKS = [0, 6, 11, 18];

/** The edges of the screen catch the light of the combo, and sparks rise along them. Never over the board. */
export const Embers = memo(function Embers({ combo }: { combo: number }) {
  const calm = useCalm();
  const { height } = useWindowDimensions();
  const stage = comboStage(combo);
  if (stage === 0) return null;
  const warm = veil(stage === 3 ? color.lanternGlow : color.lantern, HEAT[stage]!);
  const none = veil(color.lantern, 0);
  return (
    <Animated.View exiting={calm ? undefined : FadeOut.duration(500)} pointerEvents="none" style={styles.layer}>
      <Animated.View key={stage} entering={calm ? undefined : FadeIn.duration(600)} style={styles.layer}>
        <Animated.View style={[styles.layer, calm ? null : BREATHING]}>
          <LinearGradient colors={[warm, none]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[styles.edge, { left: 0 }]} />
          <LinearGradient colors={[none, warm]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[styles.edge, { right: 0 }]} />
        </Animated.View>
      </Animated.View>
      {calm
        ? null
        : EMBERS.slice(0, SPARKS[stage]).map((ember, i) => (
            <Animated.View
              key={i}
              style={[
                styles.ember,
                ember.left ? { left: ember.inset } : { right: ember.inset },
                { width: ember.size, height: ember.size, backgroundColor: ember.bright ? color.lanternGlow : color.lantern },
                {
                  animationName: {
                    '0%': { opacity: 0, transform: [{ translateY: 0 }, { translateX: 0 }, { rotate: '45deg' }] },
                    '12%': { opacity: 1 },
                    '100%': { opacity: 0, transform: [{ translateY: -height * ember.reach }, { translateX: ember.sway }, { rotate: '225deg' }] },
                  },
                  animationDuration: `${ember.seconds}s`,
                  animationDelay: `${ember.delay}s`,
                  animationIterationCount: 'infinite',
                  animationTimingFunction: 'ease-out',
                },
              ]}
            />
          ))}
    </Animated.View>
  );
});

const BREATHING = {
  animationName: { from: { opacity: 0.55 }, to: { opacity: 1 } },
  animationDuration: '1.6s',
  animationDirection: 'alternate',
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
} as const;

const styles = StyleSheet.create({
  layer: COVER,
  middle: { ...COVER, alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute', bottom: -5, alignSelf: 'center', backgroundColor: color.lantern, borderRadius: 5, paddingHorizontal: 5, minWidth: 28, alignItems: 'center' },
  tagText: { fontSize: 13, lineHeight: 16 },
  stamp: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 45 },
  rays: { ...COVER, alignItems: 'center', justifyContent: 'center' },
  number: { alignItems: 'center', justifyContent: 'center' },
  medal: { position: 'absolute', backgroundColor: veil(color.lampblack, 0.93), borderWidth: 3, borderColor: color.lantern },
  big: { marginTop: -4 },
  ember: { position: 'absolute', bottom: 0, opacity: 0 },
  edge: { position: 'absolute', top: 0, bottom: 0, width: 30 },
});
