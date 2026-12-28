/** What the side to move may do, looked up by square. */
import { Chess, type Square } from 'chess.js';
import { FastBoard, moveFrom, movePromotion, moveTo, playUci, toUci } from '../../rules';
import { squareIndex } from './geometry';
import type { BoardMove } from './types';

export interface Option {
  to: number;
  uci: string;
  promotes: boolean;
}

/** FastBoard counts eight unused squares after every rank. */
const compact = (square: number): number => (square >> 4) * 8 + (square & 7);

export type Options = ReadonlyMap<number, Option[]>;

export function legalOptions(fen: string, onlyPiece?: Square): Options {
  const options = new Map<number, Option[]>();
  const only = onlyPiece && squareIndex(onlyPiece);
  for (const move of new FastBoard(fen).legalMoves()) {
    const from = compact(moveFrom(move));
    if (only !== undefined && from !== only) continue;
    const list = options.get(from) ?? [];
    list.push({ to: compact(moveTo(move)), uci: toUci(move), promotes: movePromotion(move) !== 0 });
    options.set(from, list);
  }
  return options;
}

/** Everything a screen needs to know about a move, or null if it is not legal. `after` is the position it leads to. */
export function describeMove(fen: string, uci: string): { move: BoardMove; after: string } | null {
  const played = playUci(new Chess(fen), uci);
  if (!played) return null;
  const { from, to, san, lan, captured, after } = played;
  return { move: { from, to, san, uci: lan, captured, givesCheck: /[+#]$/.test(san) }, after };
}

/** The square of the king that is in check, or null. */
export function checkedKing(fen: string): number | null {
  const board = new FastBoard(fen);
  return board.inCheck() ? compact(board.kings[board.turn >> 3]!) : null;
}
