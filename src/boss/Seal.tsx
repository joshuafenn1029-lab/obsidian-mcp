import { memo, useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { mix, veil } from '../components';
import { color } from '../theme';
import { EMBLEM_SHAPES } from './emblems';

type Point = readonly [number, number];

const polar = (degrees: number, radius: number): Point => [100 + Math.sin((degrees * Math.PI) / 180) * radius, 100 - Math.cos((degrees * Math.PI) / 180) * radius];
const at = ([x, y]: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Poured by hand a thousand years ago: never quite round, and it ran in a few places. */
const REACH = [90, 88, 89, 91, 90, 88, 88, 90, 93, 91, 88, 89, 92, 98, 101, 94, 89, 89, 92, 91, 88, 88, 90, 89, 87, 88, 91, 93, 91, 89, 88, 89];
const RIM = (() => {
  const points = REACH.map((reach, i) => polar((i * 360) / REACH.length, reach));
  const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return `M${at(middle(points[points.length - 1]!, points[0]!))}${points.map((p, i) => `Q${at(p)} ${at(middle(p, points[(i + 1) % points.length]!))}`).join('')}Z`;
})();

const arc = (radius: number, from: number, to: number): string => `M${at(polar(from, radius))}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${at(polar(to, radius))}`;
/** Pressed into the edge: a wreath of thorns, two leaves for every rank. */
const WREATH = Array.from({ length: 16 }, (_, i) => {
  const from = i * 22.5;
  const leaf = (reach: number, bow: number) => `M${at(polar(from, 71.5))}Q${at(polar(from + 6, bow))} ${at(polar(from + 13, reach))}`;
  return `${leaf(78.5, 79.5)}${leaf(65.5, 64.5)}`;
}).join('');
const STEM = `M${at(polar(0, 71.5))}A71.5 71.5 0 1 1 ${at(polar(359.9, 71.5))}`;

const SPLIT: Point[] = [[106, -6], [93, 34], [111, 62], [92, 97], [113, 128], [95, 160], [103, 208]];
const line = (points: readonly Point[]): string => points.map(at).join('L');
const FIRST_CRACK = `M${line(SPLIT.slice(0, 4))}M${line([[93, 34], [74, 47], [66, 42]])}M${line([[111, 62], [128, 58], [139, 67]])}`;
const SECOND_CRACK = `M${line(SPLIT.slice(3))}M${line([[92, 97], [70, 104], [58, 122], [41, 126]])}M${line([[113, 128], [131, 137], [146, 131], [160, 142]])}M${line([[139, 67], [152, 60], [166, 66]])}`;
const SIDES = {
  left: `M-20 -6L${line(SPLIT)}L-20 208Z`,
  right: `M220 -6L${line(SPLIT)}L220 208Z`,
};

const WAX_LIGHT = mix(color.wax, '#FFFFFF', 0.3);
const WAX_SHADE = mix(color.wax, color.waxDeep, 0.55);
const FLOOR = mix(color.wax, color.waxDeep, 0.32);
const CLEFT = mix(color.waxDeep, color.lampblack, 0.62);

export interface SealProps {
  size: number;
  emblem: keyof typeof EMBLEM_SHAPES;
  /** 0 whole, 1 cracked, 2 cracked right through. */
  cracks?: 0 | 1 | 2;
  /** Only one half of it, for when it has come apart. */
  half?: 'left' | 'right';
}

/** The seal on a boss door. */
export const Seal = memo(function Seal({ size, emblem, cracks = 0, half }: SealProps) {
  const id = `seal${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const shape = EMBLEM_SHAPES[emblem];
  return (
    <Svg width={size} height={size} viewBox="-6 -4 212 216">
      <Defs>
        <ClipPath id={`${id}rim`}><Path d={RIM} transform="translate(0 2)" /></ClipPath>
        {half ? <ClipPath id={id}><Path d={SIDES[half]} /></ClipPath> : null}
      </Defs>
      <G clipPath={half ? `url(#${id})` : undefined}>
        <Path d={RIM} fill={veil('#000000', 0.38)} transform="translate(3 9)" />
        <Path d={RIM} fill={color.waxDeep} transform="translate(0 5)" />
        <Path d={RIM} fill={color.wax} />
        <Path d={arc(80, 205, 305)} stroke={veil('#FFFFFF', 0.3)} strokeWidth={6} strokeLinecap="round" fill="none" />
        <Path d={arc(80, 316, 326)} stroke={veil('#FFFFFF', 0.42)} strokeWidth={6} strokeLinecap="round" fill="none" />
        <Path d={arc(83, 70, 160)} stroke={veil(color.waxDeep, 0.75)} strokeWidth={7} strokeLinecap="round" fill="none" />
        <Path d={WREATH + STEM} stroke={WAX_LIGHT} strokeWidth={2.5} strokeLinecap="round" fill="none" transform="translate(0.9 1.1)" opacity={0.6} />
        <Path d={WREATH + STEM} stroke={color.waxDeep} strokeWidth={2.5} strokeLinecap="round" fill="none" />
        <Circle cx={100} cy={100} r={60} fill={FLOOR} />
        <Path d={arc(59, 45, 225)} stroke={WAX_LIGHT} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.8} />
        <Path d={arc(59, 225, 405)} stroke={color.waxDeep} strokeWidth={4.5} strokeLinecap="round" fill="none" />
        <G transform="translate(49.500 48.500) scale(1.01)">
          <Path d={shape} fill={WAX_LIGHT} transform="translate(1.8 2.2)" opacity={0.75} />
          <Path d={shape} fill={WAX_SHADE} />
          <Path d={shape} stroke={color.waxDeep} strokeWidth={2.4} strokeLinejoin="round" fill="none" />
        </G>
      </G>
      <G clipPath={`url(#${id}rim)`}>
        {cracks > 0 && !half ? <Crack d={FIRST_CRACK} /> : null}
        {cracks > 1 && !half ? <Crack d={SECOND_CRACK} /> : null}
        {half ? <Path d={`M${line(SPLIT)}`} stroke={color.waxDeep} strokeWidth={7} strokeLinejoin="round" fill="none" /> : null}
      </G>
    </Svg>
  );
});

function Crack({ d }: { d: string }) {
  return (
    <>
      <Path d={d} stroke={WAX_LIGHT} strokeWidth={4.6} strokeLinejoin="round" strokeLinecap="round" fill="none" transform="translate(1.4 1.2)" opacity={0.75} />
      <Path d={d} stroke={CLEFT} strokeWidth={3.8} strokeLinejoin="round" strokeLinecap="round" fill="none" />
    </>
  );
}
