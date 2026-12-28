/** Piece silhouettes for pressing into wax, in a 100 x 100 box. */
import type { PieceSymbol } from 'chess.js';
import type { WorldId } from '../types/lesson';

export const EMBLEM_SHAPES: Record<Exclude<PieceSymbol, 'p' | 'q'>, string> = {
  r: 'M22 94V84L30 77L35 42L26 34V12H38V21H45V12H55V21H62V12H74V34L65 42L70 77L78 84V94Z',
  n: 'M24 94V84L33 77C33 66 42 60 45 51C38 55 32 59 24 58C16 56 14 47 19 42L34 26L33 10L45 19C66 21 78 40 72 62C70 69 68 73 69 78L77 84V94Z',
  b: 'M23 94V84L36 76C38 68 39 60 39 53L31 49V42L38 40C24 30 30 16 46 8C43 0 57 0 54 8C58 10 62 14 65 18L49 32L53 36L69 24C72 31 69 36 62 40L69 42V49L61 53C61 60 62 68 64 76L77 84V94Z',
  k: 'M23 94V84L36 76C39 66 40 58 40 51L31 47V41L38 38C27 26 32 18 46 19V13H39V5H46V-1H54V5H61V13H54V19C68 18 73 26 62 38L69 41V47L60 51C60 58 61 66 64 76L77 84V94Z',
};

/** Every seal carries the piece of whoever rules that world. */
export const WORLD_EMBLEM: Record<WorldId, keyof typeof EMBLEM_SHAPES> = {
  'beginner-dungeon': 'r',
  'tactical-arena': 'n',
  'opening-wizard': 'b',
  'grandmaster-citadel': 'k',
};
