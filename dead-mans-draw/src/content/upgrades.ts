// CONTRACT: `UPGRADES` and `trainingOf`. What a gunslinger can be taught, what it costs, and what it is worth.
// No single number moves by more than about 18 %: a good thumb is always worth more than a full purse.
import { UNTRAINED, type Training } from '../combat/stats';

export interface UpgradeDef {
  id: string;
  name: string;
  blurb: string;
  tier: 1 | 2 | 3;
  /** Levels bought in total, of anything, before somebody will teach this. */
  needs: number;
  /** Price of level 1, 2, 3... */
  costs: readonly number[];
  /** What each level is worth, as a fraction. */
  worth: readonly number[];
  /** The combat number it feeds. Left out: it earns its keep outside the duel. */
  feeds?: keyof Training;
  /** The effect in plain words. */
  says(worth: number): string;
}

const pct = (v: number): string => `${Math.round(v * 100)} %`;
/** How much of `Training.tough` reaches a wound, see src/combat/duel.ts. */
const TOUGH_REACHES = 0.6;

const FIRST = [150, 500, 1400, 3200, 5500];
const SECOND = [300, 900, 2200, 4200, 6000];
const THIRD = [600, 1500, 3000, 4800, 6000];

export const UPGRADES: readonly UpgradeDef[] = [
  { id: 'quick-draw', name: 'Quick Draw', blurb: 'Two hundred times a day in front of a mirror. The mirror always loses.', tier: 1, needs: 0, costs: FIRST, worth: [0.04, 0.07, 0.1, 0.125, 0.15], feeds: 'draw',
    says: (v) => `The gun clears the holster ${pct(v)} sooner.` },
  { id: 'steady-hand', name: 'Steady Hand', blurb: 'Hold a full cup at arm’s length. When it stops spilling, start again with whiskey.', tier: 1, needs: 0, costs: FIRST, worth: [0.05, 0.09, 0.125, 0.155, 0.18], feeds: 'steady',
    says: (v) => `The barrel wanders ${pct(v)} less, and settles ${pct(v / 2)} sooner.` },
  { id: 'eagle-eye', name: 'Eagle Eye', blurb: 'Read the brand on a cow. Then a smaller cow.', tier: 1, needs: 0, costs: FIRST, worth: [0.05, 0.09, 0.125, 0.155, 0.18], feeds: 'precision',
    says: (v) => `Your shot circle is ${pct(v)} tighter.` },
  { id: 'iron-grip', name: 'Iron Grip', blurb: 'Hold it like it owes you money.', tier: 2, needs: 3, costs: SECOND, worth: [0.05, 0.09, 0.125, 0.155, 0.18], feeds: 'grip',
    says: (v) => `${pct(v)} less of the kick is left when the next exchange starts.` },
  { id: 'cold-blooded', name: 'Cold Blooded', blurb: 'Count the flies. Count the exits. Do not count the hours.', tier: 2, needs: 3, costs: SECOND, worth: [0.03, 0.055, 0.08, 0.1, 0.12], feeds: 'nerve',
    says: (v) => `Your nerve steadies ${pct(v * 0.6)} sooner and holds ${pct(v * 1.5)} longer.` },
  { id: 'reload', name: 'Reload Training', blurb: 'Six rounds, two fingers, no looking.', tier: 2, needs: 3, costs: SECOND, worth: [0.05, 0.09, 0.125, 0.155, 0.18], feeds: 'reload',
    says: (v) => `Rounds go in ${pct(v)} faster.` },
  { id: 'toughness', name: 'Toughness', blurb: 'Some of it is leather. Most of it is spite.', tier: 3, needs: 9, costs: THIRD, worth: [0.09, 0.16, 0.22, 0.265, 0.3], feeds: 'tough',
    says: (v) => `Wounds that do not kill hurt ${pct(v * TOUGH_REACHES)} less.` },
  { id: 'silver-tongue', name: 'Silver Tongue', blurb: 'The clerk can add. You can add better, and you lean on the desk.', tier: 3, needs: 9, costs: THIRD, worth: [0.03, 0.055, 0.08, 0.1, 0.12],
    says: (v) => `Bounties pay ${pct(v)} more.` },
  { id: 'light-fingers', name: 'Light Fingers', blurb: 'He will not be needing that where he is going.', tier: 3, needs: 9, costs: THIRD, worth: [0.05, 0.09, 0.12, 0.15, 0.18],
    says: (v) => `${pct(v)} better odds that a beaten outlaw leaves something behind.` },
];

export const upgradeById = (id: string): UpgradeDef | undefined => UPGRADES.find((u) => u.id === id);
export const worthOf = (id: string, levels: Record<string, number>): number => upgradeById(id)?.worth[(levels[id] ?? 0) - 1] ?? 0;

/** Bought levels as the fractions `combatStats` wants. */
export function trainingOf(levels: Record<string, number>): Training {
  const t = { ...UNTRAINED };
  for (const u of UPGRADES) if (u.feeds) t[u.feeds] = worthOf(u.id, levels);
  return t;
}
