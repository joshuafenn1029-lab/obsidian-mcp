/**
 * One visit to a lesson, from the first step to the boss's last. Every function takes the saved game and the visit and
 * returns new ones; the store only passes them along.
 */
import { tierOfLesson } from '../data/curriculum';
import type { LessonRecord, LessonResult, SavedGame, Session, Stars, XpAward } from '../types/progress';
import { FULL_HEARTS, gainHeart, loseHeart } from './hearts';
import { bossXp, clearTempi, starsFor } from './rewards';
import { dayOf, lightLantern } from './streak';
import { newlyEarned } from './unlocks';
import { FLAWLESS_XP, STEPS_DONE_XP, comboMultiplier, levelFor, payable, stepXp, type SolveDetail } from './xp';

export interface Visit extends Session {
  /** The part of `xp` already added to the saved game. The rest is lost by leaving or falling. */
  banked: number;
  /** The steps are done and the boss is next. */
  atDoor: boolean;
  /** Level when the visit began. */
  levelBefore: number;
  /** What the steps already lit and unlocked, kept for the results screen. */
  litLantern: boolean;
  unlocked: string[];
}

const NEW_RECORD: LessonRecord = { stars: 0, clears: 0, atDoor: false, doorStars: 0, falls: 0 };

const recordOf = (game: SavedGame, lesson: number): LessonRecord => game.lessons[lesson] ?? NEW_RECORD;

const withRecord = (game: SavedGame, lesson: number, change: Partial<LessonRecord>): SavedGame => ({
  ...game,
  lessons: { ...game.lessons, [lesson]: { ...recordOf(game, lesson), ...change } },
});

/** Opens a lesson. A visit that is already standing at this door simply goes on, combo and all. */
export function startVisit(game: SavedGame, lesson: number, current: Visit | null): Visit {
  const { stars, atDoor } = recordOf(game, lesson);
  if (atDoor && current?.lesson === lesson && current.atDoor) return current;
  return {
    lesson, practice: stars > 0, combo: 0, bestCombo: 0, mistakes: 0, hintsUsed: 0, xp: 0,
    banked: 0, atDoor, levelBefore: levelFor(game.xp).level, litLantern: false, unlocked: [],
  };
}

export function solveStep(visit: Visit, info: SolveDetail): { visit: Visit; award: XpAward } {
  const combo = info.firstTry ? visit.combo + 1 : 0;
  const xp = stepXp(info, combo, visit.practice);
  return {
    visit: {
      ...visit, combo, xp: visit.xp + xp,
      bestCombo: Math.max(visit.bestCombo, combo), hintsUsed: visit.hintsUsed + info.hintsUsed,
    },
    award: { xp, combo, multiplier: comboMultiplier(combo) },
  };
}

/** A mistake in the steps. */
export function makeMistake(game: SavedGame, visit: Visit, now: number): { game: SavedGame; visit: Visit } {
  return {
    game: visit.practice ? game : { ...game, ...loseHeart(game, now) },
    visit: { ...visit, combo: 0, mistakes: visit.mistakes + 1 },
  };
}

/** XP goes in; a new level fills every heart. */
export function addXp(game: SavedGame, xp: number): SavedGame {
  const next = { ...game, xp: game.xp + xp };
  return levelFor(next.xp).level > levelFor(game.xp).level ? { ...next, ...FULL_HEARTS } : next;
}

/** Lights tonight's lantern and hands over whatever has been earned by now. */
export function finishSomething(game: SavedGame, now: number): { game: SavedGame; lit: boolean; unlocked: string[] } {
  const { streak, lit } = lightLantern(game.streak, dayOf(now));
  const next = { ...game, streak };
  const unlocked = newlyEarned(next);
  return { game: unlocked.length ? { ...next, unlocked: [...next.unlocked, ...unlocked] } : next, lit, unlocked };
}

/** The steps are done. The XP is safe from here on, the night counts, and the door remembers how it went. */
export function arriveAtDoor(before: SavedGame, visit: Visit, now: number): { game: SavedGame; visit: Visit } {
  if (visit.atDoor) return { game: before, visit };
  const xp = visit.xp + payable(STEPS_DONE_XP, visit.practice) + (visit.mistakes === 0 ? payable(FLAWLESS_XP, visit.practice) : 0);
  const recorded = withRecord(addXp(before, xp), visit.lesson, { atDoor: true, doorStars: starsFor(visit.mistakes) });
  const { game, lit, unlocked } = finishSomething(recorded, now);
  return { game, visit: { ...visit, xp, banked: xp, atDoor: true, litLantern: lit, unlocked } };
}

/** The boss is down. */
export function beatBoss(before: SavedGame, visit: Visit, speed: number, now: number): { game: SavedGame; result: LessonResult } {
  const { lesson, practice } = visit;
  const record = recordOf(before, lesson);
  const tier = tierOfLesson(lesson);
  const xp = visit.xp + bossXp(tier, speed, practice);
  const stars = Math.max(record.stars, record.doorStars, 1) as Stars;
  const tempi = clearTempi(tier, record.stars, stars);
  const reclaimed = before.dropped?.lesson === lesson ? before.dropped.amount : 0;

  let game = addXp(before, xp - visit.banked);
  if (practice) game = { ...game, ...gainHeart(game, now) };
  game = withRecord(game, lesson, { stars, clears: record.clears + 1, atDoor: false, doorStars: 0, falls: 0 });
  game = { ...game, tempi: game.tempi + tempi + reclaimed, dropped: reclaimed ? null : game.dropped };
  const { game: after, lit, unlocked } = finishSomething(game, now);

  return {
    game: after,
    result: {
      lesson, practice, tier, stars, xp, tempi, reclaimed,
      bestCombo: visit.bestCombo, mistakes: visit.mistakes, falls: record.falls,
      levelBefore: visit.levelBefore, levelAfter: levelFor(after.xp).level,
      litLantern: visit.litLantern || lit, nights: after.streak.nights,
      unlocked: [...visit.unlocked, ...unlocked],
    },
  };
}

/** The boss won: everything carried stays at its door, and whatever lay in the only pile before that is gone. */
export function fall(before: SavedGame, visit: Visit): { game: SavedGame; visit: Visit; dropped: number; lost: number; falls: number } {
  const { lesson } = visit;
  const pile = before.dropped;
  const dropped = before.tempi;
  // With empty pockets there is nothing to drop, so a pile at another door stays where it is.
  const replaced = pile !== null && (dropped > 0 || pile.lesson === lesson);
  const falls = recordOf(before, lesson).falls + 1;
  const game = withRecord(before, lesson, { falls });
  return {
    game: {
      ...game,
      tempi: 0,
      totalFalls: before.totalFalls + 1,
      dropped: dropped > 0 ? { lesson, amount: dropped } : replaced ? null : pile,
    },
    visit: { ...visit, combo: 0, xp: visit.banked },
    dropped,
    lost: replaced ? pile.amount : 0,
    falls,
  };
}
