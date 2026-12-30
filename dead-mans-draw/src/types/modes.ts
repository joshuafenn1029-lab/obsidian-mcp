// CONTRACT
import type { EnvironmentId, TerritoryId, TimeOfDay } from './common';
import type { DuelResult, DuelRules, Traits, Wounds } from './duel';
import type { EnemyProfile } from './enemies';

export const MODE_IDS = ['frontier', 'endless', 'survival', 'distance', 'closerange', 'bossrush', 'accuracy', 'quickdraw', 'practice'] as const;
export type ModeId = (typeof MODE_IDS)[number];
export type DuelModeId = Exclude<ModeId, 'accuracy' | 'quickdraw'>;

export interface ModeDef {
  id: ModeId;
  name: string;
  pitch: string;
  /** What has to be true before it opens, in words. Null: open from the start. */
  lock: string | null;
}

export interface Encounter {
  id: string;
  mode: DuelModeId;
  enemy: EnemyProfile;
  environment: EnvironmentId;
  time: TimeOfDay;
  distance: number;
  territory: TerritoryId;
  rules: DuelRules;
  /** Wounds the player walks in with (survival). */
  playerWounds?: Partial<Wounds>;
  /** What a supply gives the player for this duel, a stove lid under the shirt for instance. */
  playerTraits?: Traits;
  /** Multiplies the coins. */
  stake: number;
  /** 'Round 7', 'Duel 3 of 5', shown on the introduction. */
  label?: string;
}

/** A run of several duels. Frontier duels are runs of one. */
export interface ModeRun {
  mode: DuelModeId;
  seed: number;
  round: number;
  wins: number;
  shots: number;
  hits: number;
  bestStreak: number;
  bulletsLeft?: number;
  wounds?: Wounds;
  boons: string[];
  coins: number;
  territory: TerritoryId;
}

/** Offered between rounds of survival. */
export interface Boon { id: string; name: string; text: string; icon: string }

export type RunStep =
  | { kind: 'next'; encounter: Encounter }
  /** `run` is how things stand while the player chooses. */
  | { kind: 'choose'; boons: Boon[]; run: ModeRun }
  | { kind: 'end'; won: boolean; run: ModeRun; best: boolean };

export interface GalleryScore { points: number; hits: number; shots: number; bestCombo: number; seconds: number; medal: 0 | 1 | 2 | 3 }
export interface QuickdrawScore { times: number[]; fouls: number; best: number | null; average: number | null; medal: 0 | 1 | 2 | 3 }

export type { DuelResult };
