/** What a boss fight is made of and what it pays. The numbers come from docs/game-loop.md. */
import type { BossTier } from '../types/lesson';
import type { Stars } from '../types/progress';
import { payable } from './xp';

export interface BossRules {
  rounds: number;
  health: number;
  /** Damage it does in the first and second phase. */
  hits: [number, number];
  tea: number;
  teaHeals: number;
  /** Index of the first round of the second phase, or null. */
  secondPhaseAt: number | null;
}

const RULES: Record<BossTier, BossRules> = {
  mini: { rounds: 3, health: 5, hits: [2, 2], tea: 1, teaHeals: 2, secondPhaseAt: null },
  elite: { rounds: 5, health: 5, hits: [2, 2], tea: 2, teaHeals: 2, secondPhaseAt: 3 },
  world: { rounds: 7, health: 5, hits: [2, 3], tea: 3, teaHeals: 2, secondPhaseAt: 4 },
};

export const bossRules = (tier: BossTier): BossRules => RULES[tier];

const BOSS_XP: Record<BossTier, number> = { mini: 50, elite: 100, world: 250 };
const SPEED_XP = 30;
const LOOT: Record<BossTier, number> = { mini: 15, elite: 50, world: 200 };
const STAR_TEMPI: Record<Stars, number> = { 0: 0, 1: 10, 2: 20, 3: 30 };

/** `speed` runs from 0 (slow) to 1 (fast). */
export function bossXp(tier: BossTier, speed: number, practice: boolean): number {
  const fast = Number.isFinite(speed) ? Math.min(1, Math.max(0, speed)) : 0;
  return payable(BOSS_XP[tier], practice) + payable(fast * SPEED_XP, practice);
}

export function starsFor(mistakes: number): Stars {
  if (mistakes === 0) return 3;
  return mistakes <= 2 ? 2 : 1;
}

/** Stars and loot the first time. After that, only the stars that are new. */
export function clearTempi(tier: BossTier, before: Stars, after: Stars): number {
  const stars = Math.max(0, STAR_TEMPI[after] - STAR_TEMPI[before]);
  return before === 0 ? stars + LOOT[tier] : stars;
}

/** A won spar. Beating someone again is good practice and poor business. */
export function sparReward(level: number, winsBefore: number): { xp: number; tempi: number } {
  return { xp: 10 + 10 * level, tempi: winsBefore === 0 ? 10 * level : 2 * level };
}
