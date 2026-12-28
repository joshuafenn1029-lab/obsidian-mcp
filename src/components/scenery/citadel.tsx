/** The Eighth Rank: dawn from behind the Tree, stone kings asleep in the snow, a bridge that stops halfway, squares that never came down. */
import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Mask, Path, RadialGradient, Stop } from 'react-native-svg';
import { color } from '../../theme';
import { useSvgId } from '../kit/Glow';
import { mix } from '../kit/ink';
import { archway } from './draw';

const RAYS = [-78, -58, -41, -27, -12, 4, 17, 33, 49, 64, 80].map((angle, i) => {
  const wide = i % 3 === 0 ? 4.6 : i % 3 === 1 ? 2.4 : 3.3;
  const at = (a: number, r: number) => `${(200 + Math.sin((a * Math.PI) / 180) * r).toFixed(1)} ${(260 - Math.cos((a * Math.PI) / 180) * r).toFixed(1)}`;
  return `M200 260L${at(angle - wide, 420)}L${at(angle + wide, 420)}Z`;
}).join('');

/** The first morning in a thousand years, not quite here yet. Rays spread from the middle of the bottom edge. */
export const Dawn = memo(function Dawn({ width, height, accent, style }: { width: number; height: number; accent: string; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('dawn');
  return (
    <Svg width={width} height={height} viewBox="0 0 400 280" preserveAspectRatio="xMidYMax slice" style={style}>
      <Defs>
        <RadialGradient id={id} gradientUnits="userSpaceOnUse" cx={200} cy={260} r={260}>
          <Stop offset="0" stopColor="#FFF4D2" stopOpacity={0.95} />
          <Stop offset="0.3" stopColor={accent} stopOpacity={0.62} />
          <Stop offset="0.7" stopColor={accent} stopOpacity={0.18} />
          <Stop offset="1" stopColor={accent} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${id}r`} gradientUnits="userSpaceOnUse" cx={200} cy={260} r={300}>
          <Stop offset="0" stopColor="#FFF4D2" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#FFF4D2" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1={0} y1={196} x2={0} y2={278}>
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <Mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={800} height={480}>
          <Path d="M-200 -200H600V280H-200Z" fill={`url(#${id}f)`} />
        </Mask>
      </Defs>
      <G mask={`url(#${id}m)`}>
        <Path d="M-200 -200H600V280H-200Z" fill={`url(#${id})`} />
        <Path d={RAYS} fill={`url(#${id}r)`} />
      </G>
    </Svg>
  );
});

/* --------------------------------------------------------- the sleeping kings */

const THRONE = 'M18 250V84L23 52L30 26L38 54L41 70H119L122 54L130 26L137 52L142 84V250Z';
const BODY =
  'M80 92C96 92 112 98 121 112C129 126 131 146 133 164C142 172 144 184 142 196L138 250H22L18 196C16 184 18 172 27 164C29 146 31 126 39 112C48 98 64 92 80 92Z';
const HEAD = 'M58 62C58 56 102 56 102 62L103 84C102 104 92 118 80 126C68 118 58 104 57 84Z';
const CROWN = 'M55 66L50 34L62 48L68 26L80 45L92 26L98 48L110 34L105 66C92 60 68 60 55 66Z';
const SWORD = 'M74 150H86L84 246L80 254L76 246ZM58 142H102V150H58ZM76 124H84V142H76ZM74 118a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z';
const HANDS = 'M60 132C64 126 74 126 78 130V146C72 150 64 148 60 142ZM100 132C96 126 86 126 82 130V146C88 150 96 148 100 142Z';
const KNEES = 'M24 188C30 176 52 174 62 186L66 250H26ZM136 188C130 176 108 174 98 186L94 250H134Z';
const FOLDS = 'M46 116C40 138 38 152 38 166M114 116C120 138 122 152 122 166M56 108C52 122 50 134 50 146M104 108C108 122 110 134 110 146M36 200C38 218 38 234 36 248M124 200C122 218 122 234 124 248M52 200C54 220 54 236 54 248M108 200C106 220 106 236 106 248';
const FACE = 'M64 82C68 86 73 86 76 83M96 82C92 86 87 86 84 83M80 84L78 94H82M72 102C77 99 83 99 88 102M70 106C72 114 76 120 80 124C84 120 88 114 90 106';
const SNOW =
  'M55 64L50 34L56 44C58 52 62 50 62 48L68 26L73 40C76 48 78 46 80 45L92 26L95 38C97 48 98 50 98 48L110 34L107 50C100 54 92 50 86 54C78 50 72 56 66 53C62 58 58 56 55 64Z' +
  'M39 112C48 98 60 93 66 93C62 100 58 98 54 104C48 104 46 114 36 124ZM121 112C112 98 100 93 94 93C98 100 102 98 106 104C112 104 114 114 124 124Z' +
  'M18 84L23 52L30 26L34 42C30 48 30 60 26 62C24 72 22 74 18 84ZM142 84L137 52L130 26L126 42C130 48 130 60 134 62C136 72 138 74 142 84Z' +
  'M24 188C30 176 52 174 62 186C56 184 52 190 46 186C40 190 32 184 24 194ZM136 188C130 176 108 174 98 186C104 184 108 190 114 186C120 190 128 184 136 194Z' +
  'M56 142H104L102 146C94 144 90 148 80 145C70 148 64 144 58 146Z';

/** They were told it would only be a minute. 160 wide, 254 tall. */
export const StoneKing = memo(function StoneKing({ height, fill, rim, ink, snow, lean = 0, buried = 0.22, style }: { height: number; fill: string; rim: string; ink: string; snow: string; lean?: number; buried?: number; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('king');
  const fading = (name: string, hex: string) => (
    <LinearGradient id={`${id}${name}`} gradientUnits="userSpaceOnUse" x1={0} y1={250 * (1 - buried)} x2={0} y2={246}>
      <Stop offset="0" stopColor={hex} />
      <Stop offset="0.4" stopColor={hex} stopOpacity={0.4} />
      <Stop offset="0.72" stopColor={hex} stopOpacity={0.07} />
      <Stop offset="1" stopColor={hex} stopOpacity={0} />
    </LinearGradient>
  );
  const stone = `url(#${id}f)`;
  const light = `url(#${id}r)`;
  const throne = mix(fill, ink, 0.4);
  return (
    <Svg width={height * (176 / 262)} height={height} viewBox="-8 -4 176 262" style={style}>
      <Defs>
        {fading('f', fill)}
        {fading('r', rim)}
        {fading('t', throne)}
        {fading('i', ink)}
      </Defs>
      <G transform={`rotate(${lean} 80 250)`}>
        <Path d={THRONE} fill={light} transform="translate(1.800 -1)" />
        <Path d={THRONE} fill={`url(#${id}t)`} />
        <Path d={BODY} fill={light} transform="translate(1.800 -1.200)" />
        <Path d={BODY} fill={stone} />
        <Path d={FOLDS} stroke={`url(#${id}i)`} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        <Path d={KNEES} fill={light} transform="translate(1.400 -1.200)" />
        <Path d={KNEES} fill={stone} />
        <Path d={SWORD} fill={light} />
        <Path d={SWORD} fill={`url(#${id}t)`} transform="translate(-1.400 0.800)" />
        <Path d={HANDS} fill={stone} />
        <G transform="translate(0 5) rotate(5 80 120)">
          <Path d={CROWN + HEAD} fill={rim} transform="translate(1.700 -1)" />
          <Path d={HEAD} fill={fill} />
          <Path d={CROWN} fill={mix(fill, ink, 0.22)} />
          <Path d={FACE} stroke={ink} strokeWidth={2} strokeLinecap="round" fill="none" />
        </G>
        <Path d={SNOW} fill={snow} opacity={0.88} transform="translate(0 3)" />
      </G>
    </Svg>
  );
});

/* -------------------------------------------------------------- the bridge */

const DECK = (() => {
  let d = 'M400 34H118L112 40L104 36L98 44L90 40L92 50L84 54L96 60L100 70L108 64L112 78L120 72V220H138V96C138 82 150 70 166 70C182 70 194 82 194 96V240H214V96C214 78 228 66 246 66C264 66 278 78 278 96V260H300V96C300 76 316 62 338 62C360 62 376 76 376 96V280H400Z';
  for (let x = 134; x < 400; x += 24) d += `M${x} 34V26H${x + 12}V34Z`;
  return d + archway(156, 50, 0.1, 0.1);
})();

/** Four hundred were begun. This is one of the good ones. It comes in from the right and stops. 400 wide, 280 tall. */
export const Bridge = memo(function Bridge({ width, fill, rim, snow, mirrored = false, style }: { width: number; fill: string; rim: string; snow: string; mirrored?: boolean; style?: StyleProp<ViewStyle> }) {
  const id = useSvgId('bridge');
  return (
    <Svg width={width} height={width * 0.7} viewBox="0 0 400 280" style={style}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={90} x2={0} y2={230}>
          <Stop offset="0" stopColor={fill} />
          <Stop offset="1" stopColor={fill} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <G transform={mirrored ? 'translate(400 0) scale(-1 1)' : undefined}>
        <Path d="M400 32H118L112 38M134 24H146M158 24H170M182 24H194M206 24H218M230 24H242M254 24H266M278 24H290M302 24H314M326 24H338M350 24H362M374 24H386" stroke={rim} strokeWidth={2.4} fill="none" />
        <Path d={DECK} fill={`url(#${id})`} />
        <Path d="M400 34H120C132 39 146 36 160 38C190 41 214 35 246 38C280 41 330 35 400 39Z" fill={snow} opacity={0.75} />
        <Path d="M66 74L78 68L84 80L74 88ZM52 104L60 98L66 108L58 114ZM78 118L84 114L88 122L81 126Z" fill={fill} opacity={0.8} />
      </G>
    </Svg>
  );
});

/* ------------------------------------------------------- squares in the air */

/** A piece of the board that never came down. 120 wide, 110 tall. */
export const Floater = memo(function Floater({ width, light, dark, side, snow }: { width: number; light: string; dark: string; side: string; snow: string }) {
  const shade = mix(side, color.lampblack, 0.28);
  return (
    <Svg width={width} height={width * (110 / 120)} viewBox="0 0 120 110">
      <Path d="M4 30V44L12 50L16 66L28 62L34 82L46 78L52 98L60 104V60Z" fill={side} />
      <Path d="M116 30V46L106 50L102 70L92 64L84 86L74 80L68 100L60 104V60Z" fill={shade} />
      <Path d="M60 0L116 30L60 60L4 30Z" fill={light} />
      <Path d="M60 0L88 15L60 30L32 15ZM60 30L88 45L60 60L32 45Z" fill={dark} />
      <Path d="M4 30L60 60L116 30" stroke={snow} strokeWidth={1.6} fill="none" opacity={0.7} />
      <Path d="M60 0L82 12C74 16 66 11 58 14C50 12 44 14 40 11ZM98 20L116 30L100 38C96 34 104 30 96 27Z" fill={snow} opacity={0.85} />
    </Svg>
  );
});
