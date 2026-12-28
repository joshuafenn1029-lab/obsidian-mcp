/** Words, numbers and sparks that jump off a blow the moment it lands. */
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { veil } from '../components';
import { useCalm } from '../progression';
import { Icon, Txt, color, radius, space } from '../theme';
import { Shards } from './Shards';
import type { Blow } from './fight';
import type { Place } from './Placed';

/** Mount it with a new key for every blow. */
export function Pops({ blow, boss, pips }: { blow: Blow; boss: Place; /** Where the player's health is, from the bottom left of the stage. */ pips: { x: number; y: number } }) {
  const calm = useCalm();
  const middle = { left: boss.x, top: boss.y - boss.size * 0.55 };
  switch (blow.kind) {
    case 'hit': return (
      <>
        {calm ? null : <Sparks at={middle} reach={boss.size * (blow.critical ? 0.95 : 0.55)} tint={blow.critical ? color.lanternGlow : color.moon} />}
        {blow.critical ? <Stamp at={middle}><Icon name="zap" size={22} color={color.lampblack} filled /><Txt variant="name" tint={color.lampblack} accessibilityRole="none">Critical hit</Txt></Stamp> : null}
      </>
    );
    case 'strike': return <Number at={pips} text={`-${blow.damage}`} tint={color.waxBright} />;
    case 'tea': return <Number at={pips} text={`+${blow.healed}`} tint={color.verdigrisBright} />;
  }
}

function Sparks({ at, reach, tint }: { at: { left: number; top: number }; reach: number; tint: string }) {
  const flight = useSharedValue(0);
  useEffect(() => {
    flight.set(withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) }));
  }, [flight]);
  return <View pointerEvents="none" style={[styles.spot, at]}><Shards flight={flight} reach={reach} tint={tint} /></View>;
}

function Stamp({ at, children }: { at: { left: number; top: number }; children: ReactNode }) {
  const calm = useCalm();
  const land = useSharedValue(calm ? 1 : 0);
  const leave = useSharedValue(0);
  useEffect(() => {
    if (!calm) land.set(withSpring(1, { duration: 380, dampingRatio: 0.45 }));
    leave.set(withDelay(720, withTiming(1, { duration: 200 })));
  }, [calm, land, leave]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, land.get() * 3) * (1 - leave.get()), transform: [{ scale: 2.2 - land.get() * 1.2 }, { rotate: '-5deg' }] }));
  return (
    <View pointerEvents="none" style={[styles.spot, at]}>
      <Animated.View style={[styles.stamp, style]}>{children}</Animated.View>
    </View>
  );
}

function Number({ at, text, tint }: { at: { x: number; y: number }; text: string; tint: string }) {
  const calm = useCalm();
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(withSequence(withTiming(0.35, { duration: 160, easing: Easing.out(Easing.back(3)) }), withDelay(320, withTiming(1, { duration: 420 }))));
  }, [rise]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(rise.get(), [0, 0.12, 0.6, 1], [0, 1, 1, 0]),
    transform: [{ translateY: calm ? 0 : -rise.get() * 40 }, { scale: calm ? 1 : interpolate(rise.get(), [0, 0.35], [0.6, 1.15], 'clamp') }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.number, { left: at.x, top: at.y }, style]}><Txt variant="title" tint={tint} accessibilityRole="none" style={styles.shadow}>{text}</Txt></Animated.View>;
}

const styles = StyleSheet.create({
  spot: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center', zIndex: 12 },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.l, paddingVertical: space.xs, borderRadius: radius.s, backgroundColor: color.lantern, width: 190, justifyContent: 'center' },
  number: { position: 'absolute', zIndex: 12 },
  shadow: { textShadowColor: veil(color.lampblack, 0.9), textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
});
