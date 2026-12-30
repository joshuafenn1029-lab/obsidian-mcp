// CONTRACT: who the player meets and how they fight.
import { clamp } from '../core/math';
import { Rng } from '../core/rng';
import { combatStats } from '../combat/stats';
import { bossById, territoryById } from '../content/world';
import { weaponById } from '../content/weapons';
import type { Appearance } from '../types/appearance';
import type { BossId, TerritoryId } from '../types/common';
import type { Brain, CombatStats, DuelistSetup, Traits } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';
import { ordinary } from './archetypes';
import { BOSS_PARTS, shadowPace } from './bosses';
import { LEGEND_PARTS } from './legends';
import { brainOf, type Self } from './mind';
import { bountyOf, GENERATOR_VERSION } from './people';
import { dayOf, skillOf, type Part } from './script';
import { SHEETS } from './sheets';

export { drifter, GENERATOR_VERSION, territoryRoster, type DrifterOptions } from './people';
export { LEGENDS, type LegendCard } from './legends';

/** The Last Reckoning needs to know who is asking. */
export interface PlayerShadow { name: string; appearance: Appearance; weaponId: string; bestShot: number | null }

const written = (p: Part): Pick<EnemyProfile, 'gen' | 'appearance' | 'crime' | 'bio' | 'lines' | 'skill' | 'traits' | 'tricks'> =>
  ({ gen: GENERATOR_VERSION, appearance: structuredClone(p.look), crime: p.crime, bio: p.bio, lines: { ...p.lines }, skill: skillOf(p.skill), traits: structuredClone(p.traits), tricks: [...p.tricks] });

export function bossProfile(id: BossId, shadow?: PlayerShadow): EnemyProfile {
  const card = bossById(id);
  const def = territoryById(card.territory);
  const part = BOSS_PARTS[id];
  const level = Math.min(50, def.levels[1] + 2);
  const profile: EnemyProfile = { ...written(part), id: `boss-${id}`, seed: new Rng(`boss/${id}`).seed, kind: 'boss', bossId: id, archetype: id === 'iron-sheriff' ? 'sheriff' : id === 'red-jack' ? 'gambler' : id === 'silver-bullet' ? 'marksman' : id === 'undertaker' ? 'preacher' : id === 'black-jackal' ? 'outlaw' : id === 'widow' || id === 'last-reckoning' ? 'duelist' : 'veteran',
    first: card.name, last: '', nickname: '', weaponId: card.weapon, territory: card.territory, level, rarity: 'boss', stars: clamp(Math.ceil(level / 11) + 1, 2, 5) as EnemyProfile['stars'], bounty: bountyOf(level, 5) };
  if (id === 'last-reckoning' && shadow) {
    // Your face, your clothes, your name. Only the hat is its own.
    profile.appearance = structuredClone(shadow.appearance);
    profile.appearance.items.hat = 'hat.reckoning-bone';
    delete profile.appearance.items.trinket;
    profile.lines.intro = `${shadow.name}. ${profile.lines.intro}`;
  }
  return profile;
}
export function legendProfile(key: string, level: number, territory: TerritoryId): EnemyProfile {
  const l = LEGEND_PARTS.find((x) => x.card.key === key) ?? LEGEND_PARTS[0]!;
  return { ...written(l), id: `legend-${l.card.key}`, seed: new Rng(`legend/${l.card.key}`).seed, kind: 'legendary', legendKey: l.card.key, archetype: l.archetype, first: l.first, last: l.last, nickname: l.nickname,
    weaponId: l.weapon, ...(l.skin ? { skinId: l.skin } : {}), territory, level: clamp(Math.round(level), 1, 50), rarity: 'legendary', stars: 5, bounty: bountyOf(level, 4) };
}

export function enemyStats(e: EnemyProfile): CombatStats { return combatStats(weaponById(e.weaponId)); }
export interface BrainOptions { seed: number; /** 0-1: how well the player has learned this person's habits from earlier duels. */ familiarity?: number; shadow?: PlayerShadow }

const partOf = (e: EnemyProfile): Part | undefined => (e.bossId ? BOSS_PARTS[e.bossId] : e.legendKey ? LEGEND_PARTS.find((l) => l.card.key === e.legendKey) : undefined);
function selfOf(e: EnemyProfile, shadow?: PlayerShadow): Self {
  const gun = enemyStats(e);
  const part = partOf(e);
  if (!part) return ordinary(e, gun);
  const day = (): ReturnType<typeof dayOf> => { const a = dayOf(part); if (e.bossId === 'last-reckoning') a.pace = shadowPace(shadow?.bestShot, a.pace); return a; };
  return { e, gun, day, mind: part.mind, scripted: true };
}
export function brainFor(e: EnemyProfile, o: BrainOptions): Brain { return brainOf(selfOf(e, o.shadow), structuredClone(e.traits), o.seed, o.familiarity ?? 0); }

export function enemySetup(e: EnemyProfile, o: BrainOptions): DuelistSetup & { brain: Brain } {
  // The brain and the body share one set of traits, so that a second pistol can come out in the middle of a duel.
  const traits: Traits = structuredClone(e.traits);
  const part = partOf(e);
  return {
    name: e.nickname || e.first, body: e.appearance.body, build: e.appearance.build, hasHat: Boolean(e.appearance.items.hat), style: part?.style ?? SHEETS[e.archetype].style,
    stats: enemyStats(e), traits, brain: brainOf(selfOf(e, o.shadow), traits, o.seed, o.familiarity ?? 0), ...(part?.wounds ? { wounds: part.wounds } : {}),
  };
}
