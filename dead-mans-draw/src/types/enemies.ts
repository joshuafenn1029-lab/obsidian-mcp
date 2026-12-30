// CONTRACT
import type { Appearance } from './appearance';
import type { ArchetypeId, BossId, Rarity, TerritoryId } from './common';
import type { Traits, TrickId } from './duel';

export type EnemyKind = 'drifter' | 'outlaw' | 'legendary' | 'boss';

/** Raw talent, 0-1 each, before the archetype's habits bend it. */
export interface EnemySkill {
  reaction: number;
  draw: number;
  accuracy: number;
  steadiness: number;
  nerve: number;
  cunning: number;
}

/**
 * A person with a past. Once met, the whole record is stored in the save as it stands: later versions of the generator
 * may invent different people from the same seed, but they never change somebody the player already knows.
 */
export interface EnemyProfile {
  /** 'o-<territory>-<n>' for the posters of a territory, 'd-<seed36>' for drifters, 'legend-<key>', 'boss-<bossId>'. */
  id: string;
  gen: number;
  seed: number;
  kind: EnemyKind;
  bossId?: BossId;
  /** Key of the template in src/enemies/legends.ts. */
  legendKey?: string;
  archetype: ArchetypeId;
  first: string;
  last: string;
  /** Without quotes or article marks: 'The Rattler', 'Two-Tooth'. */
  nickname: string;
  appearance: Appearance;
  weaponId: string;
  skinId?: string;
  territory: TerritoryId;
  /** 1-50. */
  level: number;
  rarity: Rarity;
  /** Difficulty as printed on the poster. */
  stars: 1 | 2 | 3 | 4 | 5;
  bounty: number;
  /** 'Cattle rustling, arson, and one count of piano theft' */
  crime: string;
  /** Two or three sentences for the profile. */
  bio: string;
  lines: { intro: string; win: string; lose: string };
  skill: EnemySkill;
  traits: Traits;
  tricks: TrickId[];
}

/** 'Silas "The Rattler" Crowe' */
export const fullName = (e: Pick<EnemyProfile, 'first' | 'last' | 'nickname'>): string =>
  [e.first, e.nickname && `“${e.nickname}”`, e.last].filter(Boolean).join(' ');

export type BountyStatus = 'unknown' | 'active' | 'defeated' | 'legendary' | 'completed';
export type Stamp = 'DEFEATED' | 'DECEASED' | 'COMPLETED';
