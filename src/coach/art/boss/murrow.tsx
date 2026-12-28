/**
 * Murrow, the Walled-In. A rook nobody ever developed, so the dungeon grew over him. His eyes are lamps in
 * two windows and his mouth is a gate that has not been raised in a thousand years. In the second phase he is
 * not in the wall, he is the wall. When he falls, he falls out of it, and leaves a hole the shape of a rook.
 */
import { memo } from 'react';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import type { Mood } from '../../../types/lesson';
import { Eyes, Pupils, type EyeSpot } from '../face';
import { Fade, Glow, Ink, Rig, Solid, blink, chatter, glance, useCanvas, useInkId, usePulse, useTalk, wave, type Frame, type Pulse } from '../kit';
import { Dial } from './dial';
import { FALL, type BossArtProps } from './piece-boss';

const STONE = { body: ['#6E6C78', '#24232B'], rim: '#EFE6CF', line: '#8D8A98', deep: '#0C0B10' } as const;
const IRON = { fill: '#2A2730', rim: '#A79B84' } as const;
const WIDE: Frame = [-40, -20, 280, 240];

const TOWER = 'M40 26H70V46H86V26H114V46H130V26H160V74C160 82 153 86 151 92L152 166C152 172 158 174 162 178V196H38V178C42 174 48 172 48 166L49 92C47 86 40 82 40 74Z';
const GATE = 'M66 176V146C66 124 82 116 100 116C118 116 134 124 134 146V176Z';
const WINDOWS = 'M58 102V84C58 74 66 69 75 69C84 69 92 74 92 84V102ZM108 102V84C108 74 116 69 125 69C134 69 142 74 142 84V102Z';

const LAMPS: readonly EyeSpot[] = [{ x: 75, y: 87, r: 12, inner: 1 }, { x: 125, y: 87, r: 12, inner: -1 }];

/** x, y, width, height of the blocks that make up the wall, in rough courses. */
const BLOCKS: readonly (readonly [number, number, number, number])[] = [
  [-30, 28, 44, 26], [16, 30, 32, 22], [152, 28, 34, 24], [188, 30, 44, 24],
  [-22, 56, 34, 28], [14, 54, 30, 30], [156, 54, 38, 28], [196, 56, 34, 28],
  [-34, 86, 48, 26], [16, 86, 32, 28], [152, 84, 30, 28], [184, 86, 48, 26],
  [-24, 114, 32, 28], [10, 116, 38, 26], [152, 114, 40, 28], [194, 114, 34, 28],
  [-34, 144, 44, 26], [12, 144, 36, 26], [152, 144, 34, 26], [188, 144, 46, 26],
  [-28, 172, 38, 24], [12, 172, 30, 24], [158, 172, 38, 24], [198, 172, 32, 24],
];
const block = ([x, y, w, h]: readonly [number, number, number, number]) => `M${x + 3} ${y}H${x + w - 5}L${x + w - 2} ${y + 4}V${y + h - 4}L${x + w - 6} ${y + h - 1}H${x + 4}L${x} ${y + h - 4}V${y + 3}Z`;
const WALL = BLOCKS.map(block).join('');
/** Mortar: the same stones, a little fatter. */
const BED = BLOCKS.map(([x, y, w, h]) => block([x - 3, y - 2.5, w + 6, h + 6])).join('');

const Wall = memo(function Wall() {
  const id = useInkId();
  const { fine } = useCanvas();
  const fade = (key: string, color: string) => (
    <LinearGradient id={key} gradientUnits="userSpaceOnUse" x1={-36} y1={0} x2={236} y2={0}>
      <Stop offset={0} stopColor={color} stopOpacity={0} />
      <Stop offset={0.2} stopColor={color} stopOpacity={0.9} />
      <Stop offset={0.8} stopColor={color} stopOpacity={0.9} />
      <Stop offset={1} stopColor={color} stopOpacity={0} />
    </LinearGradient>
  );
  return (
    <Ink frame={WIDE}>
      <Defs>
        {fade(`${id}a`, '#8D8A98')}
        {fade(`${id}b`, '#34323C')}
        {fade(`${id}c`, '#100F14')}
      </Defs>
      <Path d={BED} fill={`url(#${id}c)`} />
      <Path d={WALL} fill={`url(#${id}a)`} />
      <Path d={WALL} fill={`url(#${id}b)`} transform="translate(1.8 1.4)" />
      {fine && <Path d="M24 62L30 70L27 78M170 92L176 100L172 108M20 150L28 156L26 164M168 180L176 186" stroke="#15141A" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.7} />}
      <Path d={TOWER} fill="#0C0B10" />
    </Ink>
  );
});

/** What was behind him all along: outside. It is still midnight, and the clock is still stopped, but it is outside. */
const Hole = memo(function Hole() {
  const id = useInkId();
  return (
    <Ink frame={[-20, 0, 240, 210]}>
      <Defs>
        <Glow id={id} at={[100, 100]} r={110} color="#A9C8F2" strength={0.5} />
        <Fade id={`${id}s`} tone={{ body: ['#1B2C55', '#5D7BA8'] }} from={26} to={180} />
        <ClipPath id={`${id}c`}><Path d={TOWER} /></ClipPath>
      </Defs>
      <Circle cx={100} cy={100} r={110} fill={`url(#${id})`} />
      <Path d={TOWER} fill={`url(#${id}s)`} />
      <G clipPath={`url(#${id}c)`}>
        {[[52, 40, 1.6], [64, 62, 1.1], [96, 40, 1.3], [100, 72, 1.6], [82, 92, 1.1], [58, 78, 1.4], [148, 62, 1.3], [90, 56, 1]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#FFFFFF" />)}
        <Circle cx={126} cy={72} r={19} fill="#F7F3E2" />
        <Circle cx={126} cy={72} r={15.5} stroke="#9FA9BE" strokeWidth={1.2} fill="none" />
        <Path d="M126 72V60M126 72L118 66" stroke="#4B5470" strokeWidth={2} strokeLinecap="round" />
      </G>
    </Ink>
  );
});

const Mouth = memo(function Mouth() {
  const id = useInkId();
  return (
    <Ink frame={[52, 104, 96, 84]}>
      <Defs><Glow id={id} at={[100, 172]} r={52} color="#FF8A2E" strength={0.55} /></Defs>
      <Path d={GATE} fill={STONE.deep} />
      <Path d={GATE} fill={`url(#${id})`} />
    </Ink>
  );
});

const Furnace = memo(function Furnace() {
  const id = useInkId();
  return (
    <Ink frame={[40, 96, 120, 100]}>
      <Defs><Glow id={id} at={[100, 160]} r={62} color="#FFB347" strength={1} /></Defs>
      <Path d={GATE} fill="#7A2410" />
      <Path d={GATE} fill={`url(#${id})`} />
      <Path d="M76 176C74 160 84 156 82 142C94 150 92 160 98 152C104 144 100 136 106 130C118 144 114 154 120 160C124 166 124 172 122 176Z" fill="#FFD27A" opacity={0.85} />
    </Ink>
  );
});

const Gate = memo(function Gate() {
  const bars = [77, 88.5, 100, 111.5, 123];
  return (
    <Ink frame={[52, 70, 96, 124]}>
      <Path d={bars.map((x) => `M${x - 3} 84H${x + 3}V170L${x} 180L${x - 3} 170Z`).join('')} fill={IRON.rim} />
      <Path d={bars.map((x) => `M${x - 1.6} 84H${x + 3}V170L${x + 0.4} 179L${x - 1.6} 170Z`).join('')} fill={IRON.fill} />
      <Path d="M66 126H134M66 144H134M66 161H134" stroke={IRON.rim} strokeWidth={5} />
      <Path d="M66 126.8H134M66 144.8H134M66 161.8H134" stroke={IRON.fill} strokeWidth={3.4} />
    </Ink>
  );
});

/** The front of the tower, with holes where the windows and the gate are. */
const Front = memo(function Front() {
  const id = useInkId();
  const { fine } = useCanvas();
  const d = `${TOWER}${GATE}${WINDOWS}`;
  return (
    <Ink frame={[16, 0, 160, 204]}>
      <Defs>
        <Fade id={id} tone={STONE} from={20} to={200} />
        <ClipPath id={`${id}c`}><Path d={TOWER} /></ClipPath>
      </Defs>
      <Path d={d} fill={STONE.rim} fillRule="evenodd" />
      <Path d={d} fill={`url(#${id})`} fillRule="evenodd" transform="translate(2.6 1.8)" />
      <G clipPath={`url(#${id}c)`}>
        <Path d="M42 56H158" stroke={STONE.deep} strokeWidth={3.4} opacity={0.5} />
        <Path d="M66 176V146C66 124 82 116 100 116C118 116 134 124 134 146V176" stroke={STONE.rim} strokeWidth={2} fill="none" opacity={0.55} transform="translate(0 -5)" />
        {fine && <Path d="M54 116H64M52 134H62M54 152H62M136 116H148M138 134H150M138 152H148M94 60V68M100 100V110M58 60V66M142 60V66M48 178H152" stroke={STONE.line} strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />}
        <Path d="M150 40L144 50L149 58L142 66M52 120L58 128L54 138L60 146" stroke={STONE.deep} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.6} />
      </G>
      <Path d="M58 26C50 40 40 48 42 66C44 82 34 92 38 108C41 120 34 128 37 138" stroke="#4E7F5A" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      {[[52, 36, 20], [44, 48, 200], [42, 62, 10], [44, 76, 190], [37, 90, 20], [39, 104, 200], [38, 118, 15], [36, 132, 190], [60, 30, 100]].map(([x, y, turn]) => (
        <G key={y} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <Path d="M0 0C4 -8 12 -9 15 -3C17 2 12 8 0 0Z" fill="#7FB58B" />
          <Path d="M1 0.6C5 -6 11 -7 14 -2.4C16 2 11 7 1 0.6Z" fill="#3F6B4A" />
        </G>
      ))}
      <Path d="M118 26C120 16 116 10 122 4M122 14C128 12 130 8 128 4M119 19C113 17 111 13 112 9" stroke="#6FA57C" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </Ink>
  );
});

/** Heavy lintels do the frowning. Degrees for the left one, and how far it hangs down. */
const LINTELS: Record<Mood, readonly [number, number, number]> = {
  happy: [-5, -5, -3], excited: [-7, -7, -8], thinking: [-6, 8, -3], smug: [2, -9, 2], shocked: [-9, -9, -11], sad: [-15, -15, 0], proud: [-4, -4, -3], determined: [13, 13, 3],
};

const Lintels = memo(function Lintels({ mood }: { mood: Mood }) {
  const id = useInkId();
  const [left, right, drop] = LINTELS[mood];
  return (
    <Ink frame={[36, 40, 128, 60]}>
      <Defs><Fade id={id} tone={{ body: ['#8A8794', '#4A4853'] }} from={58} to={76} /></Defs>
      <Solid light={2} fill={`url(#${id})`} rim={STONE.rim} d="M52 60H97V72H52Z" transform={`translate(0 ${drop}) rotate(${left} 75 66)`} />
      <Solid light={2} fill={`url(#${id})`} rim={STONE.rim} d="M103 60H148V72H103Z" transform={`translate(0 ${drop}) rotate(${-right} 125 66)`} />
    </Ink>
  );
});

const Recess = memo(function Recess() {
  return (
    <Ink frame={[50, 56, 100, 54]}>
      <Path d={WINDOWS} fill={STONE.deep} />
      <Path d="M75 60V78M125 60V78" stroke={IRON.rim} strokeWidth={2} />
    </Ink>
  );
});

/** Stones that have grown over his sides. They let go when he does. */
const Overgrowth = memo(function Overgrowth() {
  const id = useInkId();
  return (
    <Ink frame={[4, 84, 192, 116]}>
      <Defs><Fade id={id} tone={{ body: ['#4C4A56', '#1C1B22'] }} from={90} to={196} /></Defs>
      {[[26, 100, 32, 24], [22, 128, 36, 26], [28, 158, 26, 20], [18, 178, 42, 18], [142, 94, 32, 26], [146, 124, 30, 24], [140, 152, 38, 24], [144, 178, 40, 18]].map((b) => (
        <Solid key={`${b[0]}-${b[1]}`} light={2} fill={`url(#${id})`} rim="#B9B2A2" d={block(b as [number, number, number, number])} />
      ))}
    </Ink>
  );
});

/** Second phase: everything else in the wall opens its eyes. */
const WATCHERS: readonly (readonly [number, number, number])[] = [[-6, 44, 5], [28, 42, 4], [170, 42, 4.5], [206, 46, 5], [-4, 102, 6], [28, 72, 5], [176, 70, 5.5], [204, 100, 6], [22, 132, 4], [184, 130, 4.5], [-8, 160, 5], [208, 158, 5]];

const Watchers = memo(function Watchers({ even }: { even: boolean }) {
  const id = useInkId();
  return (
    <Ink frame={WIDE}>
      {WATCHERS.filter((_, i) => (i % 2 === 0) === even).map(([x, y, r], i) => (
        <G key={x + y}>
          <Defs><Glow id={`${id}${i}`} at={[x, y]} r={r * 4} color="#FF6A22" strength={0.7} /></Defs>
          <Circle cx={x} cy={y} r={r * 4} fill={`url(#${id}${i})`} />
          <Ellipse cx={x - r * 1.3} cy={y} rx={r} ry={r * 0.8} fill="#FFD98A" />
          <Ellipse cx={x + r * 1.3} cy={y} rx={r} ry={r * 0.8} fill="#FFD98A" />
          <Circle cx={x - r * 1.1} cy={y} r={r * 0.36} fill="#3A0A06" />
          <Circle cx={x + r * 1.5} cy={y} r={r * 0.36} fill="#3A0A06" />
        </G>
      ))}
    </Ink>
  );
});

const Hand = memo(function Hand() {
  const id = useInkId();
  return (
    <Ink frame={[-50, 96, 90, 106]}>
      <Defs><Fade id={id} tone={STONE} from={96} to={200} /></Defs>
      <Solid light={2.4} fill={`url(#${id})`} rim={STONE.rim} d="M-46 150H-18L-10 158V196H-46Z" />
      {[[-18, 146, 34, 15], [-14, 162, 34, 15], [-18, 178, 30, 15]].map((b) => <Solid key={b[1]} light={2} fill={`url(#${id})`} rim={STONE.rim} d={block(b as [number, number, number, number])} />)}
      <Solid light={2} fill={`url(#${id})`} rim={STONE.rim} d="M-28 128L-10 124L-4 146L-24 152Z" />
    </Ink>
  );
});

function Fist({ side, rage, wind, strike, down, pulse }: { side: 1 | -1; rage: SharedValue<number>; wind: SharedValue<number>; strike: SharedValue<number>; down: SharedValue<number>; pulse: Pulse }) {
  const { k } = useCanvas();
  const style = useAnimatedStyle(() => {
    const out = rage.value * (1 - down.value);
    return {
      opacity: out,
      transform: [
        { scaleX: side },
        { translateX: (-46 * (1 - out) + Math.max(0, strike.value) * 14) * k },
        { translateY: (-wind.value * 34 + strike.value * 12 + wave(pulse, 4, 0.2) * 1.5) * k },
      ],
    };
  });
  return <Rig origin={[100, 100]} style={style}><Hand /></Rig>;
}

export const Murrow = memo(function Murrow({ mood, blows, talking = false, still = false, arena = false }: BossArtProps) {
  const { k } = useCanvas();
  const { hit, flash, strike, wind, rage, down } = blows;
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  // He is not sorry to be out.
  const face: Mood = blows.fallen ? 'proud' : mood;
  const angry = arena && blows.angry;

  const wall = useAnimatedStyle(() => {
    const tremble = (Math.max(0, wind.value - 0.55) * 2.4 + Math.abs(hit.value) * 2) * wave(pulse, 0.125);
    return { transform: [{ translateX: tremble * k }, { scale: 1 + rage.value * 0.03 + Math.max(0, strike.value) * 0.05 }] };
  });
  const fall = useAnimatedStyle(() => ({ transform: [{ translateX: FALL.slide * down.value * k }, { rotate: `${down.value * FALL.angle}deg` }] }));
  const root = useAnimatedStyle(() => ({
    transform: [
      { translateX: hit.value * 5 * k },
      { translateY: (strike.value * 12 - wind.value * 2) * k },
      { rotate: `${hit.value * 3 + (rage.value > 0.5 ? wave(pulse, 6) * 0.6 : 0)}deg` },
      { scaleX: (1 + strike.value * 0.12) * (1 - down.value * 0.12) },
      { scaleY: (1 + strike.value * 0.12 + wave(pulse, 6) * 0.006) * (1 - down.value * 0.12) },
    ],
  }));
  const gate = useAnimatedStyle(() => {
    const open = Math.max(wind.value, talk.value * chatter(pulse) * 0.34, -strike.value) * (1 - Math.max(0, strike.value));
    return { transform: [{ translateY: (-open * 44 + down.value * -30 + wave(pulse, 6, 0.3) * 0.8) * k }] };
  });
  const furnace = useAnimatedStyle(() => ({ opacity: Math.min(1, wind.value * 1.1 + rage.value * 0.5 + talk.value * 0.25) * (1 - down.value) }));
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 2 * k }] }));
  const lintels = useAnimatedStyle(() => ({ transform: [{ translateY: (-wind.value * 5 + strike.value * 5 - hit.value * 5 + blink(pulse) * 2) * k }] }));
  const white = useAnimatedStyle(() => ({ opacity: flash.value }));
  const shed = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, down.value) * 2.4), transform: [{ translateY: Math.max(0, down.value) * 60 * k }, { scaleX: 1 + rage.value * 0.05 + Math.max(0, down.value) * 0.3 }] }));
  const awake = useAnimatedStyle(() => ({ opacity: rage.value * (1 - Math.max(0, down.value)) * (0.75 + wave(pulse, 3) * 0.25) }));
  const awake2 = useAnimatedStyle(() => ({ opacity: rage.value * (1 - Math.max(0, down.value)) * (0.75 - wave(pulse, 4, 0.2) * 0.25) }));
  const hole = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, down.value) * 5) }));
  const free = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, down.value) * 1.6) }));

  return (
    <>
      <Rig origin={[100, 196]} style={wall}>
        <Wall />
        <Rig style={hole}><Hole /></Rig>
        <Rig style={awake}><Watchers even /></Rig>
        <Rig style={awake2}><Watchers even={false} /></Rig>
      </Rig>
      {arena && <Dial blows={blows} pulse={pulse} />}
      {arena && <Animated.View style={free}><Ink frame={[0, 186, 200, 24]}><Ellipse cx={104} cy={198} rx={96} ry={7} fill="#000000" opacity={0.6} /></Ink></Animated.View>}
      <Rig origin={FALL.origin} style={fall}>
        <Rig origin={[100, 196]} style={root}>
          <Mouth />
          <Rig style={furnace}><Furnace /></Rig>
          <Rig style={gate}><Gate /></Rig>
          <Recess />
          <Rig origin={[100, 87]} style={lids}>
            <Eyes mood={face} eyes={LAMPS} color={angry ? '#FFD08A' : '#FFE2A0'} glow={angry ? '#FF5A1F' : '#FFA93A'} halo={2.6} />
            <Rig style={look}><Pupils mood={face} eyes={LAMPS} color="#2A1206" size={0.42} /></Rig>
          </Rig>
          <Front />
          <Rig style={lintels}><Lintels mood={face} /></Rig>
          <Rig style={white}><Ink frame={[26, 0, 150, 204]}><Path d={TOWER} fill="#FFF3DC" /></Ink></Rig>
        </Rig>
      </Rig>
      <Rig origin={[100, 196]} style={shed}><Overgrowth /></Rig>
      {arena && <Fist side={1} rage={rage} wind={wind} strike={strike} down={down} pulse={pulse} />}
      {arena && <Fist side={-1} rage={rage} wind={wind} strike={strike} down={down} pulse={pulse} />}
    </>
  );
});
