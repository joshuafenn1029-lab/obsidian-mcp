import { memo } from 'react';
import type { PieceSymbol } from 'chess.js';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { useSvgId } from '../kit/Glow';
import { RUINS } from './shapes';

export interface RuinProps {
  piece: PieceSymbol;
  /** Height in points of the whole figure, buried part included. */
  height: number;
  fill: string;
  /** The thin light on one side. */
  rim: string;
  /** Windows and engraved lines. */
  ink: string;
  /** Degrees. Ruins lean. */
  lean?: number;
  mirrored?: boolean;
  /** How much of it, from the foot up, dissolves into the mist. 0 to 1. */
  buried?: number;
  style?: StyleProp<ViewStyle>;
}

/** A chess piece the size of a cathedral, broken and leaning. */
export const Ruin = memo(function Ruin({ piece, height, fill, rim, ink, lean = 0, mirrored = false, buried = 0, style }: RuinProps) {
  const id = useSvgId('ruin');
  const { body, slits, lines } = RUINS[piece];
  const width = height * 0.72;
  const thin = 200 / height;
  const paint = (name: string, hex: string) => (buried ? `url(#${id}${name})` : hex);
  const fading = (name: string, hex: string) => (
    <LinearGradient id={`${id}${name}`} gradientUnits="userSpaceOnUse" x1={0} y1={200 * (1 - buried)} x2={0} y2={196}>
      <Stop offset="0" stopColor={hex} stopOpacity={1} />
      <Stop offset="1" stopColor={hex} stopOpacity={0} />
    </LinearGradient>
  );
  return (
    <Svg width={width} height={height} viewBox="-12 0 144 200" style={style}>
      {buried ? (
        <Defs>
          {fading('f', fill)}
          {fading('r', rim)}
          {fading('i', ink)}
        </Defs>
      ) : null}
      <G transform={`rotate(${lean} 60 200)`}>
        <G transform={mirrored ? 'translate(120 0) scale(-1 1)' : 'translate(0 0)'}>
          <Path d={body} fill={paint('r', rim)} transform={`translate(${(mirrored ? -1.6 : 1.6) * thin} ${-0.7 * thin})`} />
          <Path d={body} fill={paint('f', fill)} />
          <Path d={lines} stroke={paint('i', ink)} strokeWidth={Math.max(0.6, thin * 0.9)} fill="none" />
          <Path d={slits} fill={paint('i', ink)} />
        </G>
      </G>
    </Svg>
  );
});
