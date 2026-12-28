/** The board in words, for screen readers. */
import type { Color, PieceSymbol } from 'chess.js';
import { PIECE_NAMES } from '../../rules';
import { squareName } from './geometry';
import type { Change, Placed } from './layout';
import type { Verdict } from './types';

export const pieceName = (piece: { type: PieceSymbol; color: Color }): string =>
  `${piece.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece.type]}`;

const VERDICT_WORDS: Record<Verdict, string> = { right: 'correct', wrong: 'wrong', missed: 'missed' };

export interface SquareFacts {
  square: number;
  piece?: Placed;
  selected?: boolean;
  target?: boolean;
  star?: boolean;
  glowing?: boolean;
  inCheck?: boolean;
  verdict?: Verdict;
}

/** "e4, white pawn", then whatever else is going on there. */
export function squareLabel({ square, piece, selected, target, star, glowing, inCheck, verdict }: SquareFacts): string {
  return [
    squareName(square),
    piece ? pieceName(piece) : 'empty',
    inCheck && 'in check',
    selected && 'selected',
    target && (piece ? 'can be captured' : 'can move here'),
    star && 'star',
    glowing && 'hint',
    verdict && VERDICT_WORDS[verdict],
  ].filter(Boolean).join(', ');
}

/** What just happened, said once. Empty when a whole new position was set up. */
export function announceChange(change: Change, check: boolean): string {
  if (change.fresh || !change.moved.length) return '';
  const castled = change.moved.length === 2 && change.pieces.some((p) => p.type === 'k' && change.moved.includes(p.id));
  const mover = change.pieces.find((p) => change.moved.includes(p.id) && (!castled || p.type === 'k'))!;
  const taken = change.gone[0];
  const what = castled ? `${pieceName(mover)} castles`
    : taken ? `${pieceName(mover)} takes ${PIECE_NAMES[taken.type]} on ${squareName(mover.square)}`
    : `${pieceName(mover)} to ${squareName(mover.square)}`;
  return check ? `${what}, check` : what;
}
