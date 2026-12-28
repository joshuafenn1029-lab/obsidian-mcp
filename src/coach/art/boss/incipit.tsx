/**
 * Magister Incipit. A tall bishop with nothing in his mitre but a night sky: stars and moons are all the face
 * he has. First pages of other people's books circle him. In the second phase he is past move ten, further than
 * he has ever been: the pages are blank, and his candles go out one by one.
 */
import { memo } from 'react';
import { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import type { Mood } from '../../../types/lesson';
import { Fade, Glow, Ink, Rig, Solid, blink, chatter, useCanvas, useInkId, usePulse, useSprung, useTalk, wave, type Frame, type Pulse } from '../kit';
import { BladeHalo } from './blades';
import { FALL, type BossArtProps } from './piece-boss';

const ROBE = { body: ['#46589E', '#0D1229'], rim: '#D5E4FF', line: '#8EA5E6', deep: '#0A0E22' } as const;
const GOLD = { fill: '#A8741F', rim: '#FFE1A0' } as const;
const PAPER = { fill: '#CFC5A8', rim: '#FFFBEE', ink: '#5B5470' } as const;
const STAR = '#F2FAFF';

const MITRE = 'M104 2C109 2 111 7 108 11C127 29 143 57 144 85C145 105 126 115 100 115C74 115 55 105 56 85C57 57 77 27 98 11C96 6 99 2 104 2Z';
const SLIT = 'M62 91C68 66 102 51 137 57C134 83 98 103 62 91Z';
const EYES = [[85, 81], [115, 71]] as const;
const SKY: Frame = [50, 40, 104, 70];

const spark = (x: number, y: number, r: number, waist = 0.24) => {
  const w = r * waist;
  return `M${x} ${y - r}L${x + w} ${y - w}L${x + r} ${y}L${x + w} ${y + w}L${x} ${y + r}L${x - w} ${y + w}L${x - r} ${y}L${x - w} ${y - w}Z`;
};
/** A moon with a bite out of it. `turn` 0 opens downwards, like a smiling eye. */
const crescent = (x: number, y: number, r: number, turn: number) => ({ d: `M${-r} 1C${-r} ${-r * 1.25} ${r} ${-r * 1.25} ${r} 1C${r * 0.6} ${-r * 0.4} ${-r * 0.6} ${-r * 0.4} ${-r} 1Z`, transform: `translate(${x} ${y}) rotate(${turn})` });

/** Slit: height and tilt. He reads the room by opening and shutting the sky. */
const SKIES: Record<Mood, readonly [number, number]> = {
  happy: [0.95, 0], excited: [1.24, -2], thinking: [0.9, 7], smug: [0.66, -4], shocked: [1.42, 0], sad: [0.84, 11], proud: [0.72, -7], determined: [0.7, 4],
};

const Moons = memo(function Moons({ mood }: { mood: Mood }) {
  const id = useInkId();
  const art = EYES.map(([x, y], i) => {
    switch (mood) {
      case 'happy': return <Path key={i} {...crescent(x, y + 3, 10, -7)} fill={STAR} />;
      case 'proud': return <Path key={i} {...crescent(x, y - 2, 10, 173)} fill={STAR} />;
      case 'sad': return <Path key={i} {...crescent(x, y + 2, 9.5, i ? 24 : -36)} fill={STAR} />;
      case 'shocked': return <G key={i}><Circle cx={x} cy={y} r={10} fill={STAR} /><Circle cx={x} cy={y} r={2.4} fill="#0B1130" /></G>;
      case 'smug': return <Path key={i} d={`M${x - 10} ${y - 1}H${x + 10}C${x + 9} ${y + 9} ${x - 9} ${y + 9} ${x - 10} ${y - 1}Z`} fill={STAR} transform={`rotate(-7 ${x} ${y})`} />;
      case 'thinking': return <Path key={i} d={spark(x + 3, y - 3, i ? 7 : 13)} fill={STAR} />;
      case 'excited': return <G key={i}><Path d={spark(x, y, 15)} fill={STAR} /><Path d={spark(x, y, 9)} fill={STAR} transform={`rotate(45 ${x} ${y})`} /></G>;
      case 'determined': return <Path key={i} d={spark(x, y, 13, 0.3)} fill={STAR} transform={`rotate(${i ? -22 : 22} ${x} ${y})`} />;
    }
  });
  return (
    <Ink frame={SKY}>
      <Defs>{EYES.map(([x, y], i) => <Glow key={i} id={`${id}${i}`} at={[x, y]} r={24} color="#9FC4FF" strength={0.7} />)}</Defs>
      {EYES.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={24} fill={`url(#${id}${i})`} />)}
      {art}
      {mood === 'sad' && <Path d="M82 88L78 97M80 86L84 89" stroke={STAR} strokeWidth={2} strokeLinecap="round" opacity={0.8} />}
    </Ink>
  );
});

const Sky = memo(function Sky() {
  const id = useInkId();
  const stars = [[70, 84, 1.2], [76, 72, 1], [97, 64, 1.4], [101, 88, 1.1], [106, 60, 1], [128, 63, 1.3], [133, 74, 1], [112, 90, 1.3], [66, 88, 0.9], [92, 92, 1]];
  return (
    <Ink frame={SKY}>
      <Defs>
        <Fade id={id} tone={{ body: ['#2C4AA0', '#080C26'] }} from={54} to={98} />
        <ClipPath id={`${id}c`}><Path d={SLIT} /></ClipPath>
      </Defs>
      <Path d={SLIT} fill={GOLD.rim} transform="translate(-1.6 -1.4)" />
      <Path d={SLIT} fill={`url(#${id})`} />
      <G clipPath={`url(#${id}c)`}>
        <Path d="M56 92C80 78 110 84 146 58" stroke="#9DB7FF" strokeWidth={9} opacity={0.22} fill="none" />
        {stars.map(([x, y, r]) => <Circle key={`${x}`} cx={x} cy={y} r={r} fill="#FFFFFF" />)}
      </G>
    </Ink>
  );
});

const Mitre = memo(function Mitre() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[40, -10, 120, 136]}>
      <Defs>
        <Fade id={id} tone={ROBE} from={0} to={150} />
        <Glow id={`${id}g`} at={[102, 76]} r={52} color="#8FB6FF" strength={0.55} />
        <ClipPath id={`${id}c`}><Path d={MITRE} /></ClipPath>
      </Defs>
      <Solid light={2.8} fill={`url(#${id})`} rim={ROBE.rim} d={MITRE} />
      <G clipPath={`url(#${id}c)`}>
        <Circle cx={102} cy={76} r={52} fill={`url(#${id}g)`} />
        <Path d="M50 104C76 118 124 118 150 104V94C124 108 76 108 50 94Z" fill={GOLD.fill} />
        <Path d="M50 94C76 108 124 108 150 94M50 104C76 118 124 118 150 104" stroke={GOLD.rim} strokeWidth={1.6} fill="none" />
        {fine && <Path d="M104 14V48M88 28C84 36 78 46 74 56M120 28C126 36 131 44 134 52" stroke={ROBE.line} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.7} />}
      </G>
      <Circle cx={103} cy={4} r={5.6} fill={GOLD.rim} />
      <Circle cx={104} cy={5} r={4.4} fill={GOLD.fill} />
    </Ink>
  );
});

const Robe = memo(function Robe() {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[26, 96, 150, 108]}>
      <Defs><Fade id={id} tone={ROBE} from={90} to={196} /></Defs>
      <Solid light={2.4} fill={`url(#${id})`} rim={ROBE.rim} d="M76 108C74 134 58 160 48 184H152C142 160 126 134 124 108Z" />
      <Solid light={2.4} fill={`url(#${id})`} rim={ROBE.rim} d="M44 186C44 181 48 178 54 178H146C152 178 156 181 156 186L159 191C160 195 157 197 153 197H47C43 197 40 195 41 191Z" />
      <Path d="M100 116V178" stroke={GOLD.rim} strokeWidth={2} opacity={0.5} />
      {fine && <Path d="M84 150C80 162 74 172 70 178M116 150C120 162 126 172 130 178M92 156V178M108 156V178" stroke={ROBE.line} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.6} />}
      <Path d="M52 184H148" stroke={GOLD.rim} strokeWidth={1.6} opacity={0.6} />
    </Ink>
  );
});

/** One page written, one page blank. It is always the same book. */
const Book = memo(function Book({ blank }: { blank: boolean }) {
  const id = useInkId();
  const { fine } = useCanvas();
  return (
    <Ink frame={[36, 104, 130, 72]}>
      <Defs><Fade id={id} tone={ROBE} from={100} to={176} /></Defs>
      <Solid light={2.2} fill={`url(#${id})`} rim={ROBE.rim} d="M80 110C62 116 48 132 44 152C52 162 68 164 78 158C84 146 88 130 86 116Z" />
      <Solid light={2.2} fill={`url(#${id})`} rim={ROBE.rim} d="M120 110C138 116 152 132 156 152C148 162 132 164 122 158C116 146 112 130 114 116Z" />
      <Path d="M100 162C88 154 74 154 64 158V130C76 126 90 128 100 136C110 128 124 126 136 130V158C126 154 112 154 100 162Z" fill="#5A1A22" />
      <Path d="M100 158C89 150 76 150 67 154V127C78 123 91 125 100 133C109 125 122 123 133 127V154C124 150 111 150 100 158Z" fill={PAPER.rim} />
      <Path d="M101 158C110 150 124 150 133 154V128C122 124 110 126 101 134Z" fill={PAPER.fill} />
      <Path d="M100 133V158" stroke={PAPER.ink} strokeWidth={1.2} />
      {!blank && <Path d="M72 131H79V138H72Z" fill="#B3262E" />}
      {!blank && <Path d={fine ? 'M82 132L94 136M82 136L94 140M73 142L94 144M73 146L94 149M73 150L88 151' : 'M82 134L94 138M73 145L94 148'} stroke={PAPER.ink} strokeWidth={fine ? 1.3 : 2.4} strokeLinecap="round" opacity={0.8} />}
      <Circle cx={64} cy={152} r={6} fill={ROBE.rim} />
      <Circle cx={65} cy={153} r={5} fill={ROBE.body[0]} />
      <Circle cx={136} cy={152} r={6} fill={ROBE.rim} />
      <Circle cx={137} cy={153} r={5} fill={ROBE.body[0]} />
    </Ink>
  );
});

const Page = memo(function Page({ blank, dim }: { blank: boolean; dim: boolean }) {
  const { fine } = useCanvas();
  return (
    <Ink frame={[82, 78, 36, 44]}>
      <G transform="translate(100 100)">
        <Path d="M-12 -16L10 -17C13 -6 12 6 14 14L-9 17C-12 6 -11 -5 -12 -16Z" fill={dim ? '#CDC4AB' : PAPER.rim} />
        <Path d="M-10.5 -14.5L10 -15.5C13 -5 12 6 14 14L-8 16C-10.5 6 -9.5 -5 -10.5 -14.5Z" fill={dim ? '#978F79' : PAPER.fill} />
        {!blank && <Path d="M-8 -11H-2V-5H-8Z" fill="#B3262E" />}
        {!blank && <Path d={fine ? 'M1 -10H8M1 -6H8M-8 -1H8M-7 3H9M-7 7H5' : 'M1 -8H8M-8 0H8M-7 6H8'} stroke={PAPER.ink} strokeWidth={fine ? 1.5 : 2.4} strokeLinecap="round" opacity={0.75} />}
      </G>
    </Ink>
  );
});

const PAGES = 6;
/** Where each page comes to rest when there is nobody left to hold it up. */
const REST = [[14, 194, 78], [44, 200, 96], [92, 203, 84], [128, 201, 100], [166, 197, 82], [190, 192, 98]] as const;

/** Drawn twice, once behind him and once in front, and only ever visible on the side it is on. */
function Leaf({ index, front, blank, pulse, wind, strike, down }: { index: number; front: boolean; blank: boolean; pulse: Pulse; wind: SharedValue<number>; strike: SharedValue<number>; down: SharedValue<number> }) {
  const { k } = useCanvas();
  const style = useAnimatedStyle(() => {
    const angle = (index / PAGES + (pulse.t.value + pulse.offset) / 12) * Math.PI * 2;
    const depth = Math.sin(angle);
    const fan = Math.min(1, Math.max(0, wind.value * PAGES - index));
    const place = fan * fan * (3 - 2 * fan);
    const drop = Math.min(1, Math.max(0, down.value));
    const spread = ((index - (PAGES - 1) / 2) / ((PAGES - 1) / 2)) * 1.35;
    const push = 94 + Math.max(0, strike.value) * 46;
    const orbitX = Math.cos(angle) * 88;
    const orbitY = depth * 24 - Math.cos(angle) * 8 + 6 + wave(pulse, 4, index / PAGES) * 4;
    const x = orbitX + (Math.sin(spread) * push - orbitX) * place;
    const y = orbitY + (-Math.cos(spread) * push + 6 - orbitY) * place;
    const turn = (Math.cos(angle * 2) * 18 + 8) * (1 - place) + ((spread * 180) / Math.PI) * place;
    const [restX, restY, restTurn] = REST[index]!;
    const facing = place > 0.5 ? !front : depth >= 0 === front;
    return {
      opacity: facing || (front && drop > 0.02) ? 1 : 0,
      transform: [
        { translateX: (x + (restX - 100 - x) * drop) * k },
        { translateY: (y + (restY - 100 - y) * drop * drop) * k },
        { rotate: `${turn + (restTurn - turn) * drop}deg` },
        { scaleX: (0.55 + Math.abs(Math.cos(angle * 1.5)) * 0.45) * (1 - place) + place },
        { scale: (0.92 + depth * 0.16) * (1 - place) + place * 1.06 },
      ],
    };
  });
  return <Rig style={style}><Page blank={blank} dim={!front} /></Rig>;
}

/** x, floor, height. */
const CANDLES = [[8, 192, 34], [30, 199, 22], [172, 199, 26], [194, 192, 40], [180, 182, 18]] as const;

const Candles = memo(function Candles() {
  return (
    <Ink frame={[-10, 140, 220, 66]}>
      {CANDLES.map(([x, floor, height]) => (
        <G key={x}>
          <Path d={`M${x - 9} ${floor}C${x - 8} ${floor - 5} ${x + 8} ${floor - 5} ${x + 9} ${floor}C${x + 5} ${floor + 4} ${x - 5} ${floor + 4} ${x - 9} ${floor}Z`} fill="#8F835F" />
          <Solid light={1.6} fill="#CFBF97" rim="#FFF9E6" d={`M${x - 5} ${floor - 1}V${floor - height}C${x - 2} ${floor - height - 2} ${x + 2} ${floor - height - 2} ${x + 5} ${floor - height}V${floor - 1}Z`} />
          <Path d={`M${x} ${floor - height}V${floor - height - 4}`} stroke="#2A2418" strokeWidth={1.6} strokeLinecap="round" />
        </G>
      ))}
    </Ink>
  );
});

function Flame({ index, pulse, rage, down }: { index: number; pulse: Pulse; rage: SharedValue<number>; down: SharedValue<number> }) {
  const [x, floor, height] = CANDLES[index]!;
  const y = floor - height - 3;
  const style = useAnimatedStyle(() => {
    const out = Math.min(1, Math.max(0, rage.value * 6 - index));
    // One of them comes back when it is over. He asked how it ends.
    const relit = index === 1 ? Math.min(1, Math.max(0, down.value - 0.9) * 10) : 0;
    const lit = Math.max(1 - out, relit);
    return { opacity: lit, transform: [{ scaleY: lit * (1 + wave(pulse, 3, index / 5) * 0.12) }, { scaleX: 1 - wave(pulse, 2, index / 5) * 0.08 }] };
  });
  return <Rig origin={[x, y]} style={style}><FlameArt x={x} y={y} /></Rig>;
}
const FlameArt = memo(function FlameArt({ x, y }: { x: number; y: number }) {
  const id = useInkId();
  return (
    <Ink frame={[x - 26, y - 32, 52, 52]}>
      <Defs><Glow id={id} at={[x, y - 6]} r={24} color="#FFB84D" strength={0.6} /></Defs>
      <Circle cx={x} cy={y - 6} r={24} fill={`url(#${id})`} />
      <Path d={`M${x} ${y - 17}C${x + 5} ${y - 9} ${x + 5} ${y - 5} ${x + 4} ${y - 2}C${x + 2} ${y + 2} ${x - 2} ${y + 2} ${x - 4} ${y - 2}C${x - 5} ${y - 5} ${x - 5} ${y - 9} ${x} ${y - 17}Z`} fill="#F7B64A" />
      <Path d={`M${x} ${y - 9}C${x + 2.5} ${y - 5} ${x + 2} ${y - 1} ${x} ${y}C${x - 2} ${y - 1} ${x - 2.5} ${y - 5} ${x} ${y - 9}Z`} fill="#FFF6DC" />
    </Ink>
  );
});

/** Second phase: the sky in his mitre no longer fits in his mitre. */
const Spill = memo(function Spill() {
  const id = useInkId();
  return (
    <Ink frame={[-60, -60, 320, 270]}>
      <Defs><Glow id={id} at={[102, 76]} r={130} color="#4F78F2" strength={0.75} /></Defs>
      <Circle cx={102} cy={76} r={130} fill={`url(#${id})`} />
      {[[30, 24, 7], [166, 14, 9], [12, 78, 5], [190, 66, 6], [150, 44, 4], [48, 52, 4], [70, 8, 5], [22, 128, 4], [182, 118, 5], [128, -10, 4]].map(([x, y, r]) => <Path key={x} d={spark(x!, y!, r!)} fill={STAR} />)}
    </Ink>
  );
});

export const Incipit = memo(function Incipit({ mood, blows, talking = false, still = false, arena = false }: BossArtProps) {
  const { k } = useCanvas();
  const { hit, flash, strike, wind, rage, down } = blows;
  const pulse = usePulse(still);
  const talk = useTalk(talking && !still);
  const angry = blows.angry;
  const [open, turn] = SKIES[mood];
  const slitOpen = useSprung(open, undefined, still);
  const slitTurn = useSprung(turn, undefined, still);

  const fall = useAnimatedStyle(() => ({ transform: [{ translateX: -120 * down.value * k }, { rotate: `${down.value * FALL.angle}deg` }] }));
  const root = useAnimatedStyle(() => ({
    transform: [
      { translateX: (hit.value * 9 + Math.max(0, wind.value - 0.7) * 2.6 * wave(pulse, 0.125)) * k },
      { translateY: (strike.value * 12 - wind.value * 6) * k },
      { rotate: `${hit.value * 7 - wind.value * 3 + wave(pulse, 8) * 1.1}deg` },
      { scaleX: 1 + strike.value * 0.12 - hit.value * 0.05 },
      { scaleY: 1 + strike.value * 0.12 + wave(pulse, 6) * 0.01 + rage.value * 0.04 },
    ],
  }));
  const head = useAnimatedStyle(() => ({
    transform: [
      { translateY: (wave(pulse, 6, 0.1) * 1.4 - talk.value * chatter(pulse) * 2 - wind.value * 3) * k },
      { rotate: `${wave(pulse, 6, 0.2) * 1.6 + talk.value * wave(pulse, 1.5) * 2 - hit.value * 9}deg` },
    ],
  }));
  const slit = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${slitTurn.value}deg` },
      { scaleX: 1 + rage.value * 0.05 },
      { scaleY: (slitOpen.value + wind.value * 0.22 + rage.value * 0.16 + talk.value * (chatter(pulse) * 0.34 - 0.12)) * (1 - blink(pulse) * 0.92) },
    ],
  }));
  const book = useAnimatedStyle(() => ({ transform: [{ translateY: (wave(pulse, 6, 0.3) * 1.6 - wind.value * 9 + strike.value * 7) * k }, { rotate: `${wave(pulse, 8, 0.1) * 1.4}deg` }] }));
  const spill = useAnimatedStyle(() => ({ opacity: rage.value * (1 - Math.max(0, down.value)) * (0.75 + wave(pulse, 4) * 0.2), transform: [{ rotate: `${wave(pulse, 24) * 8}deg` }, { scale: 0.96 + wave(pulse, 6) * 0.04 }] }));
  const white = useAnimatedStyle(() => ({ opacity: flash.value }));
  const leaf = { blank: angry, pulse, wind, strike, down };

  return (
    <>
      {arena && <Rig origin={[102, 76]} style={spill}><Spill /></Rig>}
      {arena && <BladeHalo blows={blows} pulse={pulse} />}
      {REST.map((_, i) => <Leaf key={i} index={i} front={false} {...leaf} />)}
      <Candles />
      {CANDLES.map((_, i) => <Flame key={i} index={i} pulse={pulse} rage={rage} down={down} />)}
      <Rig origin={FALL.origin} style={fall}>
        <Rig origin={[100, 196]} style={root}>
          <Robe />
          <Rig origin={[100, 112]} style={head}>
            <Mitre />
            <Rig origin={[102, 76]} style={slit}>
              <Sky />
              <Moons mood={mood} />
            </Rig>
            <Rig style={white}><Ink frame={[40, -10, 120, 136]}><Path d={MITRE} fill="#FFF3DC" /></Ink></Rig>
          </Rig>
          <Rig origin={[100, 144]} style={book}><Book blank={angry} /></Rig>
        </Rig>
      </Rig>
      {REST.map((_, i) => <Leaf key={i} index={i} front {...leaf} />)}
    </>
  );
});
