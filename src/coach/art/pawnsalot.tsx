/**
 * Sir Pawnsalot. A small pawn, a dented helmet, a butter knife named Doom, and far too much plume.
 * The plume is the barometer: every mood has its own shape, and it always arrives with a spring.
 */
import { memo, type JSX } from 'react';
import { Circle, Defs, Ellipse, G, Path } from 'react-native-svg';
import { useAnimatedStyle } from 'react-native-reanimated';
import type { Mood } from '../../types/lesson';
import { eyePath, type EyeShape } from './face';
import { barbs, feather, quill, type FeatherShape, type Pt } from './feather';
import {
  Fade, Glow, HEAVY, Ink, Rig, SPRY, Solid, blink, chatter, glance, useCanvas, useInkId, useKick, usePulse, useSprung, useTalk, wave,
  type FigureProps, type Frame,
} from './kit';

const CLOTH = { body: ['#413C50', '#17151D'], rim: '#F2DDB0' } as const;
const STEEL = { body: ['#5C5872', '#2B2838'], rim: '#FFEBC4', line: '#7F7A98' } as const;
const FACE = '#100F16';
const CREAM = '#FFF0CF';
const SCARLET = { deep: '#6B161D', mid: '#B3262E', bright: '#EB6B73' } as const;

/** Where the plume is planted. */
const SOCKET: Pt = [103, 46];
const LEFT: Pt = [96, 108];
const RIGHT: Pt = [133, 107];

interface Eye extends EyeShape {
  /** x1 y1 x2 y2 from the middle of the eye, and how far it arches up. */
  brow: readonly [number, number, number, number, number];
}

interface Pose {
  /** Whole body: degrees, up, width, height. */
  lean: number;
  lift: number;
  wide: number;
  tall: number;
  /** Head: degrees and up. */
  head: number;
  nod: number;
  /** Visor: degrees and up. */
  visor: readonly [number, number];
  /** Knife hand: degrees, right, up. */
  knife: readonly [number, number, number];
  /** Where the other hand is. */
  fist: Pt;
  eyes: readonly [Eye, Eye];
  /** x, y, radius. No pupils means shut and content. */
  pupil?: readonly [number, number, number];
  plume: FeatherShape;
  under: FeatherShape;
}

const POSES: Record<Mood, Pose> = {
  happy: {
    lean: 0, lift: 0, wide: 1, tall: 1, head: 0, nod: 0, visor: [0, 0], knife: [6, 0, 0], fist: [70, 170],
    eyes: [{ w: 12.5, h: 13.5, cheek: 0.16, brow: [-11, -19, 9, -21, 5] }, { w: 12, h: 13, cheek: 0.16, brow: [-9, -21, 11, -19, 5] }],
    pupil: [3, 0, 6.6],
    plume: { spine: [SOCKET, [100, -12], [24, -36], [2, 62]], width: 30, tufts: 7, belly: 0.6 },
    under: { spine: [SOCKET, [90, 8], [34, 10], [26, 88]], width: 20, tufts: 6 },
  },
  excited: {
    lean: 0, lift: 6, wide: 0.97, tall: 1.05, head: 3, nod: 0, visor: [-6, 5], knife: [-10, 6, 24], fist: [52, 142],
    eyes: [{ w: 14.5, h: 16, cheek: 0.05, brow: [-12, -24, 9, -28, 6] }, { w: 14, h: 15.5, cheek: 0.05, brow: [-9, -28, 12, -24, 6] }],
    pupil: [2, -1, 8.8],
    plume: { spine: [SOCKET, [112, 16], [66, -12], [104, -44]], width: 38, tufts: 7, belly: 0.5 },
    under: { spine: [SOCKET, [84, 24], [58, 14], [44, -16]], width: 24, tufts: 6 },
  },
  thinking: {
    lean: 0, lift: 0, wide: 1, tall: 1, head: 6, nod: 0, visor: [-3, 1], knife: [-24, 16, 27], fist: [112, 155],
    eyes: [{ w: 12.5, h: 13.5, brow: [-11, -23, 9, -26, 5] }, { w: 12, h: 12.5, lid: [0.3, 0.26], brow: [-11, -13, 11, -15, 1] }],
    pupil: [5, -5, 5.8],
    plume: { spine: [SOCKET, [36, 2], [96, -64], [148, 4]], width: 26, tufts: 7, belly: 0.55 },
    under: { spine: [SOCKET, [72, 26], [50, 4], [62, -18]], width: 17, tufts: 5 },
  },
  smug: {
    lean: -4, lift: 0, wide: 1.02, tall: 1, head: -5, nod: 0, visor: [-2, 1], knife: [30, 2, 2], fist: [72, 166],
    eyes: [{ w: 12.5, h: 13, lid: [0.46, 0.46], brow: [-12, -12, 10, -13, 1] }, { w: 12, h: 13, lid: [0.4, 0.42], brow: [-10, -24, 12, -21, 7] }],
    pupil: [5.4, 2, 5.8],
    plume: { spine: [SOCKET, [84, -12], [32, 32], [-24, -6]], width: 28, tufts: 7, belly: 0.5 },
    under: { spine: [SOCKET, [70, 32], [40, 54], [2, 46]], width: 18, tufts: 6 },
  },
  shocked: {
    lean: -3, lift: 9, wide: 0.95, tall: 1.07, head: -3, nod: 2, visor: [-15, 9], knife: [44, 8, 12], fist: [66, 140],
    eyes: [{ w: 14.5, h: 17, brow: [-10, -29, 9, -32, 6] }, { w: 14, h: 16.5, brow: [-9, -32, 10, -29, 6] }],
    pupil: [1, 0, 2.8],
    plume: { spine: [SOCKET, [103, 26], [101, 6], [99, -26]], width: 46, tufts: 7, spike: 1, belly: 0.45 },
    under: { spine: [SOCKET, [90, 34], [70, 22], [42, 18]], width: 19, tufts: 5, spike: 1 },
  },
  sad: {
    lean: 0, lift: 0, wide: 1.03, tall: 0.93, head: -7, nod: -6, visor: [7, -4], knife: [76, -30, -12], fist: [84, 182],
    eyes: [{ w: 12.5, h: 13, lid: [0.46, 0.12], brow: [-13, -12, 9, -22, 2] }, { w: 12, h: 12.5, lid: [0.12, 0.46], brow: [-9, -22, 13, -12, 2] }],
    pupil: [1, 4, 6.8],
    plume: { spine: [SOCKET, [74, 0], [24, 34], [30, 142]], width: 23, tufts: 7, belly: 0.55 },
    under: { spine: [SOCKET, [90, 32], [60, 54], [58, 112]], width: 13, tufts: 6 },
  },
  proud: {
    lean: -3, lift: 1, wide: 1.06, tall: 1.04, head: -9, nod: 3, visor: [-4, 2], knife: [0, 0, 4], fist: [122, 168],
    eyes: [{ w: 12, h: 9, brow: [-11, -20, 9, -23, 5] }, { w: 11.5, h: 9, brow: [-9, -23, 11, -20, 5] }],
    plume: { spine: [SOCKET, [126, 8], [88, -30], [4, 2]], width: 41, tufts: 8, belly: 0.55 },
    under: { spine: [SOCKET, [80, 34], [40, 28], [6, 48]], width: 22, tufts: 6 },
  },
  determined: {
    lean: 6, lift: 0, wide: 1.04, tall: 0.97, head: 3, nod: -2, visor: [4, -4], knife: [40, -4, 4], fist: [86, 162],
    eyes: [{ w: 12.5, h: 13, lid: [0.1, 0.48], brow: [-13, -19, 12, -8, 0] }, { w: 12, h: 12.5, lid: [0.48, 0.1], brow: [-12, -8, 13, -19, 0] }],
    pupil: [3.4, 1.5, 6],
    plume: { spine: [SOCKET, [70, 22], [30, 46], [-34, 18]], width: 25, tufts: 8, spike: 0.55, belly: 0.4 },
    under: { spine: [SOCKET, [80, 46], [40, 68], [-10, 60]], width: 16, tufts: 6, spike: 0.55 },
  },
};

/** The plume needs headroom, so the rest of him is drawn a little smaller than the box. */
const FIT = 0.88;
/** On horseback he sits this much higher, and the pair of them have to share the box. */
const SADDLE = 17;
const FIT_MOUNTED = 0.81;
/** The head sits this far down on the shoulders. */
const SUNK = 8;

const HELMET = 'M63 133C56 118 55 101 60 86C61.5 80 64 74 67.5 69.5C75 75 87 72 88.5 53.5C97 48 107 45.5 118 45.5C147 45.5 167 65 169 93C170 109 168 123 163 135L150 139C153 127 154 113 152 99C138 91 98 91 80 100C77 112 78 127 83 139Z';
const VISOR = 'M64 97C62 70 100 57 138 63C158 66 172 75 180 88C182 92 179 95 174 94C146 84 96 84 71 101C67 103 64 101 64 97Z';
const HEAD = 'M116 56C142 56 160 76 160 101C160 128 141 146 116 146C91 146 72 128 72 101C72 76 91 56 116 56Z';
const BODY = 'M90 150C92 163 80 172 70 184L162 184C152 172 140 163 142 150Z';
const COLLAR = 'M78 158C78 152 96 149 116 149C136 149 154 152 154 158C154 164 136 167 116 167C96 167 78 164 78 158Z';
const FOOT = 'M58 187C58 182 63 180 69 180L163 180C169 180 174 182 174 187L175 193C175 196 173 197 170 197L62 197C59 197 57 196 57 193Z';

const PLUME_FRAME: Frame = [-70, -110, 290, 270];

const Plume = memo(function Plume({ mood }: { mood: Mood }) {
  const { fine } = useCanvas();
  const { plume, under } = POSES[mood];
  const main = feather(plume);
  return (
    <Ink frame={PLUME_FRAME}>
      <Path d={feather(under)} fill={SCARLET.deep} />
      {fine && <Path d={barbs(under, 6)} stroke="#4A0E14" strokeWidth={1.4} fill="none" />}
      <Path d={main} fill={SCARLET.bright} />
      <Path d={main} fill={SCARLET.mid} transform="translate(2.6 2.4)" />
      {fine && <Path d={barbs(plume, 9)} stroke={SCARLET.deep} strokeWidth={1.5} strokeLinecap="round" fill="none" opacity={0.85} />}
      <Path d={quill(plume)} stroke={SCARLET.deep} strokeWidth={fine ? 2.6 : 4} strokeLinecap="round" fill="none" />
    </Ink>
  );
});

const Body = memo(function Body({ seated }: { seated: boolean }) {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[40, 130, 150, 76]}>
      <Defs><Fade id={id} tone={CLOTH} from={130} to={200} /></Defs>
      <Solid d={BODY} fill={`url(#${id})`} rim={CLOTH.rim} />
      {!seated && <Solid d={FOOT} fill={`url(#${id})`} rim={CLOTH.rim} />}
      {fine && <Path d="M97 169C95 174 90 178 86 181M109 169C108 174 106 178 103 181M122 169C122 174 123 178 124 181" stroke="#5F5A73" strokeWidth={1.3} strokeLinecap="round" fill="none" />}
      {fine && !seated && <Path d="M70 188H162" stroke="#5F5A73" strokeWidth={1.2} fill="none" />}
      <Solid d={COLLAR} fill="#2B2838" rim={CLOTH.rim} />
    </Ink>
  );
});

const Whites = memo(function Whites({ mood }: { mood: Mood }) {
  const id = useInkId();
  const { eyes, pupil } = POSES[mood];
  if (!pupil) {
    return (
      <Ink frame={[70, 80, 92, 60]}>
        {[LEFT, RIGHT].map(([x, y]) => <Path key={x} d={`M${x - 12} ${y - 2}Q${x} ${y + 12} ${x + 12} ${y - 2}`} stroke={CREAM} strokeWidth={5} strokeLinecap="round" fill="none" />)}
      </Ink>
    );
  }
  return (
    <Ink frame={[60, 70, 112, 80]}>
      <Defs>
        <Glow id={`${id}a`} at={LEFT} r={26} color="#FFC766" strength={0.5} />
        <Glow id={`${id}b`} at={RIGHT} r={26} color="#FFC766" strength={0.5} />
      </Defs>
      <Circle cx={LEFT[0]} cy={LEFT[1]} r={26} fill={`url(#${id}a)`} />
      <Circle cx={RIGHT[0]} cy={RIGHT[1]} r={26} fill={`url(#${id}b)`} />
      <Path d={eyePath(...LEFT, eyes[0])} fill={CREAM} />
      <Path d={eyePath(...RIGHT, eyes[1])} fill={CREAM} />
    </Ink>
  );
});

const Pupils = memo(function Pupils({ mood }: { mood: Mood }) {
  const pupil = POSES[mood].pupil;
  if (!pupil) return null;
  const [dx, dy, r] = pupil;
  return (
    <Ink frame={[70, 80, 92, 60]}>
      {[LEFT, RIGHT].map(([x, y]) => (
        <G key={x}>
          <Circle cx={x + dx} cy={y + dy} r={r} fill={FACE} />
          {r > 4 && <Circle cx={x + dx - r * 0.35} cy={y + dy - r * 0.4} r={r * 0.32} fill="#FFFFFF" />}
          {mood === 'excited' && <Circle cx={x + dx + r * 0.38} cy={y + dy + r * 0.34} r={r * 0.2} fill="#FFFFFF" />}
        </G>
      ))}
    </Ink>
  );
});

const Brows = memo(function Brows({ mood }: { mood: Mood }) {
  const { eyes } = POSES[mood];
  return (
    <Ink frame={[70, 60, 92, 60]}>
      {([[LEFT, eyes[0]], [RIGHT, eyes[1]]] as const).map(([[x, y], { brow: [x1, y1, x2, y2, arch] }]) => (
        <Path key={x} d={`M${x + x1} ${y + y1}Q${x + (x1 + x2) / 2} ${y + (y1 + y2) / 2 - arch} ${x + x2} ${y + y2}`} stroke={CREAM} strokeWidth={6} strokeLinecap="round" fill="none" />
      ))}
    </Ink>
  );
});

const MOUTHS: Record<Mood, JSX.Element> = {
  happy: <Path d="M101 127Q118 141 136 125" />,
  excited: (
    <>
      <Path d="M99 124Q118 130 138 122Q138 147 118 147Q100 147 99 124Z" fill={SCARLET.deep} />
      <Path d="M101 125Q118 130.5 136 124L135 130Q118 136 103 131Z" fill={CREAM} strokeWidth={0} />
    </>
  ),
  thinking: <Path d="M111 132Q119 126 130 131" />,
  smug: <Path d="M104 130Q121 135 137 121M137 121Q141 119 141 123" />,
  shocked: <Path d="M118 126C124 126 126 130 126 135C126 141 123 144 118 144C113 144 110 141 110 135C110 130 112 126 118 126Z" fill={SCARLET.deep} />,
  sad: <Path d="M106 136Q118 124 131 135" />,
  proud: <Path d="M103 127Q119 138 135 125M100 125Q102 128 105 127M133 123Q135 126 138 125" />,
  determined: <Path d="M106 133L131 130" />,
};

const Mouth = memo(function Mouth({ mood }: { mood: Mood }) {
  return (
    <Ink frame={[80, 112, 76, 44]}>
      <G stroke={CREAM} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">{MOUTHS[mood]}</G>
    </Ink>
  );
});

const Skull = memo(function Skull() {
  return <Ink frame={[60, 46, 112, 108]}><Path d={HEAD} fill={FACE} /></Ink>;
});

const Helmet = memo(function Helmet() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[44, 34, 140, 114]}>
      <Defs><Fade id={id} tone={STEEL} from={44} to={140} /></Defs>
      <Path d="M97 50L99 38H108L110 50Z" fill="#2B2838" stroke={STEEL.rim} strokeWidth={1.6} />
      <Solid d={HELMET} fill={`url(#${id})`} rim={STEEL.rim} light={2.8} />
      {fine && (
        <>
          <Path d="M76 73L74 83M81 71.5L84 82M85.5 67L94 73" stroke={STEEL.line} strokeWidth={1.5} strokeLinecap="round" fill="none" />
          <Path d="M64 112C64 120 66 128 69 133M70 112C70 121 72 129 75 135" stroke={STEEL.line} strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.8} />
          <Circle cx={71} cy={125} r={1.8} fill={STEEL.rim} />
          <Circle cx={160} cy={126} r={1.8} fill={STEEL.rim} />
        </>
      )}
    </Ink>
  );
});

const Visor = memo(function Visor() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[54, 50, 136, 62]}>
      <Defs><Fade id={id} tone={{ body: ['#716C8A', '#39354A'] }} from={58} to={100} /></Defs>
      <Solid d={VISOR} fill={`url(#${id})`} rim={STEEL.rim} light={2.4} />
      {fine && <Path d="M104 68L102 79M117 66L116 77M130 67L130 78M143 70L144 80" stroke={FACE} strokeWidth={2.6} strokeLinecap="round" fill="none" />}
      <Circle cx={71} cy={95} r={4.4} fill={STEEL.rim} />
      <Circle cx={72} cy={95.8} r={3} fill="#4B475E" />
    </Ink>
  );
});

const Knife = memo(function Knife() {
  const id = useInkId();
  return (
    <Ink frame={[140, 60, 60, 124]}>
      <Defs><Fade id={id} tone={CLOTH} from={140} to={176} /></Defs>
      <Path d="M165 146L164 98C163 82 170 74 175 76C181 78 180 88 179 98L177 128L174 132L175 146Z" fill="#FFFFFF" />
      <Path d="M167 146L166.5 99C166 84 171 77 175.5 79C181 82 179.5 90 179 98L177 128L174 132L175 146Z" fill="#A9B3C4" />
      <Path d="M164 146H176L175 172Q170 176 165 172Z" fill="#6E4B32" stroke="#D9A871" strokeWidth={1.4} />
      <Ellipse cx={170} cy={160} rx={11.5} ry={10} fill={CLOTH.rim} />
      <Ellipse cx={171.6} cy={161.2} rx={11} ry={9.5} fill={`url(#${id})`} />
    </Ink>
  );
});

/** Lesson 100, afterwards. He asked for nothing. He got a horse, and it has his plume. */
const Steed = memo(function Steed() {
  const id = useInkId();
  const { fine } = useCanvas();
  const NECK = 'M104 185C104 166 116 146 133 134L136 119L145 129C157 130 168 137 179 147C188 154 188 163 181 165C173 167 165 163 158 164C153 169 160 177 163 185Z';
  return (
    <Ink frame={[84, 96, 116, 96]}>
      <Defs><Fade id={id} tone={{ body: ['#6A6480', '#1E1B27'] }} from={116} to={188} /></Defs>
      <G transform="translate(48.4 48.4) scale(0.74)">
        <Path d="M137 125C128 112 134 102 146 101C141 107 143 112 148 113C156 115 156 124 148 129ZM133 133C122 134 118 142 121 147C112 148 108 157 112 162C103 164 100 174 105 180L118 178C120 162 128 148 138 140Z" fill={SCARLET.bright} />
        <Path d="M138 126C130 113 135 104 145 102.5C141 108 143 113.5 148 114.5C155 116 155 124 148 129ZM134 134C124 135 120 143 123 148C114 149 110 158 114 163C105 165 102 174 107 180L118 178C120 162 128 148 138 140Z" fill={SCARLET.mid} />
        <Solid d={NECK} fill={`url(#${id})`} rim={STEEL.rim} light={2.2} />
        <Circle cx={154} cy={145} r={5.4} fill={CREAM} />
        <Circle cx={155.8} cy={145.6} r={2.7} fill={FACE} />
        <Path d="M148 137.5C152 135 157 135.5 160 138" stroke={CREAM} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Path d="M181 160C176 163 171 160 167 160" stroke={CREAM} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        <Circle cx={181} cy={153} r={1.6} fill={FACE} />
        {fine && <Path d="M120 168C130 172 146 174 160 172M146 158C140 164 138 172 139 184" stroke="#D9A871" strokeWidth={2.6} strokeLinecap="round" fill="none" />}
      </G>
    </Ink>
  );
});

/** The rest of the horse: a broad back, a scarlet saddle cloth, and the foot they both stand on. */
const Saddle = memo(function Saddle() {
  const id = useInkId();
  return (
    <Ink frame={[40, 150, 150, 52]}>
      <Defs><Fade id={id} tone={{ body: ['#6A6480', '#1E1B27'] }} from={150} to={198} /></Defs>
      <Path d="M66 170C54 172 48 180 52 188L60 186C60 180 64 176 70 176Z" fill={SCARLET.mid} />
      <Solid d="M66 184C62 168 74 160 92 160H140C156 160 164 170 162 184Z" fill={`url(#${id})`} rim={STEEL.rim} />
      <Solid d="M82 160H146L150 180L142 176L136 182L128 176L120 182L112 176L104 182L96 176L88 182L80 176Z" fill={SCARLET.deep} rim={SCARLET.bright} light={1.8} />
      <Solid d={FOOT} fill={`url(#${id})`} rim="#FFD58A" />
    </Ink>
  );
});

const Fist = memo(function Fist() {
  return (
    <Ink frame={[84, 84, 32, 32]}>
      <Ellipse cx={99} cy={99} rx={10.5} ry={9.5} fill={CLOTH.rim} />
      <Ellipse cx={100.8} cy={100.4} rx={10} ry={9} fill="#2F2B3B" />
    </Ink>
  );
});

export function Pawnsalot({ mood, talking = false, still = false, knighted = false }: FigureProps & { knighted?: boolean }) {
  const { k } = useCanvas();
  const pose = POSES[mood];
  const fit = knighted ? FIT_MOUNTED : FIT;
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const kick = useKick(mood, SPRY, still);
  const lean = useSprung(pose.lean, HEAVY, still);
  const lift = useSprung(pose.lift, SPRY, still);
  const wide = useSprung(pose.wide, SPRY, still);
  const tall = useSprung(pose.tall, SPRY, still);
  const tilt = useSprung(pose.head, SPRY, still);
  const nod = useSprung(pose.nod, SPRY, still);
  const visorTurn = useSprung(pose.visor[0], SPRY, still);
  const visorUp = useSprung(pose.visor[1], SPRY, still);
  const knifeTurn = useSprung(pose.knife[0], SPRY, still);
  const knifeX = useSprung(pose.knife[1], SPRY, still);
  const knifeY = useSprung(pose.knife[2], SPRY, still);
  const fistX = useSprung(pose.fist[0], SPRY, still);
  const fistY = useSprung(pose.fist[1], SPRY, still);

  const root = useAnimatedStyle(() => ({
    transform: [
      { translateY: -lift.value * k },
      { rotate: `${lean.value + wave(pulse, 12) * 0.6}deg` },
      { scaleX: fit * wide.value * (1 - kick.value * 0.05) },
      { scaleY: fit * (tall.value * (1 + kick.value * 0.06) + wave(pulse, 4) * 0.012) },
    ],
  }));
  const head = useAnimatedStyle(() => ({
    transform: [
      { translateY: (SUNK - nod.value - talk.value * chatter(pulse) * 3 + wave(pulse, 4, 0.12) * 1.2) * k },
      { rotate: `${tilt.value + talk.value * wave(pulse, 1.5) * 2 + wave(pulse, 8, 0.2) * 0.8}deg` },
    ],
  }));
  const plume = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${wave(pulse, 6) * 3.2 + wave(pulse, 4, 0.3) * 1.4 + kick.value * 22 + talk.value * wave(pulse, 1.5, 0.2) * 2.5}deg` },
      { scaleY: 1 - kick.value * 0.22 + wave(pulse, 3, 0.4) * 0.012 },
    ],
  }));
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 2.6 * k }] }));
  const visor = useAnimatedStyle(() => ({
    transform: [{ translateY: (blink(pulse) - visorUp.value) * k }, { rotate: `${visorTurn.value - kick.value * 7}deg` }],
  }));
  const mouth = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 - talk.value * (0.55 - chatter(pulse) * 0.9) }, { scaleX: 1 - talk.value * chatter(pulse) * 0.16 }],
  }));
  const knife = useAnimatedStyle(() => ({
    transform: [
      { translateX: knifeX.value * k },
      { translateY: (wave(pulse, 4, 0.2) * 1.4 - knifeY.value) * k },
      { rotate: `${knifeTurn.value + wave(pulse, 6, 0.4) * 3}deg` },
    ],
  }));
  const steed = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave(pulse, 4, 0.35) * 1.6 - kick.value * 6}deg` }] }));
  const fist = useAnimatedStyle(() => ({
    transform: [{ translateX: (fistX.value - 100) * k }, { translateY: (fistY.value - 100 + wave(pulse, 4, 0.3)) * k }],
  }));

  return (
    <Rig origin={[108, 196]} style={root}>
      {knighted && <Saddle />}
      <Rig style={{ transform: [{ translateY: knighted ? -SADDLE * k : 0 }] }}>
        <Body seated={knighted} />
        <Rig origin={[116, 146]} style={head}>
          <Rig origin={SOCKET} style={plume}><Plume mood={mood} /></Rig>
          <Skull />
          <Rig origin={[115, 108]} style={lids}>
            <Whites mood={mood} />
            <Rig style={look}><Pupils mood={mood} /></Rig>
          </Rig>
          <Rig origin={[118, 130]} style={mouth}><Mouth mood={mood} /></Rig>
          <Helmet />
          <Rig origin={[71, 95]} style={visor}><Visor /></Rig>
          <Brows mood={mood} />
        </Rig>
        <Rig style={fist}><Fist /></Rig>
        <Rig origin={[170, 160]} style={knife}><Knife /></Rig>
      </Rig>
      {knighted && <Rig origin={[146, 184]} style={steed}><Steed /></Rig>}
    </Rig>
  );
}
