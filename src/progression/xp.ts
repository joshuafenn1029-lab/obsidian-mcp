/** XP, combo and levels. The numbers come from docs/game-loop.md. */
import type { Difficulty } from '../types/lesson';
import type { SolveInfo } from '../types/progress';

const STEP_XP: Record<Difficulty, number> = { 1: 10, 2: 15, 3: 20 };
const HINT_COST = 5;
const CRITICAL_XP = 5;
const PRACTICE_RATE = 0.4;

export const STEPS_DONE_XP = 20;
export const FLAWLESS_XP = 30;

export interface SolveDetail extends SolveInfo {
  /** Boss rounds: solved first try in the first half of the wind-up. */
  critical?: boolean;
}

/** What `combo` correct first tries in a row are worth. */
export function comboMultiplier(combo: number): number {
  if (combo >= 10) return 3;
  if (combo >= 6) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

/** Practice pays 40% of everything. */
export function payable(xp: number, practice: boolean): number {
  return Math.round(practice ? xp * PRACTICE_RATE : xp);
}

/** XP for one step, once the combo already counts it. */
export function stepXp({ difficulty, hintsUsed, critical }: SolveDetail, combo: number, practice: boolean): number {
  const base = STEP_XP[difficulty] - (hintsUsed > 0 ? HINT_COST : 0);
  return payable(base * comboMultiplier(combo), practice) + (critical ? payable(CRITICAL_XP, practice) : 0);
}

/** First level of each title. */
const TITLES: [level: number, title: string][] = [
  [1, 'Unmoved Pawn'],
  [3, 'Pawn in Motion'],
  [5, 'Cellar Regular'],
  [7, 'Candidate Pawn'],
  [9, 'Breaker of Seals'],
  [12, 'Known to the Bats'],
  [15, 'Terror of the Fourth Rank'],
  [18, 'Passed Pawn'],
  [21, 'Discussed by Bishops'],
  [24, 'Toppler of the Great'],
  [27, 'Pawn of the Seventh Rank'],
  [31, 'A Problem for Kings'],
  [36, 'Anything You Like'],
];

/** Level n starts at 50·n·(n−1) XP. */
export const levelStart = (level: number): number => 50 * level * (level - 1);

export function levelFor(xp: number): { level: number; title: string; into: number; needed: number } {
  const total = Number.isFinite(xp) ? Math.max(0, xp) : 0;
  let level = 1;
  while (levelStart(level + 1) <= total) level++;
  const title = TITLES.filter(([from]) => level >= from).pop()![1];
  return { level, title, into: total - levelStart(level), needed: levelStart(level + 1) - levelStart(level) };
}
