import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { MAX_HEARTS, useCalm } from '../../progression';
import { Txt, color } from '../../theme';
import { mix, veil } from './ink';
import { COVER } from './layout';

const WHOLE = 'M12 21C5.4 15.8 2.4 12.2 2.4 8.3 2.4 5.2 4.8 3 7.5 3c1.9 0 3.5 1 4.5 2.8C13 4 14.6 3 16.5 3c2.7 0 5.1 2.2 5.1 5.3 0 3.9-3 7.5-9.6 12.7Z';
const LEFT = 'M12 5.8C11 4 9.4 3 7.5 3 4.8 3 2.4 5.2 2.4 8.3c0 3.9 3 7.5 9.6 12.7l1.2-4.2-2.6-2.6 2.9-3.4L11.1 8Z';
const RIGHT = 'M12 5.8C13 4 14.6 3 16.5 3c2.7 0 5.1 2.2 5.1 5.3 0 3.9-3 7.5-9.6 12.7l1.2-4.2-2.6-2.6 2.9-3.4L11.1 8Z';
const GLEAM = 'M5.2 8.2c.1-1.5 1-2.4 2.4-2.5';

/** Hearts out of five, with a loss animation. */
export function Hearts({ count, size = 20 }: { count: number; size?: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${count} of ${MAX_HEARTS} hearts`} style={[styles.row, { gap: Math.round(size * 0.14) }]}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => (
        <Heart key={i} full={i < count} size={size} />
      ))}
    </View>
  );
}

/** One heart and a number, where five would not fit. */
export function HeartCount({ count, size = 22 }: { count: number; size?: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${count} of ${MAX_HEARTS} hearts`} style={styles.count}>
      <Heart full={count > 0} size={size} losses={MAX_HEARTS - count} />
      <Txt variant="label" tint={count > 0 ? color.bone : color.waxBright}>
        {count}
      </Txt>
    </View>
  );
}

/** `losses` going up breaks the heart even though it stays full, for the counting version. */
function Heart({ full, size, losses = 0 }: { full: boolean; size: number; losses?: number }) {
  const calm = useCalm();
  const beat = useSharedValue(1);
  const before = useRef({ full, losses });
  const [breaking, setBreaking] = useState(0);
  const clear = useCallback(() => setBreaking(0), []);

  useEffect(() => {
    const was = before.current;
    before.current = { full, losses };
    if (calm) return;
    if ((was.full && !full) || losses > was.losses) setBreaking((n) => n + 1);
    else if ((!was.full && full) || losses < was.losses) {
      beat.set(0.3);
      beat.set(withSpring(1, { duration: 420, dampingRatio: 0.45 }));
    }
  }, [full, losses, calm, beat]);

  const beating = useAnimatedStyle(() => ({ transform: [{ scale: beat.get() }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" style={styles.layer}>
        <Path d={WHOLE} fill={mix(color.lampblack, '#000000', 0.3)} stroke={color.hairline} strokeWidth={1.4} />
      </Svg>
      {full ? (
        <Animated.View style={[styles.layer, beating]}>
          <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path d={WHOLE} fill={color.wax} stroke={mix(color.wax, color.waxBright, 0.45)} strokeWidth={1.2} />
            <Path d={GLEAM} stroke={veil('#FFFFFF', 0.65)} strokeWidth={1.7} strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>
      ) : null}
      {breaking > 0 ? <BrokenHeart key={breaking} size={size} onGone={clear} /> : null}
    </View>
  );
}

function BrokenHeart({ size, onGone }: { size: number; onGone: () => void }) {
  const swell = useSharedValue(1);
  const fall = useSharedValue(0);
  useEffect(() => {
    swell.set(withSequence(withTiming(1.5, { duration: 110 }), withTiming(1.25, { duration: 90 })));
    fall.set(
      withDelay(
        170,
        withTiming(1, { duration: 620, easing: Easing.in(Easing.quad) }, (finished) => {
          if (finished) scheduleOnRN(onGone);
        }),
      ),
    );
  }, [swell, fall, onGone]);
  const left = useAnimatedStyle(() => ({
    opacity: 1 - fall.get() ** 3,
    transform: [{ translateX: -fall.get() * size * 0.42 }, { translateY: fall.get() * size * 1.1 }, { rotate: `${-fall.get() * 52}deg` }, { scale: swell.get() }],
  }));
  const right = useAnimatedStyle(() => ({
    opacity: 1 - fall.get() ** 3,
    transform: [{ translateX: fall.get() * size * 0.42 }, { translateY: fall.get() * size * 1.35 }, { rotate: `${fall.get() * 64}deg` }, { scale: swell.get() }],
  }));
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.layer, left]}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={LEFT} fill={color.waxBright} />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.layer, right]}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={RIGHT} fill={color.waxBright} />
        </Svg>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  count: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  layer: COVER,
});
