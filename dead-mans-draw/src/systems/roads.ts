/** Who is standing in the street, and which street. Everything follows from the saved game, so backing out does not find somebody easier. */
import { TERRITORIES, territoryById } from '../content/world';
import { ITEMS, itemById } from '../content/items';
import { clamp, lerp } from '../core/math';
import { Rng } from '../core/rng';
import { drifter, legendProfile } from '../enemies';
import type { TerritoryId } from '../types/common';
import { STANDARD_RULES, type DuelRules } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';
import type { Encounter } from '../types/modes';
import type { Profile } from '../types/profile';
import type { TerritoryDef } from '../types/world';
import { legendAppears } from './legends';
import { boss, fromWall, roster } from './people';
import type { Backstage } from './state';

export const openTerritories = (p: Profile): TerritoryDef[] => TERRITORIES.filter((t) => p.territories[t.id].open);
export const furthest = (p: Profile): TerritoryDef => openTerritories(p).at(-1) ?? TERRITORIES[0]!;
/** The boss has heard enough to come out. */
export const bossReady = (p: Profile, def: TerritoryDef): boolean => p.territories[def.id].open && (p.territories[def.id].bossBeaten || p.territories[def.id].wins >= def.toBoss);

type Place = Pick<Encounter, 'environment' | 'time' | 'distance'>;
export const placeKey = (e: Pick<Encounter, 'environment' | 'time'>): string => `${e.environment}/${e.time}`;

/** One of the territory's streets, rarely the one you were just carried out of. */
export function pickPlace(def: TerritoryDef, back: Backstage, rng: Rng): Place {
  const spot = rng.weighted(def.places, (s) => s.weight * (back.places[0] === `${s.env}/${s.time}` ? 0.25 : back.places[1] === `${s.env}/${s.time}` ? 0.6 : 1));
  return { environment: spot.env, time: spot.time, distance: rng.int(def.distance[0], def.distance[1]) };
}

/** Climbs with every win in the territory. Once it is yours, everybody is about. */
function levelHere(p: Profile, def: TerritoryDef, rng: Rng): number {
  const t = p.territories[def.id];
  const along = t.bossBeaten ? rng.range(0.3, 1) : Math.min(0.85, t.wins / (def.toBoss + 4));
  return clamp(Math.round(lerp(def.levels[0], def.levels[1], along) + rng.range(-0.7, 0.7)), def.levels[0], def.levels[1]);
}

function stranger(p: Profile, back: Backstage, def: TerritoryDef, rng: Rng): EnemyProfile {
  const level = levelHere(p, def, rng);
  const wall = roster(p.worldSeed, def.id).map((e) => p.registry[e.id]?.profile ?? e);
  const left = wall.filter((e) => !p.registry[e.id]?.wins);
  // Two out of three are somebody from the wall, until the wall is done. Afterwards an old face looks in now and then.
  if (rng.chance(left.length ? 0.66 : 0.08)) {
    const faces = left.length ? left : wall;
    const easiest = Math.min(...faces.map((e) => e.level));
    const pool = faces.filter((e) => e.level <= Math.max(easiest, level + 2));
    return rng.weighted(pool, (e) => (1 / (1 + Math.abs(e.level - level))) * (back.faces.slice(0, 3).includes(e.id) ? 0.12 : 1));
  }
  return drifter({ seed: rng.int(0, 0xffffffff), territory: def.id, level });
}

export type Target = { boss: true } | { enemyId: string };
export function frontier(p: Profile, back: Backstage, now: { minute: number }, territory: TerritoryId, target?: Target): Encounter {
  let def = p.territories[territory].open ? territoryById(territory) : furthest(p);
  const base = (enemy: EnemyProfile, place: Place, at: TerritoryDef): Encounter => ({ id: `road-${p.stats.duels}-${enemy.id}`, mode: 'frontier', enemy, ...place, territory: at.id, rules: { ...STANDARD_RULES }, stake: 1 });
  const meetBoss = (d: TerritoryDef): Encounter => base(boss(p, d.boss), { environment: d.bossPlace.env, time: d.bossPlace.time, distance: d.bossPlace.distance }, d);
  let enemy: EnemyProfile | null = null;
  if (target && 'boss' in target) { if (bossReady(p, def)) return meetBoss(def); }
  else if (target) {
    const known = p.registry[target.enemyId]?.profile ?? fromWall(p.worldSeed, target.enemyId);
    const home = known && territoryById(known.territory);
    if (home && p.territories[home.id].open) {
      if (known.kind === 'boss') { if (bossReady(p, home)) return meetBoss(home); } else { enemy = known; def = home; }
    }
  }
  const rng = new Rng(`${p.worldSeed}/road/${def.id}/${p.stats.duels}`);
  if (!enemy) {
    const legend = legendAppears(p, back, now, rng.fork('legend'));
    enemy = legend ? (p.registry[`legend-${legend}`]?.profile ?? legendProfile(legend, Math.min(50, def.levels[1] + 1), def.id)) : stranger(p, back, def, rng.fork('who'));
  }
  return base(enemy, pickPlace(def, back, rng.fork('where')), def);
}

/* --------------------------------------------------------------- practice */

const GENTLE: DuelRules = { ...STANDARD_RULES, harmless: true, wait: [1.6, 3] };
/** Set when the first lesson has been won. */
export const LESSON = 'lesson.won';

/** A hat for the first lesson: one the player does not have, and would want. */
const lessonHat = (p: Profile): string | undefined =>
  ['hat.cattleman-trail', 'hat.slouch-grey', 'hat.bowler-brown'].find((id) => itemById(id) && !p.owned.includes(id)) ?? ITEMS.find((i) => i.slot === 'hat' && i.source === 'loot' && !p.owned.includes(i.id))?.id;

export function practice(p: Profile, back: Backstage, seed: number): Encounter {
  const rng = new Rng(seed);
  const base = (enemy: EnemyProfile, place: Place, territory: TerritoryId): Encounter => ({ id: `practice-${seed.toString(36)}`, mode: 'practice', enemy, ...place, territory, rules: { ...GENTLE }, stake: 0 });
  if (!p.seen[LESSON]) {
    // A drunk who has forgotten to load, wearing something worth having.
    const drunk = drifter({ seed: rng.int(0, 0xffffffff), territory: 'dustwater', level: 1, archetype: 'drunk' });
    const worn = itemById(drunk.appearance.items.hat ?? '');
    const hat = worn?.source === 'loot' && !p.owned.includes(worn.id) ? worn.id : lessonHat(p);
    return base({ ...drunk, appearance: { ...drunk.appearance, items: { ...drunk.appearance.items, ...(hat ? { hat } : {}) } } }, { environment: 'town', time: 'dusk', distance: 14 }, 'dustwater');
  }
  const def = furthest(p);
  return base(drifter({ seed: rng.int(0, 0xffffffff), territory: def.id, level: def.levels[0] }), pickPlace(def, back, rng), def.id);
}
