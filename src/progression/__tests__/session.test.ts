import type { SavedGame } from '../../types/progress';
import { BOARD_THEMES, PIECE_SETS } from '../cosmetics';
import { NEW_GAME } from '../save';
import { sparReward } from '../rewards';
import { addXp, arriveAtDoor, beatBoss, fall, makeMistake, solveStep, startVisit, type Visit } from '../session';
import { currentLesson, isOpen, newlyEarned } from '../unlocks';
import { levelStart } from '../xp';

const NOON = new Date(2026, 11, 28, 12).getTime();
const TODAY = '2026-12-28';
const DAY = 86_400_000;

type State = { game: SavedGame; visit: Visit };
const open = (lesson: number, game: Partial<SavedGame> = {}): State => {
  const full = { ...NEW_GAME, ...game };
  return { game: full, visit: startVisit(full, lesson, null) };
};
const solve = ({ game, visit }: State, times = 1, firstTry = true): State => {
  let next = visit;
  for (let i = 0; i < times; i++) next = solveStep(next, { difficulty: 1, firstTry, hintsUsed: 0 }).visit;
  return { game, visit: next };
};
const slip = ({ game, visit }: State, times: number): State => {
  let state = { game, visit };
  for (let i = 0; i < times; i++) state = makeMistake(state.game, state.visit, NOON);
  return state;
};
const toDoor = ({ game, visit }: State): State => arriveAtDoor(game, visit, NOON);
/** Steps with some mistakes, then the boss, slowly. */
const clear = (lesson: number, game: Partial<SavedGame> = {}, mistakes = 0, now = NOON) => {
  const { game: before, visit } = toDoor(slip(solve(open(lesson, game), 2), mistakes));
  return beatBoss(before, visit, 0, now);
};
const goods = [...BOARD_THEMES, ...PIECE_SETS];
const dropsOf = (lesson: number) => goods.filter(({ unlock }) => unlock.kind === 'boss' && unlock.lesson === lesson).map(({ id }) => id);

describe('solving', () => {
  test('counts first tries in a row, and a hint does not break the row', () => {
    let { visit } = open(1);
    const awards = [0, 0, 2, 0].map((hintsUsed) => {
      const solved = solveStep(visit, { difficulty: 2, firstTry: true, hintsUsed });
      visit = solved.visit;
      return solved.award;
    });
    expect(awards).toEqual([
      { xp: 15, combo: 1, multiplier: 1 }, { xp: 15, combo: 2, multiplier: 1 },
      { xp: 15, combo: 3, multiplier: 1.5 }, { xp: 23, combo: 4, multiplier: 1.5 },
    ]);
    expect(visit).toMatchObject({ xp: 68, combo: 4, bestCombo: 4, hintsUsed: 2 });
  });

  test('a step that took more than one try pays, but starts no row', () => {
    const { visit } = slip(solve(open(1), 5), 1);
    const { visit: after, award } = solveStep(visit, { difficulty: 3, firstTry: false, hintsUsed: 0 });
    expect(award).toEqual({ xp: 20, combo: 0, multiplier: 1 });
    expect(after).toMatchObject({ combo: 0, bestCombo: 5, mistakes: 1 });
  });
});

describe('mistakes', () => {
  test('cost a heart each', () => {
    expect(slip(open(1), 2).game).toMatchObject({ hearts: 3, heartsSince: NOON });
  });

  test('cost nothing but the combo when practising', () => {
    const { game, visit } = slip(solve(open(1, { hearts: 2, heartsSince: NOON, lessons: { 1: { stars: 1, clears: 1, atDoor: false, doorStars: 0, falls: 0 } } }), 3), 2);
    expect(visit).toMatchObject({ practice: true, combo: 0, mistakes: 2 });
    expect(game).toMatchObject({ hearts: 2, heartsSince: NOON });
  });
});

describe('the door', () => {
  test.each([[0, 3, 20 + 30], [1, 2, 20], [2, 2, 20], [3, 1, 20], [9, 1, 20]])('after %i mistakes: %i stars waiting, bonus %i', (mistakes, stars, bonus) => {
    const before = slip(solve(open(4), 2), mistakes);
    const { game, visit } = toDoor(before);
    expect(game.lessons[4]).toEqual({ stars: 0, clears: 0, atDoor: true, doorStars: stars, falls: 0 });
    expect(game.xp).toBe(20 + bonus);
    expect(visit).toMatchObject({ xp: 20 + bonus, banked: 20 + bonus, atDoor: true });
  });

  test('pays once, however often it is reached', () => {
    const once = toDoor(solve(open(1), 2));
    expect(toDoor(once)).toEqual(once);
  });

  test('counts for the night', () => {
    expect(toDoor(open(1)).game.streak).toEqual({ nights: 1, best: 1, lastDay: TODAY, oil: 0 });
  });

  test('coming back goes straight to it, with nothing left to bank', () => {
    const { game } = toDoor(solve(open(1), 2));
    const visit = startVisit(game, 1, null);
    expect(visit).toEqual({ lesson: 1, atDoor: true, practice: false, xp: 0, banked: 0, combo: 0, bestCombo: 0, mistakes: 0, hintsUsed: 0, levelBefore: 1, litLantern: false, unlocked: [] });
    const { game: after, result } = beatBoss(game, visit, 0, NOON);
    expect(after.xp).toBe(game.xp + 50);
    // The steps lit this evening's lantern on the visit before.
    expect(result).toMatchObject({ xp: 50, litLantern: false, nights: 1 });
  });

  test('a visit still standing there goes on where it was; any other starts afresh', () => {
    const { game, visit } = toDoor(solve(open(1), 4));
    expect(startVisit(game, 1, visit)).toBe(visit);
    expect(startVisit(game, 2, visit)).toMatchObject({ lesson: 2, combo: 0, atDoor: false });
    expect(startVisit(NEW_GAME, 1, solve(open(1), 4).visit)).toMatchObject({ combo: 0, xp: 0 });
  });
});

describe('winning', () => {
  test('a first win pays stars, loot and XP, and opens the next square', () => {
    const { game, visit } = solve(toDoor(solve(open(1), 2)), 3);
    const { game: after, result } = beatBoss(game, visit, 0.5, NOON);
    // Steps 20, bonuses 50, rounds 15 + 15 + 15, boss 50, half speed 15.
    expect(result).toEqual({
      lesson: 1, practice: false, tier: 'mini', stars: 3, xp: 180, tempi: 45, reclaimed: 0, bestCombo: 5, mistakes: 0, falls: 0,
      levelBefore: 1, levelAfter: 2, litLantern: true, nights: 1, unlocked: [],
    });
    expect(after).toMatchObject({ xp: 180, tempi: 45, lessons: { 1: { stars: 3, clears: 1, atDoor: false, doorStars: 0, falls: 0 } } });
    expect([isOpen(NEW_GAME.lessons, 2), isOpen(after.lessons, 2), isOpen(after.lessons, 3), currentLesson(after.lessons)]).toEqual([false, true, false, 2]);
  });

  test.each([[1, 'mini', 50, 15], [5, 'elite', 100, 50], [25, 'world', 250, 200], [0, 'mini', 50, 15]] as const)('boss of lesson %i is %s: %i XP and %i loot', (lesson, tier, xp, loot) => {
    const { game, visit } = toDoor(open(lesson));
    const { result } = beatBoss(game, visit, 0, NOON);
    expect(result).toMatchObject({ tier, xp: 50 + xp, tempi: 30 + loot });
  });

  test('speed adds up to 30 XP, whatever it is told', () => {
    const { game, visit } = toDoor(open(1));
    const xp = [0, 0.25, 1, 7, -1, NaN].map((speed) => beatBoss(game, visit, speed, NOON).result.xp - 100);
    expect(xp).toEqual([0, 8, 30, 30, 0, 0]);
  });

  test('a replay pays only for stars gained, and never takes one away', () => {
    const { game, result } = clear(1, {}, 3);
    expect(result).toMatchObject({ stars: 1, tempi: 10 + 15 });
    const better = clear(1, game, 1);
    expect(better.result).toMatchObject({ practice: true, stars: 2, tempi: 10 });
    const worse = clear(1, better.game, 5);
    expect(worse.result).toMatchObject({ stars: 2, tempi: 0 });
    const best = clear(1, worse.game, 0);
    expect(best.result).toMatchObject({ stars: 3, tempi: 10 });
    expect(best.game).toMatchObject({ tempi: 45, lessons: { 1: { stars: 3, clears: 4 } } });
  });

  test('practice pays 40% XP and one heart', () => {
    const { game } = clear(1);
    const { game: after, result } = clear(1, { ...game, hearts: 1, heartsSince: NOON });
    // Two steps at 4, bonuses 8 + 12, boss 20.
    expect(result).toMatchObject({ practice: true, xp: 48 });
    expect(after).toMatchObject({ xp: game.xp + 48, hearts: 2, heartsSince: NOON });
  });

  test('without any memory of the steps there is still one star to give', () => {
    const { game, visit } = open(3);
    expect(beatBoss(game, visit, 0, NOON).result.stars).toBe(1);
  });

  test('a new level fills the hearts, and only a new level does', () => {
    const low = { ...NEW_GAME, hearts: 1, heartsSince: NOON };
    expect(addXp({ ...low, xp: levelStart(4) - 1 }, 1)).toMatchObject({ hearts: 5, heartsSince: null });
    expect(addXp({ ...low, xp: levelStart(4) }, 100)).toMatchObject({ hearts: 1, heartsSince: NOON });
  });

  test('a level gained at the door is still news at the results', () => {
    const { game, visit } = toDoor(solve(open(1, { xp: 95 }), 1));
    expect(beatBoss(game, visit, 0, NOON).result).toMatchObject({ levelBefore: 1, levelAfter: 2 });
  });

  test('says whether tonight was lit by this visit', () => {
    const { game, result } = clear(1);
    expect(result).toMatchObject({ litLantern: true, nights: 1 });
    expect(clear(2, game).result).toMatchObject({ litLantern: false, nights: 1 });
  });

  test('a boss kept for the next day lights that night as well', () => {
    const { game } = toDoor(open(1));
    expect(beatBoss(game, startVisit(game, 1, null), 0, NOON + DAY).result).toMatchObject({ litLantern: true, nights: 2 });
  });
});

describe('falling', () => {
  test('leaves everything carried at that door and forgets the XP of the fight', () => {
    const atDoor = toDoor(solve(open(2, { tempi: 80 }), 2));
    const { game, visit, ...toll } = fall(atDoor.game, solve(atDoor, 2).visit);
    expect(toll).toEqual({ dropped: 80, lost: 0, falls: 1 });
    expect(game).toMatchObject({ tempi: 0, xp: atDoor.game.xp, hearts: 5, totalFalls: 1, dropped: { lesson: 2, amount: 80 }, lessons: { 2: { atDoor: true, doorStars: 3, falls: 1 } } });
    expect(visit).toMatchObject({ combo: 0, xp: atDoor.visit.xp });
  });

  test('again with empty pockets loses what was lying there', () => {
    const first = fall(NEW_GAME, open(2, {}).visit);
    expect(first).toMatchObject({ dropped: 0, lost: 0, falls: 1, game: { dropped: null } });
    const pile = { ...first.game, dropped: { lesson: 2, amount: 80 } };
    expect(fall(pile, first.visit)).toMatchObject({ dropped: 0, lost: 80, falls: 2, game: { tempi: 0, dropped: null, totalFalls: 2 } });
  });

  test('again with new tempi replaces the pile', () => {
    const game = { ...NEW_GAME, tempi: 12, dropped: { lesson: 2, amount: 80 } };
    expect(fall(game, open(2).visit)).toMatchObject({ dropped: 12, lost: 80, game: { dropped: { lesson: 2, amount: 12 } } });
  });

  test('at another door there is only one pile in the world, but empty pockets do not disturb it', () => {
    const game = { ...NEW_GAME, dropped: { lesson: 9, amount: 80 } };
    expect(fall(game, open(2).visit)).toMatchObject({ dropped: 0, lost: 0, game: { dropped: { lesson: 9, amount: 80 } } });
    expect(fall({ ...game, tempi: 5 }, open(2).visit)).toMatchObject({ dropped: 5, lost: 80, game: { dropped: { lesson: 2, amount: 5 } } });
  });

  test('winning afterwards picks up the pile and forgets the falls', () => {
    const atDoor = toDoor(open(2, { tempi: 80 }));
    const fallen = fall(atDoor.game, atDoor.visit);
    const { game, result } = beatBoss(fallen.game, fallen.visit, 0, NOON);
    expect(result).toMatchObject({ falls: 1, tempi: 45, reclaimed: 80 });
    expect(game).toMatchObject({ tempi: 125, dropped: null, totalFalls: 1, lessons: { 2: { falls: 0 } } });
  });

  test('a pile at another door is not picked up here', () => {
    const { game, result } = clear(1, { dropped: { lesson: 9, amount: 80 } });
    expect(result.reclaimed).toBe(0);
    expect(game.dropped).toEqual({ lesson: 9, amount: 80 });
  });
});

describe('squares', () => {
  const done = { stars: 1 as const, clears: 1, atDoor: false, doorStars: 0 as const, falls: 0 };

  test('open one after the other, and one that is finished never closes again', () => {
    expect([1, 2, 3].map((lesson) => isOpen({}, lesson))).toEqual([true, false, false]);
    expect([1, 2, 3].map((lesson) => isOpen({ 1: done }, lesson))).toEqual([true, true, false]);
    expect(isOpen({ 7: done }, 7)).toBe(true);
    expect(isOpen({ 1: { ...done, stars: 0, atDoor: true, doorStars: 3 } }, 2)).toBe(false);
  });

  test('the pawn stands on the first one not finished', () => {
    expect([currentLesson({}), currentLesson({ 1: done, 2: done }), currentLesson({ 1: done, 3: done })]).toEqual([1, 3, 2]);
  });
});

describe('unlocks', () => {
  test('a world boss drops one theme and one set, once', () => {
    for (const lesson of [25, 50, 75, 100]) {
      const { game, result } = clear(lesson);
      expect(result.unlocked.sort()).toEqual(dropsOf(lesson).sort());
      expect(game.unlocked).toEqual(['tournament', 'lacquer', ...dropsOf(lesson)]);
      expect(clear(lesson, game).result.unlocked).toEqual([]);
    }
  });

  test('other bosses drop none', () => {
    expect([1, 5, 24, 26, 99].flatMap((lesson) => clear(lesson).result.unlocked)).toEqual([]);
  });

  test('enough nights in a row unlock the rest, and losing the streak later takes nothing back', () => {
    const yesterday = '2026-12-27';
    const reward = goods.find(({ unlock }) => unlock.kind === 'streak' && unlock.nights === 7)!;
    expect(clear(1, { streak: { nights: 5, best: 5, lastDay: yesterday, oil: 0 } }).result.unlocked).toEqual([]);
    const { game, result } = clear(1, { streak: { nights: 6, best: 6, lastDay: yesterday, oil: 0 } });
    expect(result.unlocked).toEqual([reward.id]);
    expect(newlyEarned({ ...game, unlocked: NEW_GAME.unlocked, streak: { nights: 1, best: 7, lastDay: yesterday, oil: 0 } })).toEqual([reward.id]);
  });

  test('nothing with a price ever turns up for free', () => {
    const lessons = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [i + 1, { stars: 3 as const, clears: 1, atDoor: false, doorStars: 0 as const, falls: 0 }]));
    const free = newlyEarned({ lessons, streak: { nights: 400, best: 400, lastDay: TODAY, oil: 2 }, unlocked: [] });
    expect(goods.filter(({ id }) => !free.includes(id)).every(({ unlock }) => unlock.kind === 'price')).toBe(true);
    expect(currentLesson(lessons)).toBe(100);
  });
});

test('a spar pays by the strength of the bot, and little the second time', () => {
  expect([1, 3, 5].map((level) => sparReward(level, 0))).toEqual([{ xp: 20, tempi: 10 }, { xp: 40, tempi: 30 }, { xp: 60, tempi: 50 }]);
  expect(sparReward(5, 1)).toEqual({ xp: 60, tempi: 10 });
});
