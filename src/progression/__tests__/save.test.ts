import type { SavedGame } from '../../types/progress';
import { BROKEN_KEY, NEW_GAME, SAVE_KEY, SAVE_VERSION, memoryDisk, openSave, repair, saveStorage, type Disk } from '../save';

const PLAYED: SavedGame = {
  xp: 1234, tempi: 56, hearts: 3, heartsSince: 1_798_000_000_000,
  streak: { nights: 8, best: 12, lastDay: '2026-12-27', oil: 1 },
  lessons: { 1: { stars: 3, clears: 2, atDoor: false, doorStars: 0, falls: 0 }, 2: { stars: 0, clears: 0, atDoor: true, doorStars: 2, falls: 4 } },
  dropped: { lesson: 2, amount: 40 }, totalFalls: 4, sparWins: { crumb: 2 },
  unlocked: ['tournament', 'lacquer', 'candle-end'], boardTheme: 'candle-end', pieceSet: 'lacquer',
  settings: { sound: false, haptics: true, timers: false, calm: true }, arrivals: ['beginner-dungeon'],
};
const write = (state: unknown, version: unknown = SAVE_VERSION) => JSON.stringify({ state, version });
const boxed = (game: SavedGame) => ({ state: game, version: SAVE_VERSION });
/** Lets every pending promise finish. */
const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

test('a new game has everything switched on except calm', () => {
  expect(NEW_GAME).toEqual({
    xp: 0, tempi: 0, hearts: 5, heartsSince: null, streak: { nights: 0, best: 0, lastDay: null, oil: 0 }, lessons: {}, dropped: null, totalFalls: 0,
    sparWins: {}, unlocked: ['tournament', 'lacquer'], boardTheme: 'tournament', pieceSet: 'lacquer', settings: { sound: true, haptics: true, timers: true, calm: false }, arrivals: [],
  });
});

describe('opening a save', () => {
  test('gives back exactly what was saved', () => {
    expect(openSave(write(PLAYED))).toEqual({ game: PLAYED, damaged: false });
    expect(openSave(write(NEW_GAME))).toEqual({ game: NEW_GAME, damaged: false });
  });

  test.each(['', '{"state":{"xp":4', 'null', '[]', '""', '7', '{}', '{"state":null,"version":1}', '{"state":[],"version":1}', write(PLAYED, 'one'), JSON.stringify({ state: PLAYED })])(
    'starts a new game from %j', (raw) => {
      expect(openSave(raw)).toEqual({ game: NEW_GAME, damaged: true });
    },
  );
});

describe('repairing', () => {
  test('one bad field costs that field and nothing else', () => {
    const bad: [keyof SavedGame, unknown][] = [
      ['xp', -4], ['xp', '1234'], ['xp', null], ['tempi', 1.5], ['hearts', 9], ['heartsSince', 'noon'], ['heartsSince', Infinity], ['streak', 7], ['lessons', []],
      ['dropped', { lesson: 2 }], ['dropped', { lesson: 2, amount: 0 }], ['totalFalls', {}], ['sparWins', 'none'], ['unlocked', 'all'], ['boardTheme', 'chessboard'], ['pieceSet', 3], ['settings', null], ['arrivals', {}],
    ];
    for (const [key, value] of bad) {
      const { game, damaged } = repair({ ...PLAYED, [key]: value });
      const { [key]: fixed, ...rest } = game;
      const { [key]: _, ...expected } = PLAYED;
      expect([key, damaged]).toEqual([key, true]);
      expect(fixed).toEqual(NEW_GAME[key]);
      // Hearts and their clock belong together, and so do a theme and owning it.
      const linked = key === 'hearts' ? { heartsSince: null } : key === 'unlocked' ? { boardTheme: 'tournament' } : {};
      expect(rest).toEqual({ ...expected, ...linked });
    }
  });

  test('one bad lesson costs that lesson, one bad number that number', () => {
    const { game, damaged } = repair({ ...PLAYED, lessons: { ...PLAYED.lessons, 3: 'done', x: PLAYED.lessons[1], 4: { ...PLAYED.lessons[1], stars: 5 }, 5: { atDoor: 'yes', falls: 2 } } });
    expect(damaged).toBe(true);
    expect(game.lessons).toEqual({ ...PLAYED.lessons, 4: { ...PLAYED.lessons[1], stars: 0 }, 5: { stars: 0, clears: 0, atDoor: false, doorStars: 0, falls: 2 } });
  });

  test('a missing field is a new field, not damage', () => {
    const { arrivals: _, sparWins: __, ...old } = PLAYED;
    expect(repair(old)).toEqual({ game: { ...PLAYED, arrivals: [], sparWins: {} }, damaged: false });
    expect(repair({})).toEqual({ game: NEW_GAME, damaged: false });
  });

  test('nobody wears what they do not own', () => {
    expect(repair({ ...PLAYED, boardTheme: 'magpie', pieceSet: 'six-spoons' }).game).toMatchObject({ boardTheme: 'tournament', pieceSet: 'lacquer' });
  });

  test('a streak without a day cannot be going on', () => {
    expect(repair({ ...PLAYED, streak: { nights: 8, best: 3, lastDay: 'yesterday', oil: 9 } })).toMatchObject({ damaged: true, game: { streak: { nights: 0, best: 8, lastDay: null, oil: 0 } } });
  });

  test('keeps things a newer version may have sold, and drops what is not a name at all', () => {
    expect(repair({ ...PLAYED, unlocked: ['tournament', 'glass-ceiling', 'glass-ceiling'] })).toMatchObject({ damaged: false, game: { unlocked: ['tournament', 'lacquer', 'glass-ceiling'] } });
    expect(repair({ ...PLAYED, unlocked: ['candle-end', 7] })).toMatchObject({ damaged: true, game: { unlocked: ['tournament', 'lacquer', 'candle-end'] } });
  });
});

describe('older and newer versions', () => {
  const steps = {
    1: ({ points, ...rest }: Record<string, unknown>) => ({ ...rest, gold: points }),
    2: ({ gold, ...rest }: Record<string, unknown>) => ({ ...rest, tempi: gold }),
    3: () => { throw new Error('this one is for the next version'); },
  };

  test('climb one step at a time to today', () => {
    const { tempi: _, ...old } = PLAYED;
    expect(openSave(write({ ...old, points: 77 }, 1), 3, steps)).toEqual({ game: { ...PLAYED, tempi: 77 }, damaged: false });
    expect(openSave(write({ ...old, gold: 78 }, 2), 3, steps)).toEqual({ game: { ...PLAYED, tempi: 78 }, damaged: false });
    expect(openSave(write(PLAYED, 3), 3, steps)).toEqual({ game: PLAYED, damaged: false });
  });

  test('a step that trips is a damaged save, not a crash', () => {
    expect(openSave(write(PLAYED, 1), 2, { 1: () => { throw new Error('oops'); } })).toEqual({ game: NEW_GAME, damaged: true });
  });

  test('a save from the future is used as far as it makes sense, and kept', () => {
    expect(openSave(write({ ...PLAYED, dragons: 3 }, SAVE_VERSION + 1))).toEqual({ game: PLAYED, damaged: true });
  });
});

describe('the disk', () => {
  const diskWith = async (raw: string | null, change: Partial<Disk> = {}): Promise<Disk> => {
    const disk = memoryDisk();
    if (raw !== null) await disk.setItem(SAVE_KEY, raw);
    return { ...disk, ...change };
  };
  const noLateSave = () => { throw new Error('nothing was late'); };

  test('reads, writes and reads back', async () => {
    const disk = await diskWith(null);
    const storage = saveStorage(disk, noLateSave);
    expect(await storage.getItem(SAVE_KEY)).toBeNull();
    storage.setItem(SAVE_KEY, boxed(PLAYED));
    await settle();
    expect(await saveStorage(disk, noLateSave).getItem(SAVE_KEY)).toEqual(boxed(PLAYED));
    expect(await disk.getItem(BROKEN_KEY)).toBeNull();
  });

  test('writes nothing before it has read', async () => {
    const disk = await diskWith(write(PLAYED));
    const storage = saveStorage(disk, noLateSave);
    storage.setItem(SAVE_KEY, boxed(NEW_GAME));
    await settle();
    expect(await disk.getItem(SAVE_KEY)).toBe(write(PLAYED));
    expect(await storage.getItem(SAVE_KEY)).toEqual(boxed(PLAYED));
  });

  test('keeps a copy of a damaged save, and survives a disk that will not take the copy', async () => {
    const disk = await diskWith('{"state":{"xp":4');
    expect(await saveStorage(disk, noLateSave).getItem(SAVE_KEY)).toEqual(boxed(NEW_GAME));
    expect(await disk.getItem(BROKEN_KEY)).toBe('{"state":{"xp":4');
    const full = await diskWith('garbage', { setItem: () => Promise.reject(new Error('full')) });
    expect(await saveStorage(full, noLateSave).getItem(SAVE_KEY)).toEqual(boxed(NEW_GAME));
  });

  test('a save that could not be read is copied before anything replaces it', async () => {
    const disk = await diskWith(write(PLAYED));
    let broken = true;
    const flaky: Disk = { ...disk, getItem: (key) => (broken ? Promise.reject(new Error('busy')) : disk.getItem(key)) };
    const storage = saveStorage(flaky, noLateSave);
    expect(await storage.getItem(SAVE_KEY)).toBeNull();
    storage.setItem(SAVE_KEY, boxed({ ...NEW_GAME, xp: 1 }));
    await settle();
    expect(await disk.getItem(SAVE_KEY)).toBe(write(PLAYED));
    broken = false;
    storage.setItem(SAVE_KEY, boxed({ ...NEW_GAME, xp: 2 }));
    await settle();
    storage.setItem(SAVE_KEY, boxed({ ...NEW_GAME, xp: 3 }));
    await settle();
    expect(await disk.getItem(BROKEN_KEY)).toBe(write(PLAYED));
    expect(await disk.getItem(SAVE_KEY)).toBe(write({ ...NEW_GAME, xp: 3 }));
  });

  test('a failed write is tried again with the next change', async () => {
    const disk = await diskWith(null);
    let full = true;
    const storage = saveStorage({ ...disk, setItem: (key, value) => (full ? Promise.reject(new Error('full')) : disk.setItem(key, value)) }, noLateSave);
    await storage.getItem(SAVE_KEY);
    storage.setItem(SAVE_KEY, boxed(PLAYED));
    await settle();
    full = false;
    storage.setItem(SAVE_KEY, boxed(PLAYED));
    await settle();
    expect(await disk.getItem(SAVE_KEY)).toBe(write(PLAYED));
  });

  test('writes one at a time, skips what is already out of date, and ends on the latest', async () => {
    const landed: number[] = [];
    let release: (() => void)[] = [];
    const disk = await diskWith(null, {
      setItem: (_key, value) => new Promise((resolve) => {
        release.push(() => { landed.push((JSON.parse(value) as { state: SavedGame }).state.xp); resolve(); });
      }),
    });
    const storage = saveStorage(disk, noLateSave);
    await storage.getItem(SAVE_KEY);
    for (const xp of [1, 2, 3, 4]) storage.setItem(SAVE_KEY, boxed({ ...NEW_GAME, xp }));
    while (release.length) {
      expect(release).toHaveLength(1);
      const [next] = release;
      release = [];
      next!();
      await settle();
    }
    expect(landed).toEqual([1, 4]);
  });

  test('does not write what is already there', async () => {
    const disk = await diskWith(null);
    const setItem = jest.fn(disk.setItem);
    const storage = saveStorage({ ...disk, setItem }, noLateSave);
    await storage.getItem(SAVE_KEY);
    storage.setItem(SAVE_KEY, boxed(PLAYED));
    await settle();
    storage.setItem(SAVE_KEY, boxed({ ...PLAYED }));
    await settle();
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  describe('that takes for ever', () => {
    beforeEach(() => void jest.useFakeTimers());
    afterEach(() => void jest.useRealTimers());

    test('does not keep the player waiting, writes nothing meanwhile, and hands the save over when it turns up', async () => {
      const disk = await diskWith(write(PLAYED));
      let answer = () => {};
      const slow: Disk = { ...disk, getItem: (key) => new Promise((resolve) => { answer = () => void disk.getItem(key).then(resolve); }) };
      const arrived = jest.fn();
      const storage = saveStorage(slow, arrived, 1000);
      const reading = storage.getItem(SAVE_KEY);
      await jest.advanceTimersByTimeAsync(1000);
      expect(await reading).toBeNull();
      storage.setItem(SAVE_KEY, boxed(NEW_GAME));
      await settle();
      expect(await disk.getItem(SAVE_KEY)).toBe(write(PLAYED));
      answer();
      await settle();
      expect(arrived).toHaveBeenCalledTimes(1);
      expect(await storage.getItem(SAVE_KEY)).toEqual(boxed(PLAYED));
    });

    test('leaves no timer running after an ordinary read', async () => {
      await saveStorage(await diskWith(null), noLateSave).getItem(SAVE_KEY);
      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
