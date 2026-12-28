/** The Arbiter. A hood with nobody in it, and a lantern that does the talking. */
import { memo } from 'react';
import { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Defs, Path } from 'react-native-svg';
import type { Mood } from '../../types/lesson';
import { Fade, Glow, HEAVY, Ink, Rig, SPRY, Solid, chatter, useCanvas, useInkId, useKick, usePulse, useSprung, useTalk, wave, type FigureProps } from './kit';

const CLOAK = { body: ['#434A5E', '#12141C'], rim: '#FFCF85', line: '#5F6880' } as const;

/** Lean, hood tilt, hood drop, lantern height, flame size. He has no face, so this is all you get. */
const POSES: Record<Mood, readonly [number, number, number, number, number]> = {
  happy: [0, 3, 0, 0, 1.05],
  excited: [1, -3, -3, 12, 1.4],
  thinking: [0, 8, 2, -3, 0.8],
  smug: [-2, -6, 0, 3, 1],
  shocked: [-4, -10, -6, 8, 1.6],
  sad: [1, 9, 8, -12, 0.62],
  proud: [-1, -5, -4, 9, 1.2],
  determined: [4, 4, 0, 6, 1.3],
};

const Cloak = memo(function Cloak() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[0, 60, 180, 140]}>
      <Defs><Fade id={id} tone={CLOAK} from={60} to={198} /></Defs>
      <Solid light={-2.4} fill={`url(#${id})`} rim={CLOAK.rim} d="M88 74C64 78 44 90 37 112C30 136 28 162 22 184H150C146 160 144 136 137 112C130 90 112 78 88 74Z" />
      <Solid light={-2} fill="#171A24" rim={CLOAK.rim} d="M18 184C18 181 22 179 28 179H144C150 179 154 181 154 184L158 193C158 196 156 197 153 197H19C16 197 14 196 14 193Z" />
      {fine && (
        <>
          <Path d="M62 100C52 124 50 152 46 176M80 108C74 132 72 156 70 176M100 112C100 136 102 156 104 176M120 116C124 138 126 158 128 176" stroke={CLOAK.line} strokeWidth={1.5} strokeLinecap="round" fill="none" opacity={0.75} />
          <Path d="M22 188H150" stroke={CLOAK.line} strokeWidth={1.2} fill="none" />
          <Path d="M52 138C72 146 104 147 128 140" stroke="#8A7350" strokeWidth={3} strokeLinecap="round" fill="none" />
          <Path d="M72 137H103V155H72Z" fill="#2A2118" stroke="#8A7350" strokeWidth={1.6} strokeLinejoin="round" />
          <Circle cx={80} cy={146} r={5.2} fill="#D8CDA9" />
          <Circle cx={95} cy={146} r={5.2} fill="#4B4536" />
          <Path d="M80 146V142.5M80 146L82.5 147.5M95 146V142.5M95 146L92.5 147.5" stroke="#171310" strokeWidth={1.1} strokeLinecap="round" fill="none" />
        </>
      )}
    </Ink>
  );
});

const Hood = memo(function Hood() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[24, -4, 130, 124]}>
      <Defs><Fade id={id} tone={CLOAK} from={0} to={150} /></Defs>
      <Solid light={-2.4} fill={`url(#${id})`} rim={CLOAK.rim} d="M58 10C74 6 98 12 112 30C126 48 130 70 126 92C122 104 108 110 90 110C68 110 48 104 42 92C40 66 52 48 62 32C66 24 66 16 58 10Z" />
      <Path d="M94 34C78 42 70 62 74 82C78 96 92 102 104 98C116 92 119 76 115 60C112 48 104 38 94 34Z" fill="#050508" />
      <Path d="M94 34C104 38 112 48 115 60C119 76 116 92 104 98" stroke={CLOAK.rim} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.85} />
      {fine && <Path d="M70 24C60 44 54 62 54 86M84 24C72 38 64 56 63 84" stroke={CLOAK.line} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.7} />}
    </Ink>
  );
});

const Sleeve = memo(function Sleeve() {
  const id = useInkId();
  return (
    <Ink frame={[84, 78, 100, 84]}>
      <Defs><Fade id={id} tone={CLOAK} from={80} to={170} /></Defs>
      <Solid light={-2.2} fill={`url(#${id})`} rim={CLOAK.rim} d="M100 84C126 86 150 98 164 108C168 111 169 116 166 121C162 133 154 146 142 153C130 148 112 138 98 122C92 108 92 94 100 84Z" />
      <Path d="M164 109C168 112 168 117 165 122C161 133 153 145 143 151C140 136 149 116 164 109Z" fill="#050508" />
    </Ink>
  );
});

const Cage = memo(function Cage() {
  return (
    <Ink frame={[120, 100, 80, 100]}>
      <Path d="M150 124C150 112 170 112 170 124" stroke="#C99A4E" strokeWidth={2.6} fill="none" />
      <Path d="M145 134L153 124H167L175 134Z" fill="#3A2C1A" stroke="#E8B45A" strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M146 134L143 170M174 134L177 170M160 134V139" stroke="#E8B45A" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M140 170H180L177 178H143Z" fill="#3A2C1A" stroke="#E8B45A" strokeWidth={1.8} strokeLinejoin="round" />
    </Ink>
  );
});

const Flame = memo(function Flame() {
  return (
    <Ink frame={[140, 128, 40, 46]}>
      <Path d="M160 136C168 146 171 152 171 158C171 165 166 169 160 169C154 169 149 165 149 158C149 152 152 146 160 136Z" fill="#F2A93B" />
      <Path d="M160 148C164.5 154 166 157 166 160.5C166 164.5 163.5 167 160 167C156.5 167 154 164.5 154 160.5C154 157 155.5 154 160 148Z" fill="#FFF3D2" />
    </Ink>
  );
});

const Light = memo(function Light() {
  const id = useInkId();
  return (
    <Ink frame={[84, 76, 152, 152]}>
      <Defs><Glow id={id} at={[160, 152]} r={76} color="#FFB84D" strength={0.62} /></Defs>
      <Circle cx={160} cy={152} r={76} fill={`url(#${id})`} />
    </Ink>
  );
});

export function Arbiter({ mood, talking = false, still = false }: FigureProps) {
  const { k } = useCanvas();
  const [toLean, toTilt, toDrop, toRaise, toFlame] = POSES[mood];
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const kick = useKick(mood, HEAVY, still);
  const lean = useSprung(toLean, HEAVY, still);
  const tilt = useSprung(toTilt, HEAVY, still);
  const drop = useSprung(toDrop, HEAVY, still);
  const raise = useSprung(toRaise, HEAVY, still);
  const flame = useSprung(toFlame, SPRY, still);

  const root = useAnimatedStyle(() => ({ transform: [{ rotate: `${lean.value + wave(pulse, 12) * 0.5}deg` }, { scaleY: 1 + wave(pulse, 6) * 0.007 }] }));
  const hood = useAnimatedStyle(() => ({ transform: [{ translateY: (drop.value + wave(pulse, 6, 0.1)) * k }, { rotate: `${tilt.value + wave(pulse, 12, 0.2) * 1.2}deg` }] }));
  const arm = useAnimatedStyle(() => ({ transform: [{ rotate: `${-raise.value * 0.9 + wave(pulse, 8, 0.1)}deg` }] }));
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${raise.value * 0.9 + wave(pulse, 4) * 3.4 + wave(pulse, 6, 0.4) * 1.4 + kick.value * 16}deg` }] }));
  const burn = useAnimatedStyle(() => {
    const size = flame.value * (1 + wave(pulse, 3) * 0.05 + talk.value * (chatter(pulse) * 0.5 - 0.12));
    return { transform: [{ scaleX: 0.72 + size * 0.28 }, { scaleY: size }] };
  });
  const light = useAnimatedStyle(() => {
    const size = flame.value * (1 + wave(pulse, 3) * 0.04 + talk.value * (chatter(pulse) * 0.3 - 0.08));
    return { opacity: Math.min(1, 0.4 + size * 0.5), transform: [{ scale: 0.7 + size * 0.3 }] };
  });

  return (
    <Rig origin={[88, 196]} style={root}>
      <Cloak />
      <Rig origin={[116, 100]} style={arm}>
        <Rig origin={[160, 116]} style={swing}>
          <Rig origin={[160, 152]} style={light}><Light /></Rig>
          <Rig origin={[160, 168]} style={burn}><Flame /></Rig>
          <Cage />
        </Rig>
        <Sleeve />
      </Rig>
      <Rig origin={[88, 100]} style={hood}><Hood /></Rig>
    </Rig>
  );
}
