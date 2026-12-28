/** Nona. The ninth pawn. Everyone insists there were only ever eight, and you can see the wall through her. */
import { memo } from 'react';
import { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import type { Mood } from '../../types/lesson';
import { Brows, Eyes, Mouth, Pupils, type EyeSpot, type MouthSpot } from './face';
import { Glow, HEAVY, Ink, Rig, blink, chatter, glance, useCanvas, useInkId, useKick, usePulse, useSprung, useTalk, wave, type FigureProps } from './kit';

const LIPS: MouthSpot = { x: 102.5, y: 77, w: 8 };
const EYES: readonly EyeSpot[] = [{ x: 89, y: 60, r: 7.5, inner: 1 }, { x: 116, y: 60, r: 7.5, inner: -1 }];

/** Everything but the hem, which drifts on its own. */
const SHAPE = 'M100 22C122 22 138 38 138 59C138 74 130 86 118 92C128 93 135 95 135 100C135 105 128 107 121 108C124 128 138 142 147 158L152 176H48L53 158C62 142 76 128 79 108C72 107 65 105 65 100C65 95 72 93 82 92C70 86 62 74 62 59C62 38 78 22 100 22Z';
const HEM = 'M57 150H143C150 163 155 180 153 198C147 188 138 182 130 189C122 197 112 201 104 189C97 179 88 181 81 191C73 201 58 200 47 196C45 180 50 163 57 150Z';

/** Tilt, height, how solid she is. */
const POSES: Record<Mood, readonly [number, number, number]> = {
  happy: [2, 0, 1],
  excited: [0, 9, 1.08],
  thinking: [9, 2, 0.88],
  smug: [-6, 2, 1],
  shocked: [-3, 11, 0.6],
  sad: [6, -5, 0.7],
  proud: [-5, 6, 1.1],
  determined: [4, 1, 1.15],
};

const Veil = memo(function Veil({ faint = false }: { faint?: boolean }) {
  const id = useInkId();
  const { fine } = useCanvas();
  const solid = faint ? 0.26 : 0.78;
  return (
    <Ink frame={[40, 10, 120, 170]}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={20} x2={0} y2={200}>
          <Stop offset={0} stopColor="#C6D6EA" stopOpacity={solid} />
          <Stop offset={0.5} stopColor="#7F93B4" stopOpacity={solid * 0.66} />
          <Stop offset={0.72} stopColor="#6F83A8" stopOpacity={solid * 0.44} />
          <Stop offset={0.86} stopColor="#6F83A8" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1={0} y1={20} x2={0} y2={176}>
          <Stop offset={0} stopColor="#FFFFFF" stopOpacity={0.95} />
          <Stop offset={1} stopColor="#FFFFFF" stopOpacity={0.1} />
        </LinearGradient>
      </Defs>
      <Path d={SHAPE} fill={`url(#${id})`} />
      {!faint && <Path d="M100 23.5C79 23.5 63.5 39 63.5 59C63.5 73 71 85 83 91.5M82 92.5C72 93.5 66.5 96 66.5 100C66.5 104 72 106 80 107.5C77 128 63 143 54.5 158L50 171" stroke={`url(#${id}r)`} strokeWidth={2.6} strokeLinecap="round" fill="none" />}
      {!faint && fine && <Path d="M74 103C86 107 114 107 126 103M88 122C82 138 74 152 70 168M112 122C118 138 126 152 130 168" stroke="#E6F0FF" strokeWidth={1.2} strokeLinecap="round" opacity={0.35} fill="none" />}
    </Ink>
  );
});

const Hem = memo(function Hem({ flip = false }: { flip?: boolean }) {
  const id = useInkId();
  return (
    <Ink frame={[36, 146, 128, 62]}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={150} x2={0} y2={200}>
          <Stop offset={0} stopColor="#6F83A8" stopOpacity={0} />
          <Stop offset={0.5} stopColor="#6F83A8" stopOpacity={flip ? 0.14 : 0.34} />
          <Stop offset={1} stopColor="#9FB6D8" stopOpacity={flip ? 0.05 : 0.1} />
        </LinearGradient>
      </Defs>
      <Path d={HEM} fill={`url(#${id})`} transform={flip ? 'matrix(-1 0 0 1 200 0)' : undefined} />
    </Ink>
  );
});

const Heart = memo(function Heart() {
  const id = useInkId();
  return (
    <Ink frame={[58, 90, 84, 84]}>
      <Defs><Glow id={id} at={[100, 132]} r={40} color="#D8F1FF" strength={0.9} /></Defs>
      <Circle cx={100} cy={132} r={40} fill={`url(#${id})`} />
      <Circle cx={100} cy={132} r={4} fill="#FFFFFF" />
    </Ink>
  );
});

export function Nona({ mood, talking = false, still = false }: FigureProps) {
  const { k } = useCanvas();
  const [toTilt, toRise, toSolid] = POSES[mood];
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const kick = useKick(mood, HEAVY, still);
  const tilt = useSprung(toTilt, HEAVY, still);
  const rise = useSprung(toRise, HEAVY, still);
  const solid = useSprung(toSolid, HEAVY, still);

  const root = useAnimatedStyle(() => ({
    opacity: Math.min(1, 0.84 * solid.value + wave(pulse, 6) * 0.05 - kick.value * 0.4),
    transform: [{ translateX: wave(pulse, 12) * 3 * k }, { translateY: (-rise.value + wave(pulse, 6, 0.2) * 3.5) * k }, { rotate: `${tilt.value + wave(pulse, 8) * 1.5}deg` }],
  }));
  const echo = useAnimatedStyle(() => ({ transform: [{ translateX: (-7 + wave(pulse, 12, 0.14) * 6) * k }, { translateY: (3 + wave(pulse, 6, 0.34) * 3) * k }, { scale: 1.03 }] }));
  const hem = useAnimatedStyle(() => ({ transform: [{ translateX: wave(pulse, 4) * 3 * k }, { scaleX: 1 + wave(pulse, 4, 0.25) * 0.03 }, { scaleY: 1 + wave(pulse, 3) * 0.12 }] }));
  const under = useAnimatedStyle(() => ({ transform: [{ translateX: wave(pulse, 4, 0.5) * 3 * k }, { scaleY: 1.05 + wave(pulse, 3, 0.4) * 0.12 }] }));
  const heart = useAnimatedStyle(() => ({ opacity: 0.78 + wave(pulse, 4) * 0.18 + talk.value * chatter(pulse) * 0.2, transform: [{ scale: 0.92 + wave(pulse, 4) * 0.08 + talk.value * chatter(pulse) * 0.12 }] }));
  const lids = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - blink(pulse) * 0.94 }] }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: glance(pulse) * 2 * k }] }));
  const mouth = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + talk.value * (chatter(pulse) * 0.9 - 0.3) }] }));

  return (
    <Rig origin={[100, 170]} style={root}>
      <Rig style={echo}><Veil faint /></Rig>
      <Rig origin={[100, 170]} style={under}><Hem flip /></Rig>
      <Rig origin={[100, 170]} style={hem}><Hem /></Rig>
      <Veil />
      <Rig origin={[100, 132]} style={heart}><Heart /></Rig>
      <Rig origin={[102, 60]} style={lids}>
        <Eyes mood={mood} eyes={EYES} color="#172033" glow="#172033" halo={1.5} />
        <Rig style={look}><Pupils mood={mood} eyes={EYES} color="#EAF6FF" size={0.26} /></Rig>
      </Rig>
      <Brows mood={mood} eyes={EYES} color="#33415F" weight={0.38} />
      <Rig origin={[102, 77]} style={mouth}><Mouth mood={mood} at={LIPS} color="#172033" inside="#172033" weight={0.34} /></Rig>
    </Rig>
  );
}
