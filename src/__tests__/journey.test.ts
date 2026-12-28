/** The rules in docs/game-loop.md, played through the real store from the first square to the last. */
import { CURRICULUM, LAST_LESSON } from '../data/curriculum';
import { BOTS } from '../engine';
import type { Difficulty } from '../types/lesson';
import type { SavedGame, SolveInfo, Stars } from '../types/progress';
import { MINUTE, MONDAY_NOON, openGame, readStorage, setClock, wait, type Progression } from './support/phone';

const SPARRING_PARTNER = BOTS[0]?.id ?? 'nobody to spar with yet';

let game: Progression;
const state = () => game.useProgress.getState();
const record = (lesson: number) => state().lessons[lesson];
const saved = (): SavedGame => Object.fromEntries(Object.keys(game.NEW_GAME).map((key) => [key, state()[key as keyof SavedGame]])) as unknown as SavedGame;

const solve = (difficulty: Difficulty = 1, info: Partial<SolveInfo> = {}) => state().solve({ difficulty, firstTry: true, hintsUsed: 0, ...info });

/** Everything up to the boss: five easy steps, with a number of slips on the way. */
const playSteps = (lesson: number, slips = 0) => {
  state().begin(lesson);
  for (let step = 0; step < 5; step++) {
    if (step < slips) state().mistake();
    solve(1, { firstTry: step >= slips });
  }
  state().reachDoor();
};
const beatBoss = (speed = 0) => {
  for (let round = 0; round < 3; round++) solve(2);
  return state().winBoss(speed);
};
const play = (lesson: number, slips = 0) => {
  playSteps(lesson, slips);
  return beatBoss();
};

const closeAndReopen = async () => {
  await wait(1000);
  game = await openGame(await readStorage());
};

beforeEach(async () => {
  setClock(MONDAY_NOON);
  game = await openGame();
});

describe('a new game', () => {
  test('starts at the bottom with five hearts and nothing else', () => {
    expect(state()).toMatchObject({ ready: true, xp: 0, tempi: 0, hearts: 5, session: null, result: null, dropped: null, streak: { nights: 0 } });
    expect(game.levelFor(0)).toMatchObject({ level: 1, into: 0, needed: 100 });
    expect(game.currentLesson(state().lessons)).toBe(1);
    expect(CURRICULUM.filter((square) => game.isOpen(state().lessons, square.number)).map((square) => square.number)).toEqual([1]);
  });
});

describe('the steps', () => {
  test('pay by difficulty, less for a hint, more for a combo', () => {
    state().begin(1);
    const awards = [solve(1), solve(2), solve(1), solve(3), solve(1), solve(3), solve(2, { hintsUsed: 1 }), solve(1), solve(3, { hintsUsed: 3 }), solve(2)];
    expect(awards.map((a) => [a.combo, a.multiplier, a.xp])).toEqual([
      [1, 1, 10], [2, 1, 15], [3, 1.5, 15], [4, 1.5, 30], [5, 1.5, 15], [6, 2, 40], [7, 2, 20], [8, 2, 20], [9, 2, 30], [10, 3, 45],
    ]);
    expect([0, 2, 3, 5, 6, 9, 10, 25].map(game.comboMultiplier)).toEqual([1, 1, 1.5, 1.5, 2, 2, 3, 3]);
    expect(state().session).toMatchObject({ lesson: 1, practice: false, combo: 10, bestCombo: 10, mistakes: 0, xp: 240 });
  });

  test('a mistake takes one heart and the combo, and the step still pays once it is solved', () => {
    state().begin(1);
    [1, 2, 3].forEach(() => solve());
    expect(state().mistake()).toBe(4);
    expect(state().mistake()).toBe(3);
    expect(state().session).toMatchObject({ combo: 0, bestCombo: 3, mistakes: 2 });
    expect(solve(3, { firstTry: false })).toEqual({ xp: 20, combo: 0, multiplier: 1 });
    expect(solve(1)).toEqual({ xp: 10, combo: 1, multiplier: 1 });
  });

  test('walking out before the door earns nothing', () => {
    state().begin(1);
    [1, 2, 3].forEach(() => solve(3));
    state().leave();
    expect(state()).toMatchObject({ xp: 0, tempi: 0, session: null });
    expect(record(1)?.atDoor ?? false).toBe(false);
    state().begin(1);
    expect(state().session).toMatchObject({ lesson: 1, combo: 0, xp: 0 });
  });

  test.each<[number, Stars, number]>([[0, 3, 65 + 20 + 30], [1, 2, 60 + 20], [2, 2, 55 + 20], [3, 1, 50 + 20]])(
    'after %i mistakes the door remembers %i stars and the XP is banked',
    (slips, stars, xp) => {
      playSteps(1, slips);
      expect(state().xp).toBe(xp);
      expect(record(1)).toMatchObject({ atDoor: true, doorStars: stars, stars: 0, clears: 0 });
      expect(state().tempi).toBe(0);
      expect(game.isOpen(state().lessons, 2)).toBe(false);
    },
  );
});

describe('the boss', () => {
  test('winning pays out, opens the next square and lights the lantern', () => {
    playSteps(1);
    // Three rounds at difficulty 2 on a combo of five that is still running, so 15 at x2 each. Then the boss, and full speed.
    const xp = 115 + 30 + 30 + 30 + 50 + 30;
    const result = beatBoss(1);
    expect(result).toMatchObject({ lesson: 1, practice: false, tier: 'mini', stars: 3, xp, tempi: 30 + 15, reclaimed: 0 });
    expect(result).toMatchObject({ bestCombo: 8, mistakes: 0, falls: 0, litLantern: true, nights: 1, unlocked: [], levelBefore: 1, levelAfter: 2 });
    expect(state().xp).toBe(xp);
    expect(state()).toMatchObject({ tempi: 45, result, session: null, streak: { nights: 1, best: 1, lastDay: '2026-06-01' } });
    expect(record(1)).toEqual({ stars: 3, clears: 1, atDoor: false, doorStars: expect.any(Number), falls: 0 });
    expect(game.isOpen(state().lessons, 2)).toBe(true);
    expect(game.isOpen(state().lessons, 3)).toBe(false);
    expect(game.currentLesson(state().lessons)).toBe(2);
  });

  test('speed is worth up to 30 XP', () => {
    playSteps(1);
    const atDoor = state();
    const xp = [0, 0.5, 1].map((speed) => {
      game.useProgress.setState(atDoor);
      return beatBoss(speed).xp;
    });
    expect(xp).toEqual([xp[0], xp[0]! + 15, xp[0]! + 30]);
  });

  test('can wait for another day: the steps stay done and only the fight is left to pay', async () => {
    playSteps(1, 1);
    state().leave();
    const { xp } = state();
    await wait(24 * 60 * MINUTE);
    state().refresh();
    state().begin(1);
    expect(record(1)).toMatchObject({ atDoor: true, doorStars: 2 });
    const result = beatBoss();
    expect(result).toMatchObject({ practice: false, stars: 2, tempi: 20 + 15, litLantern: true, nights: 2 });
    expect(state().xp).toBe(xp + result.xp);
  });

  test('falling leaves the tempi at the door, a second fall loses them, and winning brings the rest back', () => {
    play(1);
    expect(state().tempi).toBe(45);
    const hearts = state().hearts;

    playSteps(2, 1);
    solve(2);
    state().stumble();
    expect(state().session).toMatchObject({ combo: 0 });
    expect(state().fallToBoss()).toEqual({ dropped: 45, lost: 0, falls: 1 });
    expect(state()).toMatchObject({ tempi: 0, dropped: { lesson: 2, amount: 45 }, totalFalls: 1 });

    state().leave();
    const spar = state().winSpar(SPARRING_PARTNER);
    expect(spar.tempi).toBeGreaterThan(0);
    expect(state().tempi).toBe(spar.tempi);

    state().begin(2);
    expect(state().fallToBoss()).toEqual({ dropped: spar.tempi, lost: 45, falls: 2 });
    expect(state()).toMatchObject({ tempi: 0, dropped: { lesson: 2, amount: spar.tempi }, totalFalls: 2 });
    expect(record(2)).toMatchObject({ atDoor: true, falls: 2, stars: 0 });
    expect(game.isOpen(state().lessons, 3)).toBe(false);

    const result = beatBoss();
    expect(result).toMatchObject({ stars: 2, tempi: 20 + 15, reclaimed: spar.tempi, falls: 2 });
    expect(state()).toMatchObject({ tempi: spar.tempi + 35, dropped: null, totalFalls: 2 });
    expect(record(2)).toMatchObject({ atDoor: false, falls: 0, stars: 2, clears: 1 });
    expect(game.isOpen(state().lessons, 3)).toBe(true);
    // One slip in the steps of lesson 2, and nothing at all in the fights.
    expect(state().hearts).toBeGreaterThanOrEqual(hearts - 1);
  });

  test('tempi at one door stay there while another boss is beaten', () => {
    play(1);
    playSteps(2);
    state().fallToBoss();
    state().leave();
    expect(play(1)).toMatchObject({ practice: true, reclaimed: 0 });
    expect(state().dropped).toEqual({ lesson: 2, amount: 45 });
  });

  test('a mistake in a fight never touches the hearts', () => {
    playSteps(1);
    for (let i = 0; i < 6; i++) state().stumble();
    expect(state().hearts).toBe(5);
  });
});

describe('practice', () => {
  test('costs no hearts, pays 40%, gives a heart back and can only add stars', () => {
    const first = play(1, 3);
    expect(first).toMatchObject({ practice: false, stars: 1, tempi: 10 + 15 });
    game.useProgress.setState({ hearts: 2, heartsSince: Date.now() });
    const before = { ...state() };

    const again = play(1, 3);
    expect(again).toMatchObject({ practice: true, stars: 1, tempi: 0 });
    // Rounding step by step or once at the end may differ by a few points.
    expect(Math.abs(again.xp - first.xp * 0.4)).toBeLessThanOrEqual(5);
    expect(state()).toMatchObject({ hearts: 3, tempi: before.tempi, xp: before.xp + again.xp });

    const better = play(1, 0);
    expect(better).toMatchObject({ practice: true, stars: 3, tempi: 20 });
    expect(record(1)).toMatchObject({ stars: 3, clears: 3 });

    expect(play(1, 3).tempi).toBe(0);
    expect(record(1)).toMatchObject({ stars: 3, clears: 4 });
  });
});

describe('hearts', () => {
  test('come back one at a time, every twenty minutes, also during a long lesson', async () => {
    state().begin(1);
    state().mistake();
    await wait(10 * MINUTE);
    expect(state().mistake()).toBe(3);
    expect(game.heartsAt(state(), Date.now())).toEqual({ hearts: 3, nextIn: 10 * MINUTE });
    await wait(15 * MINUTE);
    expect(game.heartsAt(state(), Date.now())).toEqual({ hearts: 4, nextIn: 15 * MINUTE });
    await wait(15 * MINUTE);
    expect(game.heartsAt(state(), Date.now())).toEqual({ hearts: 5, nextIn: null });
    await wait(60 * MINUTE);
    expect(state().mistake()).toBe(4);
    expect(game.heartsAt(state(), Date.now())).toEqual({ hearts: 4, nextIn: 20 * MINUTE });
  });

  test('can be bought, but not without the tempi and not when full', () => {
    game.useProgress.setState({ hearts: 0, heartsSince: Date.now(), tempi: 59 });
    expect(state().buyHearts()).toBe(false);
    expect(state()).toMatchObject({ hearts: 0, tempi: 59 });
    game.useProgress.setState({ tempi: 130 });
    expect(state().buyHearts()).toBe(true);
    expect(state()).toMatchObject({ hearts: 5, tempi: 70 });
    expect(game.heartsAt(state(), Date.now())).toEqual({ hearts: 5, nextIn: null });
    expect(state().buyHearts()).toBe(false);
    expect(state().tempi).toBe(70);
  });

  test('fill up on a new level', () => {
    expect([0, 99, 100, 299, 300, 600, 1000].map((xp) => game.levelFor(xp).level)).toEqual([1, 1, 2, 2, 3, 4, 5]);
    expect(game.levelFor(150)).toMatchObject({ into: 50, needed: 200 });
    game.useProgress.setState({ xp: 0, hearts: 1, heartsSince: Date.now() });
    playSteps(1);
    expect(game.levelFor(state().xp).level).toBe(2);
    expect(state().hearts).toBe(5);
  });
});

describe('the lantern', () => {
  const day = (date: number, hour = 12, minute = 0) => {
    jest.setSystemTime(new Date(2026, 5, date, hour, minute));
    state().refresh();
  };

  test('is kept by one win a day, by the calendar on the wall', () => {
    day(1, 23, 50);
    expect(play(1)).toMatchObject({ litLantern: true, nights: 1 });
    day(2, 0, 10);
    expect(play(2)).toMatchObject({ litLantern: true, nights: 2 });
    expect(play(3)).toMatchObject({ litLantern: false, nights: 2 });
    day(3, 20);
    state().winSpar(SPARRING_PARTNER);
    expect(state().streak).toMatchObject({ nights: 3, best: 3, lastDay: '2026-06-03' });
    day(5, 9);
    expect(state().streak).toMatchObject({ nights: 0, best: 3 });
    expect(play(4)).toMatchObject({ litLantern: true, nights: 1 });
  });

  test('survives a missed day on spare oil', () => {
    game.useProgress.setState({ tempi: 350 });
    play(1);
    const purse = state().tempi;
    expect([state().buyOil(), state().buyOil(), state().buyOil()]).toEqual([true, true, false]);
    expect(state()).toMatchObject({ tempi: purse - 200, streak: { oil: 2 } });
    day(3);
    expect(state().streak).toMatchObject({ nights: 1, oil: 1 });
    expect(play(2)).toMatchObject({ nights: 2 });
    day(6);
    expect(state().streak).toMatchObject({ nights: 0, best: 2 });
  });

  test.each([
    ['back', [new Date(2026, 9, 31, 22), new Date(2026, 10, 1, 23, 30), new Date(2026, 10, 2, 0, 30)]],
    ['forward', [new Date(2027, 2, 13, 22), new Date(2027, 2, 14, 23, 30), new Date(2027, 2, 15, 0, 30)]],
  ])('is not confused when the clocks go %s', (_, evenings) => {
    const nights = evenings.map((evening, i) => {
      jest.setSystemTime(evening);
      state().refresh();
      return play(i + 1).nights;
    });
    expect(nights).toEqual([1, 2, 3]);
  });
});

describe('closing the app', () => {
  test('everything comes back: the door, the falls, the tempi and the settings', async () => {
    play(1);
    playSteps(2, 1);
    state().fallToBoss();
    state().set('timers', false);
    state().set('calm', true);
    state().markArrival('beginner-dungeon');
    state().leave();
    const before = saved();
    expect(before).toMatchObject({ dropped: { lesson: 2, amount: 45 }, settings: { timers: false, calm: true, sound: true }, arrivals: ['beginner-dungeon'] });

    await closeAndReopen();
    expect(saved()).toEqual(before);
    expect(state()).toMatchObject({ ready: true, session: null });

    state().begin(2);
    expect(beatBoss()).toMatchObject({ stars: 2, reclaimed: 45, falls: 1 });
    await closeAndReopen();
    expect(game.currentLesson(state().lessons)).toBe(3);
    expect(state().dropped).toBeNull();
  });

  test('hearts and the lantern move on while it is closed', async () => {
    play(1);
    game.useProgress.setState({ hearts: 1, heartsSince: Date.now() });
    await wait(1000);
    const stored = await readStorage();
    await wait(45 * MINUTE);
    game = await openGame(stored);
    state().refresh();
    expect(state()).toMatchObject({ hearts: 3, streak: { nights: 1 } });

    jest.setSystemTime(new Date(2026, 5, 4, 9));
    game = await openGame(stored);
    state().refresh();
    expect(state()).toMatchObject({ hearts: 5, streak: { nights: 0, best: 1 } });
  });

  test('a save that cannot be read starts a new game instead of a blank screen', async () => {
    play(1);
    await wait(1000);
    const stored = await readStorage();
    expect(stored).not.toEqual([]);
    for (const broken of ['{"xp": 4', 'null', '[]', '""']) {
      game = await openGame(stored.map(([key]) => [key, broken]));
      expect(state()).toMatchObject({ ready: true, xp: 0, hearts: 5, lessons: {}, settings: { sound: true } });
    }
  });

  test('a wiped game stays wiped', async () => {
    play(1);
    state().set('sound', false);
    state().reset();
    await closeAndReopen();
    expect(saved()).toEqual(game.NEW_GAME);
  });
});

describe('the whole climb', () => {
  test('a hundred lessons, each opening the next, each world paying its trophies', () => {
    const trophies: Record<number, string[]> = {};
    for (const { number, tier } of CURRICULUM) {
      expect(game.currentLesson(state().lessons)).toBe(number);
      expect(game.isOpen(state().lessons, number)).toBe(true);
      const purse = state().tempi;
      const result = play(number);
      expect(result).toMatchObject({ lesson: number, tier, tempi: 30 + { mini: 15, elite: 50, world: 200 }[tier] });
      expect(state().tempi).toBe(purse + result.tempi);
      if (result.unlocked.length) trophies[number] = result.unlocked;
    }
    const kinds = Object.entries(trophies).map(([lesson, ids]) => [
      Number(lesson),
      game.BOARD_THEMES.some((theme) => ids.includes(theme.id)),
      game.PIECE_SETS.some((set) => ids.includes(set.id)),
    ]);
    expect(kinds).toEqual([[25, true, true], [50, true, true], [75, true, true], [100, true, true]]);
    expect(state().unlocked).toEqual(expect.arrayContaining(Object.values(trophies).flat()));
    // The pawn has to stand somewhere, even with nothing left to finish.
    expect(game.currentLesson(state().lessons)).toBe(LAST_LESSON);
  });
});
