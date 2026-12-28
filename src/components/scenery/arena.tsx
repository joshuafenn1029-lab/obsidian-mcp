/** The Broken Lists: a swollen sun behind a ruined colosseum, a field of planted blades, and the crows who stayed for the end. */
import { memo, useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { dice } from '../kit/dice';
import { useSvgId } from '../kit/Glow';
import { veil } from '../kit/ink';
import { archway, place, polygon, type Point } from './draw';

/** Low, red and much too large. */
export const RedSun = memo(function RedSun({ size, haze, style }: { size: number; /** The colour of the air in front of it. */ haze: string; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('sun');
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" style={style}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFB067" />
          <Stop offset="0.45" stopColor="#F2683A" />
          <Stop offset="1" stopColor="#B32E25" />
        </LinearGradient>
        <ClipPath id={`${id}c`}><Circle cx={100} cy={100} r={78} /></ClipPath>
      </Defs>
      <Circle cx={100} cy={100} r={99} fill={veil('#FF8A4A', 0.1)} />
      <Circle cx={100} cy={100} r={88} fill={veil('#FF8A4A', 0.16)} />
      <Circle cx={100} cy={100} r={78} fill={`url(#${id})`} />
      <G clipPath={`url(#${id}c)`} fill={haze}>
        <Path d="M10 78C40 73 62 79 92 76C124 73 150 80 196 75L196 79C150 85 124 78 92 81C62 84 40 78 10 82Z" opacity={0.42} />
        <Path d="M60 112C90 106 128 114 196 107L196 113C140 121 100 113 60 117Z" opacity={0.5} />
        <Path d="M0 138C44 130 90 142 140 134L146 141C96 150 44 138 0 146Z" opacity={0.6} />
      </G>
    </Svg>
  );
});

/* ------------------------------------------------------------- the colosseum */

const BAYS = 19;
const RADIUS = 188;
const FLOORS = [0, 58, 112, 160, 184] as const;
/** How many floors are still standing, bay by bay from the left. The right side came down long ago. */
const STANDING = [3.1, 4, 4, 4, 4, 3.9, 4, 4, 3.6, 3.1, 3, 2.6, 2.1, 2.2, 1.5, 1.1, 1, 0.7, 0.4];
const BACK = [2.1, 2.4, 2.7, 3, 3, 3, 2.9, 2.6, 3, 3, 2.8, 2.4, 2.2, 2.6, 2.4, 2, 1.8, 1.6, 1.2];

function arena(standing: readonly number[], lift: number): string {
  const turn = (i: number) => ((i / BAYS - 0.5) * 164 * Math.PI) / 180;
  const x = (i: number) => 200 + Math.sin(turn(i)) * RADIUS;
  const high = (i: number, floors: number) => {
    const whole = Math.min(3, Math.floor(floors));
    const part = FLOORS[whole]! + (FLOORS[whole + 1]! - FLOORS[whole]!) * Math.min(1, floors - whole);
    return 196 - part * (0.84 + 0.16 * Math.cos(turn(i)) * lift);
  };
  const top: Point[] = [[x(0), 196]];
  standing.forEach((floors, i) => {
    const before = standing[i - 1] ?? floors;
    top.push([x(i) + 0.4, high(i, floors)], [x(i + 1) - (floors < before ? 2 : 0), high(i + 1, floors - (i % 3 === 1 && floors < 3.9 ? 0.12 : 0))]);
  });
  top.push([x(BAYS), 196]);
  let d = polygon(top);
  standing.forEach((floors, i) => {
    const wide = x(i + 1) - x(i);
    for (let floor = 0; floor < 3 && floors >= floor + 0.92; floor++) {
      const foot = high(i + 0.5, floor + 0.06);
      const head = high(i + 0.5, floor + 0.74);
      if (wide > 5) d += archway((x(i) + x(i + 1)) / 2, foot, wide * 0.56, foot - head);
    }
    if (floors >= 4 && wide > 9) d += archway((x(i) + x(i + 1)) / 2, high(i + 0.5, 3.3), wide * 0.26, high(i + 0.5, 3.3) - high(i + 0.5, 3.72));
  });
  return d;
}
const FRONT_WALL = arena(STANDING, 1);
const BACK_WALL = arena(BACK, 0.4);

/** You can see the sun through it. 400 wide, 200 tall, standing on the bottom edge. */
export const Colosseum = memo(function Colosseum({ width, fill, rim, back, style }: { width: number; fill: string; rim: string; back: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={width} height={width * 0.5} viewBox="0 0 400 200" style={style}>
      <Path d={BACK_WALL} fillRule="evenodd" fill={back} transform="translate(8 -8)" />
      <Path d={FRONT_WALL} fillRule="evenodd" fill={rim} transform="translate(1.200 -1)" />
      <Path d={FRONT_WALL} fillRule="evenodd" fill={fill} />
      <Path d="M286 196l8 -14l12 3l6 -9l14 8l4 12ZM340 196l6 -9l9 2l5 7ZM366 196l4 -6l8 6Z" fill={fill} />
    </Svg>
  );
});

/* ---------------------------------------------------------- the field of blades */

/** Every weapon is planted at 0, 0 and stands about 100 tall. */
const SWORD: Point[] = [[-3.4, 4], [-3.8, -58], [-15, -57], [-15, -62], [-3.4, -63], [-2.6, -80], [-5, -84], [0, -89], [5, -84], [2.6, -80], [3.4, -63], [15, -62], [15, -57], [3.8, -58], [3.4, 4]];
const GREAT: Point[] = [[-6, 4], [-7.5, -74], [-22, -70], [-24, -76], [-5, -82], [-3.4, -108], [-6, -113], [0, -119], [6, -113], [3.4, -108], [5, -82], [24, -76], [22, -70], [7.5, -74], [6, 4]];
const LANCE: Point[] = [[-2, 4], [-2.6, -26], [-8, -34], [-2.4, -46], [-1.2, -112], [0, -122], [1.2, -112], [2.4, -46], [8, -34], [2.6, -26], [2, 4]];
const HALBERD: Point[] = [[-1.6, 4], [-1.6, -78], [-13, -82], [-1.6, -86], [-2, -94], [0, -116], [2, -94], [1.6, -90], [13, -92], [20, -101], [25, -91], [26, -82], [24, -72], [18, -63], [12, -74], [1.6, -76], [1.6, 4]];
const SPEAR: Point[] = [[-1.3, 4], [-1.3, -84], [-5, -90], [0, -106], [5, -90], [1.3, -84], [1.3, 4]];
const SHIELD: Point[] = [[-15, 0], [-17, -18], [-15, -32], [0, -37], [15, -32], [17, -18], [15, 0], [8, 8], [-8, 8]];
const POLE: Point[] = [[-1.8, 4], [-1.8, -116], [-4, -118], [0, -128], [4, -118], [1.8, -116], [1.8, 4]];
const CLOTH: Point[] = [[1.6, -114], [27, -109], [29, -96], [26, -84], [30, -70], [27, -55], [22, -62], [19, -47], [14, -59], [10, -52], [8, -63], [1.8, -58]];
const CROW: Point[] = [[-13, 3], [-5, 0], [-3, -8], [1, -12], [2, -17], [6, -18.5], [12, -16], [7.5, -14.5], [8, -9], [5, -3], [2, 0], [2.6, 5], [1, 5], [0, 0.6]];

const ARMS = [SWORD, LANCE, SWORD, HALBERD, GREAT, SPEAR, SWORD, LANCE] as const;

export interface BladesProps {
  seed: number;
  width: number;
  height: number;
  /** Height of an ordinary sword. */
  tall: number;
  count: number;
  fill: string;
  rim: string;
  cloth: string;
  /** A strip of earth along the bottom. Default true. */
  ground?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Left standing where their owners stopped needing them. */
export const Blades = memo(function Blades({ seed, width, height, tall, count, fill, rim, cloth, ground = true, style }: BladesProps) {
  const { steel, rags, earth } = useMemo(() => {
    const roll = dice(seed);
    const k = tall / 88;
    let steel = '';
    let rags = '';
    for (let i = 0; i < count; i++) {
      const x = ((i + roll(0.1, 0.9)) / count) * width;
      const y = height - roll(0, height * 0.12) - 6 * k;
      const lean = roll(-24, 24);
      const size = k * roll(0.72, 1.14);
      const kind = Math.floor(roll(0, 11));
      if (kind === 8) {
        steel += polygon(place(POLE, x, y, lean * 0.6, size));
        rags += polygon(place(CLOTH, x, y, lean * 0.6, size, roll() < 0.5));
      } else if (kind === 9) {
        steel += polygon(place(SHIELD, x, y, lean * 1.4, size)) + polygon(place(SPEAR, x + 14 * size, y, lean - 8, size));
      } else {
        steel += polygon(place(ARMS[kind % ARMS.length]!, x, y, lean, size));
        if (kind === 4 && i % 2) steel += polygon(place(CROW, x + Math.sin((lean * Math.PI) / 180) * 119 * size, y - Math.cos((lean * Math.PI) / 180) * 119 * size - 4 * size, 0, size * 1.1, roll() < 0.5));
      }
    }
    const lumps: Point[] = [[0, height]];
    for (let i = 0; i <= 14; i++) lumps.push([(i / 14) * width, height - roll(3, 15) * k - 4]);
    lumps.push([width, height]);
    return { steel, rags, earth: polygon(lumps) };
  }, [seed, width, height, tall, count]);
  return (
    <Svg width={width} height={height} style={style}>
      <Path d={rags} fill={cloth} />
      <Path d={steel} fill={rim} transform="translate(1.1 -0.7)" />
      <Path d={ground ? steel + earth : steel} fill={fill} />
    </Svg>
  );
});

/* ------------------------------------------------------------------- the crows */

/** Seen from below, wings out, 60 wide. */
const GLIDER = 'M0 12C8 4 17 3 24 9L27 6C29 4 31 4 33 6L36 9C43 3 52 4 60 12C52 10 45 12 39 17L36 16L34 25H26L24 16L21 17C15 12 8 10 0 12Z';
export const Crow = memo(function Crow({ size, tint }: { size: number; tint: string }) {
  return <Svg width={size} height={size * 0.45} viewBox="0 0 60 27"><Path d={GLIDER} fill={tint} /></Svg>;
});
