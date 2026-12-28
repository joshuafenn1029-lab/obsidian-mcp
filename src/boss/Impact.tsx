import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, type PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { veil } from '../components';
import { useCalm } from '../progression';
import { color } from '../theme';

export type Force = 'hit' | 'critical' | 'strike' | 'thud';

export interface Impact {
  jolt: SharedValue<number>;
  flash: SharedValue<number>;
  tint: SharedValue<number>;
  land: (force: Force) => void;
}

const KICK: Record<Force, number> = { hit: 3, critical: 7, strike: 11, thud: 8 };
const LIGHT: Record<Force, number> = { hit: 0, critical: 0.36, strike: 0.34, thud: 0 };

/** Shakes the screen and lights it up. Does nothing for players who asked for calm. */
export function useImpact(): Impact {
  const calm = useCalm();
  const jolt = useSharedValue(0);
  const flash = useSharedValue(0);
  const tint = useSharedValue(0);
  const land = useCallback((force: Force) => {
    if (calm) return;
    const kick = KICK[force];
    jolt.set(withSequence(
      withTiming(kick, { duration: 34 }), withTiming(-kick * 0.8, { duration: 52 }), withTiming(kick * 0.55, { duration: 52 }),
      withTiming(-kick * 0.3, { duration: 52 }), withTiming(kick * 0.12, { duration: 48 }), withTiming(0, { duration: 44 }),
    ));
    tint.set(force === 'strike' ? 1 : 0);
    flash.set(withSequence(withTiming(LIGHT[force], { duration: 30 }), withTiming(0, { duration: force === 'critical' ? 420 : 300 })));
  }, [calm, jolt, flash, tint]);
  return { jolt, flash, tint, land };
}

/** Everything inside is thrown about by the impact. */
export function Shaken({ impact, children }: PropsWithChildren<{ impact: Impact }>) {
  const { jolt } = impact;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: jolt.get() }, { translateY: jolt.get() * -0.55 }, { rotate: `${jolt.get() * 0.045}deg` }] }));
  return <Animated.View style={[styles.fill, style]}>{children}</Animated.View>;
}

/** The light of it, over everything. */
export function Flash({ impact }: { impact: Impact }) {
  const { flash, tint } = impact;
  const gold = useAnimatedStyle(() => ({ opacity: tint.get() === 0 ? flash.get() : 0 }));
  const red = useAnimatedStyle(() => ({ opacity: tint.get() === 1 ? flash.get() : 0 }));
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.light, { backgroundColor: color.lanternGlow }, gold]} />
      <Animated.View pointerEvents="none" style={[styles.light, { backgroundColor: color.wax }, red]} />
    </>
  );
}

const RED = [veil(color.wax, 0.85), veil(color.wax, 0)] as const;

/** The edges redden as the blow comes closer, for eyes that are on the board and not on the bar. */
export function Dread({ level }: { level: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: interpolate(level.get(), [0.6, 1], [0, 0.75], 'clamp') }));
  return (
    <Animated.View pointerEvents="none" style={[styles.light, style]}>
      <LinearGradient colors={RED} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.leftEdge} />
      <LinearGradient colors={RED} start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }} style={styles.rightEdge} />
      <LinearGradient colors={RED} style={styles.topEdge} />
      <LinearGradient colors={RED} start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }} style={styles.bottomEdge} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  leftEdge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 34 },
  rightEdge: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 34 },
  topEdge: { position: 'absolute', left: 0, right: 0, top: 0, height: 60 },
  bottomEdge: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 60 },
  fill: { flex: 1 },
  light: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 35 },
});
