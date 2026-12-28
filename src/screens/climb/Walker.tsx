import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { juice } from '../../audio';
import { Portrait } from '../../coach';
import { Button, Glow, veil } from '../../components';
import { color } from '../../theme';
import type { Climb } from './path';

/** Milliseconds in the air. */
const HOP = 520;

export interface WalkerProps {
  climb: Climb;
  lesson: number;
  /** What the call over his head says, or null for none. */
  call: string | null;
  hint: string;
  calm: boolean;
  /** Nobody is looking. */
  still: boolean;
  onCall: () => void;
}

/** The middle of the square, or just inside the edge when a door is standing there. */
function standingAt({ spots, tile, flat }: Climb, lesson: number): { x: number; y: number } {
  const { x, y, door, previous } = spots[lesson - 1]!;
  if (door === 'great') return { x: x + previous * tile * 0.56, y: y + flat * 0.42 };
  if (door === 'elite') return { x: x + previous * tile * 0.28, y: y + flat * 0.2 };
  return { x, y: y + flat * 0.1 };
}

/** Sir Pawnsalot on your square. When the square changes he hops. */
export const Walker = memo(function Walker({ climb, lesson, call, hint, calm, still, onCall }: WalkerProps) {
  const { tile } = climb;
  const spot = standingAt(climb, lesson);
  const size = tile * 0.8;
  const box = tile * 1.7;
  const before = useRef(lesson);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const hop = useSharedValue(0);
  const [landed, setLanded] = useState(true);

  useEffect(() => {
    if (before.current === lesson) return;
    const from = standingAt(climb, before.current);
    const to = standingAt(climb, lesson);
    before.current = lesson;
    if (calm) return;
    dx.set(from.x - to.x);
    dy.set(from.y - to.y);
    dx.set(withTiming(0, { duration: HOP, easing: Easing.inOut(Easing.quad) }));
    dy.set(withTiming(0, { duration: HOP, easing: Easing.inOut(Easing.quad) }));
    hop.set(withSequence(withTiming(1, { duration: 250, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 270, easing: Easing.in(Easing.quad) })));
    setLanded(false);
    const landing = setTimeout(() => {
      juice('move');
      setLanded(true);
    }, HOP);
    return () => clearTimeout(landing);
  }, [lesson, climb, calm, dx, dy, hop]);

  const walking = useAnimatedStyle(() => ({ transform: [{ translateX: dx.get() }, { translateY: dy.get() - hop.get() * tile * 0.42 }] }));

  return (
    <>
      <View pointerEvents="none" style={[styles.free, { left: spot.x - tile * 1.25, top: spot.y - tile * 1.2 }]}>
        <Glow width={tile * 2.5} height={tile * 2} tint={color.lantern} strength={0.24} />
      </View>
      <Animated.View pointerEvents="none" style={[styles.figure, { left: spot.x - box / 2, top: spot.y - size, width: box }, walking]}>
        <Svg width={tile * 0.56} height={tile * 0.2} style={styles.shadow}>
          <Ellipse cx={tile * 0.28} cy={tile * 0.1} rx={tile * 0.27} ry={tile * 0.09} fill={veil(color.lampblack, 0.42)} />
        </Svg>
        <Portrait who="coach" mood="determined" size={size} />
      </Animated.View>
      {call && landed ? (
        <Animated.View
          style={[
            styles.call,
            { left: spot.x - 110, top: spot.y - size - 60 },
            calm || still
              ? null
              : {
                  animationName: { from: { transform: [{ translateY: 0 }] }, to: { transform: [{ translateY: -6 }] } },
                  animationDuration: '1.5s',
                  animationDirection: 'alternate',
                  animationIterationCount: 'infinite',
                  animationTimingFunction: 'ease-in-out',
                },
          ]}
          pointerEvents="box-none"
        >
          <Button label={call} hint={hint} small wide={false} onPress={onCall} />
          <Svg width={22} height={12} style={styles.pointer} pointerEvents="none">
            <Path d="M0 0H22L11 12Z" fill={color.lanternDeep} />
          </Svg>
        </Animated.View>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  free: { position: 'absolute' },
  figure: { position: 'absolute', alignItems: 'center' },
  shadow: { position: 'absolute', bottom: -10 },
  call: { position: 'absolute', width: 220, alignItems: 'center' },
  pointer: { marginTop: -1 },
});
