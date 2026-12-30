// CONTRACT: `MODES`. The ways to play, what opens them, and the numbers they run on.
import type { ModeDef, ModeId } from '../types/modes';
import type { Profile } from '../types/profile';

export interface ModeRule extends ModeDef { opens(p: Profile): boolean }

const beaten = (p: Profile): number => Object.values(p.bosses).filter((b) => (b?.beaten ?? 0) > 0).length;
const always = (): boolean => true;

export const MODES: readonly ModeRule[] = [
  { id: 'frontier', name: 'The Frontier', pitch: 'Nine territories, and nine people who think they own them.', lock: null, opens: always },
  { id: 'endless', name: 'Endless Duels', pitch: 'One after another, each a little better than the last. How many?', lock: 'Beat the Black Jackal first.', opens: (p) => Boolean(p.bosses['black-jackal']?.beaten) },
  { id: 'survival', name: 'Survival', pitch: 'Wounds stay. Bullets are counted. Take what you can find.', lock: 'Beat Ma Calloway first.', opens: (p) => Boolean(p.bosses['ma-calloway']?.beaten) },
  { id: 'distance', name: 'The Long Walk', pitch: 'Every man you beat, you take six more paces back.', lock: 'Win a duel at thirty paces first.', opens: (p) => p.stats.longestWin >= 30 },
  { id: 'closerange', name: 'Spitting Distance', pitch: 'Eight paces, five men, and somebody holding a watch.', lock: 'Win ten duels first.', opens: (p) => p.stats.wins >= 10 },
  { id: 'bossrush', name: 'Boss Rush', pitch: 'Everybody important you have ever beaten, in order, and still sore about it.', lock: 'Beat three bosses first.', opens: (p) => beaten(p) >= 3 },
  { id: 'accuracy', name: 'Shooting Gallery', pitch: 'Sixty seconds, six rounds and a reload. Bottles do not shoot back.', lock: 'Win three duels first.', opens: (p) => p.stats.wins >= 3 },
  { id: 'quickdraw', name: 'Quick-Draw Drill', pitch: 'Seven signals, one bottle, and the truth in thousandths.', lock: null, opens: always },
  { id: 'practice', name: 'Practice', pitch: 'He has promised not to shoot back.', lock: null, opens: always },
];
export const modeById = (id: ModeId): ModeRule => MODES.find((m) => m.id === id) as ModeRule;

/** How each run climbs. Fixed ladders, so a record from the first week still means something in the tenth. */
export const LADDERS = {
  /** Level of the man in round n (from 1), and the share of the bounty he is worth. */
  endless: { level: (n: number) => Math.min(50, Math.round(1 + (n - 1) * 1.6)), stake: 0.7 },
  survival: { level: (n: number) => Math.min(50, Math.round(2 + (n - 1) * 1.7)), stake: 0.8, bullets: 12 },
  distance: { level: (n: number) => Math.min(50, Math.round(3 + (n - 1) * 1.9)), stake: 0.8, from: 14, step: 6, end: 80 },
  closerange: { level: (n: number) => 3 + (n - 1) * 3, stake: 0.8, men: 5, paces: 8, wait: [1.1, 2.8] as [number, number] },
  bossrush: { stake: 1 },
} as const;
