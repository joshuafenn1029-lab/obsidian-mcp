/** Swindle. A magpie with a shop on her back and your coin already on her wing. */
import { memo } from 'react';
import { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Defs, G, Path } from 'react-native-svg';
import type { Mood } from '../../types/lesson';
import { Brows, Eyes, Pupils, type EyeSpot } from './face';
import { Fade, Glow, Ink, Rig, SPRY, Solid, blink, chatter, glance, useCanvas, useInkId, useKick, usePulse, useSprung, useTalk, wave, type FigureProps } from './kit';

const FEATHERS = { body: ['#343A52', '#101119'], rim: '#D6E4F2', line: '#5F7FA0' } as const;
const CRATE = { fill: '#3C2B20', rim: '#E0B07A', line: '#6B4C34' } as const;

const EYE: readonly EyeSpot[] = [{ x: 128, y: 56, r: 10.5, inner: 1 }];

/** Lean, head tilt, head up, beak, wing. */
const POSES: Record<Mood, readonly [number, number, number, number, number]> = {
  happy: [0, 0, 0, 0, 0],
  excited: [2, -5, 5, 14, -16],
  thinking: [0, 13, 0, 0, 7],
  smug: [-4, -9, 0, 0, -5],
  shocked: [-7, -8, 6, 18, 20],
  sad: [3, 12, -8, 0, 24],
  proud: [-5, -14, 4, 0, -8],
  determined: [6, 6, -2, 0, -10],
};

const Tail = memo(function Tail() {
  const { fine } = useCanvas();
  return (
    <Ink frame={[-24, 120, 130, 80]}>
      <Solid light={2} fill="#171A26" rim={FEATHERS.rim} d="M78 132C48 146 10 166 -16 188C-6 195 10 195 22 190C52 180 82 172 102 162Z" />
      {fine && <Path d="M80 148C48 158 18 174 -4 189M86 158C58 166 34 176 16 187" stroke={FEATHERS.line} strokeWidth={1.5} strokeLinecap="round" fill="none" />}
    </Ink>
  );
});

const Pack = memo(function Pack() {
  const { fine } = useCanvas();
  return (
    <Ink frame={[-10, -6, 120, 164]}>
      <G transform="rotate(-7 50 90)">
        <Solid light={1.8} fill={CRATE.fill} rim={CRATE.rim} d="M40 48V32H36V22H41V27H46V22H52V27H57V22H62V32H58V48Z" />
        <Path d="M20 46C20 40 24 34 28 34C32 34 36 40 36 46Z" fill="#B9B3A4" />
        <Circle cx={28} cy={31} r={3} fill="#B9B3A4" />
        <Solid light={2} fill="#4A3527" rim={CRATE.rim} d="M10 60C10 54 14 50 20 50H78C84 50 88 54 88 60C88 66 84 70 78 70H20C14 70 10 66 10 60Z" />
        {fine && <Path d="M22 50V70M34 50V70M46 50V70M58 50V70M70 50V70" stroke="#C9B38C" strokeWidth={5} opacity={0.5} />}
        <Solid light={2.2} fill={CRATE.fill} rim={CRATE.rim} d="M14 72H86V108H14Z" />
        <Solid light={2.2} fill="#33241B" rim={CRATE.rim} d="M20 110H92V148H20Z" />
        {fine && <Path d="M18 90H82M24 129H88M50 74V106M56 112V146" stroke={CRATE.line} strokeWidth={1.5} />}
      </G>
      <Path d="M18 104L10 122" stroke="#E9E1CC" strokeWidth={1.4} />
      <Path d="M4 121L15 124L11 142L0 139Z" fill="#E9E1CC" />
      <Path d="M5 128L11 130M4 133L9 134.5" stroke="#B3262E" strokeWidth={1.8} strokeLinecap="round" />
    </Ink>
  );
});

const Body = memo(function Body() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[44, 60, 120, 140]}>
      <Defs>
        <Fade id={id} tone={FEATHERS} from={60} to={190} />
        <Fade id={`${id}w`} tone={{ body: ['#D8D2C6', '#5D5A64'] }} from={90} to={178} />
      </Defs>
      <Path d="M102 168L99 192M99 192L88 196M99 192L110 196M126 166L128 192M128 192L118 196M128 192L140 196" stroke="#C9A36A" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Solid light={2.4} fill={`url(#${id})`} rim={FEATHERS.rim} d="M98 70C68 76 54 106 60 136C66 164 92 178 118 174C146 168 156 140 150 112C147 92 140 80 132 72Z" />
      <Path d="M122 98C142 104 152 122 148 142C144 162 128 172 112 172C102 152 104 116 122 98Z" fill={`url(#${id}w)`} />
      {fine && <Path d="M124 116L128 120L132 116M116 130L120 134L124 130M132 132L136 136L140 132M122 148L126 152L130 148" stroke="#6D6973" strokeWidth={1.5} strokeLinecap="round" fill="none" />}
      <Path d="M90 78C100 96 118 106 140 108" stroke={CRATE.rim} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M91 79C101 97 119 107 140 109" stroke="#5B4130" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </Ink>
  );
});

const Head = memo(function Head() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[72, 16, 126, 86]}>
      <Defs><Fade id={id} tone={FEATHERS} from={16} to={120} /></Defs>
      <Path d="M142 44C164 44 184 56 195 71C178 74 160 74 144 70Z" fill="#F2DDB0" />
      <Path d="M143 47C163 47 182 58 193 71.5C178 75 160 75 144 71Z" fill="#454258" />
      <Solid light={2.4} fill={`url(#${id})`} rim={FEATHERS.rim} d="M84 64C82 40 100 24 124 26C146 28 156 44 154 60C153 80 136 94 114 94C96 94 86 82 84 64Z" />
      {fine && <Path d="M92 60C92 74 100 84 112 87M98 44C104 36 112 33 120 33" stroke={FEATHERS.line} strokeWidth={1.5} strokeLinecap="round" fill="none" />}
    </Ink>
  );
});

const Beak = memo(function Beak() {
  return (
    <Ink frame={[128, 62, 60, 34]}>
      <Path d="M138 70C154 75 170 77 181 75C172 86 152 90 136 84Z" fill="#2B2838" />
      <Path d="M142 71C156 76 170 77 181 75" stroke="#F2DDB0" strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Ink>
  );
});

const Wing = memo(function Wing() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[48, 84, 80, 112]}>
      <Defs><Fade id={id} tone={{ body: ['#3E4662', '#14151F'] }} from={90} to={186} /></Defs>
      <Solid light={2.4} fill={`url(#${id})`} rim={FEATHERS.rim} d="M94 96C78 102 66 124 62 148C60 164 62 178 68 188C74 182 78 176 80 172C84 180 86 182 88 184C94 176 98 168 98 162C102 166 104 168 106 168C114 154 120 138 118 122C116 106 106 94 94 96Z" />
      <Path d="M92 104C84 108 78 116 76 126C88 130 100 126 108 118C108 108 100 102 92 104Z" fill="#CFC9BC" />
      {fine && <Path d="M80 172C78 160 82 148 88 138M98 162C98 150 102 142 106 134" stroke={FEATHERS.line} strokeWidth={1.5} strokeLinecap="round" fill="none" />}
    </Ink>
  );
});

const Arm = memo(function Arm() {
  const id = useInkId();
  return (
    <Ink frame={[94, 90, 108, 68]}>
      <Defs><Fade id={id} tone={{ body: ['#3E4662', '#181A26'] }} from={96} to={150} /></Defs>
      <Solid light={2.2} fill={`url(#${id})`} rim={FEATHERS.rim} d="M104 106C126 98 156 108 176 126C184 128 192 130 197 135C190 140 180 140 172 138C174 143 172 146 168 148C148 147 122 138 106 124C100 118 100 110 104 106Z" />
    </Ink>
  );
});

const Coin = memo(function Coin() {
  const id = useInkId();
  return (
    <Ink frame={[142, 80, 76, 76]}>
      <Defs><Glow id={id} at={[180, 114]} r={36} color="#FFC04D" strength={0.6} /></Defs>
      <Circle cx={180} cy={114} r={36} fill={`url(#${id})`} />
      <Circle cx={180} cy={114} r={13} fill="#FFE3A3" />
      <Circle cx={180.8} cy={114.8} r={11.5} fill="#F2A93B" />
      <Path d="M180.5 107V114.5L186 117.5" stroke="#7A4E12" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Ink>
  );
});

export function Swindle({ mood, talking = false, still = false }: FigureProps) {
  const { k } = useCanvas();
  const [toLean, toTilt, toNod, toBeak, toWing] = POSES[mood];
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const kick = useKick(mood, SPRY, still);
  const lean = useSprung(toLean, SPRY, still);
  const tilt = useSprung(toTilt, SPRY, still);
  const nod = useSprung(toNod, SPRY, still);
  const beak = useSprung(toBeak, SPRY, still);
  const wing = useSprung(toWing, SPRY, still);

  const root = useAnimatedStyle(() => ({ transform: [{ rotate: `${lean.value + wave(pulse, 8) * 0.8}deg` }, { scaleY: 1 + wave(pulse, 4) * 0.01 + kick.value * 0.04 }] }));
  const pack = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave(pulse, 4, 0.15) * 0.9 - kick.value * 6}deg` }] }));
  const head = useAnimatedStyle(() => ({
    transform: [{ translateY: (-nod.value + wave(pulse, 4, 0.1)) * k }, { rotate: `${tilt.value + wave(pulse, 6, 0.3) * 1.2 + talk.value * wave(pulse, 1.5) * 3 - kick.value * 8}deg` }],
  }));
  const chin = useAnimatedStyle(() => ({ transform: [{ rotate: `${beak.value + talk.value * chatter(pulse) * 17}deg` }] }));
  const flap = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave(pulse, 4, 0.2) * 1.4 + kick.value * 16}deg` }] }));
  const arm = useAnimatedStyle(() => ({ transform: [{ rotate: `${wing.value + wave(pulse, 6, 0.1) * 2 + talk.value * wave(pulse, 1.5, 0.4) * 3}deg` }] }));
  const coin = useAnimatedStyle(() => {
    const now = (pulse.t.value + pulse.offset) % 8;
    const toss = now < 1 ? Math.sin(now * Math.PI) * pulse.live.value : 0;
    return { transform: [{ translateY: -toss * 30 * k }, { scaleX: toss > 0 ? Math.cos(now * Math.PI * 4) : 1 }] };
  });
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 2.2 * k }] }));

  return (
    <Rig origin={[112, 194]} style={root}>
      <Tail />
      <Rig origin={[70, 140]} style={pack}><Pack /></Rig>
      <Body />
      <Rig origin={[126, 114]} style={arm}>
        <Arm />
        <Rig origin={[180, 114]} style={coin}><Coin /></Rig>
      </Rig>
      <Rig origin={[92, 104]} style={flap}><Wing /></Rig>
      <Rig origin={[112, 86]} style={head}>
        <Rig origin={[142, 74]} style={chin}><Beak /></Rig>
        <Head />
        <Rig origin={[128, 56]} style={lids}>
          <Eyes mood={mood} eyes={EYE} color="#F4F1E6" glow="#BFD4EA" halo={1.5} />
          <Rig style={look}><Pupils mood={mood} eyes={EYE} color="#0C0C12" spark="#FFFFFF" /></Rig>
        </Rig>
        <Brows mood={mood} eyes={EYE} color="#D6E4F2" weight={0.42} />
      </Rig>
    </Rig>
  );
}
