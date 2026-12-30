/** What a bullet does to a body, and what a hurt body can still do. */
import type { HitPart, Wounds, Zone } from '../types/duel';

/** Trauma of a wound that does not kill outright, before the weapon's power. */
export const TRAUMA: Partial<Record<Zone, number>> = { stomach: 58, gunArm: 27, offArm: 20, leg: 32, gun: 6 };

export const zoneOf = (part: HitPart, hand: 'N' | 'F'): Zone => {
  switch (part) {
    case 'armN': return hand === 'N' ? 'gunArm' : 'offArm';
    case 'armF': return hand === 'F' ? 'gunArm' : 'offArm';
    case 'legN': case 'legF': return 'leg';
    default: return part;
  }
};
export const isLethal = (zone: Zone): boolean => zone === 'head' || zone === 'chest';

export function wound(w: Wounds, part: HitPart, trauma: number): Wounds {
  const next = { ...w, trauma: Math.min(100, w.trauma + trauma) };
  if (part !== 'hat' && part !== 'gun') next[part] += 1;
  return next;
}

/** The hand he can still shoot with. Null: neither. */
export const handFor = (w: Wounds): 'N' | 'F' | null => (w.armN === 0 ? 'N' : w.armF === 0 ? 'F' : null);

/** Why somebody cannot go on although no wound killed him, or null if he can. */
export function finished(w: Wounds): 'bled-out' | 'yielded' | null {
  if (w.stomach >= 2) return 'bled-out';
  if (w.trauma >= 100) return w.stomach > 0 ? 'bled-out' : 'yielded';
  if (handFor(w) === null || (w.legN > 0 && w.legF > 0)) return 'yielded';
  return null;
}

/** Multipliers on what he could do in good health. Above 1 is worse. */
export interface Handicap { draw: number; sway: number; spread: number; nerve: number }
export function handicap(w: Wounds, hand: 'N' | 'F'): Handicap {
  const h: Handicap = { draw: 1, sway: 1 + w.trauma / 260, spread: 1, nerve: 1 };
  if (hand === 'F') { h.draw *= 1.28; h.sway *= 1.4; h.spread *= 1.3; }
  else if (w.armF > 0) { h.sway *= 1.18; h.spread *= 1.12; }
  // On one knee he is slow, but the gun rests on something.
  if (w.legN + w.legF > 0) { h.draw *= 1.22; h.nerve *= 1.15; h.sway *= 0.92; }
  if (w.stomach > 0) { h.draw *= 1.4; h.sway *= 1.6; h.spread *= 1.25; h.nerve *= 1.6; }
  return h;
}
