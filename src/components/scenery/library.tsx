/** The Unfinished Library: an academy that slid into a lake, blue crystal growing out of unread books, a moon with a ring. */
import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from '../../theme';
import { dice } from '../kit/dice';
import { useSvgId } from '../kit/Glow';
import { mix, veil } from '../kit/ink';
import { place, polygon, round, type Point } from './draw';

const NIGHT: Point[] = (() => {
  const roll = dice(311);
  return Array.from({ length: 46 }, () => [roll(4, 396), roll(4, 300)] as const);
})();
const stars = (every: number, r: number): string => NIGHT.filter((_, i) => i % 3 === every).map(([x, y]) => polygon(round(x, y, r, 6))).join('');
const DIM_STARS = stars(0, 0.9);
const STARS = stars(1, 1.3);
const BRIGHT_STARS = stars(2, 1.8);

/** Stars for a box 400 x 300, stretched over whatever is there. */
export const Stars = memo(function Stars({ width, height, style }: { width: number; height: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" style={style}>
      <Path d={DIM_STARS} fill="#C9D6FF" opacity={0.45} />
      <Path d={STARS} fill="#DCE5FF" opacity={0.7} />
      <Path d={BRIGHT_STARS} fill="#FFFFFF" opacity={0.85} />
    </Svg>
  );
});

/** Pale, cold and wearing a ring. */
export const RingedMoon = memo(function RingedMoon({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('moon');
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" style={style}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.8" y2="1">
          <Stop offset="0" stopColor="#F4F7FF" />
          <Stop offset="1" stopColor="#9FB2E6" />
        </LinearGradient>
      </Defs>
      <Circle cx={100} cy={100} r={82} fill={veil('#BFD0FF', 0.1)} />
      <G transform="rotate(-22 100 100)">
        <Path d="M20 100A80 21 0 0 1 180 100A80 17 0 0 0 20 100Z" fill="#C7D5FF" opacity={0.55} />
        <Circle cx={100} cy={100} r={46} fill={`url(#${id})`} />
        <Path d="M20 100A80 21 0 0 0 180 100A80 14 0 0 1 20 100Z" fill="#E4EBFF" opacity={0.9} />
      </G>
      <Path d="M82 82a7 6 0 1 0 14 0a7 6 0 1 0 -14 0M110 76a4.500 4 0 1 0 9 0a4.500 4 0 1 0 -9 0M72 100a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" fill="#8EA2DA" opacity={0.5} />
    </Svg>
  );
});

/* ------------------------------------------------------------- the academy */

interface Tower {
  x: number;
  /** Half its width. */
  w: number;
  /** Height of the walls, then of the roof. */
  h: number;
  roof: number;
  lean: number;
  far?: boolean;
}

const TOWERS: Tower[] = [
  { x: 70, w: 9, h: 66, roof: 34, lean: -5, far: true },
  { x: 118, w: 12, h: 104, roof: 52, lean: -2, far: true },
  { x: 206, w: 11, h: 122, roof: 50, lean: 4, far: true },
  { x: 252, w: 9, h: 78, roof: 38, lean: 7, far: true },
  { x: 96, w: 13, h: 74, roof: 42, lean: -3 },
  { x: 150, w: 19, h: 116, roof: 70, lean: 1 },
  { x: 188, w: 12, h: 84, roof: 44, lean: 3 },
  { x: 226, w: 14, h: 70, roof: 40, lean: 6 },
  { x: 276, w: 8, h: 36, roof: 26, lean: 13 },
];
const SHORE = 206;

const wall = ({ x, w, h, lean }: Tower): string =>
  polygon(place([[-w * 1.12, 6], [-w, -h * 0.5], [-w * 0.94, -h], [w * 0.94, -h], [w, -h * 0.5], [w * 1.12, 6]], x, SHORE, lean));
const cap = ({ x, w, h, roof, lean }: Tower): string =>
  polygon(place([[-w * 1.3, -h + 2], [-w * 1.3, -h - 4], [-w * 0.72, -h - roof * 0.32], [-w * 0.24, -h - roof * 0.76], [0, -h - roof], [w * 0.24, -h - roof * 0.76], [w * 0.72, -h - roof * 0.32], [w * 1.3, -h - 4], [w * 1.3, -h + 2]], x, SHORE, lean)) +
  polygon(place([[-0.8, -h - roof + 2], [0, -h - roof - 12], [0.8, -h - roof + 2]], x, SHORE, lean));
const slits = ({ x, w, h, lean }: Tower, rows: number): string => {
  let d = '';
  for (let row = 0; row < rows; row++) {
    const y = -h + 12 + row * 19;
    for (const side of w > 11 ? [-0.42, 0.42] : [0]) d += polygon(place([[side * w - 1.7, y + 9], [side * w - 1.7, y + 2], [side * w, y - 1], [side * w + 1.7, y + 2], [side * w + 1.7, y + 9]], x, SHORE, lean));
  }
  return d;
};

const FAR_TOWERS = TOWERS.filter((t) => t.far).map((t) => wall(t) + cap(t)).join('');
const NEAR_WALLS = TOWERS.filter((t) => !t.far).map(wall).join('');
const NEAR_CAPS = TOWERS.filter((t) => !t.far).map(cap).join('');
const DARK_WINDOWS = TOWERS.filter((t) => !t.far).map((t) => slits(t, Math.floor((t.h - 14) / 19))).join('');
/** The great hall, its buttresses, the stairs that now go nowhere, and the rock it all stood on. */
const HALL = 'M108 208V150L124 132H178L194 150V208ZM100 208L106 164L110 208ZM190 208L196 162L202 208ZM240 190C252 172 268 170 282 178L280 184C268 178 256 180 248 194ZM52 206C60 190 66 186 74 188L90 206Z';
const ROCK = 'M34 216L46 200L70 194L96 200L128 196L176 199L214 194L250 200L280 196L300 206L314 216Z';
const ROSE = 'M151 141a9 9 0 1 0 0.010 0Z';

/** 340 wide, 300 tall. The water line is at 72% of the height; below it everything hangs upside down. */
export const Academy = memo(function Academy({ width, fill, rim, back, water, style }: { width: number; fill: string; rim: string; back: string; water: string; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('academy');
  const roofs = mix(fill, color.lampblack, 0.28);
  const lit = TOWERS[5]!;
  const window = polygon(place([[-5, -lit.h + 34], [-5, -lit.h + 20], [0, -lit.h + 13], [5, -lit.h + 20], [5, -lit.h + 34]], lit.x, SHORE, lit.lean));
  const body = (
    <>
      <Path d={FAR_TOWERS} fill={back} />
      <Path d={NEAR_WALLS + NEAR_CAPS + HALL} fill={rim} transform="translate(1.300 -0.900)" />
      <Path d={NEAR_WALLS + HALL + ROCK} fill={fill} />
      <Path d={NEAR_CAPS} fill={roofs} />
      <Path d={DARK_WINDOWS} fill={back} opacity={0.9} />
    </>
  );
  return (
    <Svg width={width} height={width * (300 / 340)} viewBox="0 0 340 300" style={style}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={214} x2={0} y2={300}>
          <Stop offset="0" stopColor={water} stopOpacity={0.35} />
          <Stop offset="1" stopColor={water} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <G transform="translate(0 432) scale(1 -1)" opacity={0.5}>{body}</G>
      <Path d="M0 214H340V300H0Z" fill={`url(#${id})`} />
      {body}
      <Path d={ROSE} fill={mix(back, rim, 0.4)} />
      <Path d={window} fill={color.lanternGlow} />
      <Circle cx={lit.x} cy={SHORE - lit.h + 24} r={24} fill={veil(color.lantern, 0.18)} />
      <Circle cx={lit.x} cy={SHORE - lit.h + 24} r={13} fill={veil(color.lantern, 0.22)} />
      <Path d="M146 296V252M151 300V246M155 292V258" stroke={color.lanternGlow} strokeWidth={2.4} strokeLinecap="round" opacity={0.35} />
      <Path d="M20 222H96M120 228H210M232 221H318M60 238H132M188 243H290M8 254H70M118 262H196M246 266H330M40 280H120M176 284H260" stroke={rim} strokeWidth={1.2} strokeLinecap="round" opacity={0.42} />
    </Svg>
  );
});

/* -------------------------------------------------------------- the crystal */

/** One prism from its foot at 0, 0: half width, height, how far the ridge is off centre. */
const prism = (x: number, w: number, h: number, lean: number) => {
  const put = (points: Point[]) => polygon(place(points, x, 100, lean));
  return {
    light: put([[-w, 4], [-w, -h * 0.72], [-w * 0.2, -h], [w * 0.12, -h * 0.66], [w * 0.12, 4]]),
    dark: put([[w * 0.12, 4], [w * 0.12, -h * 0.66], [-w * 0.2, -h], [w, -h * 0.62], [w, 4]]),
  };
};
const PRISMS = [prism(28, 8, 48, -22), prism(94, 8, 44, 20), prism(44, 10, 74, -9), prism(80, 10, 62, 11), prism(62, 13, 92, 2), prism(16, 5, 24, -34), prism(108, 5, 26, 34)];
const LIT = PRISMS.map((p) => p.light).join('');
const SHADED = PRISMS.map((p) => p.dark).join('');

/** What grows out of a book that nobody opens. 124 wide, 104 tall, standing on the bottom edge. */
export const Crystals = memo(function Crystals({ width, tint, night, mirrored = false, style }: { width: number; tint: string; night: string; mirrored?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={width} height={width * 0.84} viewBox="0 0 124 104" style={style}>
      <G transform={mirrored ? 'translate(124 0) scale(-1 1)' : undefined}>
        <Path d={SHADED} fill={mix(tint, night, 0.52)} />
        <Path d={LIT} fill={mix(tint, night, 0.12)} />
        <Path d="M52 30L56 92M36 44L42 92M74 50L78 94" stroke="#FFFFFF" strokeWidth={1.3} strokeLinecap="round" opacity={0.55} />
        <Path d="M4 98L30 92L62 97L94 91L120 98L112 104H12Z" fill={mix(night, color.lampblack, 0.2)} />
        <Path d="M4 98L30 92L62 97L94 91L120 98" stroke={mix(tint, night, 0.4)} strokeWidth={1.2} fill="none" />
      </G>
    </Svg>
  );
});

/** A loose page, seen from the side it was written on. */
export const Leaf = memo(function Leaf({ size, tint }: { size: number; tint: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 5C9 2 15 6 21 3L19 19C13 22 8 17 3 20Z" fill={tint} />
      <Path d="M7 8C10 7 14 9 17.500 7.500M6.500 11.500C10 10.500 13.500 12.500 17 11M6 15C8 14.500 10 15 12 15.500" stroke="#3A4570" strokeWidth={1.1} strokeLinecap="round" fill="none" opacity={0.7} />
    </Svg>
  );
});
