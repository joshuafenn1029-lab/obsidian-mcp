/** The Bounty Board and the Outlaw Registry: everybody worth a poster, met or not, and everything that ever happened between you. */
import { LEGENDS } from '../enemies';
import { BOSSES, TERRITORIES, territoryById } from '../content/world';
import { BOSS_IDS, RARITIES, type ArchetypeId, type TerritoryId } from '../types/common';
import type { BountyStatus, EnemyProfile, Stamp } from '../types/enemies';
import type { Encounter } from '../types/modes';
import type { OutlawRecord, Profile } from '../types/profile';
import type { BoardFilter, GameSystems, PosterView } from '../types/systems';
import { bossesBeaten, kindFlag, legendsBeaten } from './counts';
import type { Facts } from './facts';
import { boss, fromWall, legendCard, roster } from './people';

/** Drifters worth remembering are kept up to this many. Everybody with a place on the wall is kept for good. */
export const DRIFTERS_KEPT = 60;

/** Rare or better. The rest are statistics. */
export const memorable = (e: EnemyProfile): boolean => e.kind !== 'drifter' || RARITIES.indexOf(e.rarity) >= RARITIES.indexOf('rare');

/** The record of somebody, free to change. Makes one the first time. */
function record(p: Profile, e: EnemyProfile, now: number): OutlawRecord {
  const old = p.registry[e.id];
  const r: OutlawRecord = old
    ? { ...old, zones: { ...old.zones }, weapons: { ...old.weapons } }
    : { profile: structuredClone(e), firstSeen: now, lastSeen: now, wins: 0, losses: 0, draws: 0, killed: 0, spared: 0, shots: 0, hits: 0, zones: {}, bestShot: null, weapons: {}, paid: 0, stamp: null, stampSeen: true, fresh: true };
  p.registry[e.id] = r;
  return r;
}

/** The outlaw goes on the wall the moment he is seen. */
export function meet(p: Profile, encounter: Encounter, now: number): { isNew: boolean; legendary: boolean } {
  const { enemy, mode } = encounter;
  const legendary = enemy.kind === 'legendary';
  if (mode === 'practice' || !memorable(enemy)) return { isNew: false, legendary };
  const isNew = !p.registry[enemy.id];
  record(p, enemy, now).lastSeen = now;
  if (enemy.bossId) {
    const b = p.bosses[enemy.bossId] ?? { met: 0, beaten: 0, firstWin: null };
    p.bosses[enemy.bossId] = { ...b, met: b.met + 1 };
    p.territories[enemy.territory].bossMet = true;
  }
  trim(p, enemy.id);
  return { isNew, legendary };
}

/** Lets go of the least remarkable drifters when there are too many. */
function trim(p: Profile, spare: string): void {
  const drifters = Object.values(p.registry).filter((r) => r.profile.kind === 'drifter' && r.profile.id !== spare);
  if (drifters.length < DRIFTERS_KEPT) return;
  drifters.sort((a, b) => RARITIES.indexOf(a.profile.rarity) - RARITIES.indexOf(b.profile.rarity) || a.lastSeen - b.lastSeen);
  for (const r of drifters.slice(0, drifters.length - DRIFTERS_KEPT + 1)) delete p.registry[r.profile.id];
}

/** Writes a finished duel into somebody's record. `paid` is what his poster brought in. */
export function remember(p: Profile, f: Facts, paid: number, now: number): { id: string; isNew: boolean; stamp: Stamp | null; firstWin: boolean } | null {
  const { enemy: e, result } = f;
  if (f.win) p.seen[kindFlag(e.archetype)] = true;
  if (!memorable(e)) return null;
  const known = p.registry[e.id];
  const isNew = !known || known.wins + known.losses + known.draws === 0;
  const r = record(p, e, now);
  r.lastSeen = now;
  r.shots += result.shots;
  r.hits += result.hits;
  for (const z of result.zones) r.zones[z] = (r.zones[z] ?? 0) + 1;
  if (f.win) {
    r.wins += 1;
    if (f.killed) r.killed += 1; else r.spared += 1;
    r.weapons[f.weaponId] = (r.weapons[f.weaponId] ?? 0) + 1;
    if (f.shot !== null) r.bestShot = Math.min(r.bestShot ?? Infinity, f.shot);
    r.paid += paid;
    // One stamp per life, slammed on once.
    if (!r.stamp) { r.stamp = e.kind === 'boss' ? 'COMPLETED' : f.killed ? 'DECEASED' : 'DEFEATED'; r.stampSeen = false; r.fresh = true; }
  } else if (f.loss) r.losses += 1; else r.draws += 1;
  return { id: e.id, isNew, stamp: r.stamp, firstWin: f.firstWin };
}

/* ----------------------------------------------------------------- the wall */

/** What can be told from the outline of somebody you have not met. */
const OUTLINES: Record<ArchetypeId, string> = {
  drunk: 'Leans on whatever is nearest', kid: 'Not old enough for the gun', outlaw: 'In a hurry about something', gunslinger: 'Keeps the right hand free', showman: 'Never stands in the shade',
  heavy: 'Fills the doorway', bountyhunter: 'Carries a folded poster. Yours', trickshooter: 'Leaves holes in coins', sheriff: 'Something shines on the coat', gambler: 'Sits with a wall behind the chair',
  preacher: 'Reads from a small black book', veteran: 'Limps when it rains', duelist: 'Only ever fires once', marksman: 'Prefers to be a long way off',
};
const place = (t: TerritoryId): string => territoryById(t).name.replace(/^The /, 'the ');

const outlawHint = (p: Profile, e: EnemyProfile): string =>
  `${OUTLINES[e.archetype]}. ${p.territories[e.territory].open ? `Walks the street in ${place(e.territory)}.` : `Somewhere in ${place(e.territory)}, further down the road.`}`;
function bossHint(p: Profile, territory: TerritoryId): string {
  const def = territoryById(territory);
  const t = p.territories[territory];
  if (!t.open) return `Runs ${place(territory)}. You are not there yet.`;
  const left = def.toBoss - t.wins;
  return left > 0 ? `Runs ${place(territory)}. Win ${left} more ${left === 1 ? 'duel' : 'duels'} there to be worth the time.` : `Runs ${place(territory)}, and is waiting for you.`;
}

const BEATEN_AS: Record<EnemyProfile['kind'], BountyStatus> = { drifter: 'defeated', outlaw: 'defeated', legendary: 'legendary', boss: 'completed' };

const known = (r: OutlawRecord): PosterView => {
  const e = r.profile;
  return { id: e.id, status: r.wins > 0 ? BEATEN_AS[e.kind] : 'active', kind: e.kind, territory: e.territory, rarity: e.rarity, stars: e.stars, bounty: e.bounty, profile: e, record: r, stamp: r.stamp, stampDue: r.stamp !== null && !r.stampSeen, fresh: r.fresh, hint: null };
};
const outline = (id: string, e: Pick<EnemyProfile, 'kind' | 'territory' | 'rarity' | 'stars' | 'bounty'>, hint: string): PosterView =>
  ({ id, status: 'unknown', kind: e.kind, territory: e.territory, rarity: e.rarity, stars: e.stars, bounty: e.bounty, profile: null, record: null, stamp: null, stampDue: false, fresh: false, hint });

export function poster(p: Profile, id: string): PosterView | null {
  const r = p.registry[id];
  if (r) return known(r);
  const legend = id.startsWith('legend-') ? legendCard(id.slice(7)) : undefined;
  // Nobody knows where a legend lives or what he is worth until he has been seen. The territory is only there because the type wants one.
  if (legend) return outline(id, { kind: 'legendary', territory: 'dustwater', rarity: 'legendary', stars: 5, bounty: 0 }, legend.hint);
  const bossId = BOSS_IDS.find((b) => `boss-${b}` === id);
  if (bossId) { const e = boss(p, bossId); return outline(id, e, bossHint(p, e.territory)); }
  const e = fromWall(p.worldSeed, id);
  return e && outline(id, e, outlawHint(p, e));
}

/** Territory by territory: the posters, the boss, the drifters who left an impression; the campfire stories last. */
export function board(p: Profile, filter: BoardFilter = {}): PosterView[] {
  const ids: string[] = [];
  const met = Object.values(p.registry);
  const drifters = met.filter((r) => r.profile.kind === 'drifter').sort((a, b) => a.profile.level - b.profile.level || a.firstSeen - b.firstSeen);
  for (const def of TERRITORIES) ids.push(...roster(p.worldSeed, def.id).map((e) => e.id), `boss-${def.boss}`, ...drifters.filter((r) => r.profile.territory === def.id).map((r) => r.profile.id));
  // A legend whose story is no longer told is still somebody you met.
  ids.push(...new Set([...LEGENDS.map((l) => `legend-${l.key}`), ...met.filter((r) => r.profile.kind === 'legendary').map((r) => r.profile.id)]));
  return ids.map((id) => poster(p, id)).filter((v): v is PosterView => v !== null
    && (!filter.kind || v.kind === filter.kind) && (!filter.rarity || v.rarity === filter.rarity) && (!filter.status || v.status === filter.status) && (!filter.stars || v.stars === filter.stars)
    && (!filter.territory || (v.territory === filter.territory && !(v.kind === 'legendary' && v.status === 'unknown'))));
}

export function totals(p: Profile): ReturnType<GameSystems['registryTotals']> {
  const all = Object.values(p.registry);
  return {
    met: all.length, beaten: all.filter((r) => r.wins > 0).length, bosses: bossesBeaten(p), bossesOf: BOSSES.length, legends: legendsBeaten(p), legendsOf: LEGENDS.length,
    bounties: p.stats.bounties, bountyValue: p.stats.bountyValue, territories: TERRITORIES.filter((t) => p.territories[t.id].bossBeaten).length, accuracy: p.stats.shots ? p.stats.hits / p.stats.shots : 0,
  };
}
