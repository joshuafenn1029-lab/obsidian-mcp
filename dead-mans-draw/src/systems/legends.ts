/** When a campfire story comes true. The people are in src/enemies/legends.ts; their riddles describe these conditions. */
import { LEGENDS } from '../enemies';
import type { Rng } from '../core/rng';
import type { Profile } from '../types/profile';
import { TERRITORIES } from '../content/world';
import { postersBeaten } from './counts';
import type { Facts } from './facts';
import type { Backstage } from './state';

/** The player's own clock, minutes since midnight. */
interface Now { minute: number }
const between = (now: Now, from: number, to: number): boolean => (from <= to ? now.minute >= from && now.minute < to : now.minute >= from || now.minute < to);
const at = (h: number, m = 0): number => h * 60 + m;
const flag = (key: string): string => `called.${key}`;

const CALLS: Record<string, (p: Profile, now: Now) => boolean> = {
  'gideon-ash': (p) => p.stats.bestStreak >= 10,
  'dorothea-vance': (p) => Boolean(p.seen[flag('dorothea-vance')]),
  'cornelius-selvage': (_p, now) => between(now, at(23, 30), at(1)),
  'odalie-broussard': (p) => TERRITORIES.some((t) => postersBeaten(p, t.id) >= t.posters),
  'domingo-alba': (_p, now) => between(now, at(4, 30), at(7, 30)),
  'tobias-noon': (p) => p.stats.deadMansDraws >= 3,
  'enoch-loam': (p) => p.stats.killed >= 40,
  'josiah-freeland': (p) => p.stats.spared >= 25,
  'ottilie-krantz': (p) => p.stats.headshots >= 25,
  'mag-pye': (p) => p.stats.losses >= 15,
  'mei-yuen': (p) => p.stats.fastestShot !== null && p.stats.fastestShot < 0.75,
  'auguste-pettibone': (p) => p.stats.untouched >= 20,
};
export const hasCall = (key: string): boolean => key in CALLS;
/** A legend added later turns up for anybody with a career, until somebody writes down what calls him. */
const someday = (p: Profile): boolean => p.stats.wins >= 60;

/** Things only a duel can tell are written down when they happen. */
export function noteCalls(p: Profile, f: Facts): void { if (f.wrongHand) p.seen[flag('dorothea-vance')] = true; }

/** Everybody whose condition is true at this moment. */
export const called = (p: Profile, now: Now): string[] => LEGENDS.filter((l) => (CALLS[l.key] ?? someday)(p, now)).map((l) => l.key);

/** Duels between two legends, at the very least. */
const REST = 3;
/** Whether the next stranger in the street is one of them. Unbeaten ones come first; a beaten one drops by once in a long while. */
export function legendAppears(p: Profile, back: Backstage, now: Now, rng: Rng): string | null {
  // Never the first person you meet, and never two in a row.
  if (p.stats.wins < 5 || back.sinceLegend < REST) return null;
  const ready = called(p, now);
  const open = ready.filter((key) => !p.registry[`legend-${key}`]?.wins);
  if (open.length && rng.chance(Math.min(0.5, 0.14 + (back.sinceLegend - REST) * 0.03))) return rng.pick(open);
  return !open.length && ready.length && rng.chance(0.02) ? rng.pick(ready) : null;
}
