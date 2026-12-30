// CONTRACT: who the player meets and how they fight. Placeholder people until the enemy engineer replaces the insides.
import { lerp } from '../core/math';
import { Rng } from '../core/rng';
import { combatStats } from '../combat/stats';
import { bossById, territoryById } from '../content/world';
import { weaponById } from '../content/weapons';
import type { Appearance } from '../types/appearance';
import type { ArchetypeId, BossId, Rarity, TerritoryId } from '../types/common';
import type { Brain, CombatStats, DuelistSetup } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';

export const GENERATOR_VERSION = 1;

/** The posters of a territory: the same people for the whole life of a save, easiest first. Boss not included. */
export function territoryRoster(worldSeed: number, territory: TerritoryId): EnemyProfile[] {
  const def = territoryById(territory);
  return Array.from({ length: def.posters }, (_, i) => ({ ...drifter({ seed: new Rng(`${worldSeed}/${territory}/${i}`).seed, territory, level: Math.round(lerp(def.levels[0], def.levels[1], i / def.posters)) }), id: `o-${territory}-${i}`, kind: 'outlaw' as const }));
}
export interface DrifterOptions { seed: number; territory: TerritoryId; level: number; archetype?: ArchetypeId; atLeast?: Rarity }
/** Somebody the road brings. Same options, same person. */
export function drifter(o: DrifterOptions): EnemyProfile {
  const rng = new Rng(o.seed);
  const appearance: Appearance = { body: 'male', build: 'average', skin: rng.int(0, 5), face: rng.int(0, 3), hairColor: rng.int(0, 5), items: { hat: 'hat.cattleman-black', hair: 'hair.short-plain', shirt: 'shirt.work-blue', vest: 'vest.plain-black', pants: 'pants.work-grey', boots: 'boots.riding-black', belt: 'belt.cartridge-black', buckle: 'buckle.oval-silver' } };
  const k = o.level / 50;
  return { id: `d-${o.seed.toString(36)}`, gen: GENERATOR_VERSION, seed: o.seed, kind: 'drifter', archetype: o.archetype ?? 'gunslinger', first: 'Silas', last: 'Crowe', nickname: 'The Rattler', appearance, weaponId: 'frontier', territory: o.territory, level: o.level, rarity: 'common', stars: Math.min(5, 1 + Math.floor(k * 5)) as 1, bounty: 40 + o.level * 14, crime: 'Cattle rustling, arson, and one count of piano theft', bio: 'He came to town for the quiet.', lines: { intro: 'You are standing in my street.', win: 'Told you.', lose: 'Well. There it is.' }, skill: { reaction: k, draw: k, accuracy: k, steadiness: k, nerve: k, cunning: k }, traits: {}, tricks: [] };
}
/** The Last Reckoning needs to know who is asking. */
export interface PlayerShadow { name: string; appearance: Appearance; weaponId: string; bestShot: number | null }
export function bossProfile(id: BossId, _shadow?: PlayerShadow): EnemyProfile {
  const card = bossById(id);
  const def = territoryById(card.territory);
  return { ...drifter({ seed: new Rng(id).seed, territory: card.territory, level: def.levels[1] + 2 }), id: `boss-${id}`, kind: 'boss', bossId: id, first: card.name, last: '', nickname: '', weaponId: card.weapon, rarity: 'boss' };
}
export interface LegendCard { key: string; name: string; /** Shown on the blank poster. */ hint: string; reward: string }
export const LEGENDS: LegendCard[] = [];
export function legendProfile(_key: string, level: number, territory: TerritoryId): EnemyProfile { return drifter({ seed: 1, level, territory }); }

export function enemyStats(e: EnemyProfile): CombatStats { return combatStats(weaponById(e.weaponId)); }
export interface BrainOptions { seed: number; /** 0-1: how well the player has learned this person's habits from earlier duels. */ familiarity?: number; shadow?: PlayerShadow }
export function brainFor(e: EnemyProfile, o: BrainOptions): Brain {
  const rng = new Rng(o.seed).fork('brain');
  const k = e.level / 50;
  return { plan: () => ({ reaction: rng.normal(lerp(0.62, 0.24, k), 0.06), drawTime: lerp(0.62, 0.3, k), aimTime: Math.max(0.15, rng.normal(lerp(1.15, 0.34, k), 0.12)), target: rng.weighted(['chest', 'leg', 'stomach', 'gunArm', 'head'] as const, (z) => ({ chest: 3, leg: 2, stomach: 2, gunArm: 2, head: k * 2 })[z]), error: lerp(46, 13, k), fakes: rng.chance(0.3) ? [{ at: rng.range(0.4, 0.8), kind: 'twitch' }] : [], tricks: [] }) };
}
export function enemySetup(e: EnemyProfile, o: BrainOptions): DuelistSetup & { brain: Brain } {
  return { name: e.nickname || e.first, body: e.appearance.body, build: e.appearance.build, hasHat: Boolean(e.appearance.items.hat), stats: enemyStats(e), traits: e.traits, brain: brainFor(e, o) };
}
