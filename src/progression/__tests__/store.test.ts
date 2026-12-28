/** The store on top of the rules: what it saves, what it brings back, and that a bad disk never stops the game. */
import type { SavedGame } from '../../types/progress';
import { BROKEN_KEY, NEW_GAME, SAVE_KEY, SAVE_VERSION } from '../save';

type Progression = typeof import('..');
type Disk = Pick<typeof import('@react-native-async-storage/async-storage').default, 'getItem' | 'setItem' | 'removeItem'>;

const NOON = new Date(2026, 11, 28, 12).getTime();
const flush = () => jest.advanceTimersByTimeAsync(10);

/** Starts the app: every module fresh, on whatever the disk holds. */
async function start(change: (disk: jest.Mocked<Disk>) => void = () => {}): Promise<{ app: Progression; disk: jest.Mocked<Disk> }> {
  jest.resetModules();
  const disk = (require('@react-native-async-storage/async-storage') as { default: jest.Mocked<Disk> }).default;
  change(disk);
  const app = require('..') as Progression;
  await flush();
  return { app, disk };
}
/** Puts text on the disk of the next app start. */
const holding = (raw: string) => (disk: jest.Mocked<Disk>) => void disk.setItem(SAVE_KEY, raw);
const saveOf = (game: Partial<SavedGame>) => JSON.stringify({ state: { ...NEW_GAME, ...game }, version: SAVE_VERSION });
/** Closes the app and opens it on what it left behind. */
const restart = async (disk: jest.Mocked<Disk>) => {
  await flush();
  const raw = await disk.getItem(SAVE_KEY);
  return start(raw === null ? undefined : holding(raw));
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOON });
  jest.doMock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
  }));
});
afterEach(() => void jest.useRealTimers());

describe('starting up', () => {
  test('is not ready until the save has been read, and then has all of it at once', async () => {
    jest.resetModules();
    const disk = (require('@react-native-async-storage/async-storage') as { default: Disk }).default;
    await disk.setItem(SAVE_KEY, saveOf({ xp: 420, tempi: 7 }));
    const { useProgress } = require('..') as Progression;
    const seen: [boolean, number][] = [[useProgress.getState().ready, useProgress.getState().xp]];
    useProgress.subscribe((s) => seen.push([s.ready, s.xp]));
    await flush();
    expect(seen).toEqual([[false, 0], [true, 420]]);
  });

  test('a new player gets a new game', async () => {
    const { app } = await start();
    expect(app.useProgress.getState()).toMatchObject({ ...NEW_GAME, ready: true, session: null, result: null });
  });

  test.each(['not json', 'null', '{"state":7,"version":1}'])('%s on disk starts a new game and is kept aside', async (raw) => {
    const { app, disk } = await start(holding(raw));
    expect(app.useProgress.getState()).toMatchObject({ ready: true, xp: 0, hearts: 5 });
    expect(await disk.getItem(BROKEN_KEY)).toBe(raw);
    app.useProgress.getState().set('sound', false);
    const again = await restart(disk);
    expect(again.app.useProgress.getState()).toMatchObject({ ready: true, settings: { sound: false } });
  });

  test('a disk that refuses, or throws on the spot, still starts the game', async () => {
    for (const fail of [() => Promise.reject(new Error('no')), () => { throw new Error('no'); }]) {
      const { app } = await start((disk) => void disk.getItem.mockImplementation(fail));
      expect(app.useProgress.getState()).toMatchObject({ ready: true, xp: 0 });
      app.useProgress.getState().begin(1);
      app.useProgress.getState().reachDoor();
      await flush();
      expect(app.useProgress.getState().xp).toBe(50);
    }
  });

  test('a phone without storage plays from memory', async () => {
    jest.resetModules();
    jest.doMock('@react-native-async-storage/async-storage', () => { throw new Error('NativeModule: AsyncStorage is null.'); });
    const app = require('..') as Progression;
    await flush();
    expect(app.useProgress.getState().ready).toBe(true);
    app.useProgress.getState().set('calm', true);
    expect(app.useProgress.getState().settings.calm).toBe(true);
  });

  test('a disk that never answers is not waited for, and a save that turns up late still wins', async () => {
    let answer = (_raw: string) => {};
    const { app, disk } = await start((d) => void d.getItem.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve; })));
    const { useProgress } = app;
    expect(useProgress.getState().ready).toBe(false);
    await jest.advanceTimersByTimeAsync(10_000);
    expect(useProgress.getState()).toMatchObject({ ready: true, xp: 0 });
    useProgress.getState().refresh();
    await flush();
    expect(disk.setItem).not.toHaveBeenCalled();
    answer(saveOf({ xp: 9000 }));
    await flush();
    expect(useProgress.getState()).toMatchObject({ ready: true, xp: 9000 });
    useProgress.getState().set('sound', false);
    await flush();
    expect(JSON.parse(disk.setItem.mock.lastCall![1])).toMatchObject({ state: { xp: 9000, settings: { sound: false } } });
  });
});

describe('saving', () => {
  test('writes the saved game and nothing else', async () => {
    const { app, disk } = await start();
    const { begin, solve, reachDoor, winBoss } = app.useProgress.getState();
    begin(1);
    solve({ difficulty: 3, firstTry: true, hintsUsed: 0 });
    reachDoor();
    winBoss(1);
    expect(app.useProgress.getState().result).not.toBeNull();
    await flush();
    const stored = JSON.parse((await disk.getItem(SAVE_KEY))!) as { state: SavedGame; version: number };
    expect(stored.version).toBe(SAVE_VERSION);
    expect(Object.keys(stored.state).sort()).toEqual(Object.keys(NEW_GAME).sort());
  });

  test('a fight interrupted by closing the app is not a fall, and the door is still there', async () => {
    const first = await start();
    const play = first.app.useProgress.getState();
    play.begin(1);
    play.solve({ difficulty: 1, firstTry: true, hintsUsed: 0 });
    play.reachDoor();
    play.solve({ difficulty: 3, firstTry: true, hintsUsed: 0 });
    const { app } = await restart(first.disk);
    expect(app.useProgress.getState()).toMatchObject({ session: null, xp: 60, totalFalls: 0, lessons: { 1: { atDoor: true, doorStars: 3 } } });
  });

  test('a reset wipes the disk too, the damaged copy included', async () => {
    const { app, disk } = await start(holding('scrambled'));
    app.useProgress.getState().set('haptics', false);
    app.useProgress.getState().reset();
    expect(app.useProgress.getState()).toMatchObject({ ...NEW_GAME, ready: true });
    await flush();
    expect(await disk.getItem(BROKEN_KEY)).toBeNull();
    expect((await restart(disk)).app.useProgress.getState()).toMatchObject(NEW_GAME);
  });
});

describe('actions', () => {
  test('refresh brings hearts, lantern and missed trophies up to date', async () => {
    const { app } = await start(holding(saveOf({
      hearts: 1, heartsSince: NOON - 45 * 60_000, streak: { nights: 6, best: 9, lastDay: '2026-12-26', oil: 1 },
      lessons: { 25: { stars: 2, clears: 1, atDoor: false, doorStars: 0, falls: 0 } },
    })));
    app.useProgress.getState().refresh();
    const { hearts, heartsSince, streak, unlocked } = app.useProgress.getState();
    expect([hearts, heartsSince]).toEqual([3, NOON - 5 * 60_000]);
    expect(streak).toEqual({ nights: 6, best: 9, lastDay: '2026-12-27', oil: 0 });
    // The boss of lesson 25 dropped two, and nine nights once earned a third.
    expect(unlocked).toHaveLength(NEW_GAME.unlocked.length + 3);
  });

  test('buying takes the price once, and only for things with a price', async () => {
    const { app } = await start(holding(saveOf({ tempi: 130 })));
    const { buy, equip } = app.useProgress.getState();
    const theme = app.BOARD_THEMES.find(({ unlock }) => unlock.kind === 'price' && unlock.tempi <= 130)!;
    const drop = app.BOARD_THEMES.find(({ unlock }) => unlock.kind === 'boss')!;
    expect([buy(drop.id), buy('a bridge'), buy('tournament')]).toEqual([false, false, false]);
    equip(theme.id);
    expect(app.useProgress.getState()).toMatchObject({ tempi: 130, boardTheme: 'tournament' });
    expect([buy(theme.id), buy(theme.id)]).toEqual([true, false]);
    equip(theme.id);
    expect(app.useProgress.getState()).toMatchObject({ tempi: 10, boardTheme: theme.id, pieceSet: 'lacquer' });
  });

  test('the last tempi count, and one short is short', async () => {
    const theme = (app: Progression) => app.BOARD_THEMES.find(({ unlock }) => unlock.kind === 'price')!;
    const price = (app: Progression) => { const { unlock } = theme(app); return unlock.kind === 'price' ? unlock.tempi : NaN; };
    const { app } = await start(holding(saveOf({ hearts: 0, heartsSince: NOON })));
    const { useProgress } = app;
    const purse = (tempi: number) => useProgress.setState({ tempi });
    const deals: [string, number, () => boolean][] = [
      ['hearts', 60, () => useProgress.getState().buyHearts()],
      ['oil', 100, () => useProgress.getState().buyOil()],
      ['a theme', price(app), () => useProgress.getState().buy(theme(app).id)],
    ];
    for (const [what, cost, deal] of deals) {
      purse(cost - 1);
      expect([what, deal(), useProgress.getState().tempi]).toEqual([what, false, cost - 1]);
      purse(cost);
      expect([what, deal(), useProgress.getState().tempi]).toEqual([what, true, 0]);
    }
    expect(useProgress.getState()).toMatchObject({ hearts: 5, heartsSince: null, streak: { oil: 1 } });
  });

  test('two spare oils are all a lantern holds', async () => {
    const { app } = await start(holding(saveOf({ tempi: 500 })));
    const { buyOil } = app.useProgress.getState();
    expect([buyOil(), buyOil(), buyOil()]).toEqual([true, true, false]);
    expect(app.useProgress.getState()).toMatchObject({ tempi: 300, streak: { oil: 2, nights: 0 } });
  });

  test('a piece set goes on the pieces and leaves the board alone', async () => {
    const { app } = await start(holding(saveOf({ unlocked: ['tournament', 'lacquer', 'candle-end', 'quarried'], boardTheme: 'candle-end' })));
    app.useProgress.getState().equip('quarried');
    expect(app.useProgress.getState()).toMatchObject({ boardTheme: 'candle-end', pieceSet: 'quarried' });
  });

  test('a stumble in a fight costs the combo and nothing else', async () => {
    const { app } = await start();
    const { begin, solve, stumble } = app.useProgress.getState();
    begin(1);
    solve({ difficulty: 1, firstTry: true, hintsUsed: 0 });
    stumble();
    expect(app.useProgress.getState()).toMatchObject({ hearts: 5, heartsSince: null, session: { combo: 0, bestCombo: 1, mistakes: 0, xp: 10 } });
  });

  test('hearts that grew back by themselves are not sold again', async () => {
    const { app } = await start(holding(saveOf({ tempi: 60, hearts: 4, heartsSince: NOON - 21 * 60_000 })));
    expect(app.useProgress.getState().buyHearts()).toBe(false);
    expect(app.useProgress.getState().tempi).toBe(60);
  });

  test('a spar pays by the strength of the bot, lights the lantern and can bring a level', async () => {
    jest.doMock('../../engine', () => ({ BOTS: [{ id: 'weak', level: 1 }, { id: 'strong', level: 4 }] }));
    const { app } = await start(holding(saveOf({ xp: 35, hearts: 1, heartsSince: NOON })));
    jest.dontMock('../../engine');
    const { winSpar } = app.useProgress.getState();
    expect(winSpar('strong')).toEqual({ xp: 50, tempi: 40 });
    expect(app.useProgress.getState()).toMatchObject({ xp: 85, tempi: 40, hearts: 1, sparWins: { strong: 1 }, streak: { nights: 1, lastDay: '2026-12-28' } });
    expect([winSpar('strong'), winSpar('weak'), winSpar('a stranger')]).toEqual([{ xp: 50, tempi: 8 }, { xp: 20, tempi: 10 }, { xp: 20, tempi: 10 }]);
    expect(app.useProgress.getState()).toMatchObject({ hearts: 5, heartsSince: null, sparWins: { strong: 2, weak: 1 }, streak: { nights: 1 } });
  });

  test('without a visit nothing is paid, lost or broken', async () => {
    const { app } = await start();
    const { solve, mistake, stumble, reachDoor, fallToBoss, winBoss, leave } = app.useProgress.getState();
    expect(solve({ difficulty: 3, firstTry: true, hintsUsed: 0 })).toEqual({ xp: 0, combo: 0, multiplier: 1 });
    expect(mistake()).toBe(5);
    stumble();
    reachDoor();
    leave();
    expect(fallToBoss()).toEqual({ dropped: 0, lost: 0, falls: 0 });
    expect(winBoss(1)).toEqual({
      lesson: 0, practice: true, tier: 'mini', stars: 0, xp: 0, tempi: 0, reclaimed: 0, bestCombo: 0, mistakes: 0, falls: 0,
      levelBefore: 1, levelAfter: 1, litLantern: false, nights: 0, unlocked: [],
    });
    expect(app.useProgress.getState()).toMatchObject(NEW_GAME);
  });

  test('a boss can only be beaten once per visit', async () => {
    const { app } = await start();
    app.useProgress.getState().begin(1);
    app.useProgress.getState().reachDoor();
    const result = app.useProgress.getState().winBoss(0);
    const after = app.useProgress.getState();
    expect(after.winBoss(1)).toBe(result);
    expect(app.useProgress.getState()).toMatchObject({ xp: after.xp, tempi: after.tempi, lessons: { 1: { clears: 1 } } });
  });
});
