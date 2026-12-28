/** Dame Hobble. A retired knight on rockers. She rolls, she creaks, she has jumped everything worth jumping. */
import { memo } from 'react';
import { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Defs, Ellipse, Path } from 'react-native-svg';
import type { Mood } from '../../types/lesson';
import { Brows, Eyes, Pupils, type EyeSpot } from './face';
import { Fade, HEAVY, Ink, Rig, SPRY, Solid, blink, chatter, glance, useCanvas, useInkId, useKick, usePulse, useSprung, useTalk, wave, type FigureProps } from './kit';

const COAT = { body: ['#6A584B', '#1F1814'], rim: '#F6DDB2', line: '#8C7462' } as const;
const SILVER = { body: ['#A5A0AE', '#56515F'], rim: '#F4EFE4' } as const;
const WOOD = { fill: '#3B2A1F', rim: '#E0A868' } as const;
/** The rockers are part of this circle, so she rolls instead of pivoting. */
const HUB = { x: 100, y: 22, r: 175 } as const;

const EYE: readonly EyeSpot[] = [{ x: 122, y: 70, r: 10.5, inner: 1 }];

/** Rock: resting angle and swing. Head: degrees and up. Ears: degrees. Jaw: degrees. */
const POSES: Record<Mood, { rock: number; swing: number; head: number; nod: number; ears: number; jaw: number }> = {
  happy: { rock: 0, swing: 3.4, head: 0, nod: 0, ears: 0, jaw: 0 },
  excited: { rock: 2, swing: 7, head: -6, nod: 3, ears: 6, jaw: 11 },
  thinking: { rock: -1, swing: 1.6, head: 7, nod: 0, ears: -14, jaw: 0 },
  smug: { rock: -2.5, swing: 2.4, head: -7, nod: 1, ears: -6, jaw: 0 },
  shocked: { rock: -8, swing: 1, head: -9, nod: 4, ears: 12, jaw: 15 },
  sad: { rock: 1.5, swing: 1.2, head: 13, nod: -5, ears: -42, jaw: 0 },
  proud: { rock: -2, swing: 2.4, head: -11, nod: 3, ears: 4, jaw: 0 },
  determined: { rock: 5, swing: 2, head: 8, nod: -1, ears: -34, jaw: 0 },
};

const Rockers = memo(function Rockers() {
  const { fine } = useCanvas();
  return (
    <Ink frame={[-10, 150, 220, 56]}>
      <Path d="M62 162L50 190M138 162L150 190" stroke={WOOD.rim} strokeWidth={8} strokeLinecap="round" fill="none" />
      <Path d="M63 163L51 191M139 163L151 191" stroke={WOOD.fill} strokeWidth={5.5} strokeLinecap="round" fill="none" />
      <Solid light={1.8} fill={WOOD.fill} rim={WOOD.rim} d="M10 168C6 164 0 168 2 174C4 180 12 180 18 179C46 190 74 197 100 197C126 197 154 190 182 179C188 180 196 180 198 174C200 168 194 164 190 168C160 181 128 187 100 187C72 187 40 181 10 168Z" />
      {fine && <Path d="M30 180C54 188 78 192 100 192C122 192 146 188 170 180" stroke="#6B4A32" strokeWidth={1.3} fill="none" />}
      <Solid light={2} fill={WOOD.fill} rim={WOOD.rim} d="M46 158C46 155 49 153 53 153H147C151 153 154 155 154 158V164C154 167 151 169 147 169H53C49 169 46 167 46 164Z" />
    </Ink>
  );
});

const Neck = memo(function Neck() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[34, 30, 130, 130]}>
      <Defs><Fade id={id} tone={COAT} from={30} to={168} /></Defs>
      <Solid light={2.4} fill={`url(#${id})`} rim={COAT.rim} d="M54 156C46 120 52 82 84 58L128 100C116 114 132 132 140 156Z" />
      {fine && <Path d="M124 118C128 132 134 144 138 154M112 116C114 130 118 144 122 154" stroke={COAT.line} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.7} />}
    </Ink>
  );
});

const Shawl = memo(function Shawl() {
  const { fine } = useCanvas();
  return (
    <Ink frame={[34, 104, 130, 66]}>
      <Path d="M50 118C72 132 112 134 134 122L144 142C140 150 132 153 124 154L118 164L112 155L104 167L98 156L89 166L84 155L74 163L70 153L60 158L58 149L48 151C44 140 46 128 50 118Z" fill="#8FCBB6" />
      <Path d="M52 120C74 134 112 136 135 124L144 143C140 151 133 154 125 155L119 165L113 156L105 168L99 157L90 167L85 156L75 164L71 154L61 159L59 150L49 152C45 141 48 129 52 120Z" fill="#2A5A4C" />
      {fine && <Path d="M54 130L70 148M66 134L86 152M80 136L100 154M94 137L114 152M108 137L126 150M122 133L138 145M70 134L58 148M86 137L72 152M102 138L88 154M118 136L104 155M132 130L120 152" stroke="#4FA08B" strokeWidth={1.1} opacity={0.6} fill="none" />}
      <Circle cx={92} cy={136} r={6} fill="#E8B45A" />
      <Circle cx={93.2} cy={137} r={4.2} fill="#7A4E12" />
    </Ink>
  );
});

const Mane = memo(function Mane() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[26, 6, 100, 124]}>
      <Defs><Fade id={id} tone={SILVER} from={20} to={130} /></Defs>
      <Path d="M62 20L82 44" stroke="#E8B45A" strokeWidth={3} strokeLinecap="round" />
      <Circle cx={60} cy={18} r={5} fill="#E8B45A" />
      <Path d="M55 25L65 22" stroke="#E8B45A" strokeWidth={3} strokeLinecap="round" />
      <Solid light={2} fill={`url(#${id})`} rim={SILVER.rim} d="M96 36C104 46 100 58 90 62C84 68 80 74 76 80C80 88 70 94 66 98C68 108 58 110 57 116C56 122 48 124 44 120C40 114 46 108 46 102C40 96 48 88 52 84C50 74 58 70 64 64C58 52 62 38 74 34C82 30 90 30 96 36Z" />
      {fine && <Path d="M70 42C78 38 88 40 90 48C91 55 82 58 77 53C74 49 79 45 82 48M60 74C58 82 54 88 53 96M70 70C66 78 62 86 60 96" stroke="#6D6878" strokeWidth={1.6} strokeLinecap="round" fill="none" />}
    </Ink>
  );
});

const Head = memo(function Head() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[72, 34, 118, 90]}>
      <Defs><Fade id={id} tone={COAT} from={30} to={150} /></Defs>
      <Solid light={2.6} fill={`url(#${id})`} rim={COAT.rim} d="M92 46C104 38 120 42 132 52C146 62 160 74 174 84C182 90 183 98 177 103C166 106 152 104 140 104C132 112 116 118 104 112C90 104 82 78 84 62C85 54 88 49 92 46Z" />
      <Ellipse cx={171} cy={92} rx={3.6} ry={4.6} fill="#120D0A" transform="rotate(-28 171 92)" />
      {fine && <Path d="M150 82C156 86 160 90 162 95M104 96C108 104 116 106 124 102M96 74C96 82 98 90 102 96" stroke={COAT.line} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.8} />}
    </Ink>
  );
});

const Jaw = memo(function Jaw({ mood }: { mood: Mood }) {
  const id = useInkId();
  const open = POSES[mood].jaw > 0;
  const lip = mood === 'sad' ? 'M174 109C164 100 154 102 146 106' : mood === 'smug' ? 'M176 98C166 106 154 106 142 100' : mood === 'determined' ? 'M176 104L144 104' : 'M176 101C166 107 152 107 142 102';
  return (
    <Ink frame={[96, 88, 92, 42]}>
      <Defs><Fade id={id} tone={COAT} from={40} to={140} /></Defs>
      <Path d="M110 100C130 106 154 104 170 103C174 108 170 115 160 116C142 120 122 120 108 112Z" fill={`url(#${id})`} />
      <Path d="M170 104C174 109 170 116 160 117C142 121 122 121 108 113" stroke={COAT.rim} strokeWidth={0.8} fill="none" opacity={0.4} />
      {!open && <Path d={lip} stroke={COAT.rim} strokeWidth={2.6} strokeLinecap="round" fill="none" />}
    </Ink>
  );
});

const Ear = memo(function Ear({ near }: { near: boolean }) {
  const id = useInkId();
  return (
    <Ink frame={[84, 6, 50, 52]}>
      <Defs><Fade id={id} tone={COAT} from={10} to={70} /></Defs>
      <Solid light={1.8} fill={`url(#${id})`} rim={COAT.rim} d={near ? 'M96 50C90 36 94 20 104 12C114 22 118 36 114 50Z' : 'M108 48C106 36 110 24 119 18C126 28 128 40 124 50Z'} />
      {near && <Path d="M101 46C98 36 100 28 104 22C108 28 110 36 109 46Z" fill="#2A1D17" />}
    </Ink>
  );
});

const Glasses = memo(function Glasses() {
  const { fine } = useCanvas();
  return (
    <Ink frame={[76, 34, 90, 92]}>
      <Path d="M108 67L94 56" stroke="#E8B45A" strokeWidth={2.6} strokeLinecap="round" />
      {fine && <Path d="M95 57C84 72 80 92 88 112" stroke="#E8B45A" strokeWidth={1.5} strokeDasharray="1 3.5" strokeLinecap="round" fill="none" />}
      <Circle cx={122} cy={70} r={14.5} stroke="#E8B45A" strokeWidth={3} fill="none" />
      <Path d="M136 67C139 63 143 64 145 68" stroke="#E8B45A" strokeWidth={2.6} fill="none" />
      <Path d="M145 66C150 62 157 66 158 74C157 80 152 82 147 79" stroke="#E8B45A" strokeWidth={2.6} fill="#FFF0CF" fillOpacity={0.35} />
      <Path d="M112 63C114 59 118 57.5 121 57.5" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </Ink>
  );
});

export function Hobble({ mood, talking = false, still = false }: FigureProps) {
  const { k } = useCanvas();
  const pose = POSES[mood];
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const kick = useKick(mood, HEAVY, still);
  const rock = useSprung(pose.rock, HEAVY, still);
  const swing = useSprung(pose.swing, HEAVY, still);
  const tilt = useSprung(pose.head, SPRY, still);
  const nod = useSprung(pose.nod, SPRY, still);
  const ears = useSprung(pose.ears, SPRY, still);
  const jaw = useSprung(pose.jaw, SPRY, still);

  const root = useAnimatedStyle(() => {
    const angle = rock.value + wave(pulse, 4) * swing.value + kick.value * 5;
    return { transform: [{ translateX: angle * (Math.PI / 180) * HUB.r * k }, { rotate: `${angle}deg` }] };
  });
  const head = useAnimatedStyle(() => ({
    transform: [{ translateY: -nod.value * k }, { rotate: `${tilt.value - wave(pulse, 4, 0.12) * swing.value * 0.5 + talk.value * wave(pulse, 1.5) * 1.8}deg` }],
  }));
  const earNear = useAnimatedStyle(() => ({ transform: [{ rotate: `${ears.value + wave(pulse, 8, 0.3) * 3 + kick.value * 14}deg` }] }));
  const earFar = useAnimatedStyle(() => ({ transform: [{ rotate: `${ears.value * 0.7 + wave(pulse, 6, 0.1) * 3 - kick.value * 10}deg` }] }));
  const chin = useAnimatedStyle(() => ({ transform: [{ rotate: `${jaw.value + talk.value * chatter(pulse) * 13}deg` }] }));
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 2 * k }] }));

  return (
    <Rig origin={[HUB.x, HUB.y]} style={root}>
      <Rockers />
      <Neck />
      <Rig origin={[88, 92]} style={head}>
        <Rig origin={[116, 48]} style={earFar}><Ear near={false} /></Rig>
        <Rig origin={[112, 106]} style={chin}><Jaw mood={mood} /></Rig>
        <Head />
        <Mane />
        <Rig origin={[104, 48]} style={earNear}><Ear near /></Rig>
        <Rig origin={[122, 70]} style={lids}>
          <Eyes mood={mood} eyes={EYE} color="#FFF0CF" glow="#FFC766" />
          <Rig style={look}><Pupils mood={mood} eyes={EYE} color="#1A1310" spark="#FFFFFF" /></Rig>
        </Rig>
        <Glasses />
        <Brows mood={mood} eyes={EYE} color="#E4E0EA" weight={0.5} />
      </Rig>
      <Shawl />
    </Rig>
  );
}
