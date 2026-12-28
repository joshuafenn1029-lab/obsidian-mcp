import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { juice } from '../../audio';
import { mix, veil } from '../../components';
import { useCalm } from '../../progression';
import { color } from '../../theme';
import type { Stars as Count } from '../../types/progress';

/** Cut like a compass rose: every point has a light side and a dark one. */
const POINTS = Array.from({ length: 5 }, (_, i) => {
  const at = (turn: number, reach: number) => `${(50 + Math.sin(turn) * reach).toFixed(1)} ${(52 - Math.cos(turn) * reach).toFixed(1)}`;
  const tip = (i / 5) * Math.PI * 2;
  const step = Math.PI / 5;
  return { light: `M50 52L${at(tip - step, 20)}L${at(tip, 48)}Z`, dark: `M50 52L${at(tip, 48)}L${at(tip + step, 20)}Z` };
});
const LIGHT = POINTS.map((p) => p.light).join('');
const DARK = POINTS.map((p) => p.dark).join('');

/** Milliseconds between two landings. */
export const STAR_GAP = 380;

/** Three places for stars. The ones that were earned come down one by one and land hard. */
export function Stars({ count, size }: { count: Count; size: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${count} of 3 stars`} style={styles.row}>
      {[0, 1, 2].map((i) => {
        const big = i === 1 ? size * 1.24 : size;
        return (
          <View key={i} style={{ width: big, height: big, marginBottom: i === 1 ? size * 0.3 : 0, transform: [{ rotate: `${(i - 1) * 12}deg` }] }}>
            <Svg width={big} height={big} viewBox="0 0 100 100" style={styles.layer}>
              <Path d={LIGHT + DARK} fill={veil(color.lampblack, 0.55)} stroke={veil(color.bone, 0.35)} strokeWidth={1.6} strokeLinejoin="round" />
            </Svg>
            {i < count ? <Falling size={big} order={i} /> : null}
          </View>
        );
      })}
    </View>
  );
}

function Falling({ size, order }: { size: number; order: number }) {
  const calm = useCalm();
  const fall = useSharedValue(calm ? 1 : 0);
  const ring = useSharedValue(calm ? 1 : 0);
  const wait = 250 + order * STAR_GAP;

  useEffect(() => {
    if (calm) return;
    fall.set(withDelay(wait, withSequence(withTiming(0.96, { duration: 260, easing: Easing.in(Easing.quad) }), withSpring(1, { duration: 380, dampingRatio: 0.35 }))));
    ring.set(withDelay(wait + 250, withTiming(1, { duration: 460, easing: Easing.out(Easing.quad) })));
    const thud = setTimeout(() => juice('star'), wait + 240);
    return () => clearTimeout(thud);
  }, [calm, fall, ring, wait]);

  const falling = useAnimatedStyle(() => ({
    opacity: Math.min(1, fall.get() * 3),
    transform: [{ translateY: (fall.get() - 1) * size * 1.6 }, { scale: 2.1 - fall.get() * 1.1 }, { rotate: `${(1 - fall.get()) * (order % 2 ? 70 : -70)}deg` }],
  }));
  const shock = useAnimatedStyle(() => ({ opacity: ring.get() === 0 ? 0 : (1 - ring.get()) * 0.8, transform: [{ scale: 0.5 + ring.get() * 1.2 }] }));

  return (
    <>
      {calm ? null : <Animated.View style={[styles.layer, styles.shock, { borderRadius: size }, shock]} />}
      <Animated.View style={[styles.layer, falling]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Path d={LIGHT} fill={color.lanternGlow} />
          <Path d={DARK} fill={mix(color.lantern, color.lanternDeep, 0.18)} />
        </Svg>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6 },
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  shock: { borderWidth: 3, borderColor: color.lanternGlow, opacity: 0 },
});
