// CONTRACT: turns weapon numbers (0-100) and training into the finished numbers the simulation runs on.
import { lerp } from '../core/math';
import type { CombatStats } from '../types/duel';
import type { WeaponDef } from '../types/weapons';

/** Reads a 0-100 stat as a value between "worst", "starter revolver" and "best". */
const at = (stat: number, worst: number, starter: number, best: number): number =>
  stat <= 50 ? lerp(worst, starter, stat / 50) : lerp(starter, best, (stat - 50) / 50);

/** Fractions added by training. All of it together is worth less than half a second of practice. */
export interface Training { draw: number; steady: number; precision: number; grip: number; nerve: number; reload: number; tough: number }
export const UNTRAINED: Training = { draw: 0, steady: 0, precision: 0, grip: 0, nerve: 0, reload: 0, tough: 0 };

export function combatStats(weapon: WeaponDef, training: Training = UNTRAINED): CombatStats {
  const s = weapon.stats;
  return {
    drawTime: at(s.draw, 0.5, 0.36, 0.23) * (1 - training.draw),
    spread: at(s.accuracy, 11, 7, 3.2) * (1 - training.precision),
    hipSpread: at(s.handling, 52, 40, 28) * (1 - training.precision * 0.5),
    focusTime: at(s.handling, 1.15, 0.8, 0.5) * (1 - training.steady * 0.5),
    sway: at(s.steadiness, 10, 6.4, 2.8) * (1 - training.steady),
    aimSpeed: at(s.handling, 0.86, 1, 1.12),
    recoil: at(s.control, 1, 0.55, 0.15) * (1 - training.grip),
    range: at(s.range, 13, 22, 42),
    power: at(s.power, 0.8, 1, 1.4),
    nerveTime: 0.95 * (1 - training.nerve * 0.6),
    nerveHold: 2.6 * (1 + training.nerve * 1.5),
    toughness: training.tough,
    reloadTime: at(s.reload, 2.9, 2.1, 1.1) * (1 - training.reload),
    passive: weapon.passive.id,
  };
}
