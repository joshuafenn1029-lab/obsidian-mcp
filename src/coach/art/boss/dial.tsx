/** The wind-up, drawn as a fuse of light running round a clock face behind the boss. When it closes, it strikes. */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Path } from 'react-native-svg';
import { Ink, Rig, useCanvas, wave, type Frame, type Pulse } from '../kit';
import type { Blows } from './blows';

const R = 104;
const FRAME: Frame = [-14, -14, 228, 228];

const Track = memo(function Track() {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6;
    const inner = i % 3 ? R - 6 : R - 11;
    return `M${100 + Math.sin(angle) * inner} ${100 - Math.cos(angle) * inner}L${100 + Math.sin(angle) * (R + 4)} ${100 - Math.cos(angle) * (R + 4)}`;
  });
  return (
    <Ink frame={FRAME}>
      <Circle cx={100} cy={100} r={R} stroke="#B9C2D0" strokeWidth={1.5} fill="none" opacity={0.35} />
      <Path d={ticks.join('')} stroke="#B9C2D0" strokeWidth={2.6} strokeLinecap="round" opacity={0.6} />
    </Ink>
  );
});

const HalfRing = memo(function HalfRing({ side, color }: { side: 'left' | 'right'; color: string }) {
  const sweep = side === 'right' ? 1 : 0;
  return (
    <Ink frame={FRAME}>
      <Path d={`M100 ${100 - R}A${R} ${R} 0 0 ${sweep} 100 ${100 + R}`} stroke={color} strokeWidth={6.5} strokeLinecap="butt" fill="none" />
    </Ink>
  );
});

/** Half of a progress ring: a half circle turning behind a window that shows only its own side. */
function Sweep({ side, color, blows }: { side: 'left' | 'right'; color: string; blows: Blows }) {
  const { k } = useCanvas();
  const { wind } = blows;
  const right = side === 'right';
  const turn = useAnimatedStyle(() => {
    const share = right ? Math.min(1, wind.value * 2) : Math.max(0, wind.value * 2 - 1);
    return { transform: [{ rotate: `${(share - 1) * 180}deg` }] };
  });
  const room = 20 * k;
  const half = 100 * k + room;
  return (
    <View style={{ position: 'absolute', top: -room, left: right ? 100 * k : -room, width: half, height: 200 * k + room * 2, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', top: room, left: right ? -100 * k : room, width: 200 * k, height: 200 * k }, turn]}>
        <HalfRing side={side} color={color} />
      </Animated.View>
    </View>
  );
}

const Spark = memo(function Spark({ color }: { color: string }) {
  return (
    <Ink frame={[80, -24, 40, 40]}>
      <Circle cx={100} cy={-4} r={15} fill={color} opacity={0.3} />
      <Circle cx={100} cy={-4} r={7.5} fill="#FFF6DC" />
    </Ink>
  );
});

export function Dial({ blows, pulse }: { blows: Blows; pulse: Pulse }) {
  const { wind } = blows;
  const shown = useAnimatedStyle(() => ({
    opacity: Math.min(1, wind.value * 14),
    transform: [{ scale: 1 + Math.max(0, wind.value - 0.75) * 0.16 * (1 + wave(pulse, 0.5) * 0.4) }],
  }));
  const hot = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (wind.value - 0.62) * 6)) }));
  const cool = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, (wind.value - 0.62) * 6)) }));
  const hand = useAnimatedStyle(() => ({ transform: [{ rotate: `${wind.value * 360}deg` }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, shown]}>
      <Track />
      <Rig style={cool}>
        <Sweep side="right" color="#F2A93B" blows={blows} />
        <Sweep side="left" color="#F2A93B" blows={blows} />
      </Rig>
      <Rig style={hot}>
        <Sweep side="right" color="#EB3B3B" blows={blows} />
        <Sweep side="left" color="#EB3B3B" blows={blows} />
      </Rig>
      <Rig style={hand}><Spark color="#FFB84D" /></Rig>
    </Animated.View>
  );
}
