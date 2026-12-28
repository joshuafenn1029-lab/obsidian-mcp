import { memo } from 'react';
import type { PieceSymbol } from 'chess.js';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { color } from '../../theme';
import { RUINS } from '../scenery/shapes';
import { dice } from './dice';
import { mix, veil } from './ink';

type Point = [number, number];

const POINTS = 36;

/** A blob of wax in a 100 x 100 box: never quite round, with a few places where it ran. */
const RIM: Point[] = (() => {
  const roll = dice(12);
  const runs = [4, 11, 17, 26, 31];
  return Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * Math.PI * 2 - Math.PI / 2;
    const reach = 42 + roll(-1.6, 1.6) + (runs.includes(i) ? 5 : 0);
    return [50 + Math.cos(angle) * reach, 50 + Math.sin(angle) * reach];
  });
})();

/** Closed, soft-cornered outline through the middles of the points. */
function soft(points: Point[]): string {
  const mid = (a: Point, b: Point): string => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  const last = points[points.length - 1]!;
  return `M${mid(last, points[0]!)}${points.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, points[(i + 1) % points.length]!)}`).join('')}Z`;
}

const hard = (points: Point[]): string => `L${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

const WHOLE = soft(RIM);
const CRACK: Point[] = [
  [51, 6],
  [44, 20],
  [55, 33],
  [46, 47],
  [56, 60],
  [47, 74],
  [52, 95],
];
const HALF = POINTS / 2;
const RIGHT = `M51 6${hard(RIM.slice(1, HALF))}${hard([...CRACK].reverse())}Z`;
const LEFT = `M52 95${hard(RIM.slice(HALF + 1))}${hard(CRACK)}Z`;

export interface SealArtProps {
  emblem: PieceSymbol;
  cracked?: boolean;
}

/** The seal as shapes in a 100 x 100 box, for drawing inside another SVG. */
export function SealArt({ emblem, cracked = false }: SealArtProps) {
  const press = (
    <>
      <Circle cx={50} cy={50} r={30} stroke={color.waxDeep} strokeWidth={2.6} fill={veil(color.waxDeep, 0.28)} />
      <Path d={RUINS[emblem].body} fill={veil('#FFFFFF', 0.2)} transform="translate(30.300 28.700) scale(0.33 0.23)" />
      <Path d={RUINS[emblem].body} fill={color.waxDeep} transform="translate(29.500 27.800) scale(0.33 0.23)" />
    </>
  );
  if (!cracked) {
    return (
      <>
        <Path d={WHOLE} fill={color.waxDeep} transform="translate(1.500 3)" />
        <Path d={WHOLE} fill={color.wax} />
        <Path d="M20 34C26 22 36 15 47 14" stroke={veil('#FFFFFF', 0.45)} strokeWidth={3.4} strokeLinecap="round" fill="none" />
        {press}
      </>
    );
  }
  const dull = mix(color.wax, color.waxDeep, 0.35);
  return (
    <>
      <G transform="translate(-9 6) rotate(-13 50 50)">
        <Path d={LEFT} fill={color.waxDeep} transform="translate(1 3)" />
        <Path d={LEFT} fill={dull} />
      </G>
      <G transform="translate(10 9) rotate(17 50 50)">
        <Path d={RIGHT} fill={color.waxDeep} transform="translate(1 3)" />
        <Path d={RIGHT} fill={dull} />
      </G>
    </>
  );
}

/** A wax seal, whole or cracked in two. */
export const WaxSeal = memo(function WaxSeal({ size, style, ...art }: SealArtProps & { size: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={size} height={size} viewBox="-8 -4 116 116" style={style}>
      <SealArt {...art} />
    </Svg>
  );
});
