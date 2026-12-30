/**
 * What the passives of the revolvers do, all of it, in numbers. Small and conditional: skill stays first.
 * Heavy slug, cold steel and long eye belong to the gun and work for whoever holds it. The others need a thumb, so only the player has them.
 */
import type { CombatStats, DuelResult } from '../types/duel';
import type { PassiveId } from '../types/weapons';

/** hair-trigger: circle of a shot from the hip. */
export const HAIR_TRIGGER = 0.62;
/** heavy-slug: trauma of wounds that do not kill. */
export const HEAVY_SLUG = 1.5;
/** cold-steel: how much of being hit reaches the aim. */
export const COLD_STEEL = 0.5;
/** long-eye: how much of what distance adds to the circle is left. */
export const LONG_EYE = 2 / 3;
/** second-wind: time until the nerve is steady, from the second exchange on. */
export const SECOND_WIND = 0.65;
/** lucky-seven: how often, and how big the circle is until the first shot of that duel is fired. */
export const LUCKY_ODDS = 1 / 7;
export const LUCKY_CIRCLE = 0.5;
/** marked-card: draw time in the one exchange the card names. */
export const MARKED_CARD = 0.8;
/** fanning: speed of the thumb (units a second, smoothed) that counts as a big move, and how much faster the circle closes after one. */
export const WHIP_SPEED = 230;
export const WHIP_HAND = 4 / 3;
/** reckoning: how much faster the next shot settles after being hit. */
export const RECKONING = 2;
/** widowmaker: extra trauma of a shot with a fully closed circle, and how long after the signal it still counts. */
export const TILL_DEATH = 0.5;
export const TILL_DEATH_WINDOW = 3;
/** gravedigger: nerve in the duel after a clean kill. Held long enough to outlast any wait. */
export const SIX_FEET = { nerveTime: 0.6, nerveHold: 3 };

/** What the revolver adds to the pay: multiply the bounty, and separately the small bonuses for fine shooting, by these. */
export function payoutBonus(passive: PassiveId, result: Pick<DuelResult, 'outcome' | 'how'>): { bounty: number; style: number } {
  const won = result.outcome === 'win';
  return {
    bounty: passive === 'mercy' && won && (result.how === 'yielded' || result.how === 'outlasted') ? 1.1 : 1,
    style: passive === 'crowd-pleaser' && won ? 1.25 : 1,
  };
}

/** One bullet, one body. */
export const cleanKill = (r: Pick<DuelResult, 'outcome' | 'how' | 'shots'>): boolean => r.outcome === 'win' && r.how === 'killed' && r.shots === 1;

/** The player's numbers for the next duel, given how the last one ended. Without a passive that remembers, they come back untouched. */
export function carryOver(stats: CombatStats, last: Pick<DuelResult, 'outcome' | 'how' | 'shots'> | null): CombatStats {
  if (stats.passive !== 'gravedigger' || !last || !cleanKill(last)) return stats;
  return { ...stats, nerveTime: stats.nerveTime * SIX_FEET.nerveTime, nerveHold: stats.nerveHold * SIX_FEET.nerveHold };
}
