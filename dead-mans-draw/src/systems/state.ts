/** Changing the saved game: write plainly on a copy, then hand back the old object wherever nothing moved. */
import type { DuelResult } from '../types/duel';
import type { Profile } from '../types/profile';

/** What the systems need to remember that no screen ever shows. Saved beside the profile. */
export interface Backstage {
  /** Wins since something last dropped. */
  dry: number;
  /** Frontier duels since a legend last turned up. */
  sinceLegend: number;
  /** The last few places fought at, newest first: 'town/dusk'. */
  places: string[];
  /** The last few people met, newest first. */
  faces: string[];
  /** The last few drifters beaten, so the same one is not paid for twice. */
  beaten: string[];
  /** How the last duel ended. Some revolvers care. */
  last: Pick<DuelResult, 'outcome' | 'how' | 'shots'> | null;
}
export const newBackstage = (): Backstage => ({ dry: 0, sinceLegend: 0, places: [], faces: [], beaten: [], last: null });

/** Free to change, except outlaw records: those are shared until `record` copies one. */
export const copy = (p: Profile): Profile => ({
  ...p,
  appearance: { ...p.appearance, items: { ...p.appearance.items } },
  outfits: [...p.outfits],
  owned: [...p.owned],
  weapons: { ...p.weapons, owned: [...p.weapons.owned], skins: { ...p.weapons.skins } },
  skins: [...p.skins],
  fresh: [...p.fresh],
  upgrades: { ...p.upgrades },
  territories: Object.fromEntries(Object.entries(p.territories).map(([id, t]) => [id, { ...t }])) as Profile['territories'],
  bosses: Object.fromEntries(Object.entries(p.bosses).map(([id, b]) => [id, { ...b }])) as Profile['bosses'],
  registry: { ...p.registry },
  contracts: { ...p.contracts, active: p.contracts.active.map((c) => ({ ...c })) },
  milestones: [...p.milestones],
  achievements: { ...p.achievements },
  stats: { ...p.stats, zones: { ...p.stats.zones } },
  bests: { ...p.bests },
  settings: { ...p.settings },
  seen: { ...p.seen },
});

const plain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** `next`, but built from pieces of `prev` wherever they are the same, so a screen redraws only for what it shows. */
export function share<T>(prev: T, next: T): T {
  if (Object.is(prev, next) || !plain(prev) || !plain(next) || Array.isArray(prev) !== Array.isArray(next)) return next;
  const keys = Object.keys(next);
  let same = keys.length === Object.keys(prev).length;
  for (const key of keys) {
    const was = (prev as Record<string, unknown>)[key];
    const now = share(was, next[key]);
    (next as Record<string, unknown>)[key] = now;
    if (!Object.is(was, now) || !(key in prev)) same = false;
  }
  return same ? prev : next;
}
