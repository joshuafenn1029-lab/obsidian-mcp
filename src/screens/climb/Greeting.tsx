import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Speech, remark } from '../../coach';
import { useCalm } from '../../progression';
import { space } from '../../theme';

const WIDTH = 288;
const WAIT = 700;
const STAY = 6500;
/** Scrolling this far away means the player has better things to do. */
const LEFT = 60;

/** He says hello once each time the game is opened, not each time the map is. */
let greeted = false;

export interface GreetingProps {
  /** Above this point on the screen he is not heard: that is where the counters are. */
  ceiling: number;
  /** Where the bubble ends, just above his call. */
  floor: number;
  /** Middle of the figure. */
  x: number;
  width: number;
  scroll: SharedValue<number>;
  ready: boolean;
}

export const Greeting = memo(function Greeting({ ceiling, floor, x, width, scroll, ready }: GreetingProps) {
  const calm = useCalm();
  const [line, setLine] = useState<string | null>(null);
  const [height, setHeight] = useState(0);
  const room = floor - ceiling;
  const [from, setFrom] = useState(0);

  useEffect(() => {
    if (!ready || greeted) return;
    const hello = setTimeout(() => {
      greeted = true;
      setFrom(scroll.get());
      setLine(remark('greeting'));
    }, WAIT);
    return () => clearTimeout(hello);
  }, [ready, scroll]);

  useEffect(() => {
    if (!line) return;
    const goodbye = setTimeout(() => setLine(null), ready ? STAY : 0);
    return () => clearTimeout(goodbye);
  }, [line, ready]);

  useAnimatedReaction(
    () => Math.abs(scroll.get() - from) > LEFT,
    (left, before) => {
      if (left && before === false) scheduleOnRN(setLine, null);
    },
  );

  if (!line) return null;
  const bubble = Math.min(WIDTH, width - space.l * 2);
  const left = Math.max(space.l, Math.min(width - bubble - space.l, x - bubble / 2));
  return (
    <Animated.View
      entering={calm ? undefined : FadeIn.duration(200)}
      exiting={calm ? undefined : FadeOut.duration(300)}
      pointerEvents="box-none"
      style={[styles.bubble, { width: bubble, left, top: floor - height }]}
    >
      <View
        style={{ opacity: height ? 1 : 0 }}
        onLayout={(event) => {
          const needed = event.nativeEvent.layout.height;
          // Very large text on a very small phone: better silent than in the way of his call.
          if (needed > room) setLine(null);
          else setHeight(needed);
        }}
      >
        <Speech text={line} who="coach" mood="happy" portrait={false} />
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({ bubble: { position: 'absolute', zIndex: 12 } });
