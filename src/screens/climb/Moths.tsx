import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { dice } from '../../components/kit/dice';
import { color } from '../../theme';
import type { Climb, Spot } from './path';

const SIZE = 22;

const Moth = memo(function Moth() {
  return (
    <Svg width={SIZE} height={SIZE} viewBox="0 0 22 22">
      <Circle cx={11} cy={11} r={10.5} fill={color.lantern} opacity={0.16} />
      <Circle cx={11} cy={11} r={6} fill={color.lantern} opacity={0.2} />
      <Path d="M11 11.500C9 7 5 5.500 3.500 7.500C2.500 10 6 12.500 9.500 12.500C7.500 13.500 6.500 15.500 7.500 16.500C9 17.500 10.500 15 11 13C11.500 15 13 17.500 14.500 16.500C15.500 15.500 14.500 13.500 12.500 12.500C16 12.500 19.500 10 18.500 7.500C17 5.500 13 7 11 11.500Z" fill="#FFF1CC" />
    </Svg>
  );
});

/** Where the light of a square's lantern is, or would be. */
function flame({ x, y, next, scale, door }: Spot, { tile, flat }: Climb): { x: number; y: number } {
  if (door === 'great') return { x, y: y - tile * 0.5 };
  return { x: x - next * tile * (0.5 * scale - 0.23), y: y + flat * 0.06 - tile * 0.24 };
}

/** They gather at the last lantern you lit and drift to the one that is still dark. Nobody has asked them to. */
export const Moths = memo(function Moths({ climb, lesson }: { climb: Climb; lesson: number }) {
  const { spots, tile } = climb;
  const here = spots[lesson - 1]!;
  const before = spots[lesson - 2];
  const to = flame(here, climb);
  const from = before ? flame(before, climb) : { x: here.x + here.previous * tile * 1.1, y: here.y + tile * 0.9 };
  const roll = dice(lesson + 60);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return (
    <View pointerEvents="none" style={[styles.flock, { left: from.x - SIZE / 2, top: from.y - SIZE / 2 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 5 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const wide = roll(0.1, 0.34) * tile * side;
        const high = roll(0.12, 0.4) * tile;
        const seconds = roll(6.5, 10);
        const small = roll(0.55, 0.95);
        const at = (t: number, x: number, y: number, turn: number) => [{ translateX: dx * t + x }, { translateY: dy * t + y }, { rotate: `${turn}deg` }, { scale: small }];
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', opacity: 0,
              animationName: {
                '0%': { opacity: 0, transform: at(0, wide * 0.4, 0, -12 * side) },
                '14%': { opacity: 1, transform: at(0.03, wide, -high * 0.5, 14 * side) },
                '30%': { opacity: 1, transform: at(0.12, -wide * 0.7, -high, -18 * side) },
                '52%': { opacity: 1, transform: at(0.5, wide * 0.9, -high * 1.1, 20 * side) },
                '74%': { opacity: 1, transform: at(0.92, -wide * 0.6, -high * 0.6, -14 * side) },
                '88%': { opacity: 0.9, transform: at(1, wide * 0.4, -high * 0.2, 12 * side) },
                '100%': { opacity: 0, transform: at(1, 0, 0, 0) },
              },
              animationDuration: `${seconds}s`,
              animationDelay: `${-(i / 5) * seconds}s`,
              animationIterationCount: 'infinite',
              animationTimingFunction: 'ease-in-out',
            }}
          >
            <Moth />
          </Animated.View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({ flock: { position: 'absolute', width: SIZE, height: SIZE } });
