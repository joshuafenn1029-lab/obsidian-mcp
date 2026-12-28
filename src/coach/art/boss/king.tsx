/**
 * The King Who Adjourned: polite, tired, holding an envelope, with a halo of bare twigs from the Tree behind him.
 *
 * When he is losing he becomes Zeitnot, the word players use for having no time left. He is candle wax now, burning
 * down from the crown, with a greatsword in each hand and the envelope alight where other kings keep a heart. The
 * longer you think, the higher he burns. When he falls, he is only a king again.
 */
import { memo } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Defs, Ellipse, G, Path } from 'react-native-svg';
import type { Mood } from '../../../types/lesson';
import { Brows, Eyes, Mouth, Pupils, type EyeSpot, type MouthSpot } from '../face';
import { Fade, Glow, Ink, Rig, Solid, blink, chatter, glance, useCanvas, useInkId, usePulse, useTalk, wave } from '../kit';
import { BladeHalo } from './blades';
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
  const at = (degrees: number, r: number) => `${(100 + Math.sin((degrees * Math.PI) / 180) * r).toFixed(1)} ${(88 - Math.cos((degrees * Math.PI) / 180) * r).toFixed(1)}`;
  const twigs = Array.from({ length: 20 }, (_, i) => {
    const a = i * 18;
    const long = i % 2 ? 84 : 91;
    return `M${at(a, 74)}L${at(a + 3, 80)}L${at(a + 1, long)}M${at(a + 3, 80)}L${at(a + 9, long - 3)}`;
  });
  return (
    <Ink frame={[2, -10, 196, 196]}>
      <Circle cx={100} cy={88} r={86} fill="#F6E7C4" opacity={0.12} />
      <Path d={twigs.join('')} stroke="#F6E7C4" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.55} />
      <Circle cx={100} cy={88} r={74} stroke="#F6E7C4" strokeWidth={2} fill="none" opacity={0.45} />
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

const WAX = { body: ['#FFF3D6', '#C99A5B'], rim: '#FFFFFF', shade: '#8A5A2C' } as const;

/** What he wears has begun to run as well. */
const Shroud = memo(function Shroud() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[-10, 84, 220, 126]}>
      <Defs>
        <Fade id={id} tone={NIGHT} from={90} to={200} />
        <Glow id={`${id}g`} at={[100, 150]} r={64} color="#FFB347" strength={0.75} />
      </Defs>
      <Path d="M70 108H130L142 198H58Z" fill="#1A0D08" />
      <Circle cx={100} cy={150} r={56} fill={`url(#${id}g)`} />
      <Solid light={2.6} fill={`url(#${id})`} rim={NIGHT.rim} d="M92 104C64 104 40 116 30 146C24 164 18 180 8 191C4 197 8 202 14 200C20 197 20 189 26 189C32 190 30 206 37 206C44 206 42 189 49 189C56 190 54 202 60 202C67 201 64 188 70 183C80 172 88 160 88 146C88 130 84 120 92 104Z" />
      <Solid light={2.6} fill={`url(#${id})`} rim={NIGHT.rim} d="M108 104C136 104 160 116 170 146C176 164 182 180 192 191C196 197 192 202 186 200C180 197 180 189 174 189C168 190 170 206 163 206C156 206 158 189 151 189C144 190 146 202 140 202C133 201 136 188 130 183C120 172 112 160 112 146C112 130 116 120 108 104Z" />
      {fine && <Path d="M54 120C44 140 40 162 33 180M70 116C62 136 58 158 55 178M146 120C156 140 160 162 167 180M130 116C138 136 142 158 145 178" stroke="#6E4A3A" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.7} />}
    </Ink>
  );
});

const STREAM = 24;
/** It runs down his neck and into the fire. */
const Drops = memo(function Drops() {
  const drops: string[] = [];
  for (let y = -STREAM; y < 100; y += STREAM) {
    for (const [dx, dy, l] of [[0, 0, 13], [-4, 6, 6], [4.5, 9, 7], [-1.5, 16, 5], [3, 19, 4], [-5.5, 18, 4]] as const) drops.push(`M${100 + dx} ${100 + y + dy}V${100 + y + dy + l}`);
  }
  return <Ink frame={[88, 70, 24, 140]}><Path d={drops.join('')} stroke="#FFD98A" strokeWidth={3} strokeLinecap="round" /></Ink>;
});

/** What he was keeping in there: the envelope. It burns and burns and is never burnt. */
const Hearth = memo(function Hearth() {
  const id = useInkId();
  return (
    <Ink frame={[56, 130, 90, 76]}>
      <Defs><Glow id={id} at={[100, 166]} r={26} color="#FF4A3A" strength={0.9} /></Defs>
      <Path d="M70 196C62 178 74 170 70 152C84 160 82 172 88 162C94 152 88 144 96 134C112 148 106 160 114 166C118 158 118 154 124 148C134 164 136 182 130 196Z" fill="#FF7A2E" opacity={0.85} />
      <G transform="rotate(-9 100 168)">
        <Path d="M78 154H122V182H78Z" fill="#E4D9BB" stroke="#FFFDF4" strokeWidth={1.6} />
        <Path d="M78 154L100 169L122 154" stroke="#A89A76" strokeWidth={1.6} fill="none" />
      </G>
      <Circle cx={100} cy={166} r={26} fill={`url(#${id})`} />
      <Circle cx={100} cy={166} r={7.5} fill="#FF6A5E" />
      <Circle cx={100.8} cy={166.8} r={6} fill="#C2242C" />
      <Path d="M64 200C70 186 80 192 84 182C90 194 96 184 101 180C106 188 110 194 117 183C121 192 131 186 136 200Z" fill="#FFB347" />
      <Path d="M76 200C80 192 86 196 90 190C96 198 104 190 108 189C112 196 120 192 124 200Z" fill="#FFE9A8" />
    </Ink>
  );
});

/** The crown was gold once. Now it is mostly fire. */
const Blaze = memo(function Blaze() {
  const id = useInkId();
  return (
    <Ink frame={[30, -56, 140, 110]}>
      <Defs><Glow id={id} at={[100, 8]} r={62} color="#FF7A33" strength={0.8} /></Defs>
      <Circle cx={100} cy={8} r={62} fill={`url(#${id})`} />
      <Path d="M100 -26C114 -7 127 0 125 18C131 11 133 4 131 -4C143 9 146 26 139 42H61C54 26 57 9 69 -4C67 4 69 11 75 18C73 0 86 -7 100 -26Z" fill="#FF7A2E" />
      <Path d="M100 -9C109 5 117 11 115 27C121 22 123 17 122 11C130 20 130 32 126 42H74C70 32 70 20 78 11C77 17 79 22 85 27C83 11 91 5 100 -9Z" fill="#FFC14F" />
      <Path d="M100 7C105 18 111 23 110 42H90C89 23 95 18 100 7Z" fill="#FFF6DC" />
    </Ink>
  );
});

/** A candle that learned to scowl. */
const Face = memo(function Face() {
  const id = useInkId();
  return (
    <Ink frame={[34, 0, 132, 146]}>
      <Defs>
        <Glow id={`${id}h`} at={[100, 70]} r={66} color="#FF7A33" strength={0.55} />
        <Fade id={id} tone={WAX} from={30} to={124} />
      </Defs>
      <Circle cx={100} cy={70} r={66} fill={`url(#${id}h)`} />
      <Solid light={2.6} fill={GOLD.fill} rim={GOLD.rim} d="M58 48L51 23L67 35L74 13L88 31L100 9L112 31L126 13L133 35L149 23L142 48C126 55 74 55 58 48Z" />
      <Path d="M84 110C82 121 84 134 87.500 134C91.500 134 90.500 121 91 112ZM111 112C110 124 112 142 116.500 142C121 142 119.500 122 119 110ZM98 114C97 121 98 129 101 129C104 129 104 121 103 114Z" fill={WAX.shade} />
      <Solid light={2.2} fill={`url(#${id})`} rim={WAX.rim} d="M59 47C57 60 56 71 61 85C64 97 70 109 82 115C94 120 106 120 118 115C130 109 136 97 139 85C144 71 143 60 141 47C137 41 131 52 127 45C123 38 119 54 113 48C107 42 104 56 98 49C93 43 89 55 83 48C78 42 75 54 70 46C66 40 62 42 59 47Z" />
      <Solid light={1.6} fill="#F2D6A2" rim={WAX.rim} d="M57 52C50 60 52 76 53 88C54 97 61 97 61 88C61 76 60 64 63 54ZM142 52C150 62 149 82 147 101C146 109 139 108 139 100C139 84 140 66 136 55Z" />
      <Path d="M70 74C76 66 90 70 93 78C90 88 76 90 71 84C69 81 68 77 70 74ZM130 74C124 66 110 70 107 78C110 88 124 90 129 84C131 81 132 77 130 74Z" fill="#1D0C06" />
      <Path d="M63 62C74 60 87 65 96 75L93 80C84 71 74 67 64 69ZM137 62C126 60 113 65 104 75L107 80C116 71 126 67 136 69Z" fill={WAX.shade} />
      <Path d="M96.500 90L100 82L103.500 90L100 92.500Z" fill="#5A3712" />
      <Path d="M68 95C80 102 120 102 132 95C131 111 117 116 100 116C83 116 69 111 68 95Z" fill="#3A1206" />
      <Path d="M80 113C88 107 112 107 120 113C112 117 88 117 80 113Z" fill="#FF7A2E" />
      <Path d="M72 96.500L75.500 105L79 98.500ZM82 99.500L85.500 109L89 100.500ZM93 101L97 111L101 101ZM105 101L109 109.500L112.500 100.500ZM116 100L120 107L123.500 98.500ZM79 111.500L82 105.500L85 113.500ZM102 116L105 109.500L108 115.500ZM114 113.500L117 107.500L120 111.500Z" fill="#FFF3D0" />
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

/** An arm and the greatsword at the end of it, held straight up. It turns about the shoulder, at 100, 110. */
const Arm = memo(function Arm() {
  const id = useInkId();
  return (
    <Ink frame={[70, -4, 60, 130]}>
      <Defs>
        <Fade id={id} tone={{ body: ['#4B3340', '#120A10'] }} from={60} to={118} />
        <Fade id={`${id}b`} tone={{ body: ['#7A5A5E', '#2B1C24'] }} from={0} to={62} />
      </Defs>
      <Solid light={2} fill={`url(#${id}b)`} rim={NIGHT.rim} d="M92.500 58L91 20L100 0L109 20L107.500 58Z" />
      <Path d="M100 54V16" stroke="#FFB347" strokeWidth={2.2} strokeLinecap="round" />
      <Solid light={1.6} fill={GOLD.fill} rim={GOLD.rim} d="M78 57C84 61 90 58 94 57H106C110 58 116 61 122 57L119 65H81Z" />
      <Path d="M97 64H103V84H97Z" fill="#241007" />
      <Solid light={2} fill={`url(#${id})`} rim={NIGHT.rim} d="M88 116C85 100 90 90 92 82C91 74 109 74 108 82C110 90 115 100 112 116C108 123 92 123 88 116Z" />
      <Path d="M93 77H107M93 81.500H107" stroke={GOLD.rim} strokeWidth={1.8} strokeLinecap="round" opacity={0.8} />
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

  /** The more time you give him, the higher he burns. */
  const blaze = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + wave(pulse, 1.5, 0.3) * 0.025 }, { scaleY: 1 + wave(pulse, 2) * 0.045 + wave(pulse, 0.75, 0.2) * 0.02 + wind.value * 0.24 + Math.max(0, strike.value) * 0.12 }, { rotate: `${wave(pulse, 3, 0.1) * 1.6 - hit.value * 9}deg` }] }));
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -48 * k }, { translateY: 14 * k }, { rotate: `${-44 * (1 - wind.value) + 16 * wind.value - Math.max(0, strike.value) * 74 + wave(pulse, 4) * 3 * (1 - wind.value)}deg` }] }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: 48 * k }, { translateY: 14 * k }, { rotate: `${44 * (1 - wind.value) - 16 * wind.value + Math.max(0, strike.value) * 74 - wave(pulse, 4, 0.2) * 3 * (1 - wind.value)}deg` }] }));
  const mask = useAnimatedStyle(() => ({ transform: [{ translateY: (wave(pulse, 4, 0.2) * 1.6 - talk.value * chatter(pulse) * 2 + strike.value * 5) * k }, { rotate: `${wave(pulse, 6) * 1.5 - hit.value * 10}deg` }] }));
  const coals = useAnimatedStyle(() => ({ opacity: 0.8 + wave(pulse, 2) * 0.2, transform: [{ scale: 1 + wind.value * 0.16 }, { scaleY: 1 - blink(pulse) * 0.8 }] }));
  const running = useAnimatedStyle(() => ({ transform: [{ translateY: ((pulse.t.value * 40) % STREAM) * k }] }));

  return (
    <>
      {arena && <Rig origin={[100, 88]} style={halo}><Halo /></Rig>}
      {arena && <BladeHalo blows={blows} pulse={pulse} />}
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
              <Rig origin={[100, 110]} style={left}><Arm /></Rig>
              <Rig origin={[100, 110]} style={right}><Arm /></Rig>
              <Shroud />
              <Hearth />
              <View style={{ position: 'absolute', left: 88 * k, top: 108 * k, width: 24 * k, height: 46 * k, overflow: 'hidden' }}>
                <View style={{ position: 'absolute', left: -88 * k, top: -108 * k, width: 200 * k, height: 200 * k }}><Rig style={running}><Drops /></Rig></View>
              </View>
              <Rig origin={[100, 112]} style={mask}>
                <Rig origin={[100, 44]} style={blaze}><Blaze /></Rig>
                <Face />
                <Rig origin={[100, 79]} style={coals}><Coals /></Rig>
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
