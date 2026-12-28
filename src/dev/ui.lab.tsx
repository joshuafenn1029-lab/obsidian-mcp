/**
 * Development only: http://localhost:8081/?lab=ui, and one part at a time:
 * &part=backdrop&world=…  &part=boss&world=…  &part=moment&kind=…  &part=step&id=t1&mode=boss
 * &part=combo&at=6
 * &part=stones&at=12 (the map without its screen, standing on square 12)
 * /shop?lab=ui&part=app&at=23&tempi=140&hearts=2 (the whole app, with a save made up on the spot; any address works)
 */
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Backdrop, Bar, BigMoment, Button, ComboMeter, ComboStamp, Confetti, Embers, HeartCount, Hearts, IconButton, Panel, StepPlayer, type BigMomentProps, type PlayableStep } from '../components';
import { ChessBoard } from '../components/board';
import { loadLesson } from '../data/lessons';
import { Navigation } from '../navigation';
import { NEW_GAME, comboMultiplier, useProgress } from '../progression';
import { Flight } from '../screens/climb/Flight';
import { layClimb } from '../screens/climb/path';
import { Txt, color, space, type } from '../theme';
import type { WorldId } from '../types/lesson';
import type { LessonRecord, LessonResult, Stars } from '../types/progress';

const query = new URLSearchParams(typeof window !== 'undefined' && window.location ? window.location.search : '');

/** &big: the largest text a phone may ask for, which browsers cannot. The caps are the ones in Txt. */
if (query.has('big')) {
  for (const [variant, style] of Object.entries(type as Record<string, { fontSize: number; lineHeight: number }>)) {
    const scale = variant === 'banner' || variant === 'title' ? 1.15 : 1.35;
    style.fontSize *= scale;
    style.lineHeight *= scale;
  }
}

function Row({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m, alignItems: 'center' }}>{children}</View>;
}

function Kit() {
  const [hearts, setHearts] = useState(4);
  const [health, setHealth] = useState(0.8);
  const [run, setRun] = useState(0);
  return (
    <>
      <Txt variant="title">The kit</Txt>
      <Button label="Break the seal" icon="swords" onPress={() => setRun((n) => n + 1)} />
      <Button label="Lose a heart" kind="danger" onPress={() => setHearts((n) => Math.max(0, n - 1))} />
      <Button label="Gain a heart" kind="good" onPress={() => setHearts((n) => Math.min(5, n + 1))} />
      <Button label="Take damage" kind="plain" onPress={() => setHealth((v) => (v <= 0.2 ? 1 : v - 0.2))} />
      <Button label="Not today" disabled onPress={() => {}} />
      <Row>
        <Button label="Small" small wide={false} onPress={() => {}} />
        <Button label="Hint" kind="plain" small wide={false} icon="lightbulb" onPress={() => {}} />
        <Button label="Leave" kind="bare" onPress={() => {}} />
        <IconButton icon="x" label="Close" onPress={() => {}} />
        <IconButton icon="undo-2" label="Undo" coin onPress={() => {}} />
      </Row>
      <Button label="A very long label that has to wrap onto a second line somehow" onPress={() => {}} />
      <Panel>
        <Txt>A panel is dark card with a hairline edge.</Txt>
      </Panel>
      <Bar value={health} trail tint={color.wax} label="Health" />
      <Bar value={health} label="Progress" height={16} />
      <Row>
        <Hearts count={hearts} size={28} />
        <Hearts count={hearts} size={18} />
        <HeartCount count={hearts} />
      </Row>
      <View style={{ position: 'absolute', left: -16, right: -16, top: -16, height: 844 }} pointerEvents="none">
        <Confetti run={run} />
      </View>
    </>
  );
}

function Scene({ boss }: { boss?: boolean }) {
  const { height } = useWindowDimensions();
  const world = (query.get('world') ?? 'beginner-dungeon') as WorldId;
  return (
    <View style={{ height, margin: -16 }}>
      <Backdrop world={world} shade={boss ? 'fight' : undefined} />
    </View>
  );
}

const MOMENTS: Record<BigMomentProps['kind'], Omit<BigMomentProps, 'kind' | 'onDone'>> = {
  arrival: { title: 'The Undercroft', subtitle: 'Midnight', story: 'Nobody has moved down here in a thousand years. You take one step.' },
  toppled: { title: 'You were toppled', subtitle: 'Warden Onefile keeps 34 tempi' },
  victory: { title: 'The Snob of the Back Row, toppled' },
  phase: { title: 'Zeitnot', subtitle: 'No time left' },
};

function Moment() {
  const { height } = useWindowDimensions();
  const [key, setKey] = useState(0);
  const kind = (query.get('kind') ?? 'arrival') as BigMomentProps['kind'];
  return (
    <View style={{ height, margin: -16 }}>
      <Backdrop world="beginner-dungeon" />
      <BigMoment key={key} kind={kind} {...MOMENTS[kind]} onDone={() => setKey((n) => n + 1)} />
    </View>
  );
}

function Step() {
  const { width, height } = useWindowDimensions();
  const [log, setLog] = useState('Nothing yet');
  const [paused, setPaused] = useState(false);
  const mode = query.get('mode') === 'boss' ? 'boss' : 'lesson';
  const lesson = loadLesson(0);
  const all = [...(lesson?.steps ?? []), ...(lesson?.boss.rounds ?? [])].filter((s): s is PlayableStep => s.type !== 'story');
  const step = all.find((s) => s.id === (query.get('id') ?? 'p1'));
  if (!step) return <Txt>{`Try id=${all.map((s) => s.id).join(', ')}`}</Txt>;
  return (
    <View style={{ height: height - 32 }}>
      <StepPlayer
        step={step}
        mode={mode}
        boardSize={Math.min(width, 540) - 32}
        room={mode === 'lesson' ? height - 80 : undefined}
        chalk={query.has('chalk')}
        paused={paused}
        onMistake={({ text }) => {
          setLog(`Mistake: ${text}`);
          setPaused(true);
        }}
        onSolved={(info) => setLog(`Solved: ${JSON.stringify(info)}`)}
        onSay={(text) => setLog(`Say: ${text}`)}
      />
      <Txt variant="small" onPress={() => setPaused(false)}>
        {paused ? `${log} (tap to go on)` : log}
      </Txt>
    </View>
  );
}

function Stones() {
  const { width, height } = useWindowDimensions();
  const at = Number(query.get('at') ?? 12);
  const look = Number(query.get('look') ?? at);
  const climb = layClimb(width, Math.min(540, width));
  const shift = climb.spots[look - 1]!.y - height * 0.6;
  return (
    <View style={{ height, margin: -16, overflow: 'hidden' }}>
      <Backdrop world={(['beginner-dungeon', 'tactical-arena', 'opening-wizard', 'grandmaster-citadel'] as const)[Math.floor((look - 1) / 25)]!} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: -shift, height: climb.height }}>
        {Array.from({ length: 20 }, (_, i) => 19 - i)
          .filter((i) => Math.abs(i * 5 + 3 - look) < 14)
          .map((i) => (
            <Flight
              key={i}
              climb={climb}
              index={i}
              current={at}
              calm={false}
              stars={Array.from({ length: 5 }, (_, j) => (i * 5 + j + 1 < at ? 1 + ((i + j) % 3) : 0)).join('')}
              onPress={() => {}}
            />
          ))}
      </View>
    </View>
  );
}

/** A four-answer quiz as a fight sees it. Prompt, board and answers must come to 526 points on a 360 point screen. */
function Fit() {
  const long = query.has('long');
  const quiz: PlayableStep = {
    type: 'quiz', id: 'fit', difficulty: 2, prompt: 'The queen has landed, with the bishop behind her. What is this?',
    board: { fen: '5rk1/5ppQ/8/8/8/8/2B2PPP/6K1 b - - 0 1', orientation: 'w' },
    options: ['One answer', 'Two, which is a different answer', long ? 'Three is an answer so long that it needs a second line' : 'Three', 'Four'].map((text, i) => ({ text, correct: i === 0, reply: 'No.' })),
    claim: { kind: 'status', is: 'checkmate' }, hints: ['A', 'B'], success: 'Yes.', oops: ['No.', 'Not that.'],
  };
  return (
    <View testID="measure" style={{ alignSelf: 'stretch' }}>
      <StepPlayer step={quiz} mode={query.get('mode') === 'lesson' ? 'lesson' : 'boss'} boardSize={264} onMistake={() => {}} onSolved={() => {}} />
    </View>
  );
}

function Combo() {
  const { width, height } = useWindowDimensions();
  const [combo, setCombo] = useState(number('at', 6));
  const multiplier = comboMultiplier(combo);
  return (
    <View style={{ height, margin: -16, padding: 16, gap: 16, alignItems: 'center' }}>
      <ComboMeter combo={combo} size={64} />
      <Button label="Another" onPress={() => setCombo((n) => n + 1)} />
      <Button label="Slip" kind="plain" onPress={() => setCombo(0)} />
      <ChessBoard fen="r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" size={Math.min(width - 32, 480)} mode="view" />
      <Embers combo={combo} />
      <ComboStamp key={multiplier} multiplier={multiplier} top={height * 0.45} />
    </View>
  );
}

const number = (name: string, fallback: number) => (query.has(name) ? Number(query.get(name)) : fallback);

/** A save that has reached square `at`, with whatever else the address asks for. */
function pretend() {
  const at = number('at', 1);
  const lessons: Record<number, LessonRecord> = {};
  for (let lesson = 1; lesson < at; lesson++) lessons[lesson] = { stars: (1 + ((lesson * 7) % 3)) as Stars, clears: 1, atDoor: false, doorStars: 0, falls: 0 };
  const falls = number('falls', 0);
  if (query.has('door') || falls) lessons[at] = { stars: 0, clears: 0, atDoor: query.has('door'), doorStars: 2, falls };
  if (query.has('zerodoor')) lessons[0] = { stars: 0, clears: 0, atDoor: true, doorStars: 2, falls: 0 };
  const hearts = number('hearts', 5);
  const result: LessonResult = {
    lesson: number('won', at - 1),
    practice: query.has('practice'),
    tier: query.get('tier') === 'world' ? 'world' : query.get('tier') === 'elite' ? 'elite' : 'mini',
    stars: number('stars', 3) as Stars,
    xp: number('gained', 164),
    tempi: number('loot', 45),
    reclaimed: number('reclaimed', 0),
    bestCombo: 7,
    mistakes: number('mistakes', 0),
    falls,
    levelBefore: number('from', 4),
    levelAfter: number('to', 4),
    litLantern: !query.has('unlit'),
    nights: number('nights', 6),
    unlocked: (query.get('unlocked') ?? '').split(',').filter(Boolean),
  };
  useProgress.setState({
    ...NEW_GAME,
    lessons,
    hearts,
    heartsSince: hearts < 5 ? Date.now() - 8 * 60_000 : null,
    xp: number('xp', at * 130),
    tempi: number('tempi', 120),
    totalFalls: falls + 9,
    streak: { nights: number('nights', 6), best: 11, lastDay: null, oil: number('oil', 1) },
    dropped: query.has('dropped') ? { lesson: at, amount: number('dropped', 0) } : null,
    arrivals: query.has('arrive') ? [] : ['beginner-dungeon', 'tactical-arena', 'opening-wizard', 'grandmaster-citadel'],
    settings: { ...NEW_GAME.settings, calm: query.has('calm') },
    session: null,
    result,
  });
}

function Whole() {
  const { height } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    pretend();
    // So that a browser script can play fate.
    Object.assign(window, { game: useProgress });
    setReady(true);
  }, []);
  return <View style={{ height, margin: -16 }}>{ready ? <Navigation /> : null}</View>;
}

export default function UiLab() {
  const part = query.get('part') ?? 'kit';
  if (part === 'backdrop') return <Scene />;
  if (part === 'boss') return <Scene boss />;
  if (part === 'moment') return <Moment />;
  if (part === 'step') return <Step />;
  if (part === 'stones') return <Stones />;
  if (part === 'app') return <Whole />;
  if (part === 'combo') return <Combo />;
  if (part === 'fit') return <Fit />;
  return <Kit />;
}
