/**
 * Oktavia of the Eight Steps. She practised her eight jumps until she grew a leg for each, and every foot
 * stands on one of the eight squares a knight can reach. Count the legs in the air: at eight, she comes down.
 */
import { memo } from 'react';
import { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import type { Mood } from '../../../types/lesson';
import { Brows, Eyes, Pupils, type EyeSpot } from '../face';
import type { Pt } from '../feather';
import { Fade, Ink, Rig, Solid, blink, chatter, glance, useCanvas, useInkId, usePulse, useSprung, useTalk, wave, type Frame, type Pulse } from '../kit';
import { BladeHalo } from './blades';
import type { BossArtProps } from './piece-boss';

const IVORY = { body: ['#C9BD9E', '#4C4434'], rim: '#FFF8E6', line: '#8A7D61', deep: '#241E15' } as const;
const RIBBON = { fill: '#8E1F27', rim: '#FF9C9C' } as const;
const EYE_COLOR = { calm: ['#D6F6FF', '#5CCBF2'], angry: ['#FFE9B0', '#FF4E2A'] } as const;

/** Hip, knee, foot. Feet stand on the eight squares a knight's jump away, seen in perspective. */
interface Leg {
  hip: Pt;
  knee: Pt;
  foot: Pt;
  /** Behind the body. */
  far: boolean;
  /** The order in which they leave the ground. */
  turn: number;
}
const LEGS: readonly Leg[] = [
  { hip: [92, 122], knee: [62, 92], foot: [70, 158], far: true, turn: 6 },
  { hip: [110, 122], knee: [140, 92], foot: [132, 158], far: true, turn: 7 },
  { hip: [86, 124], knee: [34, 94], foot: [32, 168], far: true, turn: 4 },
  { hip: [116, 124], knee: [168, 94], foot: [170, 168], far: true, turn: 5 },
  { hip: [86, 126], knee: [26, 112], foot: [16, 186], far: false, turn: 2 },
  { hip: [116, 126], knee: [176, 112], foot: [186, 186], far: false, turn: 3 },
  { hip: [94, 128], knee: [60, 122], foot: [62, 196], far: false, turn: 0 },
  { hip: [108, 128], knee: [142, 122], foot: [140, 196], far: false, turn: 1 },
];

/** How far her body sinks in the last bow. */
const BOW = 54;

/** Degrees to turn the thigh and the shin for a kick, and for lying flat in the splits. */
const TURNS = LEGS.map(({ hip, knee, foot }) => {
  const side = foot[0] < 100 ? -1 : 1;
  const angle = (from: Pt, to: Pt) => (Math.atan2(to[1] - from[1], (to[0] - from[0]) * side) * 180) / Math.PI;
  const thigh = angle(hip, knee);
  const shin = angle(knee, foot);
  const pose = (toThigh: number, toShin: number): readonly [number, number] => [side * (toThigh - thigh), side * (toShin - shin - (toThigh - thigh))];
  return { kick: pose(thigh - 12, -14 + (foot[1] - 158) * 0.7), bow: pose(-14 + (196 - foot[1]) * 0.2, 28 - (196 - foot[1]) * 0.35) };
});

const EYE: readonly EyeSpot[] = [{ x: 84, y: 52, r: 11, inner: -1 }];

/** A tapered stick from one point to another. */
function stick(a: Pt, b: Pt, wide: number, narrow: number): string {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / length;
  const ny = (b[0] - a[0]) / length;
  const at = (p: Pt, w: number) => `${(p[0] + nx * w).toFixed(1)} ${(p[1] + ny * w).toFixed(1)}`;
  return `M${at(a, wide)}L${at(b, narrow)}L${at(b, -narrow)}L${at(a, -wide)}Z`;
}
const around = (a: Pt, b: Pt, room: number): Frame => [Math.min(a[0], b[0]) - room, Math.min(a[1], b[1]) - room, Math.abs(a[0] - b[0]) + room * 2, Math.abs(a[1] - b[1]) + room * 2];
const FAR = { body: ['#8C8068', '#332D22'] } as const;

const Thigh = memo(function Thigh({ leg: { hip, knee, far } }: { leg: Leg }) {
  const id = useInkId();
  const w = far ? 2.7 : 3.4;
  return (
    <Ink frame={around(hip, knee, 9)}>
      <Defs><Fade id={id} tone={far ? FAR : IVORY} from={80} to={196} /></Defs>
      <Solid light={1.2} fill={`url(#${id})`} rim={IVORY.rim} d={stick(hip, knee, w * 1.5, w)} />
    </Ink>
  );
});

const Shin = memo(function Shin({ leg: { knee, foot, far } }: { leg: Leg }) {
  const id = useInkId();
  const { fine } = useCanvas();
  const left = foot[0] < 100 ? -1 : 1;
  const [kx, ky] = knee;
  const [fx, fy] = foot;
  const w = far ? 2.7 : 3.4;
  const at = (t: number): Pt => [kx + (fx - kx) * t, ky + (fy - ky) * t];
  return (
    <Ink frame={around(knee, foot, 14)}>
      <Defs><Fade id={id} tone={far ? FAR : IVORY} from={80} to={196} /></Defs>
      <Solid light={1.2} fill={`url(#${id})`} rim={IVORY.rim} d={stick(knee, foot, w, w * 0.62)} />
      {(fine ? [0.34, 0.45, 0.56] : [0.4, 0.58]).map((t) => <Path key={t} d={stick(at(t), at(t + 0.06), w * 1.2, w * 1.15)} fill={RIBBON.fill} />)}
      <Circle cx={kx} cy={ky} r={w * 1.75} fill={IVORY.rim} />
      <Circle cx={kx + 0.9} cy={ky + 0.7} r={w * 1.45} fill={RIBBON.fill} />
      <Path d={`M${fx - 5} ${fy - 8}H${fx + 5}L${fx + 7 + left * 3} ${fy}H${fx - 7 + left * 3}Z`} fill={IVORY.rim} />
      <Path d={`M${fx - 4} ${fy - 7}H${fx + 5}L${fx + 7 + left * 3} ${fy}H${fx - 6 + left * 3}Z`} fill={IVORY.deep} />
    </Ink>
  );
});

function LegRig({ leg, index, pulse, wind, strike, rage, down }: { leg: Leg; index: number; pulse: Pulse; wind: SharedValue<number>; strike: SharedValue<number>; rage: SharedValue<number>; down: SharedValue<number> }) {
  const { k } = useCanvas();
  const side = leg.foot[0] < 100 ? 1 : -1;
  const { kick, bow } = TURNS[index]!;
  /** One leg after another, one square at a time: an eight-count she has never stopped counting. */
  const step = useDerivedValue(() => {
    const beat = (pulse.t.value + pulse.offset - index + 16) % 8;
    return beat < 0.8 ? Math.sin((beat / 0.8) * Math.PI) * pulse.live.value * (1 - Math.max(0, down.value)) : 0;
  });
  const up = useDerivedValue(() => Math.max(Math.min(1, Math.max(0, wind.value * 8 - leg.turn)), Math.min(1, -strike.value * 2)) * (1 - Math.max(0, down.value)));
  const thigh = useAnimatedStyle(() => ({
    transform: [
      { translateY: (Math.max(0, down.value) * BOW - up.value * 6) * k },
      { rotate: `${kick[0] * up.value + bow[0] * Math.max(0, down.value) + side * step.value * 3}deg` },
    ],
  }));
  const shin = useAnimatedStyle(() => ({
    transform: [{ rotate: `${kick[1] * up.value * (1 + rage.value * 0.12) + bow[1] * Math.max(0, down.value) + side * step.value * 9}deg` }],
  }));
  return (
    <Rig origin={leg.hip} style={thigh}>
      <Thigh leg={leg} />
      <Rig origin={leg.knee} style={shin}><Shin leg={leg} /></Rig>
    </Rig>
  );
}

/** The eight squares, lit from below. In the second phase all of them burn at once. */
const Squares = memo(function Squares({ hot }: { hot: boolean }) {
  const id = useInkId();
  return (
    <Ink frame={[-20, 140, 240, 70]}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={150} x2={0} y2={204}>
          <Stop offset={0} stopColor={hot ? '#FF5A2E' : '#5CCBF2'} stopOpacity={hot ? 0.75 : 0.3} />
          <Stop offset={1} stopColor={hot ? '#FFB347' : '#BDEBFF'} stopOpacity={hot ? 0.95 : 0.5} />
        </LinearGradient>
      </Defs>
      {LEGS.map(({ foot: [x, y] }) => {
        const s = 0.55 + (y - 150) / 90;
        return <Path key={`${x}`} d={`M${x} ${y - 7 * s}L${x + 20 * s} ${y}L${x} ${y + 7 * s}L${x - 20 * s} ${y}Z`} fill={`url(#${id})`} />;
      })}
      <Path d="M101 164L119 172L101 180L83 172Z" stroke={hot ? '#FFB347' : '#BDEBFF'} strokeWidth={1.4} strokeDasharray="3 3" fill="none" opacity={0.5} />
    </Ink>
  );
});

const Body = memo(function Body() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[50, 66, 106, 84]}>
      <Defs><Fade id={id} tone={IVORY} from={50} to={140} /></Defs>
      <Solid light={2.4} fill={`url(#${id})`} rim={IVORY.rim} d="M82 82C76 96 78 108 84 120C86 128 92 134 101 134C110 134 116 128 118 120C124 108 126 96 120 80Z" />
      <Path d="M101 98V132" stroke={IVORY.deep} strokeWidth={1.6} opacity={0.6} />
      {fine && <Path d="M94 104L108 110M108 104L94 110M95 114L107 120M107 114L95 120" stroke={RIBBON.fill} strokeWidth={2.2} strokeLinecap="round" />}
      {fine && <Path d="M86 98C84 106 86 114 90 122M117 98C119 106 117 114 113 122" stroke={IVORY.line} strokeWidth={1.4} strokeLinecap="round" fill="none" />}
      <Solid light={2} fill="#6B161D" rim={RIBBON.rim} d="M58 88C54 82 60 76 66 79C68 72 76 72 78 77C82 70 92 70 94 76C98 69 108 69 110 76C114 70 124 70 126 77C130 72 138 74 138 81C146 80 150 86 146 92C142 100 132 97 130 94C128 101 118 101 115 96C112 103 102 103 99 97C96 103 86 103 84 96C80 101 72 100 71 94C67 97 60 95 58 88Z" />
      {fine && <Path d="M70 82L74 92M86 78L88 94M102 77L102 95M118 78L116 94M132 82L128 92" stroke="#FF9C9C" strokeWidth={1.3} strokeLinecap="round" opacity={0.6} />}
    </Ink>
  );
});

/** Three layers of net, and it hides where eight legs begin. */
const Tutu = memo(function Tutu({ back }: { back: boolean }) {
  const { fine } = useCanvas();
  const frill = (rx: number, ry: number, y: number, tufts: number) => {
    const points = Array.from({ length: tufts + 1 }, (_, i) => (Math.PI * i) / tufts);
    const at = (angle: number, grow: number) => `${(101 - Math.cos(angle) * rx * grow).toFixed(1)} ${(y + Math.sin(angle) * ry * grow).toFixed(1)}`;
    return `M${101 - rx} ${y}${points.slice(1).map((angle, i) => `Q${at((points[i]! + angle) / 2, 1.24)} ${at(angle, 1)}`).join('')}C${101 + rx * 0.7} ${y - ry * 0.8} ${101 - rx * 0.7} ${y - ry * 0.8} ${101 - rx} ${y}Z`;
  };
  if (back) return <Ink frame={[34, 104, 134, 50]}><Path d={frill(52, 17, 122, 13)} fill="#5F1219" stroke={RIBBON.rim} strokeWidth={1.2} /></Ink>;
  return (
    <Ink frame={[34, 104, 134, 50]}>
      <Solid light={1.8} fill="#8E1F27" rim={RIBBON.rim} d={frill(46, 14, 119, 11)} />
      <Solid light={1.8} fill="#D8CCAE" rim={IVORY.rim} d={frill(35, 10, 117, 9)} />
      {fine && <Path d="M72 120L68 130M84 123L82 136M101 124V138M118 123L120 136M130 120L134 130" stroke="#5F1219" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />}
    </Ink>
  );
});

const FACE = 'M116 24C102 14 84 20 73 33C61 45 46 56 35 67C27 73 26 82 34 87C42 91 51 87 59 89C63 95 73 99 81 97L86 88L122 86C134 66 132 40 116 24Z';

const Head = memo(function Head() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[12, -22, 150, 126]}>
      <Defs>
        <Fade id={id} tone={IVORY} from={0} to={112} />
        <Fade id={`${id}w`} tone={{ body: ['#F4ECD8', '#9A8E72'] }} from={0} to={110} />
      </Defs>
      <Solid light={2.2} fill={RIBBON.fill} rim={RIBBON.rim} d="M128 8C140 -4 156 -2 158 9C152 12 147 15 142 20C152 21 160 30 156 40C146 38 138 32 132 23Z" />
      <Circle cx={130} cy={16} r={5} fill={RIBBON.rim} />
      <Solid light={1.8} fill={`url(#${id})`} rim={IVORY.rim} d="M96 22C92 10 96 0 103 -7C110 0 113 11 110 23ZM110 22C110 11 115 3 122 -2C126 6 126 16 120 25Z" />
      <Solid light={2.4} fill={`url(#${id})`} rim={IVORY.rim} d={FACE} />
      <Solid light={2} fill={`url(#${id}w)`} rim="#FFFFFF" d="M98 20C110 8 130 10 136 24C148 26 152 40 145 49C154 56 153 70 143 74C146 84 138 94 128 92C124 100 112 100 109 92C116 84 122 74 121 62C122 48 118 34 98 20Z" />
      {fine && <Path d="M112 18C122 18 130 26 126 34C122 39 115 35 118 30M126 42C136 42 142 50 137 57C132 61 126 56 130 52M124 68C133 68 138 76 133 82C128 86 122 81 126 77" stroke="#8F8469" strokeWidth={1.8} strokeLinecap="round" fill="none" />}
      <Ellipse cx={37} cy={74} rx={2.8} ry={3.8} fill={IVORY.deep} transform="rotate(30 37 74)" />
      <Path d="M34 84C43 88 51 83 60 83" stroke={IVORY.deep} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M36 84C44 88 50 85 55 83.5C50 91 40 91 36 84Z" fill={RIBBON.fill} />
      <Circle cx={66} cy={72} r={2.2} fill={IVORY.deep} />
      {fine && <Path d="M104 66C102 76 95 81 87 79M60 46C52 54 47 60 43 65" stroke={IVORY.line} strokeWidth={1.5} strokeLinecap="round" fill="none" />}
    </Ink>
  );
});

/** Stage mask. It comes off for the second phase, because the performance of her life needs a face. */
const Mask = memo(function Mask() {
  const shape = 'M63 58C61 43 71 33 86 33C98 33 107 40 107 50C107 64 98 71 86 71C74 71 65 69 63 58ZM84 39.5C76 39.5 70.5 45 70.5 52C70.5 59 76.5 64.5 84 64.5C92 64.5 97.5 59 97.5 52C97.5 45 92 39.5 84 39.5Z';
  return (
    <Ink frame={[50, 14, 78, 70]}>
      <Path fillRule="evenodd" fill={RIBBON.rim} d={shape} />
      <Path fillRule="evenodd" fill="#3A0E14" transform="translate(1.6 1.2)" d={shape} />
      <Path d="M98 38L108 24M102 43L116 32M105 50L118 44" stroke="#FFE1A0" strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={70} cy={66} r={2} fill="#FFE1A0" />
    </Ink>
  );
});

const Lashes = memo(function Lashes({ hot }: { hot: boolean }) {
  return (
    <Ink frame={[60, 24, 54, 54]}>
      <Path d="M94 43L101 36M96.5 48L105 44M97 54L105 54" stroke={hot ? '#FFE9B0' : IVORY.deep} strokeWidth={2.6} strokeLinecap="round" />
    </Ink>
  );
});

/** She wanted an audience more than she wanted to win. */
const Roses = memo(function Roses() {
  return (
    <Ink frame={[-24, 150, 248, 68]}>
      {[[24, 190, -24], [60, 199, 14], [150, 198, -12], [184, 188, 26]].map(([x, y, turn]) => (
        <G key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <Path d="M0 0L24 3M10 1L14 -5M15 2L19 7" stroke="#4E7F5A" strokeWidth={2.4} strokeLinecap="round" fill="none" />
          <Circle cx={-2} cy={0} r={6.5} fill={RIBBON.rim} />
          <Circle cx={-1.2} cy={0.7} r={5.6} fill={RIBBON.fill} />
          <Path d="M-4 0C-4 -3 1 -4 2 -1C2 2 -2 2 -2 0" stroke="#FFB5B5" strokeWidth={1.3} fill="none" />
        </G>
      ))}
    </Ink>
  );
});

const Beams = memo(function Beams() {
  const id = useInkId();
  return (
    <Ink frame={[-60, -60, 320, 270]}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={-60} x2={0} y2={200}>
          <Stop offset={0} stopColor="#FFE9B0" stopOpacity={0.62} />
          <Stop offset={1} stopColor="#FF8A3D" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d="M-30 -60H-14L150 200H20Z" fill={`url(#${id})`} />
      <Path d="M230 -60H214L50 200H180Z" fill={`url(#${id})`} />
    </Ink>
  );
});

const POSE: Record<Mood, readonly [number, number]> = {
  happy: [0, 0], excited: [-8, 5], thinking: [8, 0], smug: [-10, 2], shocked: [-12, 7], sad: [14, -7], proud: [-14, 5], determined: [4, 0],
};

/** Drawn a little larger than the box, so she is brought down to size here. */
const FIT = 0.94;

export const Oktavia = memo(function Oktavia({ mood, blows, talking = false, still = false, arena = false }: BossArtProps) {
  const { k } = useCanvas();
  const { hit, flash, strike, wind, rage, down } = blows;
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const angry = arena && blows.angry;
  const face: Mood = blows.fallen ? 'proud' : mood;
  const [eye, glow] = angry ? EYE_COLOR.angry : EYE_COLOR.calm;
  const tilt = useSprung(POSE[face][0], undefined, still);
  const lift = useSprung(POSE[face][1], undefined, still);

  const root = useAnimatedStyle(() => ({
    transform: [
      { translateX: (hit.value * 9 + Math.max(0, wind.value - 0.7) * 2.4 * wave(pulse, 0.125)) * k },
      { translateY: strike.value * 15 * k },
      { rotate: `${hit.value * 6 + wave(pulse, 8) * 0.8}deg` },
      { scale: FIT * (1 + Math.max(0, strike.value) * 0.13 + rage.value * 0.03) },
    ],
  }));
  /* She does not topple. She takes the deepest bow of her career, and does not get up from it. */
  const body = useAnimatedStyle(() => ({
    transform: [
      { translateY: (wave(pulse, 2.4) * 1.4 * (1 - Math.max(0, down.value)) - wind.value * 6 - rage.value * 3 + down.value * BOW) * k },
      { rotate: `${wave(pulse, 4.8) * 1.2 - wind.value * 4 + down.value * 5}deg` },
    ],
  }));
  const head = useAnimatedStyle(() => ({
    transform: [
      { translateX: -Math.max(0, down.value) * 6 * k },
      { translateY: (-lift.value * (1 - Math.max(0, down.value)) - talk.value * chatter(pulse) * 2.6 + Math.max(0, down.value) * 12) * k },
      { rotate: `${tilt.value * (1 - Math.max(0, down.value)) + wave(pulse, 4.8, 0.2) * 2 - wind.value * 10 + strike.value * 14 - hit.value * 14 - Math.max(0, down.value) * 34 + talk.value * wave(pulse, 1.5) * 2}deg` },
    ],
  }));
  const mask = useAnimatedStyle(() => ({ opacity: 1 - rage.value, transform: [{ translateX: -rage.value * 30 * k }, { translateY: rage.value * 90 * k }, { rotate: `${rage.value * -120}deg` }] }));
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 2 * k }] }));
  const white = useAnimatedStyle(() => ({ opacity: flash.value }));
  const beams = useAnimatedStyle(() => ({ opacity: rage.value * (0.8 + wave(pulse, 6) * 0.15), transform: [{ rotate: `${wave(pulse, 8) * 2 * (1 - Math.max(0, down.value))}deg` }] }));
  const floor = useAnimatedStyle(() => ({ opacity: (1 - Math.max(0, down.value) * 0.5) * (0.7 + wave(pulse, 3) * 0.1 + wind.value * 0.3) }));
  const roses = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, down.value - 0.8) * 10), transform: [{ translateY: (Math.min(1, Math.max(0, down.value)) - 1) * 60 * k }] }));
  const legs = { pulse, wind, strike, rage, down };

  return (
    <>
      {arena && <Rig origin={[100, -60]} style={beams}><Beams /></Rig>}
      {arena && <BladeHalo blows={blows} pulse={pulse} />}
      <Rig origin={[100, 196]} style={root}>
        <Rig style={floor}><Squares hot={angry} /></Rig>
        {LEGS.map((leg, i) => (leg.far ? <LegRig key={i} leg={leg} index={i} {...legs} /> : null))}
        <Rig origin={[101, 124]} style={body}><Tutu back /></Rig>
        {LEGS.map((leg, i) => (leg.far ? null : <LegRig key={i} leg={leg} index={i} {...legs} />))}
        <Rig origin={[101, 124]} style={body}>
          <Body />
          <Tutu back={false} />
          <Rig origin={[112, 84]} style={head}>
            <Head />
            <Rig origin={[84, 52]} style={lids}>
              <Eyes mood={face} eyes={EYE} color={eye} glow={glow} halo={2.3} />
              <Rig style={look}><Pupils mood={face} eyes={EYE} color="#141008" size={0.44} spark="#FFFFFF" /></Rig>
            </Rig>
            <Lashes hot={angry} />
            <Rig origin={[86, 52]} style={mask}><Mask /></Rig>
            <Brows mood={face} eyes={EYE} color={IVORY.rim} weight={0.36} />
            <Rig style={white}><Ink frame={[12, -22, 150, 126]}><Path fill="#FFF3DC" d={FACE} /></Ink></Rig>
          </Rig>
        </Rig>
      </Rig>
      {arena && <Rig style={roses}><Roses /></Rig>}
    </>
  );
});
