import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import sample from '../../data/fixtures/sample-lesson.json';
import { NEW_GAME, bossRules, useProgress } from '../../progression';
import type { BossBattle, BossTier, Lesson } from '../../types/lesson';
import { AFTERMATH, LANDING, LUNGE, useFight, type FightProps } from '../useFight';

const lesson = sample as unknown as Lesson;
const WINDUP = 40;
const SECOND = 1000;

function battle(tier: BossTier, change: Partial<BossBattle> = {}): BossBattle {
  const { rounds } = bossRules(tier);
  return {
    ...lesson.boss, tier, windup: WINDUP,
    rounds: Array.from({ length: rounds }, (_, i) => ({ ...lesson.boss.rounds[i % 3]!, id: `r${i}`, difficulty: 2 as const })),
    ...change,
  };
}
const store = () => useProgress.getState();
/** Steps done, some tempi in the pocket, standing at the door of a lesson. */
function arrive(number: number, game: Partial<typeof NEW_GAME> = {}) {
  useProgress.setState({ ...NEW_GAME, ...game, session: null, result: null });
  store().begin(number);
  store().reachDoor();
}

let changeApp: (state: AppStateStatus) => void = () => {};

async function fight(props: Partial<FightProps> = {}) {
  const onWon = jest.fn();
  const onLeave = jest.fn();
  const onImpact = jest.fn();
  const base: FightProps = { battle: battle('mini'), timers: true, greeting: false, primer: false, onImpact, onWon, onLeave, ...props };
  const hook = await renderHook(() => useFight(base));
  const run = () => hook.result.current;
  const pass = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
  return {
    run, pass, onWon, onLeave, onImpact, close: () => hook.unmount(),
    act: (change: () => void) => act(async () => change()),
    async miss() {
      await act(async () => run().mistake('That was the wrong rook.'));
      await pass(LUNGE + AFTERMATH + 10);
    },
    async hit(firstTry = true) {
      await act(async () => run().solved({ firstTry, text: 'Well seen.' }));
      await pass(LANDING + AFTERMATH + 10);
    },
    goOn: () => act(async () => run().goOn()),
    nextAct: () => act(async () => run().nextAct()),
  };
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 28, 12) });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    changeApp = listener as (state: AppStateStatus) => void;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  arrive(0, { tempi: 90 });
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('a mistake', () => {
  test('is answered by a blow that takes a moment to land, a taunt, and the reason', async () => {
    const f = await fight();
    await f.act(() => f.run().mistake('That was the wrong rook.'));
    expect(f.run()).toMatchObject({ lunges: 1, thinking: false, note: null, fight: { health: 5 } });
    await f.pass(LUNGE);
    expect(f.run()).toMatchObject({ thinking: false, note: null, fight: { health: 3 } });
    expect(f.onImpact.mock.calls).toEqual([['strike']]);
    await f.pass(AFTERMATH);
    expect(f.run().note).toMatchObject({ good: false, text: 'That was the wrong rook.' });
    expect(lesson.boss.taunts).toContain(f.run().note!.bark);
    await f.goOn();
    expect(f.run()).toMatchObject({ thinking: true, note: null, fight: { at: 0 } });
  });

  test('ends the combo and leaves the hearts alone', async () => {
    const f = await fight();
    await f.hit();
    await f.goOn();
    expect(store().session!.combo).toBe(1);
    await f.miss();
    expect(store()).toMatchObject({ hearts: 5, session: { combo: 0, mistakes: 0 } });
  });

  test('counts once, however fast the fingers are', async () => {
    const f = await fight();
    await f.act(() => {
      f.run().mistake('One.');
      f.run().mistake('Two.');
    });
    await f.act(() => f.run().mistake('Three.'));
    await f.pass(3000);
    expect(f.run().fight).toMatchObject({ health: 3, strikes: 1 });
  });
});

describe('the wind-up', () => {
  test('strikes when it is full, says something short, and starts over', async () => {
    const f = await fight();
    await f.pass(WINDUP * SECOND - 50);
    expect(f.run().lunges).toBe(0);
    await f.pass(100 + LUNGE + AFTERMATH);
    expect(f.run().fight).toMatchObject({ health: 3, windup: 1, blow: { cause: 'windup' } });
    expect(f.run().note).toMatchObject({ good: false, text: undefined });
    expect(f.run().windup.read()).toBe(0);
    await f.goOn();
    await f.pass(WINDUP * SECOND + LUNGE);
    expect(f.run().fight.health).toBe(1);
  });

  test('is not a mistake, so the combo goes on', async () => {
    const f = await fight();
    await f.hit();
    await f.goOn();
    await f.pass(WINDUP * SECOND + LUNGE + AFTERMATH + 50);
    expect(f.run().fight.health).toBe(3);
    expect(store().session!.combo).toBe(1);
  });

  test.each<[string, (f: Awaited<ReturnType<typeof fight>>) => Promise<void>, (f: Awaited<ReturnType<typeof fight>>) => Promise<void>]>([
    ['while there is something to read', async (f) => f.miss(), async (f) => f.goOn()],
    ['while the player is asked about leaving', async (f) => f.act(() => f.run().ask(true)), async (f) => f.act(() => f.run().ask(false))],
    ['while the app is in the background', async (f) => f.act(() => changeApp('background')), async (f) => f.act(() => changeApp('active'))],
    ['while a call comes in', async (f) => f.act(() => changeApp('inactive')), async (f) => f.act(() => changeApp('active'))],
  ])('stands still %s', async (_, begin, end) => {
    const f = await fight();
    await begin(f);
    const { health } = f.run().fight;
    await f.pass(10 * 60 * SECOND);
    expect(f.run().fight.health).toBe(health);
    await end(f);
    await f.pass((WINDUP - 1) * SECOND);
    expect(f.run().fight.health).toBe(health);
    await f.pass(SECOND + LUNGE + 10);
    expect(f.run().fight.health).toBe(health - 2);
  });

  test('waits politely while the coach gets a word in, and the player may go on playing', async () => {
    const f = await fight();
    await f.act(() => f.run().say('Knock, knock.'));
    expect(f.run()).toMatchObject({ aside: 'Knock, knock.', thinking: true });
    await f.pass(1000);
    expect(f.run().windup.read()).toBe(0);
    await f.pass(1000);
    expect(f.run().aside).toBeNull();
    await f.pass(4000);
    expect(f.run().windup.read()).toBeCloseTo(0.1);
  });

  test('cannot strike once the right answer has been given, not even at the last moment', async () => {
    const f = await fight();
    await f.pass(WINDUP * SECOND - 20);
    await f.act(() => f.run().solved({ firstTry: true, text: 'Just in time.' }));
    await f.pass(5 * 60 * SECOND);
    expect(f.run().fight).toMatchObject({ health: 5, stage: 'hit', blow: { critical: false } });
  });

  test('gets shorter for a boss that hastens', async () => {
    const f = await fight({ battle: battle('mini', { trait: 'hastens' }) });
    await f.hit();
    await f.goOn();
    await f.pass(0.9 * WINDUP * SECOND - 50);
    expect(f.run().lunges).toBe(0);
    await f.pass(100);
    expect(f.run().lunges).toBe(1);
  });

  test('does not exist with timers off, and nothing is paid for speed', async () => {
    const f = await fight({ timers: false });
    await f.pass(60 * 60 * SECOND);
    expect(f.run().fight).toMatchObject({ health: 5, strikes: 0 });
    for (let i = 0; i < 3; i++) {
      await f.hit();
      if (i < 2) {
        expect(f.run().note).toMatchObject({ critical: true });
        await f.goOn();
      }
    }
    // Steps 50, rounds 15 + 15 + 23 with 5 for each critical, boss 50.
    expect(store().result!.xp).toBe(50 + 53 + 15 + 50);
  });
});

describe('a hit', () => {
  test('pays, says why, and waits before the next round', async () => {
    const f = await fight();
    const before = store().session!.xp;
    await f.act(() => f.run().solved({ firstTry: true, text: 'Well seen.' }));
    expect(f.run()).toMatchObject({ thinking: false, fight: { bossLeft: 3 } });
    await f.pass(LANDING + AFTERMATH + 10);
    expect(f.run()).toMatchObject({ note: { good: true, text: 'Well seen.', xp: 20, critical: true }, fight: { bossLeft: 2, at: 0 } });
    expect(lesson.boss.ouches).toContain(f.run().note!.bark);
    expect(f.onImpact.mock.calls).toEqual([['critical']]);
    expect(store().session!.xp).toBe(before + 20);
    await f.goOn();
    expect(f.run()).toMatchObject({ thinking: true, fight: { at: 1 }, round: { id: 'r1' } });
  });

  test('that came slowly or after a mistake is an ordinary one', async () => {
    const f = await fight();
    await f.pass(0.6 * WINDUP * SECOND);
    await f.hit();
    expect(f.run().note).toMatchObject({ xp: 15, critical: false });
    await f.goOn();
    await f.miss();
    await f.goOn();
    await f.hit(false);
    expect(f.run().note).toMatchObject({ xp: 15, critical: false });
    expect(f.onImpact.mock.calls).toEqual([['hit'], ['strike'], ['hit']]);
  });
});

describe('falling', () => {
  const fall = async (f: Awaited<ReturnType<typeof fight>>) => {
    for (let i = 0; i < 3; i++) {
      await f.miss();
      if (i < 2) await f.goOn();
    }
  };

  test('costs what is carried, once, and shows it after the big moment', async () => {
    const f = await fight();
    await fall(f);
    expect(f.run()).toMatchObject({ act: 'going-down', note: null, thinking: false, toll: { dropped: 90, lost: 0, falls: 1 } });
    expect(store()).toMatchObject({ tempi: 0, dropped: { lesson: 0, amount: 90 }, totalFalls: 1 });
    await f.pass(1000);
    expect(f.run().act).toBe('toppled');
    await f.nextAct();
    expect(f.run().act).toBe('fallen');
    await f.pass(10 * 60 * SECOND);
    expect(store().totalFalls).toBe(1);
  });

  test('while being asked about leaving answers the question, and is not counted twice', async () => {
    const f = await fight();
    await f.miss();
    await f.goOn();
    await f.miss();
    await f.goOn();
    await f.act(() => f.run().mistake('The last one.'));
    await f.act(() => f.run().ask(true));
    await f.pass(LUNGE + 10);
    expect(f.run()).toMatchObject({ act: 'going-down', asking: false });
    expect(store().totalFalls).toBe(1);
    await f.pass(1000);
    await f.nextAct();
    await f.act(() => f.run().retry());
    expect(f.run()).toMatchObject({ asking: false, thinking: true });
  });

  test('trying again starts a whole new fight at once', async () => {
    const f = await fight();
    await f.hit();
    await f.goOn();
    await fall(f);
    await f.pass(1000);
    await f.nextAct();
    await f.act(() => f.run().retry());
    expect(f.run()).toMatchObject({ act: 'fight', thinking: true, lunges: 0, chalk: false, fight: { attempt: 2, health: 5, bossLeft: 3, at: 0, hits: 0, strikes: 0 } });
    // The XP of the lost fight is gone, the XP of the steps is not.
    expect(store()).toMatchObject({ xp: 50, session: { xp: 50, combo: 0 } });
    await fall(f);
    expect(f.run().toll).toEqual({ dropped: 0, lost: 90, falls: 2 });
  });

  test('three times brings out the chalk', async () => {
    const f = await fight();
    const chalk: boolean[] = [f.run().chalk];
    for (let i = 0; i < 3; i++) {
      await fall(f);
      await f.pass(1000);
      await f.nextAct();
      await f.act(() => f.run().retry());
      chalk.push(f.run().chalk);
    }
    expect(chalk).toEqual([false, false, false, true]);
    expect((await fight()).run().chalk).toBe(true);
  });
});

describe('leaving', () => {
  test('counts as one fall, however often the button is hit', async () => {
    const f = await fight();
    await f.act(() => f.run().ask(true));
    await f.act(() => {
      f.run().flee();
      f.run().flee();
    });
    await f.act(() => f.run().flee());
    expect(f.onLeave).toHaveBeenCalledTimes(1);
    expect(f.run()).toMatchObject({ act: 'left', asking: false, thinking: false });
    expect(store()).toMatchObject({ tempi: 0, totalFalls: 1, dropped: { lesson: 0, amount: 90 } });
  });

  test('while a blow is in the air means it never lands', async () => {
    const f = await fight();
    await f.act(() => f.run().mistake('Too late.'));
    await f.act(() => f.run().flee());
    await f.pass(5000);
    expect(f.run()).toMatchObject({ act: 'left', note: null, fight: { health: 5 } });
    expect(store().totalFalls).toBe(1);
  });

  test('is not on offer any more once the player is falling', async () => {
    const f = await fight();
    for (let i = 0; i < 2; i++) {
      await f.miss();
      await f.goOn();
    }
    await f.act(() => f.run().mistake('The last one.'));
    await f.pass(LUNGE + 10);
    await f.act(() => f.run().ask(true));
    await f.act(() => f.run().flee());
    expect(f.run()).toMatchObject({ act: 'going-down', asking: false });
    expect(f.onLeave).not.toHaveBeenCalled();
    expect(store()).toMatchObject({ totalFalls: 1, dropped: { amount: 90 } });
  });
});

describe('winning', () => {
  test('is paid at once, and then takes its time', async () => {
    const f = await fight();
    await f.hit();
    await f.goOn();
    await f.hit();
    await f.goOn();
    await f.act(() => f.run().solved({ firstTry: true, text: 'Down it goes.' }));
    await f.pass(LANDING);
    expect(f.run()).toMatchObject({ act: 'crumbling', note: null, thinking: false, fight: { stage: 'won' } });
    expect(store()).toMatchObject({ session: null, tempi: 90 + 45, lessons: { 0: { stars: 3, clears: 1 } }, result: { falls: 0, tempi: 45 } });
    // Steps 50, rounds 15 + 15 + 23 with 5 for each critical, boss 50, and all 30 for speed.
    expect(store().result!.xp).toBe(50 + 53 + 15 + 50 + 30);

    await f.pass(2200);
    expect(f.run().act).toBe('last-words');
    await f.nextAct();
    expect(f.run().act).toBe('victory');
    expect(f.onWon).not.toHaveBeenCalled();
    await f.nextAct();
    expect(f.onWon).toHaveBeenCalledTimes(1);
    expect(store().lessons[0]!.clears).toBe(1);
  });

  test('slowly, with a blow in every round, pays nothing for speed', async () => {
    arrive(0);
    const f = await fight();
    for (let i = 0; i < 3; i++) {
      await f.pass(WINDUP * SECOND * 0.99);
      await f.hit();
      if (i < 2) await f.goOn();
    }
    expect(store().result!.xp).toBeLessThanOrEqual(50 + 53 + 50 + 1);
  });
});

describe('the second phase', () => {
  const late: BossBattle['secondPhase'] = { name: 'Zeitnot', title: 'Out of time', lines: [] };

  test('has its moment, says its piece, and may change its name', async () => {
    arrive(25);
    const f = await fight({ battle: battle('world', { name: 'The King', secondPhase: late }) });
    for (let i = 0; i < 4; i++) {
      expect(f.run()).toMatchObject({ act: 'fight', bossName: 'The King' });
      await f.hit();
      await f.goOn();
    }
    expect(f.run()).toMatchObject({ act: 'phase', thinking: false, bossName: 'Zeitnot', fight: { at: 4, secondPhase: true } });
    await f.nextAct();
    expect(f.run().act).toBe('phase-talk');
    await f.pass(10 * 60 * SECOND);
    expect(f.run().fight.health).toBe(5);
    await f.nextAct();
    expect(f.run()).toMatchObject({ act: 'fight', thinking: true, danger: false });
    await f.miss();
    // It hits for 3 now, so 2 left is one blow from the end.
    expect(f.run()).toMatchObject({ danger: true, fight: { health: 2 } });
  });
});

describe('before the first round', () => {
  test('the greeting, then the primer for newcomers, and only then the clock', async () => {
    const f = await fight({ greeting: true, primer: true });
    expect(f.run()).toMatchObject({ act: 'greeting', thinking: false });
    await f.nextAct();
    expect(f.run()).toMatchObject({ act: 'primer', thinking: false });
    await f.pass(10 * 60 * SECOND);
    expect(f.run().windup.read()).toBe(0);
    await f.nextAct();
    expect(f.run()).toMatchObject({ act: 'fight', thinking: true });
  });

  test('old hands go straight in after the greeting', async () => {
    const f = await fight({ greeting: true });
    await f.nextAct();
    expect(f.run().act).toBe('fight');
  });
});

describe('tea', () => {
  test('helps while the wind-up goes on', async () => {
    const f = await fight();
    await f.miss();
    await f.goOn();
    await f.pass(10 * SECOND);
    await f.act(() => f.run().drink());
    expect(f.run().fight).toMatchObject({ health: 5, tea: 0 });
    expect(f.run().windup.read()).toBeCloseTo(0.25);
    expect(f.run().thinking).toBe(true);
  });
});

test('a blow still in the air when the screen closes hurts nobody', async () => {
  const f = await fight();
  await f.miss();
  await f.goOn();
  await f.miss();
  await f.goOn();
  await f.act(() => f.run().mistake('Too late.'));
  await f.close();
  await jest.advanceTimersByTimeAsync(5000);
  expect(store()).toMatchObject({ totalFalls: 0, tempi: 90 });
});
