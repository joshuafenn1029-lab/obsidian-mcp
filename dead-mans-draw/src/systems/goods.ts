/** Things that change hands: what they are called, what they fetch, and how they are given. */
import { itemById } from '../content/items';
import { skinById, WEAPONS } from '../content/weapons';
import type { CosmeticItem } from '../types/appearance';
import type { Rarity } from '../types/common';
import type { Profile } from '../types/profile';
import type { Drop, Reward } from '../types/systems';
import type { WeaponDef, WeaponSkin } from '../types/weapons';

export const money = (n: number): string => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ',');

export type Thing = { kind: 'item'; def: CosmeticItem } | { kind: 'weapon'; def: WeaponDef } | { kind: 'skin'; def: WeaponSkin };
export function thing(id: string): Thing | null {
  const item = itemById(id);
  if (item) return { kind: 'item', def: item };
  const weapon = WEAPONS.find((w) => w.id === id);
  if (weapon) return { kind: 'weapon', def: weapon };
  const skin = skinById(id);
  return skin ? { kind: 'skin', def: skin } : null;
}
export const rewardOf = (id: string): Reward | null => { const t = thing(id); return t && { kind: t.kind, id }; };
export const rewardName = (r: Reward): string => (r.kind === 'coins' ? `${money(r.amount)} coins` : (thing(r.id)?.def.name ?? 'Something wrapped in cloth'));
export const rewardRarity = (r: Reward): Rarity => (r.kind === 'coins' ? 'common' : (thing(r.id)?.def.rarity ?? 'common'));

export const owns = (p: Profile, r: Reward): boolean =>
  r.kind === 'item' ? p.owned.includes(r.id) : r.kind === 'weapon' ? p.weapons.owned.includes(r.id) : r.kind === 'skin' ? p.skins.includes(r.id) : false;

const SECOND_HAND: Record<Rarity, number> = { common: 15, uncommon: 35, rare: 90, epic: 220, legendary: 600, boss: 400 };
/** What the general store gives for a second one. */
export function salvageOf(r: Exclude<Reward, { kind: 'coins' }>): number {
  return Math.round(SECOND_HAND[rewardRarity(r)] * (r.kind === 'weapon' ? 3 : r.kind === 'skin' ? 1.5 : 1));
}

/** Money in. Everything earned goes through here, so the ledger always adds up. */
export function earn(p: Profile, amount: number): void {
  const n = Math.max(0, Math.round(amount));
  p.coins += n;
  p.stats.coinsEarned += n;
}
/** Money out, if there is enough. */
export function spend(p: Profile, amount: number): boolean {
  if (p.coins < amount) return false;
  p.coins -= amount;
  p.stats.coinsSpent += amount;
  return true;
}

/** Hands something over. A second one becomes coins on the spot, and says so. */
export function give(p: Profile, reward: Reward, guaranteed = false): Drop {
  const drop: Drop = { reward, name: rewardName(reward), rarity: rewardRarity(reward), isNew: true, ...(guaranteed ? { guaranteed } : {}) };
  if (reward.kind === 'coins') { earn(p, reward.amount); return drop; }
  if (owns(p, reward)) {
    const salvage = salvageOf(reward);
    earn(p, salvage);
    return { ...drop, isNew: false, salvage };
  }
  if (reward.kind === 'item') p.owned.push(reward.id);
  else if (reward.kind === 'weapon') p.weapons.owned.push(reward.id);
  else p.skins.push(reward.id);
  if (!p.fresh.includes(reward.id)) p.fresh.push(reward.id);
  return drop;
}
