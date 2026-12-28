import { memo } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useCalm } from '../../progression';
import type { WorldTheme } from '../../theme';
import { mix } from '../kit/ink';
import { Floater } from './citadel';

/** Where the loose squares hang: from the left and top as shares of the box, and how large. */
const SPOTS = [
  { x: 0.7, y: 0.1, size: 74, seconds: 9, lag: 0 },
  { x: 0.06, y: 0.2, size: 52, seconds: 11, lag: 4 },
  { x: 0.84, y: 0.34, size: 40, seconds: 8, lag: 2 },
  { x: 0.24, y: 0.07, size: 34, seconds: 12, lag: 7 },
] as const;

export interface FloatingProps {
  width: number;
  height: number;
  unit: number;
  theme: WorldTheme;
  snow: string;
  /** Nobody is looking. */
  still?: boolean;
}

/** Squares of the board that never came down. They bob, a little, as if somebody were still thinking about them. */
export const Floating = memo(function Floating({ width, height, unit, theme, snow, still = false }: FloatingProps) {
  const calm = useCalm() || still;
  return (
    <>
      {SPOTS.map(({ x, y, size, seconds, lag }) => {
        const square = <Floater width={size * unit} light={theme.squareLight} dark={theme.squareDark} side={mix(theme.squareLip, theme.sky[1], 0.35)} snow={snow} />;
        const at = { position: 'absolute', left: x * width, top: y * height } as const;
        return calm ? (
          <View key={x} style={at}>{square}</View>
        ) : (
          <Animated.View
            key={x}
            style={[at, {
              animationName: { from: { transform: [{ translateY: -5 * unit }, { rotate: '-1.5deg' }] }, to: { transform: [{ translateY: 6 * unit }, { rotate: '1.5deg' }] } },
              animationDuration: `${seconds}s`,
              animationDelay: `${-lag}s`,
              animationDirection: 'alternate',
              animationIterationCount: 'infinite',
              animationTimingFunction: 'ease-in-out',
            }]}
          >
            {square}
          </Animated.View>
        );
      })}
    </>
  );
});
