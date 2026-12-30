import { combatStats, DuelSim } from '../../src/combat';
import type { Brain, DuelConfig, DuelEvent, DuelRules, ExchangePlan, Traits } from '../../src/types/duel';
import { STANDARD_RULES } from '../../src/types/duel';
import type { WeaponDef } from '../../src/types/weapons';

export const PLAIN: WeaponDef = {
  id: 'test', name: 'Test', class: 'standard', rarity: 'common', blurb: '', voice: 'standard', flash: 'standard', source: 'start',
  stats: { draw: 50, accuracy: 50, steadiness: 50, control: 50, handling: 50, range: 50, power: 50, reload: 50 },
  passive: { id: 'none', name: '', text: '' }, look: { shape: 'army', metal: '#777', grip: '#532', accent: '#a83', engraving: 0, barrel: 24 },
};
export const plan = (over: Partial<ExchangePlan> = {}): ExchangePlan => ({ reaction: 0.6, drawTime: 0.5, aimTime: 0.9, target: 'chest', error: 40, fakes: [], tricks: [], ...over });
export const brain = (...plans: Partial<ExchangePlan>[]): Brain => ({ plan: (v) => plan(plans[Math.min(v.exchange - 1, plans.length - 1)] ?? {}) });

export function duel(over: { seed?: number; brain?: Brain; traits?: Traits; rules?: Partial<DuelRules>; distance?: number; trigger?: 'release' | 'button'; player?: Partial<DuelConfig['player']>; assist?: number } = {}): { sim: DuelSim; log: DuelEvent[]; cfg: DuelConfig } {
  const cfg: DuelConfig = {
    seed: over.seed ?? 7, distance: over.distance ?? 20, signal: 'bell', rules: { ...STANDARD_RULES, ...over.rules },
    aim: { sensitivity: 1.4, assist: over.assist ?? 0, trigger: over.trigger ?? 'release' },
    player: { name: 'You', body: 'male', build: 'average', hasHat: true, stats: combatStats(PLAIN), traits: {}, ...over.player },
    enemy: { name: 'Him', body: 'male', build: 'average', hasHat: true, stats: combatStats(PLAIN), traits: over.traits ?? {}, brain: over.brain ?? brain({}) },
  };
  const sim = new DuelSim(cfg);
  const log: DuelEvent[] = [];
  sim.events.onAny((e) => log.push(e));
  return { sim, log, cfg };
}
/** Runs until `when` is true, or fails. */
export function until(sim: DuelSim, when: () => boolean, limit = 30): void {
  for (let t = 0; t < limit; t += 1 / 120) { if (when()) return; sim.advance(1 / 120); }
  throw new Error(`waited ${limit}s in phase ${sim.phase}, player ${sim.player.state}, enemy ${sim.enemy.state}`);
}
export const of = <T extends DuelEvent['type']>(log: DuelEvent[], type: T): Extract<DuelEvent, { type: T }>[] => log.filter((e) => e.type === type) as Extract<DuelEvent, { type: T }>[];
