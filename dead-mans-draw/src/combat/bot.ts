/** A thumb made of numbers: plays a duel through the same input methods a person uses. For tests and balancing. */
import { Rng } from '../core/rng';
import { centerOf } from '../rig/hit';
import type { DuelResult, HitPart, Zone } from '../types/duel';
import type { DuelSim } from './duel';

export interface BotSkill {
  /** Seconds into the standoff when it grips. */
  gripAt: number;
  /** Signal to pull. */
  reaction: number;
  /** Seconds spent aiming after the gun is level. */
  aimTime: number;
  /** Pixels per second its thumb can travel. */
  speed: number;
  /** Units it misplaces the sights by, standard deviation. */
  error: number;
  target: Zone;
  /** Pulls this long into the standoff instead of waiting. */
  jumpsAt?: number;
}
export const AVERAGE_THUMB: BotSkill = { gripAt: 0.9, reaction: 0.32, aimTime: 0.55, speed: 620, error: 7, target: 'chest' };

const PARTS: Partial<Record<Zone, HitPart>> = { head: 'head', chest: 'chest', stomach: 'stomach', leg: 'legF', hat: 'hat', gun: 'gun' };

export function runBot(sim: DuelSim, skill: BotSkill = AVERAGE_THUMB, limit = 90): DuelResult {
  const rng = new Rng(sim.cfg.seed).fork('bot');
  const h = 1 / 60;
  let off = { x: 0, y: 0 };
  let level = 0;
  let jumped = false;
  sim.begin();
  for (let t = 0; t < limit && !sim.result; t += h) {
    const p = sim.player;
    if (sim.phase === 'standoff') {
      level = 0;
      if (!sim.gripping && sim.phaseT > skill.gripAt) { sim.press(); off = { x: rng.normal(0, skill.error), y: rng.normal(0, skill.error) }; }
      if (skill.jumpsAt !== undefined && !jumped && sim.phaseT > skill.jumpsAt) { jumped = true; sim.press(); sim.move(0, -40); }
    } else if (sim.phase === 'draw') {
      if (!sim.gripping && p.state === 'waiting') sim.press();
      if (p.state === 'hover' && (sim.sinceSignal ?? 0) >= skill.reaction) sim.move(0, -10);
      else if (p.state === 'drawing' || p.state === 'aiming') {
        const hand = sim.enemy.hand;
        const part = skill.target === 'gunArm' ? (hand === 'N' ? 'armN' : 'armF') : skill.target === 'offArm' ? (hand === 'N' ? 'armF' : 'armN') : (PARTS[skill.target] ?? 'chest');
        const shapes = sim.enemy.shapes();
        const mid = sim.enemy.toWorld(centerOf(shapes, part) ?? centerOf(shapes, 'chest') ?? { x: 0, y: -160 });
        const dx = mid.x + off.x - sim.aim.x;
        const dy = mid.y + off.y - sim.aim.y;
        const far = Math.hypot(dx, dy);
        const step = Math.min(far * 0.35, skill.speed * h);
        if (sim.aim.ready > 0 && far > 0.5) sim.move((dx / far) * step, (dy / far) * step);
        if (p.state === 'aiming' && (level += h) >= skill.aimTime) sim.release();
      }
    } else if (sim.phase === 'aftermath' && sim.gripping) sim.release();
    sim.advance(h);
  }
  if (!sim.result) throw new Error(`the duel never ended (phase ${sim.phase}, exchange ${sim.exchange}, player ${sim.player.state}, enemy ${sim.enemy.state})`);
  return sim.result;
}
