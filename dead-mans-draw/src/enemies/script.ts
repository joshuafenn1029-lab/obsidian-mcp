/** What bosses and legends have in common: they are written, not assembled, and they keep to their script. */
import type { Appearance } from '../types/appearance';
import type { Posture, Traits, Wounds, Zone } from '../types/duel';
import type { EnemyProfile, EnemySkill } from '../types/enemies';
import type { Act, Mind } from './mind';

export interface Part {
  look: Appearance;
  style: Posture;
  crime: string;
  bio: string;
  lines: EnemyProfile['lines'];
  /** Reaction, draw, accuracy, steadiness, nerve, cunning. */
  skill: readonly [number, number, number, number, number, number];
  traits: Traits;
  tricks: EnemyProfile['tricks'];
  /** Seconds from signal to shot, its spread, the shares spent reacting and drawing, and units off at 20 paces. */
  pace: number;
  spread: number;
  split: readonly [number, number];
  error: number;
  aims: Partial<Record<Zone, number>>;
  /** Hurt before it starts. */
  wounds?: Partial<Wounds>;
  mind: Mind;
}
/** Items without their slots spelled twice: 'hat.x shirt.y'. */
export const wear = (body: Appearance['body'], build: Appearance['build'], skin: number, face: number, hairColor: number, items: string): Appearance =>
  ({ body, build, skin, face, hairColor, items: Object.fromEntries(items.split(' ').map((id) => [id.split('.')[0], id])) });
export const skillOf = ([reaction, draw, accuracy, steadiness, nerve, cunning]: Part['skill']): EnemySkill => ({ reaction, draw, accuracy, steadiness, nerve, cunning });
export const dayOf = (p: Part): Act => ({ pace: p.pace, spread: p.spread, split: p.split, error: p.error, aims: { ...p.aims }, fakes: [], tricks: [] });
