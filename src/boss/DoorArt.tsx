/** A boss door, up close: a pointed arch of old stone and two oak leaves. Everything sits in a box 300 wide and 440 tall. */
import { memo, useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { mix, veil } from '../components';
import { WORLDS, color } from '../theme';
import type { WorldId } from '../types/lesson';

export const DOOR = { width: 300, height: 440, opening: { left: 50, right: 250, top: 56, bottom: 416 }, middle: 150 } as const;

type Point = readonly [number, number];
type Curve = readonly [Point, Point, Point, Point];

const OUTER: Curve = [[8, 178], [8, 92], [74, 30], [150, 2]];
const INNER: Curve = [[50, 190], [50, 128], [92, 82], [150, 56]];
const OPENING = 'M50 416V190C50 128 92 82 150 56C208 82 250 128 250 190V416Z';

const along = (curve: Curve, t: number): Point => {
  const [a, b, c, d] = curve;
  const u = 1 - t;
  const mix4 = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [mix4(0), mix4(1)];
};
const at = ([x, y]: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;
const flip = ([x, y]: Point): Point => [300 - x, y];
const polygon = (points: Point[]): string => `M${points.map(at).join('L')}Z`;

/** Blocks of the left half, from the floor to the keystone; the right half is their mirror image. */
const BLOCKS: Point[][] = (() => {
  const jamb = [416, 366, 318, 268, 224, 184];
  const blocks: Point[][] = jamb.slice(1).map((top, i) => {
    const bottom = jamb[i]!;
    return [[8, bottom], [8, top], [50, top + (i === 4 ? 6 : 0)], [50, bottom]];
  });
  const cuts = [0, 0.2, 0.4, 0.6, 0.78, 0.93];
  cuts.slice(1).forEach((to, i) => {
    const from = cuts[i]!;
    const steps = [0, 0.33, 0.67, 1].map((s) => from + (to - from) * s);
    blocks.push([...steps.map((t) => along(OUTER, t)), ...steps.reverse().map((t) => along(INNER, t))]);
  });
  return blocks;
})();
const KEYSTONE = polygon([along(OUTER, 0.93), [150, -8], flip(along(OUTER, 0.93)), flip(along(INNER, 0.93)), [150, 60], along(INNER, 0.93)]);
const TONES = [0.02, 0.14, 0.07, 0.18, 0.04, 0.12, 0, 0.16, 0.06, 0.13];
const CHIPS = 'M8 352L18 344L15 362ZM292 256L280 250L288 268ZM50 300L42 306L50 312ZM250 372L258 378L250 384ZM42 92L52 98L44 106Z';
const VEINS = 'M14 392L26 380L24 370M276 212L268 226L276 240M20 238L30 250M282 330L270 338L274 352M66 74L74 86M226 66L218 78';

function paint(world: WorldId) {
  const { squareDark, accent } = WORLDS[world];
  const stone = mix(squareDark, color.lampblack, 0.22);
  return { stone, accent, wood: mix(mix(stone, '#5A3420', 0.55), color.lampblack, 0.38) };
}

export const DoorFrame = memo(function DoorFrame({ world, falls }: { world: WorldId; falls: number }) {
  const { stone, accent } = paint(world);
  const joint = mix(stone, color.lampblack, 0.62);
  const both = BLOCKS.flatMap((block, i) => [{ d: polygon(block), tone: TONES[i]! }, { d: polygon(block.map(flip)), tone: TONES[(i + 3) % TONES.length]! }]);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 440">
      <Path d={`M8 416V178C8 92 74 30 150 2C226 30 292 92 292 178V416Z${OPENING}`} fillRule="evenodd" fill={veil(accent, 0.55)} transform="translate(2.500 -1.500)" />
      {both.map(({ d, tone }) => <Path key={d} d={d} fill={mix(stone, color.lampblack, tone)} stroke={joint} strokeWidth={2.2} strokeLinejoin="round" />)}
      <Path d={KEYSTONE} fill={mix(stone, accent, 0.16)} stroke={joint} strokeWidth={2.2} strokeLinejoin="round" />
      <Path d={CHIPS} fill={joint} />
      <Path d={VEINS} stroke={joint} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M50 190C50 128 92 82 150 56C208 82 250 128 250 190" stroke={veil(accent, 0.35)} strokeWidth={1.6} fill="none" />
      <Rect x={-4} y={415} width={308} height={13} rx={2} fill={mix(stone, color.lampblack, 0.1)} />
      <Rect x={-4} y={415} width={308} height={2} fill={veil(accent, 0.5)} />
      <Rect x={-22} y={428} width={344} height={13} rx={2} fill={mix(stone, color.lampblack, 0.34)} />
      <Tally falls={falls} />
    </Svg>
  );
});

/** Somebody keeps count of the falls, in chalk, on the jamb. */
function Tally({ falls }: { falls: number }) {
  const strokes = Array.from({ length: Math.min(falls, 15) }, (_, i) => {
    const row = Math.floor(i / 5) * 24;
    const place = i % 5;
    return place === 4 ? `M12 ${206 + row}L38 ${194 + row}` : `M${15 + place * 6.500} ${192 + row}L${14 + place * 6.500} ${208 + row}`;
  });
  return falls ? <Path d={strokes.join('')} stroke="#DEDCD0" strokeWidth={2.2} strokeLinecap="round" opacity={0.78} fill="none" /> : null;
}

const STUDS = [62, 82, 102, 122, 140];

/** One leaf in a box 100 x 384, drawn as the left one. */
export const DoorLeaf = memo(function DoorLeaf({ world, side }: { world: WorldId; side: 'left' | 'right' }) {
  const id = `leaf${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { wood, accent } = paint(world);
  const seam = mix(wood, color.lampblack, 0.66);
  const iron = mix(mix(wood, color.hairline, 0.35), color.lampblack, 0.52);
  const planks = [0.04, 0.16, 0, 0.12];
  return (
    <Svg width="100%" height="100%" viewBox="50 44 100 372">
      <Defs>
        <ClipPath id={id}><Path d={OPENING} /></ClipPath>
        <LinearGradient id={`${id}shade`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color.lampblack} stopOpacity={0.5} />
          <Stop offset="0.4" stopColor={color.lampblack} stopOpacity={0} />
          <Stop offset="1" stopColor={color.lampblack} stopOpacity={0.42} />
        </LinearGradient>
      </Defs>
      <G transform={side === 'right' ? 'translate(200 0) scale(-1 1)' : undefined}>
        <G clipPath={`url(#${id})`}>
          {planks.map((tone, i) => <Rect key={i} x={50 + i * 25} y={44} width={25} height={372} fill={mix(wood, color.lampblack, tone)} />)}
          <Path d="M58 416C54 330 64 250 58 160M70 416C74 340 66 280 70 210M84 416C80 330 90 260 83 150M95 416C98 350 92 290 95 120M109 416C104 330 114 240 108 130M133 416C138 320 128 220 134 100M144 416C141 330 147 250 143 110" stroke={seam} strokeWidth={0.9} fill="none" opacity={0.55} />
          <Path d="M75 44V416M100 44V416M125 44V416" stroke={seam} strokeWidth={2} />
          <Path d="M148.500 44V416" stroke={seam} strokeWidth={3} />
          <Rect x={50} y={44} width={100} height={372} fill={`url(#${id}shade)`} />
          {[172, 356].map((y) => (
            <G key={y}>
              <Path d={`M50 ${y}H140L150 ${y + 9}L140 ${y + 18}H50Z`} fill={iron} />
              <Path d={`M50 ${y + 0.8}H140`} stroke={veil(accent, 0.4)} strokeWidth={1.6} />
              {STUDS.slice(0, 4).map((x) => <G key={x}><Circle cx={x} cy={y + 9} r={3.4} fill={mix(iron, color.lampblack, 0.5)} /><Circle cx={x - 0.6} cy={y + 8.2} r={2.4} fill={mix(iron, color.moon, 0.32)} /></G>)}
            </G>
          ))}
        </G>
      </G>
    </Svg>
  );
});
