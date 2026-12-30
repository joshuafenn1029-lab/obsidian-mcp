/** The reward on your own head, and what people call you because of it. */
import { RARITIES } from '../types/common';
import type { Rank } from '../types/systems';
import type { Facts } from './facts';

const TITLES: readonly [string, number][] = [
  ['Nobody', 0], ['Stranger', 30], ['Trouble', 200], ['Quick Hand', 600], ['Gunhand', 1400], ['Name in the Paper', 3000],
  ['Wanted', 6000], ['Notorious', 11000], ['Most Wanted', 18000], ['Legend', 28000], ['Dead Man', 42000],
];
export function rankOf(notoriety: number): Rank {
  let index = TITLES.length - 1;
  while (index > 0 && notoriety < TITLES[index]![1]) index -= 1;
  return { title: TITLES[index]![0], index, from: TITLES[index]![1], to: TITLES[index + 1]?.[1] ?? null };
}

/** Beating somebody new, and somebody important, is what people talk about. */
export function fame(f: Facts): number {
  if (!f.win) return 0;
  const { enemy: e } = f;
  const share = !f.firstWin ? 0.05 : e.kind === 'boss' || e.kind === 'legendary' ? 1 : e.kind === 'outlaw' ? 0.5 : 0.15 + 0.05 * RARITIES.indexOf(e.rarity);
  return Math.max(1, Math.round(e.bounty * share * (f.encounter.mode === 'frontier' ? 1 : 0.5)));
}
