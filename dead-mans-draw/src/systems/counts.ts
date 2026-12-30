/** Questions about a whole life so far. Everything here is read from the saved game, never kept beside it. */
import { TERRITORIES } from '../content/world';
import { ARCHETYPE_IDS, type ArchetypeId, type TerritoryId } from '../types/common';
import type { OutlawRecord, Profile } from '../types/profile';

const records = (p: Profile): OutlawRecord[] => Object.values(p.registry);

/** People from the wall who have been beaten at least once. Drifters come and go, so they never count here. */
export const outlawsBeaten = (p: Profile): number => records(p).filter((r) => r.profile.kind !== 'drifter' && r.wins > 0).length;
export const postersBeaten = (p: Profile, t: TerritoryId): number => records(p).filter((r) => r.profile.kind === 'outlaw' && r.profile.territory === t && r.wins > 0).length;
export const postersFound = (p: Profile, t: TerritoryId): number => records(p).filter((r) => r.profile.kind === 'outlaw' && r.profile.territory === t).length;
export const legendsBeaten = (p: Profile): number => records(p).filter((r) => r.profile.kind === 'legendary' && r.wins > 0).length;
export const bossesBeaten = (p: Profile): number => Object.values(p.bosses).filter((b) => (b?.beaten ?? 0) > 0).length;

/** Posters and boss of one territory, beaten and in all. */
export const wall = (p: Profile, t: TerritoryId): { done: number; of: number } => {
  const def = TERRITORIES.find((d) => d.id === t)!;
  return { done: Math.min(def.posters, postersBeaten(p, t)) + (p.territories[t].bossBeaten ? 1 : 0), of: def.posters + 1 };
};
export const wallsDone = (p: Profile): number => TERRITORIES.filter((t) => { const w = wall(p, t.id); return w.done >= w.of; }).length;

/** Common drifters leave no record, so every kind of fighter beaten leaves a mark of its own. */
export const kindFlag = (a: ArchetypeId): string => `beat.${a}`;
export const kindsBeaten = (p: Profile): number => ARCHETYPE_IDS.filter((a) => p.seen[kindFlag(a)]).length;
