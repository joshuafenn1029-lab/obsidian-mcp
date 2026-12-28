import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useCalm } from '../../progression';
import { color, radius } from '../../theme';
import { mix, veil } from './ink';
import { COVER } from './layout';

export interface BarProps {
  /** 0 to 1. Changes animate. */
  value: number;
  tint?: string;
  height?: number;
  /** After a drop, the lost part lingers for a moment before draining. For health. */
  trail?: boolean;
  label: string;
}

export function Bar({ value, tint = color.lantern, height = 12, trail = false, label }: BarProps) {
  const calm = useCalm();
  const target = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  const level = useSharedValue(target);
  const ghost = useSharedValue(target);
  const before = useRef(target);

  useEffect(() => {
    const dropped = target < before.current;
    before.current = target;
    if (calm) {
      level.set(target);
      ghost.set(target);
      return;
    }
    level.set(withTiming(target, { duration: dropped ? 140 : 320, easing: Easing.out(Easing.cubic) }));
    ghost.set(dropped ? withDelay(450, withTiming(target, { duration: 520, easing: Easing.inOut(Easing.quad) })) : withTiming(target, { duration: 320 }));
  }, [target, calm, level, ghost]);

  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: level.get() }] }));
  const lost = useAnimatedStyle(() => ({ transform: [{ scaleX: ghost.get() }] }));

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }} style={[styles.groove, { height }]}>
      {trail ? <Animated.View style={[styles.fill, { backgroundColor: color.bone }, lost]} /> : null}
      <Animated.View style={[styles.fill, { backgroundColor: tint }, fill]}>
        <View style={[styles.shine, { backgroundColor: veil(mix(tint, '#FFFFFF', 0.6), 0.55), height: Math.max(1.5, height * 0.18), top: height * 0.16 }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  groove: {
    alignSelf: 'stretch',
    borderRadius: radius.round,
    overflow: 'hidden',
    backgroundColor: mix(color.lampblack, '#000000', 0.35),
    borderWidth: 1,
    borderColor: color.hairline,
  },
  fill: { ...COVER, transformOrigin: 'left' },
  shine: { position: 'absolute', left: 0, right: 0 },
});
