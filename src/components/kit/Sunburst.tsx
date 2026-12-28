import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { color } from '../../theme';

/** Tapered rays, like the sun in the corner of an old map. The middle stays empty for whatever is shining. */
const RAYS = Array.from({ length: 48 }, (_, i) => {
  const angle = (i / 48) * Math.PI * 2;
  const long = i % 4 === 0 ? 198 : i % 2 === 0 ? 168 : 140;
  const half = i % 4 === 0 ? 0.026 : 0.014;
  const at = (radius: number, turn: number) => `${(200 + Math.cos(angle + turn) * radius).toFixed(1)} ${(200 + Math.sin(angle + turn) * radius).toFixed(1)}`;
  return `M${at(112, -half)}L${at(long, 0)}L${at(112, half)}Z`;
}).join('');

export const Sunburst = memo(function Sunburst({ size, tint = color.lantern, opacity = 0.5, style }: { size: number; tint?: string; opacity?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 400 400" pointerEvents="none" style={style}>
      <Path d={RAYS} fill={tint} opacity={opacity} />
    </Svg>
  );
});
