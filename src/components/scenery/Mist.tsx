import { memo, useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useCalm } from '../../progression';
import { dice } from '../kit/dice';

/**
 * Long flat bars with round ends, laid over each other until they read as one bank of mist. It is thickest at the
 * bottom, or in the middle when it floats.
 */
function bank(seed: number, width: number, height: number, floating: boolean): string {
  const roll = dice(seed);
  const rows = Math.max(3, Math.round(height / 17));
  const thick = height / rows;
  let d = '';
  for (let row = 0; row < rows; row++) {
    const along = (row + 0.5) / rows;
    const fullness = floating ? 1 - Math.abs(along - 0.55) * 2 : (row + 1) / rows;
    const solid = fullness > 0.8;
    const r = thick * 0.6;
    const y = Math.min(row * thick, height - r * 2);
    for (let i = 0; i < (solid ? 1 : 2); i++) {
      const length = width * (solid ? 1.2 : roll(0.2, 0.38) + fullness * 0.32);
      const x = solid ? -width * 0.1 : roll(-0.1, 0.45) * width + i * width * 0.45;
      d += `M${x.toFixed(0)} ${y.toFixed(1)}h${length.toFixed(0)}a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 0 ${(r * 2).toFixed(1)}h${(-length).toFixed(0)}a${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 0 ${(-r * 2).toFixed(1)}Z`;
    }
  }
  return d;
}

export interface MistProps {
  seed: number;
  width: number;
  height: number;
  tint: string;
  opacity: number;
  /** Seconds for one slow drift. */
  drift?: number;
  /** Hangs in the air instead of lying on the ground. */
  floating?: boolean;
  /** Stops drifting, for screens nobody is looking at. */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A flat bank of mist. It drifts, very slowly, unless the player wants calm. */
export const Mist = memo(function Mist({ seed, width, height, tint, opacity, drift = 22, still = false, floating = false, style }: MistProps) {
  const calm = useCalm() || still;
  const over = width * 1.3;
  const d = useMemo(() => bank(seed, over, height, floating), [seed, over, height, floating]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left: -width * 0.15, width: over, height, opacity },
        style,
        calm
          ? null
          : {
              animationName: { from: { transform: [{ translateX: -width * 0.07 }] }, to: { transform: [{ translateX: width * 0.07 }] } },
              animationDuration: `${drift}s`,
              animationDirection: 'alternate',
              animationIterationCount: 'infinite',
              animationTimingFunction: 'ease-in-out',
            },
      ]}
    >
      <Svg width={over} height={height}>
        <Path d={d} fill={tint} />
      </Svg>
    </Animated.View>
  );
});
