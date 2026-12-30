/**
 * The numbers behind the fourteen ways to fight. Habits live in brains.ts; this is only how quick and how sure somebody is while he has them.
 *
 * The error tables were solved, not guessed: for every archetype and level a bot played duels against generated people until the win rate
 * met design/GAME_DESIGN.md. If the combat rules change, change `error` first. It moves the win rate without changing how a man feels.
 */
import { clamp, lerp } from '../core/math';
import type { ArchetypeId } from '../types/common';
import type { Posture, Traits, Zone } from '../types/duel';
import type { EnemySkill } from '../types/enemies';

/** The levels the tables are written for. */
export const ANCHORS = [1, 8, 18, 30, 42, 50] as const;
export type Table = readonly [number, number, number, number, number, number];

/** Reads a table at any level. */
export function read(table: Table, level: number): number {
  const l = clamp(level, 1, 50);
  let i = 1;
  while (i < ANCHORS.length - 1 && l > (ANCHORS[i] as number)) i++;
  const [a, b] = [ANCHORS[i - 1] as number, ANCHORS[i] as number];
  return lerp(table[i - 1] as number, table[i] as number, (l - a) / (b - a));
}

/** Signal to shot in seconds for somebody with no particular character. Forty-nine levels are worth a third of a second, no more. */
const PACE: Table = [1.3, 1.17, 1.08, 1.02, 0.97, 0.94];

export interface Sheet {
  /** Multiplies the ordinary pace. */
  pace: number;
  /** How much his pace varies from one exchange to the next, as a share of it. */
  spread: number;
  /** Shares of that time spent reacting and drawing. The rest he aims. */
  split: readonly [number, number];
  /** How far off his shots land, in units at 20 paces. */
  error: Table;
  /** Where he shoots: weight at level 1, weight at level 50. */
  aims: Partial<Record<Zone, readonly [number, number]>>;
  /** What sort of talent it takes, added to what his level gives him. Shown on his profile, and nothing more. */
  lean: Partial<EnemySkill>;
  style: Posture;
  traits(level: number): Traits;
}

const k = (level: number): number => (clamp(level, 1, 50) - 1) / 49;
const calm = (from: number, to: number) => (level: number): Traits => ({ composure: lerp(from, to, k(level)) });

export const SHEETS: Record<ArchetypeId, Sheet> = {
  drunk: { pace: 0.93, spread: 0.32, split: [0.38, 0.3], error: [35, 19.5, 13.5, 9, 7.5, 7], style: 'drunk',
    aims: { chest: [2, 4], stomach: [2, 3], leg: [3, 1], offArm: [1, 0.5], gunArm: [1, 1], hat: [1, 0.3], head: [0, 1] },
    lean: { reaction: -0.12, accuracy: -0.08, steadiness: -0.2, nerve: 0.15, cunning: -0.08 },
    traits: (l) => ({ sway: lerp(15, 22, k(l)), composure: 0.45 }) },
  kid: { pace: 0.85, spread: 0.2, split: [0.28, 0.36], error: [55, 38, 31, 25.5, 19.5, 17], style: 'coiled',
    aims: { chest: [3, 5], stomach: [1, 1], head: [1, 2], leg: [2, 0.5], gunArm: [1, 1] },
    lean: { reaction: 0.2, draw: 0.18, accuracy: -0.2, nerve: -0.22, steadiness: -0.12 },
    traits: () => ({}) },
  outlaw: { pace: 0.93, spread: 0.2, split: [0.27, 0.36], error: [50, 30, 27, 22.5, 14.5, 12.5], style: 'slouched',
    aims: { chest: [3, 4], stomach: [2, 2], leg: [2, 1], gunArm: [1, 1], head: [0, 1] },
    lean: { draw: 0.06, accuracy: -0.06, cunning: 0.08, nerve: -0.04 },
    traits: calm(0.15, 0.4) },
  gunslinger: { pace: 0.96, spread: 0.16, split: [0.28, 0.36], error: [42, 30, 28, 25.5, 19, 16.5], style: 'coiled',
    aims: { chest: [3, 6], stomach: [3, 3], leg: [1, 0] },
    lean: { reaction: 0.08, draw: 0.08, cunning: -0.08 },
    traits: calm(0.25, 0.6) },
  showman: { pace: 1.04, spread: 0.17, split: [0.2, 0.22], error: [66, 31, 25.5, 21, 14.5, 13], style: 'swaggering',
    aims: { chest: [3, 5], head: [0.5, 1.5], hat: [2, 1], stomach: [1, 1], gunArm: [1, 1] },
    lean: { cunning: 0.2, draw: 0.08, steadiness: -0.08, nerve: -0.06 },
    traits: calm(0.2, 0.5) },
  heavy: { pace: 1.16, spread: 0.18, split: [0.3, 0.36], error: [58, 43, 40, 34, 25.5, 22.5], style: 'slouched',
    aims: { chest: [2, 5], stomach: [4, 4], leg: [2, 0.5] },
    lean: { reaction: -0.14, draw: -0.14, steadiness: 0.16, nerve: 0.14, cunning: -0.08 },
    traits: (l) => ({ armor: { chest: 1 }, composure: lerp(0.55, 0.8, k(l)), lastBreath: lerp(0, 0.2, k(l)) }) },
  bountyhunter: { pace: 0.96, spread: 0.17, split: [0.3, 0.32], error: [33, 10, 5, 4, 3.2, 3], style: 'upright',
    aims: { gunArm: [4, 5], leg: [3, 1], offArm: [1, 0], stomach: [1, 4], chest: [0, 1.5] },
    lean: { accuracy: 0.08, cunning: 0.14, draw: -0.06 },
    traits: calm(0.35, 0.7) },
  trickshooter: { pace: 0.9, spread: 0.16, split: [0.26, 0.34], error: [48, 14, 7, 5, 3.4, 3], style: 'swaggering',
    aims: { gunArm: [3, 5], hat: [2, 0.5], gun: [2, 1], leg: [1, 0.5], stomach: [0, 1.5], chest: [0, 1.5] },
    lean: { accuracy: 0.18, draw: 0.05, cunning: 0.06, nerve: -0.06 },
    traits: calm(0.3, 0.6) },
  sheriff: { pace: 1.03, spread: 0.06, split: [0.3, 0.34], error: [37, 24, 16.5, 14.5, 11, 10], style: 'upright',
    aims: { chest: [2, 5], stomach: [2, 2], gunArm: [2, 2], leg: [2, 0.5] },
    lean: { steadiness: 0.12, nerve: 0.1, cunning: -0.2 },
    traits: calm(0.5, 0.85) },
  gambler: { pace: 1, spread: 0.14, split: [0.3, 0.32], error: [39, 26, 23.5, 19.5, 14, 12.5], style: 'swaggering',
    aims: { chest: [3, 5], stomach: [2, 2], gunArm: [1, 1], leg: [1, 0.5] },
    lean: { cunning: 0.16, nerve: 0.1, draw: -0.04 },
    traits: calm(0.3, 0.65) },
  preacher: { pace: 1.1, spread: 0.24, split: [0.32, 0.32], error: [31, 22, 18, 13.5, 10, 9], style: 'stiff',
    aims: { chest: [4, 6], head: [0.5, 2], stomach: [1, 0.5], leg: [2, 0] },
    lean: { reaction: -0.12, draw: -0.1, accuracy: 0.2, nerve: 0.25, steadiness: 0.15 },
    traits: () => ({ composure: 1 }) },
  veteran: { pace: 0.98, spread: 0.12, split: [0.22, 0.36], error: [40, 26.5, 22, 17.5, 12, 10.4], style: 'slouched',
    aims: { chest: [3, 5], stomach: [2, 2], gunArm: [2, 2], leg: [1, 0.5] },
    lean: { reaction: 0.12, nerve: 0.16, steadiness: 0.06 },
    traits: (l) => ({ composure: lerp(0.65, 0.92, k(l)), lastBreath: lerp(0, 0.15, k(l)) }) },
  duelist: { pace: 1.02, spread: 0.13, split: [0.26, 0.32], error: [53, 38, 26, 24, 21.5, 20.5], style: 'upright',
    aims: { chest: [2, 5], gunArm: [2, 1.5], stomach: [2, 1], leg: [2, 0.5], head: [0, 0.8] },
    lean: { accuracy: 0.1, draw: 0.1, steadiness: -0.05, nerve: -0.1 },
    traits: calm(0.25, 0.5) },
  marksman: { pace: 1, spread: 0.2, split: [0.28, 0.3], error: [52, 31, 22, 12.5, 9, 8.2], style: 'stiff',
    aims: { chest: [3, 5], head: [0.5, 1.5], stomach: [1, 1], gunArm: [1, 1] },
    lean: { accuracy: 0.2, draw: -0.14, steadiness: 0.1, reaction: -0.05 },
    traits: calm(0.35, 0.7) },
};

/** Seconds from signal to shot on an ordinary day. */
export const paceOf = (archetype: ArchetypeId, level: number): number => read(PACE, level) * SHEETS[archetype].pace;
export const errorOf = (archetype: ArchetypeId, level: number): number => read(SHEETS[archetype].error, level);

const TALENTS = ['reaction', 'draw', 'accuracy', 'steadiness', 'nerve', 'cunning'] as const satisfies readonly (keyof EnemySkill)[];
/** What is expected of somebody of this trade and level. People differ from it by a little, see people.ts. */
export function talentOf(archetype: ArchetypeId, level: number): EnemySkill {
  const base = lerp(0.14, 0.88, k(level));
  const lean = SHEETS[archetype].lean;
  return Object.fromEntries(TALENTS.map((t) => [t, clamp(base + (lean[t] ?? 0), 0.03, 1)])) as unknown as EnemySkill;
}
