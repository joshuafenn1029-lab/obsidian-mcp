import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useCalm } from '../progression';

export interface Place {
  /** Middle of the feet. */
  x: number;
  y: number;
  size: number;
}

/** A square figure standing on a spot. When the spot or the size changes it walks there instead of jumping. */
export function Placed({ place, fresh, children }: { place: Place; /** Steps out of the dark when it first appears. */ fresh: boolean; children: ReactNode }) {
  const calm = useCalm();
  const { x, y, size } = place;
  const way = useSharedValue(0);
  const from = useSharedValue(place);
  const last = useRef(place);
  useLayoutEffect(() => {
    const before = last.current;
    last.current = place;
    if (calm || (before.x === x && before.y === y && before.size === size)) return;
    from.set(before);
    way.set(1);
    way.set(withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [place, x, y, size, calm, from, way]);
  const style = useAnimatedStyle(() => {
    const t = way.get();
    const old = from.get();
    return { transform: [{ translateX: (old.x - x) * t }, { translateY: (old.y - y) * t }, { scale: 1 + (old.size / size - 1) * t }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.spot, { left: x - size / 2, top: y - size, width: size, height: size }, style]}>
      <Animated.View entering={fresh && !calm ? FadeIn.duration(420) : undefined}>{children}</Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ spot: { position: 'absolute', transformOrigin: 'bottom' } });
