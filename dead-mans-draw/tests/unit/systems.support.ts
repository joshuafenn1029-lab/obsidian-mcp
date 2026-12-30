import { expect } from 'vitest';
import { itemById } from '../../src/content/items';
import type { Rng } from '../../src/core/rng';
import { createSystems } from '../../src/systems/game';
import type { Ports } from '../../src/systems/ports';
import { DRIFTERS_KEPT } from '../../src/systems/registry';
import { repairProfile } from '../../src/systems/repair';
import { REQUIRED_SLOTS } from '../../src/types/appearance';
import { NO_WOUNDS, type DuelResult, type ExchangeRecord, type Zone } from '../../src/types/duel';
import type { Encounter } from '../../src/types/modes';
import type { Profile } from '../../src/types/profile';
import type { GameSystems } from '../../src/types/systems';

export interface Bench extends Ports { shelf: Map<string, string>; far: { text: string | null }; time: { now: number; minute: number }; asked: number; run(): void }
/** A phone made of variables: storage, a clock that is set by hand, and timers that go off when told. */
export function bench(o: { seed?: number; shelf?: Map<string, string>; far?: string | null; full?: boolean; deaf?: boolean } = {}): Bench {
  const shelf = o.shelf ?? new Map<string, string>();
  const far = { text: o.far ?? null };
  const time = { now: Date.UTC(2026, 0, 5, 12), minute: 12 * 60 };
  const due = new Set<() => void>();
  let births = 0;
  const b: Bench = {
    shelf, far, time, asked: 0,
    disk: { get: (k) => shelf.get(k) ?? null, set: (k, t) => { if (o.full) throw new Error('quota'); shelf.set(k, t); }, remove: (k) => { shelf.delete(k); } },
    mirror: { get: async () => (o.deaf ? new Promise<string | null>(() => {}) : far.text), set: async (t) => { far.text = t; } },
    now: () => (time.now += 7), local: () => ({ minute: time.minute, day: Math.floor(time.now / 864e5) }),
    later: (fn) => { due.add(fn); return () => { due.delete(fn); }; }, seed: () => (o.seed ?? 42) + 1000 * births++, persist: () => { b.asked += 1; },
    run: () => { for (const fn of [...due]) { due.delete(fn); fn(); } },
  };
  return b;
}
export async function game(b: Bench = bench()): Promise<{ s: GameSystems; b: Bench; p: () => Profile }> {
  const s = createSystems(b);
  await s.load();
  return { s, b, p: () => s.profile.get() };
}

const exchange = (n: number, over: Partial<ExchangeRecord> = {}): ExchangeRecord => ({ n, reaction: 0.3, shotTime: 1.2, zone: 'chest', enemyShotTime: null, enemyZone: null, foul: false, nerve: 1, ...over });
export function result(e: Pick<Encounter, 'distance' | 'rules'>, over: Partial<DuelResult> = {}): DuelResult {
  const zones = over.zones ?? (['chest'] as Zone[]);
  const shots = over.shots ?? zones.length;
  return {
    outcome: 'win', how: 'killed', exchanges: zones.map((zone, i) => exchange(i + 1, { zone })), shots, hits: zones.length, zones, headshots: zones.filter((z) => z === 'head').length, bestReaction: 0.3, bestShotTime: 1.2, fouls: 0,
    hatShot: zones.includes('hat'), disarmed: zones.includes('gunArm') || zones.includes('gun'), untouched: false, quality: 0.5, playerWounds: { ...NO_WOUNDS }, enemyWounds: { ...NO_WOUNDS }, bulletsLeft: Math.max(0, e.rules.bullets - shots), distance: e.distance, duration: 11, ...over,
  };
}
/** Somebody plays: wins `odds` of the time, in all the ways a duel can end. */
export function played(e: Encounter, rng: Rng, odds: number): DuelResult {
  const walk = { ...NO_WOUNDS, ...e.playerWounds };
  if (rng.chance(0.02)) return result(e, { outcome: 'draw', how: 'dead-mans-draw', zones: ['chest'], playerWounds: { ...walk, chest: 1 } });
  if (rng.chance(0.03)) return result(e, { outcome: 'draw', how: 'stalemate', zones: [], shots: 3, exchanges: [1, 2, 3].map((n) => exchange(n, { zone: 'miss' })) });
  if (!rng.chance(odds)) return result(e, { outcome: 'loss', how: rng.chance(0.8) ? 'killed' : 'yielded', zones: rng.chance(0.4) ? ['leg'] : [], shots: 1, playerWounds: { ...walk, chest: 1 } });
  const alive = rng.chance(0.33);
  const zones: Zone[] = alive ? rng.pick([['gunArm', 'leg', 'offArm'], ['gun', 'leg', 'leg'], ['leg', 'leg'], ['hat', 'gunArm', 'offArm']] as Zone[][]) : [...rng.pick([[], [], [], ['hat'], ['leg'], ['gunArm']] as Zone[][]), rng.pick(['chest', 'chest', 'head'] as const)];
  const hit = zones.slice(-Math.min(e.rules.bullets, zones.length));
  const hurt = rng.chance(0.4);
  const first = rng.range(0.55, 1.6);
  return result(e, {
    how: alive ? 'yielded' : 'killed', zones: hit, untouched: !hurt, duration: rng.range(6, 18), bestReaction: rng.range(0.2, 0.45), bestShotTime: first, exchanges: hit.map((zone, i) => exchange(i + 1, { zone, shotTime: i ? first + 0.2 : first })),
    fouls: rng.chance(0.05) ? 2 : 0, playerWounds: hurt ? { ...walk, ...rng.pick([{ armN: 1 }, { legN: 1 }, { stomach: 1 }]), trauma: Math.min(95, walk.trauma + 27) } : walk,
  });
}
/** The design's average thumb, with gear and training to match. */
export const oddsAt = (level: number, edge = 0): number => {
  const steps: [number, number][] = [[1, 0.92], [8, 0.8], [18, 0.7], [30, 0.6], [42, 0.5], [50, 0.45]];
  const i = Math.max(1, steps.findIndex(([l]) => level <= l));
  const [[a, x], [b, y]] = [steps[i - 1]!, steps[i]!];
  return Math.min(0.97, x + ((y - x) * (level - a)) / (b - a) + edge);
};

/** Everything that has to be true of a saved game, always. */
export function sound(s: GameSystems): void {
  const p = s.profile.get();
  const { stats } = p;
  const once = (ids: string[], what: string): void => expect(new Set(ids).size, `${what} twice`).toBe(ids.length);
  expect(Number.isInteger(p.coins) && p.coins >= 0, `coins ${p.coins}`).toBe(true);
  expect(p.coins, 'the ledger').toBe(stats.coinsEarned - stats.coinsSpent);
  once(p.owned, 'item'); once(p.weapons.owned, 'weapon'); once(p.skins, 'skin'); once(p.fresh, 'fresh'); once(p.milestones, 'milestone');
  for (const slot of REQUIRED_SLOTS) expect(p.appearance.items[slot], slot).toBeTruthy();
  for (const [slot, id] of Object.entries(p.appearance.items)) { const item = itemById(id!); expect(item?.slot).toBe(slot); expect(p.owned).toContain(id); expect(!item?.fits || item.fits.includes(p.appearance.body), id).toBe(true); }
  expect(p.weapons.owned).toContain(p.weapons.equipped);
  expect(stats.duels).toBe(stats.wins + stats.losses + stats.draws);
  expect(stats.killed + stats.spared).toBe(stats.wins);
  expect(stats.hits).toBeLessThanOrEqual(stats.shots);
  let drifters = 0;
  for (const [id, r] of Object.entries(p.registry)) {
    expect(r.profile.id).toBe(id);
    expect(r.killed + r.spared, id).toBe(r.wins);
    expect(r.stamp !== null, id).toBe(r.wins > 0);
    expect(Object.values(r.weapons).reduce((a, b) => a + b, 0), id).toBe(r.wins);
    if (r.profile.kind === 'drifter') drifters += 1;
  }
  expect(drifters).toBeLessThanOrEqual(DRIFTERS_KEPT);
  const lands = Object.values(p.territories);
  lands.forEach((t, i) => { if (i) expect(t.open, `territory ${i}`).toBe(lands[i - 1]!.bossBeaten); });
  const jobs = s.contracts();
  expect(jobs).toHaveLength(3);
  once(jobs.map((c) => c.id), 'contract');
  for (const c of jobs) { expect(c.goal).toBeGreaterThan(0); expect(c.progress).toBeLessThanOrEqual(c.goal); expect(c.done).toBe(c.progress >= c.goal); }
  const back = repairProfile(JSON.parse(JSON.stringify(p)), { seed: 1, now: 1 });
  expect(back.damage).toEqual([]);
  expect(back.profile).toEqual(p);
}
