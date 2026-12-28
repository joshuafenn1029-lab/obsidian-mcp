/**
 * Development only: open http://localhost:8081/?lab=cast
 *
 * &part=coach|knight|guests|skins|hats|moods|world|portraits|speech|sound shows one section, larger.
 * &part=states&boss=king, or &boss=k,rust,crown: one boss in every state of a fight.
 * &part=live&boss=murrow: the same boss with buttons, to hit it yourself.
 * &part=list&looks=p,bone,monocle;k,wax,none: any set of bosses.
 */
import { useState, type ComponentType, type PropsWithChildren, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { juice, preloadAudio, type JuiceEvent } from '../audio';
import { CUES } from '../audio/cues';
import { BossFigure, Portrait, Speech, type BossFigureProps } from '../coach';
import { Arbiter } from '../coach/art/arbiter';
import { Hobble } from '../coach/art/hobble';
import { Stage, type FigureProps } from '../coach/art/kit';
import { Nona } from '../coach/art/nona';
import { Pawnsalot } from '../coach/art/pawnsalot';
import { Swindle } from '../coach/art/swindle';
import { Txt, color } from '../theme';
import type { BossHat, BossLook, BossPortraitId, BossSkin, Mood } from '../types/lesson';

const MOODS: Mood[] = ['happy', 'excited', 'thinking', 'smug', 'shocked', 'sad', 'proud', 'determined'];
const PIECES = ['p', 'n', 'b', 'r', 'q', 'k'] as const;
const SKINS: BossSkin[] = ['stone', 'rust', 'wax', 'bone', 'verdigris', 'ink', 'ember', 'moonlit'];
const HATS: BossHat[] = ['none', 'horns', 'crown', 'pointed-hat', 'bandana', 'eyepatch', 'monocle', 'bucket-helm', 'top-hat', 'jester-cap', 'hood', 'laurel', 'moustache', 'candles'];
const GUESTS = { arbiter: Arbiter, hobble: Hobble, swindle: Swindle, nona: Nona };
const WORLD: Record<BossPortraitId, BossLook> = {
  murrow: { piece: 'r', skin: 'stone', hat: 'none', portrait: 'murrow' },
  oktavia: { piece: 'n', skin: 'bone', hat: 'none', portrait: 'oktavia' },
  incipit: { piece: 'b', skin: 'moonlit', hat: 'pointed-hat', portrait: 'incipit' },
  king: { piece: 'k', skin: 'bone', hat: 'crown', portrait: 'king' },
};
const EVENTS = Object.keys(CUES) as JuiceEvent[];

const asked = (name: string) => new URLSearchParams(window.location.search).get(name);
/** "k,rust,crown", or the name of a world boss. */
const lookFrom = (text: string): BossLook => {
  const [piece, skin, hat] = text.split(',');
  return WORLD[text as BossPortraitId] ?? ({ piece, skin, hat } as BossLook);
};

function Grid({ gap = 8, children }: PropsWithChildren<{ gap?: number }>) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
}

function Figure({ of: Art, mood, size }: { of: ComponentType<FigureProps>; mood: Mood; size: number }) {
  return <Stage size={size} style={{ backgroundColor: color.soot }}><Art mood={mood} /></Stage>;
}

function Key({ label, onPress, id = label }: { label: string; onPress: () => void; id?: string }) {
  return <Pressable testID={id} accessibilityRole="button" onPress={onPress} style={{ padding: 12, backgroundColor: color.ash }}><Txt variant="small">{label}</Txt></Pressable>;
}

const Bust = ({ look, mood = 'determined', size }: { look: BossLook; mood?: Mood; size: number }) => (
  <View style={{ backgroundColor: color.soot }}><Portrait who="boss" look={look} mood={mood} size={size} still /></View>
);

const STATES: Partial<BossFigureProps>[] = [{}, { windup: 0.35 }, { windup: 0.8 }, { windup: 0.99 }, { secondPhase: true }, { secondPhase: true, windup: 0.7 }, { toppled: true }];
const States = ({ look, size }: { look: BossLook; size: number }) => <Grid gap={size / 5}>{STATES.map((state, i) => <BossFigure key={i} look={look} size={size} {...state} />)}</Grid>;

function Live({ look, size }: { look: BossLook; size: number }) {
  const [state, set] = useState({ hits: 0, strikes: 0, windup: 0, secondPhase: false, toppled: false });
  return (
    <View style={{ gap: 14, padding: 24 }}>
      <BossFigure size={size} look={look} {...state} />
      <Grid>
        <Key label="hit" onPress={() => { juice('boss-hit'); set((s) => ({ ...s, hits: s.hits + 1 })); }} />
        <Key label="strike" onPress={() => { juice('boss-strike'); set((s) => ({ ...s, strikes: s.strikes + 1, windup: 0 })); }} />
        <Key label="wind" onPress={() => set((s) => ({ ...s, windup: s.windup >= 1 ? 0 : s.windup + 0.25 }))} />
        <Key label="phase" onPress={() => { juice('boss-phase'); set((s) => ({ ...s, secondPhase: !s.secondPhase })); }} />
        <Key label="topple" onPress={() => { juice('checkmate'); set((s) => ({ ...s, toppled: !s.toppled })); }} />
      </Grid>
    </View>
  );
}

const Conversation = () => (
  <View style={{ width: 358, gap: 18 }}>
    <Speech text="Two pieces on one line. The front one hits. The back one makes sure nobody hits back." />
    <Speech who="boss" name="Murrow" mood="sad" look={WORLD.murrow} text="I was going to be developed. On move four. It was written down." />
    <Speech who="arbiter" mood="thinking" typed={false} text="Rooks may form a battery too. On a file, or on a rank. They do not need to like each other." />
    <Speech who="hobble" mood="smug" typed={false} text="I have jumped that fence. And the one behind it. Knees like bellows, dear." />
    <Speech who="swindle" mood="excited" typed={false} text="For you? Forty tempi. For him, sixty. For both of you, a hundred and ten." />
    <Speech who="nona" typed={false} text="There were nine of us. You should count again." />
    <Speech mood="determined" typed={false} text="He counts to one. We count to two. Dust off, we go again." />
  </View>
);

/** Section by name. The ones in `OVERVIEW` are shown together, small, when no part is asked for. */
const PARTS: Record<string, (large: boolean) => ReactNode> = {
  coach: (large) => (
    <>
      <Grid gap={large ? 30 : 8}>{MOODS.map((mood) => <Figure key={mood} of={Pawnsalot} mood={mood} size={large ? 200 : 90} />)}</Grid>
      {large && [72, 56].map((size) => <Grid key={size} gap={20}>{MOODS.map((mood) => <Figure key={mood} of={Pawnsalot} mood={mood} size={size} />)}</Grid>)}
    </>
  ),
  knight: () => <Grid gap={30}>{MOODS.map((mood) => <Stage key={mood} size={200} style={{ backgroundColor: color.soot }}><Pawnsalot mood={mood} knighted /></Stage>)}</Grid>,
  guests: (large) => (
    <>{Object.entries(GUESTS).map(([name, Guest]) => <Grid key={name} gap={large ? 26 : 8}>{MOODS.map((mood) => <Figure key={mood} of={Guest} mood={mood} size={large ? 200 : 90} />)}</Grid>)}</>
  ),
  skins: (large) => <Grid gap={6}>{SKINS.flatMap((skin) => PIECES.map((piece) => <Bust key={skin + piece} look={{ piece, skin, hat: 'none' }} size={large ? 118 : 58} />))}</Grid>,
  hats: (large) => <Grid gap={6}>{HATS.flatMap((hat, i) => PIECES.map((piece, j) => <Bust key={hat + piece} look={{ piece, skin: SKINS[(i + j) % 8]!, hat }} size={large ? 118 : 58} />))}</Grid>,
  world: (large) => <>{Object.values(WORLD).map((look) => <States key={look.portrait} look={look} size={large ? 190 : 92} />)}</>,
  speech: () => <Conversation />,
  moods: () => <Grid>{PIECES.flatMap((piece, i) => MOODS.map((mood) => <Bust key={piece + mood} look={{ piece, skin: SKINS[i]!, hat: 'none' }} mood={mood} size={112} />))}</Grid>,
  portraits: () => <Grid gap={16}>{[110, 72, 56].flatMap((size) => Object.values(WORLD).flatMap((look) => MOODS.map((mood) => <Portrait key={`${size}${look.portrait}${mood}`} who="boss" look={look} mood={mood} size={size} />)))}</Grid>,
  list: () => <Grid gap={6}>{(asked('looks') ?? 'p,bone,monocle').split(';').map((look, i) => <Bust key={i} look={lookFrom(look)} mood={MOODS[i % MOODS.length]} size={128} />)}</Grid>,
  states: () => <States look={lookFrom(asked('boss') ?? 'king')} size={190} />,
  live: () => <Live look={lookFrom(asked('boss') ?? 'king')} size={260} />,
  sound: () => (
    <Grid>
      {EVENTS.map((event) => <Key key={event} id={`juice-${event}`} label={event} onPress={() => juice(event)} />)}
      {[1, 2, 3, 4, 5, 6].map((combo) => <Key key={combo} id={`combo-${combo}`} label={`correct x${combo}`} onPress={() => juice('correct', { combo })} />)}
    </Grid>
  ),
};
const OVERVIEW = ['coach', 'guests', 'hats', 'world', 'speech', 'sound'];

void preloadAudio();

export default function CastLab() {
  const part = asked('part');
  if (part) return <View style={{ gap: 16, paddingTop: 30 }}>{PARTS[part]?.(true) ?? <Txt>{`No part called ${part}`}</Txt>}</View>;
  return <View style={{ gap: 22, paddingTop: 16 }}>{OVERVIEW.map((name) => <View key={name} style={{ gap: 10 }}><Txt variant="name">{name}</Txt>{PARTS[name]!(false)}</View>)}</View>;
}
