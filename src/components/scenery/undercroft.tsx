/** The Undercroft: roots of the Tree through a broken vault, one shaft of moonlight, tombs, and a giant asleep. */
import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from '../../theme';
import { useSvgId } from '../kit/Glow';
import { mix, veil } from '../kit/ink';
import { polygon, ribbon, type Point } from './draw';

/** Where the roof came down. */
const HOLE: Point[] = [[52, 34], [96, 22], [118, 30], [160, 12], [206, 26], [232, 20], [262, 48], [256, 82], [276, 112], [252, 150], [258, 176], [214, 196], [186, 190], [160, 214], [120, 200], [92, 206], [66, 176], [72, 148], [40, 122], [50, 90], [34, 62]];
const RUBBLE = 'M52 34L72 48L96 22M160 12L164 34L206 26M262 48L240 62L256 82M276 112L250 118L252 150M214 196L206 174L186 190M120 200L118 180L92 206M72 148L92 140L40 122M50 90L74 88L34 62';
const MOON = 'M176 58A40 40 0 1 0 204 126A48 48 0 0 1 176 58Z';
const STARS: Point[] = [[92, 62], [118, 96], [104, 142], [142, 168], [226, 74], [234, 132], [150, 44]];

/** The hole in the vault, 300 wide and 240 tall, with a thin moon in it. */
export const Breach = memo(function Breach({ width, rock, accent, style }: { width: number; rock: string; accent: string; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('breach');
  const hole = polygon(HOLE);
  return (
    <Svg width={width} height={width * 0.8} viewBox="0 0 300 240" style={style}>
      <Defs>
        <ClipPath id={id}><Path d={hole} /></ClipPath>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor={mix(rock, accent, 0.34)} />
          <Stop offset="1" stopColor={mix(rock, accent, 0.62)} />
        </LinearGradient>
      </Defs>
      <Path d={hole} fill={mix(rock, color.lampblack, 0.5)} transform="translate(-5 -5)" />
      <Path d={hole} fill={`url(#${id}s)`} />
      <G clipPath={`url(#${id})`}>
        <Circle cx={174} cy={100} r={78} fill={veil('#F2F6E4', 0.12)} />
        <Circle cx={174} cy={100} r={58} fill={veil('#F2F6E4', 0.12)} />
        <Path d={MOON} fill="#F4F3DC" />
        {STARS.map(([x, y]) => <Circle key={x} cx={x} cy={y} r={x % 3 ? 1.6 : 2.3} fill="#F4F3DC" opacity={0.75} />)}
        <Path d={ribbon([[20, 20], [70, 60], [84, 110], [66, 160], [78, 214]], 17, 7)} fill={mix(rock, color.lampblack, 0.42)} />
        <Path d={ribbon([[84, 100], [116, 130], [118, 170], [140, 216]], 8, 3)} fill={mix(rock, color.lampblack, 0.42)} />
      </G>
      <Path d={RUBBLE} stroke={mix(rock, color.lampblack, 0.55)} strokeWidth={1.6} strokeLinejoin="round" fill="none" />
      <Path d={hole} stroke={veil('#EAF4DC', 0.5)} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
    </Svg>
  );
});

/** Moonlight through the hole. It falls from `from` to the ground, across the whole box. */
export const Shaft = memo(function Shaft({ width, height, from, to, strength = 0.24, style }: { width: number; height: number; /** Left and right edge at the top. */ from: readonly [number, number]; /** And on the ground. */ to: readonly [number, number]; strength?: number; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('shaft');
  const [a, b] = from;
  const [c, d] = to;
  const slice = (left: number, right: number) => `M${a + (b - a) * left} 0L${a + (b - a) * right} 0L${c + (d - c) * right} ${height}L${c + (d - c) * left} ${height}Z`;
  return (
    <Svg width={width} height={height} style={style}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E6F3D8" stopOpacity={0} />
          <Stop offset="0.14" stopColor="#E6F3D8" stopOpacity={strength} />
          <Stop offset="0.6" stopColor="#CFE6CB" stopOpacity={strength * 0.45} />
          <Stop offset="1" stopColor="#CFE6CB" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={slice(0, 1)} fill={`url(#${id})`} />
      <Path d={slice(0.16, 0.42)} fill={`url(#${id})`} />
      <Path d={slice(0.6, 0.74)} fill={`url(#${id})`} />
    </Svg>
  );
});

/** Three ways a root can come down, in a box 200 wide and 400 tall, hanging from the top. */
const ROOTS = [
  {
    great: ribbon([[60, -20], [74, 60], [46, 130], [62, 210], [34, 290], [44, 404]], 62, 22),
    small: ribbon([[62, 90], [104, 140], [96, 200], [128, 262], [120, 340]], 22, 4) + ribbon([[46, 190], [10, 240], [18, 300], [-8, 372]], 17, 3) + ribbon([[104, 150], [142, 176], [150, 226]], 9, 2),
    grain: 'M50 0C64 60 40 110 48 170C54 220 30 270 34 330M74 10C84 70 60 120 70 190M88 140C96 180 92 220 112 270M58 96L70 92M46 236L56 232',
  },
  {
    great: ribbon([[150, -20], [122, 70], [138, 150], [104, 220], [116, 292]], 54, 9),
    small: ribbon([[128, 110], [84, 150], [88, 214], [58, 268]], 20, 3) + ribbon([[132, 160], [168, 206], [160, 262], [182, 310]], 15, 2),
    grain: 'M140 0C118 60 134 110 122 160C112 200 104 230 112 280M158 10C138 60 146 100 142 150M110 132C92 160 92 190 76 230',
  },
  {
    great: ribbon([[40, -20], [66, 50], [120, 96], [150, 170], [204, 214]], 46, 20),
    small: ribbon([[96, 78], [70, 130], [84, 190], [60, 246]], 18, 3) + ribbon([[136, 130], [124, 190], [142, 240]], 13, 2),
    grain: 'M34 0C54 50 100 80 128 130C146 164 170 190 200 208M54 0C70 40 116 76 142 124',
  },
] as const;

/** A root as thick as a tower. */
export const Root = memo(function Root({ kind, height, fill, rim, mirrored = false, loose = false, style }: { kind: 0 | 1 | 2; height: number; fill: string; rim: string; mirrored?: boolean; /** Its top can be seen, so that has to dissolve as well. */ loose?: boolean; style?: StyleProp<ViewStyle> }) {
  const { great, small, grain } = ROOTS[kind];
  const id = useSvgId('root');
  const fading = (name: string, hex: string) => (
    <LinearGradient id={`${id}${name}`} gradientUnits="userSpaceOnUse" x1={0} y1={4} x2={0} y2={394}>
      <Stop offset="0" stopColor={hex} stopOpacity={loose ? 0 : 1} />
      <Stop offset="0.26" stopColor={hex} />
      <Stop offset="0.72" stopColor={hex} />
      <Stop offset="1" stopColor={hex} stopOpacity={0} />
    </LinearGradient>
  );
  return (
    <Svg width={height * 0.52} height={height} viewBox="-8 0 208 400" style={style}>
      <Defs>
        {fading('s', mix(fill, color.lampblack, 0.22))}
        {fading('r', rim)}
        {fading('f', fill)}
      </Defs>
      <G transform={mirrored ? 'translate(192 0) scale(-1 1)' : undefined}>
        <Path d={small} fill={`url(#${id}s)`} />
        <Path d={great} fill={`url(#${id}r)`} transform="translate(2 -1)" />
        <Path d={great} fill={`url(#${id}f)`} />
        <Path d={grain} stroke={mix(fill, color.lampblack, 0.35)} strokeWidth={1.7} strokeLinecap="round" fill="none" opacity={loose ? 0.5 : 1} />
      </G>
    </Svg>
  );
});

const GIANT =
  'M8 150C2 134 4 116 16 107C32 97 54 92 74 80C84 68 98 57 114 52L119 24L137 48C150 48 162 51 173 56L178 44L188 62L198 53L205 71L217 65L220 82L233 80L231 97C246 108 256 128 260 150Z';
const GIANT_LINES =
  'M20 134C40 137 60 131 72 120M120 32L127 50M173 56L166 72M188 62L180 82M205 71L194 92M220 82L206 104M231 97L214 118M74 80C70 92 74 104 84 112M140 150C136 126 146 108 162 98M94 60L88 74L96 84';

/** A knight the size of a church, asleep with its chin on the floor. Somebody has been using its nose as a candlestick. */
export const Sleeper = memo(function Sleeper({ width, fill, rim, ink, mirrored = false, style }: { width: number; fill: string; rim: string; ink: string; mirrored?: boolean; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('sleeper');
  return (
    <Svg width={width} height={width * 0.6} viewBox="0 0 270 162" style={style}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={96} x2={0} y2={158}>
          <Stop offset="0" stopColor={fill} />
          <Stop offset="1" stopColor={mix(fill, color.lampblack, 0.7)} />
        </LinearGradient>
      </Defs>
      <G transform={mirrored ? 'translate(270 0) scale(-1 1)' : undefined}>
        <Path d={GIANT} fill={rim} transform="translate(1.2 -1.7)" />
        <Path d={GIANT} fill={`url(#${id})`} />
        <Path d={GIANT_LINES} stroke={ink} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M88 88C95 96 108 95 114 85" stroke={rim} strokeWidth={3.2} strokeLinecap="round" fill="none" />
        <Path d="M91 94L88 99M98 96L97 102M106 95L108 100" stroke={rim} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M20 116C24 113 28 114 29 118C27 121 21 121 20 116Z" fill={ink} />
        <Path d="M42 99V86H48V97ZM52 96V89H57V94ZM33 103V95H38V101Z" fill={mix(color.bone, fill, 0.25)} />
        {[[45, 82], [54.5, 85], [35.5, 91]].map(([x, y]) => (
          <G key={x}>
            <Circle cx={x} cy={y} r={11} fill={veil(color.lantern, 0.2)} />
            <Path d={`M${x} ${y! - 5}C${x! + 3} ${y! - 1} ${x! + 2.5} ${y! + 3} ${x} ${y! + 3}C${x! - 2.5} ${y! + 3} ${x! - 3} ${y! - 1} ${x} ${y! - 5}Z`} fill={color.lanternGlow} />
          </G>
        ))}
      </G>
    </Svg>
  );
});

const PAWN = 'M-6 0L-4.500 -5C-3 -7 -2.500 -9 -2.500 -11H-5V-13H-2.800A4.200 4.200 0 1 1 2.800 -13H5V-11H2.500C2.500 -9 3 -7 4.500 -5L6 0Z';
const STONE = 'M0 46V17C0 6 7 0 16 0S32 6 32 17V46Z';
const COFFIN = 'M4 46L9 30H89L94 46ZM3 30L7 23H91L95 30Z';
/** One of the others, who waited until he lay down. */
const EFFIGY = 'M10 23A7 7 0 1 1 22 17C26 12 34 11 42 12L70 15C78 16 82 19 83 23Z';

/** Graves for all the pawns who never got a turn. 260 wide, 60 tall, standing on the bottom edge. */
export const Tombs = memo(function Tombs({ width, fill, rim, ink, mirrored = false, style }: { width: number; fill: string; rim: string; ink: string; mirrored?: boolean; style?: StyleProp<ViewStyle> }) {
  const stone = (x: number, lean: number, scale: number, key: string) => (
    <G key={key} transform={`translate(${x} 60) rotate(${lean}) scale(${scale}) translate(-16 -46)`}>
      <Path d={STONE} fill={rim} transform="translate(1.2 -1)" />
      <Path d={STONE} fill={fill} />
      <Path d={PAWN} fill={ink} transform="translate(16 34) scale(1.15)" />
      <Path d="M5 40H27" stroke={ink} strokeWidth={1.4} />
    </G>
  );
  return (
    <Svg width={width} height={width * 0.27} viewBox="0 0 260 70" style={style}>
      <G transform={mirrored ? 'translate(260 4) scale(-1 1)' : 'translate(0 4)'}>
        {stone(26, -7, 1.02, 'a')}
        {stone(66, 5, 0.86, 'b')}
        {stone(236, 9, 0.94, 'c')}
        <G transform="translate(98 14)">
          <Path d={`${COFFIN}${EFFIGY}`} fill={rim} transform="translate(1.2 -1.100)" />
          <Path d={EFFIGY} fill={mix(fill, rim, 0.16)} />
          <Path d={COFFIN} fill={fill} />
          <Path d="M9 30H89M24 34V43M40 34V43M56 34V43M72 34V43M46 13V23M58 14V23" stroke={ink} strokeWidth={1.5} fill="none" />
        </G>
        {[[206, 13], [213, 8], [84, 10]].map(([x, tall]) => (
          <G key={x}>
            <Path d={`M${x! - 2.4} 60V${60 - tall!}H${x! + 2.4}V60Z`} fill={mix(color.bone, fill, 0.35)} />
            <Circle cx={x} cy={60 - tall! - 4} r={10} fill={veil(color.lantern, 0.2)} />
            <Path d={`M${x} ${60 - tall! - 8}C${x! + 2.6} ${60 - tall! - 4} ${x! + 2} ${60 - tall!} ${x} ${60 - tall!}C${x! - 2} ${60 - tall!} ${x! - 2.6} ${60 - tall! - 4} ${x} ${60 - tall! - 8}Z`} fill={color.lanternGlow} />
          </G>
        ))}
      </G>
    </Svg>
  );
});
