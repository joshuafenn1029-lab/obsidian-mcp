import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

interface Shard {
  angle: number;
  reach: number;
  size: number;
  spin: number;
}

/** A fixed, uneven fan of shards. Nobody can tell that they always fly the same way. */
const SHARDS: Shard[] = Array.from({ length: 14 }, (_, i) => ({
  angle: ((i * 137.5) % 360) * (Math.PI / 180),
  reach: 0.62 + ((i * 7) % 10) / 22,
  size: 6 + ((i * 5) % 9),
  spin: ((i * 97) % 360) - 180,
}));

/** Bits flying outwards from the middle and falling, once, as `flight` goes from 0 to 1. */
export const Shards = memo(function Shards({ flight, reach, tint }: { flight: SharedValue<number>; reach: number; tint: string }) {
  return (
    <View pointerEvents="none" style={styles.middle}>
      {SHARDS.map((shard, i) => <Bit key={i} shard={shard} flight={flight} reach={reach} tint={tint} />)}
    </View>
  );
});

function Bit({ shard, flight, reach, tint }: { shard: Shard; flight: SharedValue<number>; reach: number; tint: string }) {
  const style = useAnimatedStyle(() => {
    const t = flight.get();
    const out = 1 - (1 - t) * (1 - t);
    return {
      opacity: interpolate(t, [0, 0.04, 0.65, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: Math.cos(shard.angle) * reach * shard.reach * out },
        { translateY: Math.sin(shard.angle) * reach * shard.reach * out + t * t * reach * 0.7 },
        { rotate: `${shard.spin * t}deg` },
        { skewX: '18deg' },
      ],
    };
  });
  return <Animated.View style={[styles.bit, { width: shard.size, height: shard.size * 0.72, backgroundColor: tint }, style]} />;
}

const styles = StyleSheet.create({
  middle: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  bit: { position: 'absolute', borderRadius: 1.5 },
});
