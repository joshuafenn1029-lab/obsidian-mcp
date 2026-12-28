import { memo, useId } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { color } from '../../theme';

/** Ids inside an SVG are global on the web, so every gradient needs its own. */
export function useSvgId(prefix: string): string {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

export interface GlowProps {
  width: number;
  height?: number;
  tint?: string;
  strength?: number;
  style?: StyleProp<ViewStyle>;
}

/** Light falling off from the middle. */
export const Glow = memo(function Glow({ width, height = width, tint = color.lantern, strength = 0.5, style }: GlowProps) {
  const id = useSvgId('glow');
  return (
    <Svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none" style={style}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={tint} stopOpacity={strength} />
          <Stop offset="0.35" stopColor={tint} stopOpacity={strength * 0.55} />
          <Stop offset="0.7" stopColor={tint} stopOpacity={strength * 0.14} />
          <Stop offset="1" stopColor={tint} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={50} cy={50} rx={50} ry={50} fill={`url(#${id})`} />
    </Svg>
  );
});
