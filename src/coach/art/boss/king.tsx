/**
 * The King Who Adjourned: polite, tired, holding an envelope, with a clock behind him that stopped when he did.
 *
 * When he is losing he becomes Zeitnot, the word players use for having no time left. The clock is his face now:
 * its two hands are his brows, its numerals are his teeth, and his arms are clock hands too. All four close on
 * twelve. When they meet, the flag falls. When he falls, he is only a king again.
 */
import { memo } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';
import type { Mood } from '../../../types/lesson';
import { Brows, Eyes, Mouth, Pupils, type EyeSpot, type MouthSpot } from '../face';
import { Fade, Glow, Ink, Rig, Solid, blink, chatter, glance, useCanvas, useInkId, usePulse, useTalk, wave } from '../kit';
import { Dial } from './dial';
import { FALL, type BossArtProps } from './piece-boss';

const ROBE = { body: ['#5D4258', '#1A1019'], rim: '#FFE0B8', line: '#94708A', deep: '#120A11' } as const;
const FACE = { body: ['#C3B595', '#6E6047'], rim: '#FFF6DF' } as const;
const GOLD = { fill: '#A8741F', rim: '#FFE1A0' } as const;
const NIGHT = { body: ['#2B2030', '#08060A'], rim: '#FF9A5C' } as const;
const ERMINE = '#D9CDAF';

const LIPS: MouthSpot = { x: 100, y: 105, w: 10 };
const EYES: readonly EyeSpot[] = [{ x: 85, y: 78, r: 9.5, inner: 1 }, { x: 115, y: 78, r: 9.5, inner: -1 }];

/* ------------------------------------------------------------------ the king */

const Halo = memo(function Halo() {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `M${100 + Math.sin(a) * 74} ${88 - Math.cos(a) * 74}L${100 + Math.sin(a) * (i % 3 ? 80 : 84)} ${88 - Math.cos(a) * (i % 3 ? 80 : 84)}`;
  });
  return (
    <Ink frame={[4, -8, 192, 192]}>
      <Circle cx={100} cy={88} r={88} fill="#F6E7C4" opacity={0.13} />
      <Circle cx={100} cy={88} r={88} stroke="#F6E7C4" strokeWidth={2} fill="none" opacity={0.45} />
      <Path d={ticks.join('')} stroke="#F6E7C4" strokeWidth={4} strokeLinecap="round" opacity={0.5} />
      <Path d="M100 88L68 33M100 88L108 18" stroke="#F6E7C4" strokeWidth={5} strokeLinecap="round" opacity={0.32} />
    </Ink>
  );
});

const Robe = memo(function Robe() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[14, 90, 172, 114]}>
      <Defs><Fade id={id} tone={ROBE} from={96} to={196} /></Defs>
      <Solid light={2.6} fill={`url(#${id})`} rim={ROBE.rim} d="M70 104C46 112 34 146 32 182H168C166 146 154 112 130 104Z" />
      <Solid light={2.4} fill={`url(#${id})`} rim={ROBE.rim} d="M24 187C24 182 28 179 34 179H166C172 179 176 182 176 187L179 192C180 196 177 198 173 198H27C23 198 20 196 21 192Z" />
      {fine && <Path d="M52 128C44 146 42 164 42 178M148 128C156 146 158 164 158 178M72 156C70 166 70 172 70 178M128 156C130 166 130 172 130 178" stroke={ROBE.line} strokeWidth={1.5} strokeLinecap="round" fill="none" opacity={0.7} />}
      <Path d="M30 185H170" stroke={GOLD.rim} strokeWidth={2} opacity={0.5} />
      <Path d="M62 108C74 122 126 122 138 108C152 114 162 130 158 140C132 156 68 156 42 140C38 130 48 114 62 108Z" fill="#FFFBEF" />
      <Path d="M63 111C75 125 127 125 139 111C152 117 162 131 158 141C132 157 70 157 44 141C40 131 50 117 63 111Z" fill={ERMINE} />
      {[[56, 132], [72, 141], [128, 141], [144, 132], [90, 146], [110, 146]].map(([x, y]) => <Path key={x} d={`M${x} ${y! - 4}L${x! + 2.6} ${y! + 4}H${x! - 2.6}Z`} fill="#3B2A35" />)}
    </Ink>
  );
});

const Head = memo(function Head() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[44, 36, 112, 116]}>
      <Defs>
        <Fade id={id} tone={FACE} from={44} to={120} />
        <Fade id={`${id}b`} tone={{ body: ['#F3EBD6', '#A39A84'] }} from={86} to={146} />
      </Defs>
      <Solid light={2.4} fill={`url(#${id})`} rim={FACE.rim} d="M66 60C66 48 82 44 100 44C118 44 134 48 134 60C136 74 134 92 128 102C122 112 112 116 100 116C88 116 78 112 72 102C66 92 64 74 66 60Z" />
      <Path d="M76 90C80 94 88 94 92 91M124 90C120 94 112 94 108 91" stroke="#7A6A50" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      {fine && <Path d="M78 95C82 98 87 98 90 96M122 95C118 98 113 98 110 96" stroke="#7A6A50" strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.7} />}
      <Solid light={2} fill={`url(#${id}b)`} rim="#FFFFFF" d="M67 88C66 112 76 136 100 146C124 136 134 112 133 88C126 98 114 96 100 101C86 96 74 98 67 88Z" />
      <Path d="M82 100C78 112 84 122 92 132M118 100C122 112 116 122 108 132M100 112V140" stroke="#8D836C" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={fine ? 0.8 : 0.5} />
    </Ink>
  );
});

const Crown = memo(function Crown() {
  return (
    <Ink frame={[48, -8, 108, 78]}>
      <Solid light={2.6} fill={GOLD.fill} rim={GOLD.rim} d="M64 58L58 24L76 38L86 14L100 36L114 14L124 38L142 24L136 58C118 66 82 66 64 58Z" />
      {[[58, 23], [86, 13], [114, 13], [142, 23]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={3.8} fill={GOLD.rim} />)}
      <Path d="M97 22V14H91V8H97V2H103V8H109V14H103V22Z" fill={GOLD.rim} />
      <Path d="M63 52C82 60 118 60 137 52" stroke={GOLD.rim} strokeWidth={2} fill="none" opacity={0.7} />
      <Path d="M100 46L105 52L100 58L95 52Z" fill="#4FA08B" />
    </Ink>
  );
});

/** Sealed in red. It is the brightest thing about him. */
const Envelope = memo(function Envelope() {
  const id = useInkId();
  return (
    <Ink frame={[52, 118, 100, 76]}>
      <Defs>
        <Fade id={id} tone={ROBE} from={120} to={180} />
        <Glow id={`${id}g`} at={[101, 155]} r={34} color="#FF4A3A" strength={0.7} />
      </Defs>
      <Path d="M68 136L134 134L136 172L70 175Z" fill="#FFFDF4" />
      <Path d="M70 137.5L134 135.5L135.5 171.5L71.5 174Z" fill="#E4D9BB" />
      <Path d="M69 137L102 158L134 135M71 174L92 153M135.5 171L112 152" stroke="#A89A76" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx={101} cy={155} r={34} fill={`url(#${id}g)`} />
      <Path d="M101 145C106 144 110 147 111 151C114 154 112 160 108 162C105 166 98 166 95 163C90 162 88 156 91 152C91 147 96 144 101 145Z" fill="#FF8A80" />
      <Path d="M102 146.5C106.5 146 110 149 111 152C113.5 155 112 160 108 162C105 165.5 99 165.5 96 163C91.5 162 90 156.5 92.5 153C92.5 148.5 97 146 102 146.5Z" fill="#C2242C" />
      <Path d="M101 151C103 151 104 153 103 154.5L105 160H97L99 154.5C98 153 99 151 101 151Z" fill="#6B161D" />
      <Solid light={2} fill={`url(#${id})`} rim={ROBE.rim} d="M56 150C62 142 72 144 78 152C82 160 80 168 72 172C62 174 54 164 56 150Z" />
      <Solid light={2} fill={`url(#${id})`} rim={ROBE.rim} d="M146 148C140 140 130 142 125 150C121 158 123 166 131 170C141 172 149 162 146 148Z" />
    </Ink>
  );
});

/** Opened at last. Nobody but you and him will ever see it. */
const Letter = memo(function Letter() {
  return (
    <Ink frame={[56, 150, 130, 56]}>
      <G transform="translate(112 190) rotate(-7)">
        <Path d="M-30 -12H26V10H-30Z" fill="#E4D9BB" stroke="#FFFDF4" strokeWidth={1.6} />
        <Path d="M-30 -12L-2 2L26 -12" stroke="#A89A76" strokeWidth={1.6} fill="none" />
        <Path d="M-20 -30H18V-4L-1 5L-20 -4Z" fill="#FFFDF4" />
        <Path d="M-1 -26C2.5 -26 5 -23.5 5 -20.5C5 -18.5 4 -17 2.6 -16C4 -12 6 -9.5 8 -7H-10C-8 -9.5 -6 -12 -4.6 -16C-6 -17 -7 -18.5 -7 -20.5C-7 -23.5 -4.5 -26 -1 -26Z" fill="#3B2A35" />
      </G>
      <Path d="M150 194C153 190 158 191 159 195C157 199 151 199 150 194ZM162 198L167 194L169 199Z" fill="#C2242C" />
    </Ink>
  );
});

/* --------------------------------------------------------------------- Zeitnot */

const DIAL = { x: 100, y: 66, r: 50 } as const;

const Shroud = memo(function Shroud() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[-10, 84, 220, 124]}>
      <Defs>
        <Fade id={id} tone={NIGHT} from={90} to={200} />
        <Glow id={`${id}g`} at={[100, 150]} r={64} color="#FFB347" strength={0.75} />
      </Defs>
      <Path d="M70 108H130L142 198H58Z" fill="#1A0D08" />
      <Circle cx={100} cy={150} r={56} fill={`url(#${id}g)`} />
      <Solid light={2.6} fill={`url(#${id})`} rim={NIGHT.rim} d="M92 104C64 104 40 116 30 146C24 164 18 184 6 200L20 194L26 202L36 192L44 203L54 193L60 202L70 192C80 176 88 160 88 146C88 130 84 120 92 104Z" />
      <Solid light={2.6} fill={`url(#${id})`} rim={NIGHT.rim} d="M108 104C136 104 160 116 170 146C176 164 182 184 194 200L180 194L174 202L164 192L156 203L146 193L140 202L130 192C120 176 112 160 112 146C112 130 116 120 108 104Z" />
      {fine && <Path d="M54 120C44 140 40 164 32 184M70 116C62 136 58 160 54 182M146 120C156 140 160 164 168 184M130 116C138 136 142 160 146 182" stroke="#6E4A3A" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.7} />}
    </Ink>
  );
});

const STREAM = 24;
const Grains = memo(function Grains() {
  const drops: string[] = [];
  for (let y = -STREAM; y < 100; y += STREAM) {
    for (const [dx, dy, l] of [[0, 0, 13], [-4, 6, 6], [4.5, 9, 7], [-1.5, 16, 5], [3, 19, 4], [-5.5, 18, 4]] as const) drops.push(`M${100 + dx} ${100 + y + dy}V${100 + y + dy + l}`);
  }
  return <Ink frame={[88, 70, 24, 140]}><Path d={drops.join('')} stroke="#FFD98A" strokeWidth={2.6} strokeLinecap="round" /></Ink>;
});

/** What he was keeping in there: the envelope, up to its seal in sand. */
const Heap = memo(function Heap() {
  const id = useInkId();
  return (
    <Ink frame={[56, 136, 90, 70]}>
      <Defs><Glow id={id} at={[100, 166]} r={26} color="#FF4A3A" strength={0.9} /></Defs>
      <G transform="rotate(-9 100 168)">
        <Path d="M78 154H122V182H78Z" fill="#E4D9BB" stroke="#FFFDF4" strokeWidth={1.6} />
        <Path d="M78 154L100 169L122 154" stroke="#A89A76" strokeWidth={1.6} fill="none" />
      </G>
      <Circle cx={100} cy={166} r={26} fill={`url(#${id})`} />
      <Circle cx={100} cy={166} r={7.5} fill="#FF6A5E" />
      <Circle cx={100.8} cy={166.8} r={6} fill="#C2242C" />
      <Path d="M64 200C74 184 88 177 100 177C112 177 126 184 136 200Z" fill="#E9A94A" />
      <Path d="M70 200C80 188 90 181 100 180C108 184 118 190 124 200Z" fill="#FFD98A" opacity={0.7} />
    </Ink>
  );
});

/** Clock face, clock's face. */
const Face = memo(function Face() {
  const id = useInkId();
  const { x, y, r } = DIAL;
  const minute = Array.from({ length: 60 }, (_, i) => {
    const a = (i * Math.PI) / 30;
    const from = i % 5 ? r - 5 : r - 8;
    return `M${(x + Math.sin(a) * from).toFixed(1)} ${(y - Math.cos(a) * from).toFixed(1)}L${(x + Math.sin(a) * (r - 2.5)).toFixed(1)} ${(y - Math.cos(a) * (r - 2.5)).toFixed(1)}`;
  });
  return (
    <Ink frame={[20, -14, 160, 160]}>
      <Defs>
        <Glow id={`${id}h`} at={[x, y]} r={78} color="#FF7A33" strength={0.8} />
        <Fade id={id} tone={{ body: ['#FFF7E0', '#E8C88A'] }} from={y - r} to={y + r} />
        <ClipPath id={`${id}c`}><Path d="M60 86C74 98 126 98 140 86C138 110 122 116 100 116C78 116 62 110 60 86Z" /></ClipPath>
      </Defs>
      <Circle cx={x} cy={y} r={78} fill={`url(#${id}h)`} />
      <Circle cx={x} cy={y} r={r + 4.5} fill={GOLD.rim} />
      <Circle cx={x + 1.2} cy={y + 1} r={r + 3} fill="#5A3712" />
      <Circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
      <Path d={minute.join('')} stroke="#5A3712" strokeWidth={1.2} opacity={0.8} />
      <Path d="M100 24V32M96 23L104 33M104 23L96 33M108 24V33M58 62L66 62M134 62L142 62" stroke="#3A1F0C" strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M70 74C76 66 90 70 93 78C90 88 76 90 71 84C69 81 68 77 70 74ZM130 74C124 66 110 70 107 78C110 88 124 90 129 84C131 81 132 77 130 74Z" fill="#1D0C06" />
      <Path d="M60 86C74 98 126 98 140 86C138 110 122 116 100 116C78 116 62 110 60 86Z" fill="#1D0C06" />
      <G clipPath={`url(#${id}c)`}>
        <Path d="M66 89L70 103M71 91L74 105M76 92.5L78 107M81 93.5L83 108M88 95L93 112L97 95M101 95.5V113M106 95L109 113M112 95L116 111L120 94M125 93L125 107M130 91L129 104M135 89L132 100" stroke="#FFF3D0" strokeWidth={3} strokeLinejoin="round" fill="none" />
      </G>
      <Path d="M132 30L124 42L130 48L122 60M66 104L72 96" stroke="#5A3712" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Ink>
  );
});

const Coals = memo(function Coals() {
  const id = useInkId();
  return (
    <Ink frame={[58, 56, 84, 44]}>
      <Defs>{[83, 117].map((cx) => <Glow key={cx} id={`${id}${cx}`} at={[cx, 79]} r={15} color="#FF5A1F" strength={1} />)}</Defs>
      {[83, 117].map((cx) => <G key={cx}><Circle cx={cx} cy={79} r={15} fill={`url(#${id}${cx})`} /><Circle cx={cx} cy={79} r={5} fill="#FFE9A8" /></G>)}
    </Ink>
  );
});

/** A clock hand, drawn pointing at twelve from its hub. */
const Needle = memo(function Needle({ length, wide }: { length: number; wide: number }) {
  const { x } = DIAL;
  const hub = 62;
  const at = (t: number) => hub - length * t;
  return (
    <Ink frame={[x - wide * 3, hub - length - 6, wide * 6, length + 18]}>
      <Path d={`M${x - wide * 0.6} ${hub + 6}L${x - wide * 0.7} ${at(0.45)}C${x - wide * 2} ${at(0.55)} ${x - wide * 1.5} ${at(0.72)} ${x} ${at(1)}C${x + wide * 1.5} ${at(0.72)} ${x + wide * 2} ${at(0.55)} ${x + wide * 0.7} ${at(0.45)}L${x + wide * 0.6} ${hub + 6}Z`} fill="#241007" stroke="#FF9A5C" strokeWidth={1} />
    </Ink>
  );
});

/** His arms, for the same reason. The hub is the shoulder. */
const Sickle = memo(function Sickle() {
  const id = useInkId();
  return (
    <Ink frame={[70, 0, 60, 120]}>
      <Defs><Fade id={id} tone={{ body: ['#4B3340', '#120A10'] }} from={8} to={116} /></Defs>
      <Solid light={2} fill={`url(#${id})`} rim={NIGHT.rim} d="M96 112L94.5 62C80 56 78 40 90 32C94 28 97 18 100 4C103 18 106 28 110 32C122 40 120 56 105.5 62L104 112C102 116 98 116 96 112ZM100 40C92 42 90 50 98 54C98 50 98.5 46 100 40ZM100 40C101.5 46 102 50 102 54C110 50 108 42 100 40Z" />
      <Circle cx={100} cy={110} r={8} fill={GOLD.rim} />
      <Circle cx={101} cy={111} r={6.2} fill="#5A3712" />
    </Ink>
  );
});

const Shards = memo(function Shards() {
  return (
    <Ink frame={[20, -44, 160, 70]}>
      {[[52, 12, -38], [72, -8, -20], [100, -18, 4], [128, -8, 22], [148, 12, 40]].map(([x, y, turn]) => (
        <G key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <Path d="M-8 12L-5 -8L0 -17L5 -8L8 12L2 8Z" fill={GOLD.rim} />
          <Path d="M-6 11L-4 -6L1 -14L5 -7L8 12L2 8Z" fill={GOLD.fill} />
        </G>
      ))}
    </Ink>
  );
});

/** On an old chess clock the minute hand lifts a small red flag, and when it falls you have lost. */
const Flag = memo(function Flag() {
  return (
    <Ink frame={[96, 2, 40, 40]}>
      <Path d="M101 15L128 15L121 21L128 28L101 27Z" fill="#FF8A80" />
      <Path d="M102 16.5L126 16.5L120 21.5L126 27L102 26Z" fill="#D2232C" />
      <Circle cx={101} cy={16} r={3} fill={GOLD.rim} />
    </Ink>
  );
});

export const King = memo(function King({ mood, blows, talking = false, still = false, arena = false }: BossArtProps) {
  const { k } = useCanvas();
  const { hit, flash, strike, wind, rage, down } = blows;
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  // At the very end he sees who saved him.
  const face: Mood = blows.fallen ? 'happy' : mood === 'determined' ? 'sad' : mood;

  const fall = useAnimatedStyle(() => ({ transform: [{ translateX: FALL.slide * down.value * k }, { rotate: `${down.value * FALL.angle}deg` }] }));
  const root = useAnimatedStyle(() => ({
    transform: [
      { translateX: (hit.value * 9 + Math.max(0, wind.value - 0.7) * 2.6 * wave(pulse, 0.125)) * k },
      { translateY: (strike.value * 13 - rage.value * 3) * k },
      { rotate: `${hit.value * 6 + wave(pulse, 8) * 0.6}deg` },
      { scale: 1 + Math.max(0, strike.value) * 0.14 + rage.value * 0.03 },
    ],
  }));
  /** 1 while he is a king, 0 while he is Zeitnot. Falling makes him a king again. */
  const kingly = useAnimatedStyle(() => ({ opacity: 1 - rage.value * (1 - Math.min(1, Math.max(0, down.value - 0.02) * 5)) }));
  const zeitnot = useAnimatedStyle(() => ({ opacity: Math.min(1, rage.value * 1.4) * (1 - Math.min(1, Math.max(0, down.value - 0.02) * 5)) }));
  const halo = useAnimatedStyle(() => ({ opacity: (1 - rage.value) * (1 - Math.max(0, down.value) * 0.6), transform: [{ scale: 1 + wave(pulse, 12) * 0.01 }] }));

  const head = useAnimatedStyle(() => ({
    transform: [
      { translateY: (2 + wave(pulse, 6, 0.1) * 1.4 - talk.value * chatter(pulse) * 2) * k },
      { rotate: `${-4 + wave(pulse, 8, 0.2) * 1.6 + talk.value * wave(pulse, 1.5) * 1.5 - hit.value * 9 + down.value * 8}deg` },
    ],
  }));
  const crown = useAnimatedStyle(() => {
    const off = Math.min(1, Math.max(0, down.value - 0.74) * 4);
    return { transform: [{ translateX: (off * 10 - hit.value * 4) * k }, { translateY: (-off * 24 - Math.abs(hit.value) * 6) * k }, { rotate: `${-5 + wave(pulse, 8, 0.4) * 1.2 + off * 38 - hit.value * 10}deg` }] };
  });
  const hands = useAnimatedStyle(() => ({ transform: [{ translateY: (wave(pulse, 6, 0.3) * 1.2 - wind.value * 6 + strike.value * 6) * k }], opacity: 1 - Math.min(1, Math.max(0, down.value - 0.5) * 6) }));
  const letter = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, down.value - 0.8) * 8), transform: [{ translateY: (Math.min(1, Math.max(0, down.value)) - 1) * 24 * k }] }));
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 1.8 * k }] }));
  const mouth = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + talk.value * (chatter(pulse) * 0.7 - 0.2) }] }));
  const white = useAnimatedStyle(() => ({ opacity: flash.value }));

  /* Everything that is a clock hand closes on twelve together. */
  const closing = (open: number) => {
    'worklet';
    return open * (1 - wind.value) * (1 + strike.value * 0.5) + wave(pulse, 3) * 1.2 * (1 - wind.value);
  };
  const hour = useAnimatedStyle(() => ({ transform: [{ rotate: `${-closing(58)}deg` }] }));
  const minute = useAnimatedStyle(() => ({ transform: [{ rotate: `${closing(58)}deg` }] }));
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -48 * k }, { translateY: 14 * k }, { rotate: `${-112 * (1 - wind.value) + 26 * wind.value - Math.max(0, strike.value) * 60 + wave(pulse, 4) * 3 * (1 - wind.value)}deg` }] }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: 48 * k }, { translateY: 14 * k }, { rotate: `${112 * (1 - wind.value) - 26 * wind.value + Math.max(0, strike.value) * 60 - wave(pulse, 4, 0.2) * 3 * (1 - wind.value)}deg` }] }));
  const flag = useAnimatedStyle(() => ({ transform: [{ rotate: `${86 - Math.max(0, wind.value - 0.6) * 230 + wave(pulse, 2) * 3}deg` }] }));
  const shards = useAnimatedStyle(() => ({ transform: [{ translateY: (wave(pulse, 4) * 3 - wind.value * 8) * k }, { rotate: `${wave(pulse, 8) * 5}deg` }] }));
  const mask = useAnimatedStyle(() => ({ transform: [{ translateY: (wave(pulse, 4, 0.2) * 1.6 - talk.value * chatter(pulse) * 2 + strike.value * 5) * k }, { rotate: `${wave(pulse, 6) * 1.5 - hit.value * 10}deg` }] }));
  const coals = useAnimatedStyle(() => ({ opacity: 0.8 + wave(pulse, 2) * 0.2, transform: [{ scale: 1 + wind.value * 0.16 }, { scaleY: 1 - blink(pulse) * 0.8 }] }));
  const sand = useAnimatedStyle(() => ({ transform: [{ translateY: ((pulse.t.value * 40) % STREAM) * k }] }));

  return (
    <>
      {arena && <Rig origin={[100, 88]} style={halo}><Halo /></Rig>}
      {arena && <Dial blows={blows} pulse={pulse} />}
      <Rig origin={FALL.origin} style={fall}>
        <Rig origin={[100, 196]} style={root}>
          <Rig style={kingly}>
            <Robe />
            <Rig origin={[100, 112]} style={head}>
              <Head />
              <Rig origin={[100, 78]} style={lids}>
                <Eyes mood={face} eyes={EYES} color="#FFFDF4" glow="#FFE7BF" halo={1.6} />
                <Rig style={look}><Pupils mood={face} eyes={EYES} color="#33261C" size={0.46} /></Rig>
              </Rig>
              <Brows mood={face} eyes={EYES} color="#FFFFFF" weight={0.5} />
              <Rig origin={[100, 104]} style={mouth}><Mouth mood={face} at={LIPS} color="#4A3A2A" inside="#4A3A2A" weight={0.24} /></Rig>
              <Rig origin={[100, 58]} style={crown}><Crown /></Rig>
            </Rig>
            <Rig style={hands}><Envelope /></Rig>
          </Rig>
          {arena && (
            <Rig style={zeitnot}>
              <Rig origin={[100, 110]} style={left}><Sickle /></Rig>
              <Rig origin={[100, 110]} style={right}><Sickle /></Rig>
              <Shroud />
              <Heap />
              <View style={{ position: 'absolute', left: 88 * k, top: 108 * k, width: 24 * k, height: 72 * k, overflow: 'hidden' }}>
                <View style={{ position: 'absolute', left: -88 * k, top: -108 * k, width: 200 * k, height: 200 * k }}><Rig style={sand}><Grains /></Rig></View>
              </View>
              <Rig origin={[100, 66]} style={shards}><Shards /></Rig>
              <Rig origin={[100, 112]} style={mask}>
                <Face />
                <Rig origin={[100, 79]} style={coals}><Coals /></Rig>
                <Rig origin={[100, 62]} style={hour}><Needle length={30} wide={4.4} /></Rig>
                <Rig origin={[100, 62]} style={minute}><Needle length={40} wide={3.6} /></Rig>
                <Ink frame={[88, 50, 24, 24]}><Circle cx={100} cy={62} r={5.5} fill={GOLD.rim} /><Circle cx={100.8} cy={62.8} r={4} fill="#5A3712" /></Ink>
                <Rig origin={[101, 16]} style={flag}><Flag /></Rig>
              </Rig>
            </Rig>
          )}
          <Rig style={white}><Ink frame={[40, 30, 120, 170]}><Ellipse cx={100} cy={74} rx={40} ry={44} fill="#FFF3DC" /></Ink></Rig>
        </Rig>
      </Rig>
      {arena && <Rig style={letter}><Letter /></Rig>}
    </>
  );
});
