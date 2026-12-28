/**
 * The wind-up, drawn as a halo of swords behind the boss. They catch light one after another, left and right in turn,
 * from the bottom up. The last one stands straight above its head. When that one burns, it strikes.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Defs, Path } from 'react-native-svg';
import { Glow, Ink, Rig, useInkId, wave, type Frame, type Pulse } from '../kit';
import type { Blows } from './blows';

/** Swords, and the angle between the lowest one on each side and the top. */
const COUNT = 11;
const FAN = 138;
const MIDDLE = (COUNT - 1) / 2;
/** Left, right, left, right, and the one at the top last. */
const ORDER = Array.from({ length: COUNT }, (_, i) => (i === MIDDLE ? COUNT - 1 : i < MIDDLE ? i * 2 : (COUNT - 1 - i) * 2 + 1));
const angleOf = (i: number): number => ((i - MIDDLE) / MIDDLE) * FAN;

/** One sword at twelve, point outwards. Most of the hilt is hidden behind whoever is standing there. */
const FRAME: Frame = [84, -26, 32, 70];
const BLADE = 'M96.500 24L95.800 -4L100 -19L104.200 -4L103.500 24Z';
const HILT = 'M89 24H111L109 29H102.200V41H97.800V29H91Z';

const Dark = memo(function Dark() {
  return (
    <Ink frame={FRAME}>
      <Path d={BLADE + HILT} fill="#B9C2D0" opacity={0.26} />
      <Path d={BLADE + HILT} fill="#15141A" opacity={0.7} transform="translate(-1 0.800)" />
      <Path d="M100 -12V22" stroke="#B9C2D0" strokeWidth={0.9} opacity={0.4} />
    </Ink>
  );
});

const Burning = memo(function Burning({ hot }: { hot: boolean }) {
  const id = useInkId();
  return (
    <Ink frame={FRAME}>
      <Defs><Glow id={id} at={[100, 4]} r={26} color={hot ? '#FF3B2E' : '#F2A93B'} strength={0.75} /></Defs>
      <Circle cx={100} cy={4} r={26} fill={`url(#${id})`} />
      <Path d={BLADE} fill={hot ? '#FF6A52' : '#FFC862'} />
      <Path d="M98.300 22L98 -3L100 -14L102 -3L101.700 22Z" fill={hot ? '#FFE3D2' : '#FFF6DC'} />
      <Path d={HILT} fill={hot ? '#A8241E' : '#A8741F'} />
    </Ink>
  );
});

/** Light creeps into a sword while its turn lasts, and all of them turn red once there is little left to think about. */
function Sword({ index, blows }: { index: number; blows: Blows }) {
  const { wind } = blows;
  const turn = ORDER[index]!;
  const warm = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, wind.value * COUNT - turn)) * (1 - Math.min(1, Math.max(0, (wind.value - 0.66) * 7))) }));
  const hot = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, wind.value * COUNT - turn)) * Math.min(1, Math.max(0, (wind.value - 0.66) * 7)) }));
  return (
    <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${angleOf(index)}deg` }] }]}>
      <Dark />
      <Rig style={warm}><Burning hot={false} /></Rig>
      <Rig style={hot}><Burning hot /></Rig>
    </View>
  );
}

export function BladeHalo({ blows, pulse }: { blows: Blows; pulse: Pulse }) {
  const { wind, strike } = blows;
  const shown = useAnimatedStyle(() => ({
    opacity: Math.min(1, wind.value * 14),
    transform: [{ scale: 1 + Math.max(0, wind.value - 0.75) * 0.18 * (1 + wave(pulse, 0.5) * 0.4) + Math.max(0, strike.value) * 0.12 }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, shown]}>
      {ORDER.map((_, i) => <Sword key={i} index={i} blows={blows} />)}
    </Animated.View>
  );
}
