/** What the screen makes of the rules: which props reach the step player, what the door says, and what leaving costs. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import sample from '../../data/fixtures/sample-lesson.json';
import type { StepPlayerProps } from '../../components';
import { NEW_GAME, bossRules, useBoardStyle, useProgress } from '../../progression';
import type { BossBattle, Lesson } from '../../types/lesson';
import { BossFlow, type BossFlowProps } from '../BossFlow';
import { fightReducer, startFight, type Fight } from '../fight';

jest.mock('../../components', () => ({
  ...jest.requireActual<typeof import('../../components')>('../../components'),
  StepPlayer: (props: StepPlayerProps) => mockRound(props),
}));
jest.mock('../../coach', () => ({
  ...jest.requireActual<typeof import('../../coach')>('../../coach'),
  BossFigure: () => null,
}));

const mockSteps = jest.fn();
/** Stands in for a real round: one button to solve it, one to get it wrong, and whether the coordinates can be read. */
function mockRound(props: StepPlayerProps) {
  mockSteps(props);
  const { theme } = useBoardStyle();
  return (
    <>
      <Text>{`round ${props.step.id}`}</Text>
      <Text>{theme.onLight === theme.light || theme.onDark === theme.dark ? 'coordinates out' : 'coordinates on'}</Text>
      <Pressable accessibilityRole="button" onPress={() => props.onSolved({ firstTry: true, hintsUsed: 0, text: 'Well seen.' })}><Text>right</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => props.onMistake({ text: 'Not that rook.' })}><Text>wrong</Text></Pressable>
    </>
  );
}

const lesson = sample as unknown as Lesson;
const store = () => useProgress.getState();
const elite = (change: Partial<BossBattle> = {}): Lesson => {
  const { rounds } = bossRules('elite');
  return { ...lesson, number: 5, boss: { ...lesson.boss, tier: 'elite', rounds: Array.from({ length: rounds }, (_, i) => ({ ...lesson.boss.rounds[i % 3]!, id: `r${i}` })), secondPhase: { title: 'Again', lines: [] }, ...change } };
};
/** The state of a fight after some rounds have been won. */
const after = (won: number, { boss }: Lesson): Fight => {
  let fight = startFight(boss);
  for (let i = 0; i < won; i++) {
    fight = fightReducer(fightReducer(fight, { type: 'solve', firstTry: true, windup: 0 }), { type: 'next' });
    if (fight.stage === 'phase') fight = fightReducer(fight, { type: 'next' });
  }
  return fight;
};

const pass = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const press = async (name: string | RegExp) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  // In two steps, so that whatever appeared after the first has been there for a while.
  await pass(600);
  await pass(600);
};
const latest = () => mockSteps.mock.lastCall![0] as StepPlayerProps;

async function open(props: Partial<BossFlowProps> = {}, game: Partial<typeof NEW_GAME> = {}) {
  useProgress.setState({ ...NEW_GAME, settings: { ...NEW_GAME.settings, calm: true }, ...game, session: null, result: null });
  const onWon = jest.fn();
  const onLeave = jest.fn();
  await render(<GestureHandlerRootView><BossFlow lesson={lesson} onWon={onWon} onLeave={onLeave} {...props} /></GestureHandlerRootView>);
  // The page has no size of its own in a test, so give it a phone's.
  await act(async () => {
    screen.root!.queryAll((node) => typeof node.props.onLayout === 'function').forEach((node) => void node.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 640 } } }));
  });
  await pass(100);
  return { onWon, onLeave };
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 28, 12) });
  mockSteps.mockClear();
});
afterEach(() => void jest.useRealTimers());

describe('the door', () => {
  const record = { stars: 0 as const, clears: 0, atDoor: true, doorStars: 2 as const, falls: 0 };

  test('names the boss and says what a fall would cost', async () => {
    await open({}, { tempi: 135 });
    expect(screen.getByText('Warden Onefile')).toBeTruthy();
    expect(screen.getByText('Enemy of All Queues')).toBeTruthy();
    expect(screen.getByText(/your 135 tempi stay here/)).toBeTruthy();
  });

  test('says what is lying behind it, and only at its own door', async () => {
    await open({}, { tempi: 10, lessons: { 0: { ...record, falls: 1 } }, dropped: { lesson: 0, amount: 45 } });
    expect(screen.getByText(/45 tempi of yours are lying behind it/)).toBeTruthy();
    await screen.unmount();
    await open({}, { tempi: 10, dropped: { lesson: 3, amount: 45 } });
    expect(screen.queryByText(/lying behind it/)).toBeNull();
  });

  test.each([['mends', /mends itself/], ['hastens', /a little sooner/], ['dims', /in the dark/]] as const)('gives fair warning of a boss that %s', async (trait, warning) => {
    await open({ lesson: elite({ trait }) });
    expect(screen.getByText(warning)).toBeTruthy();
  });

  test('does not warn of quicker attacks when there are no timers', async () => {
    await open({ lesson: elite({ trait: 'hastens' }) }, { settings: { ...NEW_GAME.settings, calm: true, timers: false } });
    expect(screen.queryByText(/a little sooner/)).toBeNull();
  });

  test('can be left alone for free', async () => {
    const { onLeave } = await open({}, { tempi: 50 });
    await press('Not yet');
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(store()).toMatchObject({ tempi: 50, totalFalls: 0 });
  });

  test('the boss speaks to a newcomer, and spares those who come back the speech', async () => {
    await open();
    await press(/break the seal/i);
    expect(screen.queryByText(lesson.boss.intro[0]!.text)).toBeTruthy();
    await screen.unmount();
    await open({}, { lessons: { 0: { ...record, falls: 2 } }, totalFalls: 2 });
    await press(/break the seal/i);
    expect(screen.queryByText(lesson.boss.intro[0]!.text)).toBeNull();
    expect(latest().paused).toBe(false);
  });
});

describe("trait 'dims'", () => {
  test('hides the move dots from the start, and the coordinates in the second phase', async () => {
    const dark = elite({ trait: 'dims' });
    await open({ lesson: dark, start: startFight(dark.boss) });
    expect(latest().showLegal).toBe(false);
    expect(screen.getByText('coordinates on')).toBeTruthy();
    await screen.unmount();
    await open({ lesson: dark, start: after(3, dark) });
    expect(latest().showLegal).toBe(false);
    expect(screen.getByText('coordinates out')).toBeTruthy();
  });

  test('nobody else does', async () => {
    const other = elite({ trait: 'mends' });
    await open({ lesson: other, start: after(3, other) });
    expect(latest().showLegal).toBe(true);
    expect(screen.getByText('coordinates on')).toBeTruthy();
  });
});

describe('in the fight', () => {
  const start = startFight(lesson.boss);

  test('the board waits while there is something to read', async () => {
    await open({ start });
    expect(latest()).toMatchObject({ mode: 'boss', paused: false, chalk: false });
    await press('wrong');
    expect(screen.getByText('Not that rook.')).toBeTruthy();
    expect(latest().paused).toBe(true);
    await press('Not that rook.');
    expect(screen.queryByText('Not that rook.')).toBeNull();
    expect(latest().paused).toBe(false);
    expect(screen.getByText('round boss-1')).toBeTruthy();
  });

  test('the board keeps at least 264 points on the smallest phone', async () => {
    await open({ start });
    expect(latest().boardSize).toBeGreaterThanOrEqual(264);
    expect(latest().boardSize).toBeLessThanOrEqual(336);
  });

  test('a round that comes back is a new round to the step player', async () => {
    const mending = { ...lesson, boss: { ...lesson.boss, trait: 'mends' as const } };
    await open({ lesson: mending, start: after(1, mending) });
    await press('wrong');
    expect(screen.getByText(/one round comes back/i)).toBeTruthy();
    await press('Not that rook.');
    for (const id of ['boss-2', 'boss-3', 'boss-1']) {
      expect(screen.getByText(`round ${id}`)).toBeTruthy();
      await press('right');
      if (id !== 'boss-1') await press('Well seen.');
    }
    expect(store().result).toMatchObject({ lesson: 0 });
  });

  test('leaving asks first, says what it costs, and then costs it', async () => {
    const { onLeave } = await open({ start }, { tempi: 45 });
    await press('Leave the fight');
    expect(screen.getByText(/your 45 tempi stay at the door/)).toBeTruthy();
    expect(latest().paused).toBe(true);
    await press('Keep fighting');
    expect(latest().paused).toBe(false);
    expect(store()).toMatchObject({ tempi: 45, totalFalls: 0 });
    await press('Leave the fight');
    await press('Leave');
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(store()).toMatchObject({ tempi: 0, totalFalls: 1, dropped: { lesson: 0, amount: 45 } });
  });
});
