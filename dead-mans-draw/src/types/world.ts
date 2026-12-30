// CONTRACT
import type { ArchetypeId, BossId, EnvironmentId, SignalId, TerritoryId, TimeOfDay, WeatherId } from './common';

export interface EnvironmentDef {
  id: EnvironmentId;
  name: string;
  /** Looks that have been painted. The first is the default. */
  times: TimeOfDay[];
  signal: SignalId;
  weather: Partial<Record<TimeOfDay, WeatherId[]>>;
  /** Ambience loop in src/audio. */
  ambience: string;
  /** Indoors: no wind in the clothes, no sky, no tumbleweeds. */
  indoors?: boolean;
}

export interface TerritoryDef {
  id: TerritoryId;
  /** 1-9, also the order they open in. */
  order: number;
  name: string;
  /** One line under the name on the map. */
  tagline: string;
  story: string;
  boss: BossId;
  /** First and last enemy level found here. */
  levels: [number, number];
  /** Where fights happen and how often, picked by src/world/select.ts. */
  places: { env: EnvironmentId; time: TimeOfDay; weight: number }[];
  bossPlace: { env: EnvironmentId; time: TimeOfDay; distance: number };
  archetypes: Partial<Record<ArchetypeId, number>>;
  /** Posters on the board that belong to this territory, boss not counted. */
  posters: number;
  /** Wins in this territory before the boss will see you. */
  toBoss: number;
  /** Paces, shortest and longest. */
  distance: [number, number];
}
