// CONTRACT
import type { Rarity } from './common';

export type WeaponClass = 'standard' | 'heavy' | 'fast' | 'accurate' | 'engraved' | 'legendary';

/** 0-100. The starter revolver is 50 across the board, so every number reads as "better or worse than what you started with". */
export interface WeaponStats {
  /** How quickly it clears the holster. */
  draw: number;
  /** How tight the shot is once the hand has settled. */
  accuracy: number;
  /** How little the barrel wanders. */
  steadiness: number;
  /** How well it behaves after the shot. */
  control: number;
  /** How readily the sights follow the thumb, and how fast they settle. */
  handling: number;
  /** How far out it stays honest. */
  range: number;
  /** How badly a hit that does not kill hurts. */
  power: number;
  /** How fast rounds go in. Matters in the shooting gallery, in survival, and between exchanges. */
  reload: number;
}
export const WEAPON_STATS = ['draw', 'accuracy', 'steadiness', 'control', 'handling', 'range', 'power', 'reload'] as const satisfies readonly (keyof WeaponStats)[];

/** Passives are small and conditional. Skill stays first. */
export type PassiveId =
  | 'none' | 'hair-trigger' | 'heavy-slug' | 'cold-steel' | 'long-eye' | 'crowd-pleaser' | 'last-word'
  | 'second-wind' | 'lucky-seven' | 'widowmaker' | 'gravedigger' | 'fanning' | 'marked-card' | 'mercy' | 'reckoning';

export interface WeaponLook {
  /** Which painter in src/character/guns.ts draws it. */
  shape: string;
  metal: string;
  grip: string;
  accent: string;
  /** 0 plain steel, 1 lightly engraved, 2 covered in it. */
  engraving: 0 | 1 | 2;
  /** Barrel length in units; the figure is about 232 tall. */
  barrel: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  class: WeaponClass;
  rarity: Rarity;
  blurb: string;
  stats: WeaponStats;
  passive: { id: PassiveId; name: string; text: string };
  look: WeaponLook;
  /** Sound family: the audio module plays `shot.<voice>`, `cock.<voice>`. */
  voice: 'standard' | 'heavy' | 'light' | 'crisp' | 'thunder' | 'grave' | 'silver';
  /** Look of the muzzle flash and smoke in src/fx. */
  flash: 'standard' | 'heavy' | 'light' | 'long' | 'firework' | 'grave' | 'silver';
  source: 'start' | 'loot' | 'shop' | 'boss' | 'legendary' | 'milestone' | 'contract';
  price?: number;
}

/** A finish that can be put on any revolver the player owns. */
export interface WeaponSkin {
  id: string;
  name: string;
  blurb: string;
  rarity: Rarity;
  look: Partial<Omit<WeaponLook, 'shape' | 'barrel'>>;
  source: 'loot' | 'boss' | 'legendary' | 'milestone' | 'contract' | 'achievement';
}
