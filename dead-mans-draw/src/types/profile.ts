// CONTRACT: the saved game. Raise SAVE_VERSION in src/systems/save.ts when this changes in a way `repair` cannot fill in.
import type { Appearance } from './appearance';
import type { BossId, TerritoryId } from './common';
import type { Zone } from './duel';
import type { EnemyProfile, Stamp } from './enemies';

export interface Settings {
  master: number;
  music: number;
  effects: number;
  ambience: number;
  mute: boolean;
  /** Keep playing sound when the phone's ring switch is on silent. */
  ignoreSilent: boolean;
  haptics: boolean;
  handed: 'right' | 'left';
  trigger: 'release' | 'button';
  /** 0.5-2, 1 is normal. */
  sensitivity: number;
  /** 0 off, 0.5 light, 1 strong. */
  assist: number;
  blood: 'full' | 'less' | 'off';
  finishers: 'full' | 'short' | 'off';
  shake: boolean;
  /** Off: no full-screen flashes. */
  flashes: boolean;
  /** Name the body part under the sights. */
  zoneLabel: boolean;
  quality: 'auto' | 'high' | 'low';
}

/** Everything remembered about one outlaw. `profile` is frozen at first sight. */
export interface OutlawRecord {
  profile: EnemyProfile;
  firstSeen: number;
  lastSeen: number;
  wins: number;
  losses: number;
  draws: number;
  /** Of the wins: how many ended with him in the ground, and how many with his hands up. */
  killed: number;
  spared: number;
  shots: number;
  hits: number;
  zones: Partial<Record<Zone, number>>;
  /** Fastest signal-to-shot of a duel won against him, seconds. */
  bestShot: number | null;
  /** Weapon id -> wins with it. */
  weapons: Record<string, number>;
  /** Coins his poster has paid out so far. */
  paid: number;
  stamp: Stamp | null;
  /** The stamp animation has been shown. */
  stampSeen: boolean;
  /** Poster not opened since it changed. */
  fresh: boolean;
}

export interface TerritoryProgress { open: boolean; wins: number; bossBeaten: boolean; bossMet: boolean; losses: number }

export interface ContractProgress { id: string; seed: number; progress: number; done: boolean; claimed: boolean }

export interface Stats {
  duels: number; wins: number; losses: number; draws: number;
  streak: number; bestStreak: number;
  shots: number; hits: number; headshots: number;
  zones: Partial<Record<Zone, number>>;
  fouls: number; untouched: number; hatsShot: number; disarms: number;
  killed: number; spared: number; deadMansDraws: number;
  bossesBeaten: number; legendsBeaten: number;
  coinsEarned: number; coinsSpent: number;
  bounties: number; bountyValue: number;
  /** Seconds. */
  fastestReaction: number | null; fastestShot: number | null;
  /** Paces of the longest duel won. */
  longestWin: number;
  playSeconds: number;
  contractsDone: number;
}

export interface Bests {
  endless: { wins: number; accuracy: number } | null;
  survival: { round: number } | null;
  distance: { paces: number } | null;
  closerange: { wins: number; seconds: number } | null;
  bossrush: { bosses: number } | null;
  accuracy: { points: number; medal: number } | null;
  quickdraw: { best: number; average: number; medal: number } | null;
}

export interface Profile {
  createdAt: number;
  /** Decides which outlaws live in this player's frontier. */
  worldSeed: number;
  name: string;
  appearance: Appearance;
  outfits: (Partial<Appearance['items']> | null)[];
  /** Cosmetic ids. */
  owned: string[];
  weapons: { owned: string[]; equipped: string; skins: Record<string, string> };
  skins: string[];
  /** Item, weapon and skin ids not looked at yet. */
  fresh: string[];
  coins: number;
  upgrades: Record<string, number>;
  territories: Record<TerritoryId, TerritoryProgress>;
  bosses: Partial<Record<BossId, { met: number; beaten: number; firstWin: number | null }>>;
  registry: Record<string, OutlawRecord>;
  contracts: { active: ContractProgress[]; nextSeed: number };
  milestones: string[];
  /** Achievement id -> when. */
  achievements: Record<string, number>;
  /** The reward on the player's own head. Only ever goes up. */
  notoriety: number;
  stats: Stats;
  bests: Bests;
  settings: Settings;
  /** One-time things: tutorials, reveals, tips. */
  seen: Record<string, boolean>;
}
