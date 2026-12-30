// CONTRACT: `MILESTONES`. The long view: what a career adds up to, and what it leaves you with.
// Every count here can only move because of a duel, so they are always handed over where the player can see it.
import { LEGENDS } from '../enemies';
import { bossesBeaten, kindsBeaten, legendsBeaten, outlawsBeaten, postersBeaten, wall, wallsDone } from '../systems/counts';
import { ARCHETYPE_IDS, BOSS_IDS } from '../types/common';
import type { Profile } from '../types/profile';
import type { Reward } from '../types/systems';
import { itemById } from './items';
import { SKINS, WEAPONS } from './weapons';
import { TERRITORIES } from './world';

export interface MilestoneDef {
  id: string;
  name: string;
  text: string;
  goal: number;
  count(p: Profile): number;
  /** Something nobody else can give. */
  prize?: string;
  /** Paid when there is no prize. */
  coins: number;
}

const posters = TERRITORIES.reduce((n, t) => n + t.posters, 0);
const allPosters = (p: Profile): number => TERRITORIES.reduce((n, t) => n + Math.min(t.posters, postersBeaten(p, t.id)), 0);
/** The territory nearest to finished, as a share of nine. */
const nearest = (p: Profile): number => Math.max(...TERRITORIES.map((t) => { const w = wall(p, t.id); return Math.round((w.done / w.of) * 9); }));

export const MILESTONES: readonly MilestoneDef[] = [
  { id: 'ten-outlaws', name: 'Ten names crossed out', text: 'Beat ten different outlaws off the wall.', goal: 10, count: outlawsBeaten, prize: 'skin.ledger', coins: 500 },
  { id: 'first-wall', name: 'One wall finished', text: 'Beat every poster of any one territory, and its boss.', goal: 9, count: nearest, prize: 'trinket.star-tin', coins: 800 },
  { id: 'every-kind', name: 'One of everybody', text: 'Beat every kind of gunfighter there is.', goal: ARCHETYPE_IDS.length, count: kindsBeaten, prize: 'strap.bandolier-odd', coins: 1500 },
  { id: 'every-boss', name: 'The whole top row', text: 'Beat all nine bosses.', goal: BOSS_IDS.length, count: bossesBeaten, prize: 'skin.gold', coins: 4000 },
  { id: 'every-legend', name: 'Nothing left to sing about', text: 'Beat every legendary outlaw.', goal: Math.max(1, LEGENDS.length), count: legendsBeaten, prize: 'coat.caped-campfire', coins: 6000 },
  { id: 'fifty-wins', name: 'Fifty sunsets', text: 'Win fifty duels.', goal: 50, count: (p) => p.stats.wins, prize: 'neck.string-red', coins: 600 },
  { id: 'two-hundred-wins', name: 'Two hundred sunsets', text: 'Win two hundred duels.', goal: 200, count: (p) => p.stats.wins, prize: 'boots.spurred-gold', coins: 2500 },
  { id: 'thirty-outlaws', name: 'The clerk needs more ink', text: 'Beat thirty different outlaws off the wall.', goal: 30, count: outlawsBeaten, prize: 'belt.cartridge-notched', coins: 1200 },
  { id: 'sixty-outlaws', name: 'The clerk has resigned', text: 'Beat sixty different outlaws off the wall.', goal: 60, count: outlawsBeaten, prize: 'coat.duster-bone', coins: 3000 },
  { id: 'every-poster', name: 'Bare wood', text: 'Beat everybody on the wall, in all nine territories.', goal: posters, count: allPosters, prize: 'hat.tengallon-white', coins: 6000 },
  { id: 'four-walls', name: 'Room for a window', text: 'Finish the walls of four territories.', goal: 4, count: wallsDone, prize: 'vest.brocade-black', coins: 3000 },
  { id: 'ten-alive', name: 'The judge knows your name', text: 'Bring in ten outlaws alive.', goal: 10, count: (p) => p.stats.spared, prize: 'chest.badge-marshal', coins: 700 },
  { id: 'fifty-alive', name: 'The judge has named a horse after you', text: 'Bring in fifty outlaws alive.', goal: 50, count: (p) => p.stats.spared, prize: 'gloves.riding-white', coins: 2500 },
  { id: 'ten-running', name: 'Ten without a stumble', text: 'Win ten duels in a row.', goal: 10, count: (p) => p.stats.bestStreak, prize: 'bandana.scarf-white', coins: 1000 },
  { id: 'sixty-paces', name: 'From the next county', text: 'Win a duel at sixty paces or more.', goal: 60, count: (p) => p.stats.longestWin, prize: 'eyewear.spectacles-gold', coins: 1500 },
  { id: 'untouched', name: 'Not a button missing', text: 'Win forty duels without a scratch.', goal: 40, count: (p) => p.stats.untouched, prize: 'shirt.bib-black', coins: 1500 },
  { id: 'fortune', name: 'The bank sends a card', text: 'Earn twenty-five thousand coins.', goal: 25000, count: (p) => p.stats.coinsEarned, prize: 'mouth.cigar-banded', coins: 0 },
];

/** Prizes that are not in the catalogue (yet) are paid out in coins, so nothing is ever promised that cannot be given. */
export function prizeOf(m: Pick<MilestoneDef, 'prize' | 'coins'>): Reward {
  const id = m.prize;
  if (id && itemById(id)) return { kind: 'item', id };
  if (id && SKINS.some((s) => s.id === id)) return { kind: 'skin', id };
  if (id && WEAPONS.some((w) => w.id === id)) return { kind: 'weapon', id };
  return { kind: 'coins', amount: m.coins || 1000 };
}
