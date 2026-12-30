/** What a beaten outlaw leaves behind: one of the things he had on him. */
import { BOSSES } from '../content/world';
import { ITEMS, itemById } from '../content/items';
import { SKINS, WEAPONS } from '../content/weapons';
import { worthOf } from '../content/upgrades';
import type { Rng } from '../core/rng';
import type { Rarity } from '../types/common';
import type { EnemyProfile } from '../types/enemies';
import type { Profile } from '../types/profile';
import type { Drop, Reward } from '../types/systems';
import type { Facts } from './facts';
import { give, owns, rewardOf, rewardRarity } from './goods';
import { fits } from './newlife';
import { legendCard, unworn } from './people';
import type { Backstage } from './state';

/** How readily each kind of thing changes hands. Zero: never by chance. */
const EASE: Record<Rarity, number> = { common: 10, uncommon: 7, rare: 4, epic: 2, legendary: 0, boss: 0 };
/** Chance that anything drops at all, by how much of a somebody he was. */
const CHANCE: Record<Rarity, number> = { common: 0.3, uncommon: 0.38, rare: 0.5, epic: 0.7, legendary: 1, boss: 0.6 };
/** Added for every win that left nothing behind. */
const PATIENCE = 0.14;
/** Everybody carries more than they wear. */
const SADDLEBAG = 0.35;

const weigh = (p: Profile, r: Reward): number => {
  if (r.kind === 'coins') return 0;
  const item = itemById(r.id);
  return EASE[rewardRarity(r)] * (owns(p, r) ? 0.12 : 1) * (item && !fits(item, p.appearance.body) ? 0.35 : 1) * (r.kind === 'weapon' ? 0.4 : r.kind === 'skin' ? 0.6 : 1);
};

/** The things on him that may change hands. What you arrived with and what only one person can give are not among them. */
export function pockets(e: EnemyProfile): Reward[] {
  const out: Reward[] = [];
  const from = (source: string | undefined): boolean => source === 'loot' || source === 'shop';
  for (const id of Object.values(e.appearance.items)) if (id && from(itemById(id)?.source)) out.push({ kind: 'item', id });
  if (from(WEAPONS.find((w) => w.id === e.weaponId)?.source)) out.push({ kind: 'weapon', id: e.weaponId });
  if (e.skinId && from(SKINS.find((s) => s.id === e.skinId)?.source)) out.push({ kind: 'skin', id: e.skinId });
  return out;
}

/** Loot the player does not have yet, wherever it is; things nobody wears come first. */
function saddlebag(p: Profile, rng: Rng, level: number): Reward | null {
  const nobody = new Set(unworn(p.worldSeed));
  const all = [...ITEMS, ...SKINS, ...WEAPONS].filter((x) => x.source === 'loot').map((x) => rewardOf(x.id)).filter((r): r is Exclude<Reward, { kind: 'coins' }> => r !== null && !owns(p, r));
  const fine = (r: Rarity): number => (r === 'epic' ? Math.min(1, level / 30) : r === 'rare' ? Math.min(1, level / 15) : 1);
  const pool = all.filter((r) => weigh(p, r) > 0 && fine(rewardRarity(r)) > 0.2);
  return pool.length ? rng.weighted(pool, (r) => weigh(p, r) * fine(rewardRarity(r)) * (nobody.has(r.id) ? 4 : 1)) : null;
}

export function loot(p: Profile, back: Backstage, f: Facts, rng: Rng): Drop[] {
  const { enemy: e, encounter } = f;
  if (!f.win || encounter.mode === 'practice') return [];

  // A boss gives his own things, one each time he is beaten, in the order he would mind least.
  if (e.bossId) {
    const next = BOSSES.find((b) => b.id === e.bossId)?.rewards.map(rewardOf).find((r) => r !== null && !owns(p, r));
    if (next) return [give(p, next, true)];
  }
  if (e.kind === 'legendary' && f.firstWin) {
    const prize = rewardOf(legendCard(e.legendKey ?? e.id.slice(7))?.reward ?? '');
    if (prize) return [give(p, prize, true)];
  }

  const promised = f.firstWin && e.kind !== 'drifter';
  const share = encounter.mode === 'frontier' ? 1 : 0.6;
  const chance = promised ? 1 : (CHANCE[e.rarity] + back.dry * PATIENCE) * share + worthOf('light-fingers', p.upgrades);
  if (!rng.chance(chance)) { back.dry += 1; return []; }

  const worn = pockets(e).filter((r) => weigh(p, r) > 0);
  const news = worn.some((r) => !owns(p, r));
  const bag = !news && (worn.length === 0 || rng.chance(SADDLEBAG)) ? saddlebag(p, rng, e.level) : null;
  const pick = bag ?? (worn.length ? rng.weighted(worn, (r) => weigh(p, r)) : null);
  if (!pick) { back.dry += 1; return []; }
  back.dry = 0;
  return [give(p, pick, promised)];
}
