/** Works out the answer to a tap step from its rule. */
import { Chess, type Square } from 'chess.js';
import type { TapRule } from '../types/lesson.ts';
import { FastBoard, SQUARE_NAMES, toIndex } from './fast-board.ts';
import { opposite, piecesOf, withTurn } from './position.ts';
import { exchangeGain } from './search.ts';

/** Every square the rule picks out, in board order. Null for `squares`, whose answer lives in the prompt. */
export function tapAnswer(fen: string, rule: TapRule): Square[] | null {
  const chess = new Chess(fen);
  const pieces = piecesOf(chess);

  /** Legal moves of the piece on a square, even when it is the other side's turn. */
  const movesOf = (square: Square) => {
    const piece = chess.get(square);
    if (!piece) throw new Error(`there is no piece on ${square}`);
    return new Chess(withTurn(fen, piece.color)).moves({ square, verbose: true });
  };
  const inOrder = (squares: Iterable<Square>): Square[] => {
    const wanted = new Set(squares);
    return SQUARE_NAMES.filter((s) => wanted.has(s));
  };

  switch (rule.kind) {
    case 'moves-from':
      return inOrder(movesOf(rule.square).map((m) => m.to));
    case 'captures-from':
      return inOrder(movesOf(rule.square).filter((m) => m.captured).map((m) => m.to));
    case 'attacked-by': {
      const piece = chess.get(rule.square);
      if (!piece) throw new Error(`there is no piece on ${rule.square}`);
      return SQUARE_NAMES.filter((s) => chess.attackers(s, piece.color).includes(rule.square));
    }
    case 'defenders-of': {
      const piece = chess.get(rule.square);
      if (!piece) throw new Error(`there is no piece on ${rule.square}`);
      return inOrder(chess.attackers(rule.square, piece.color));
    }
    case 'attackers-of':
      return inOrder(chess.attackers(rule.square, rule.by));
    case 'pieces':
      return inOrder(pieces.filter((p) => (!rule.color || p.color === rule.color) && (!rule.piece || p.type === rule.piece)).map((p) => p.square));
    case 'loose-pieces':
      return inOrder(pieces.filter((p) => p.color === rule.color && p.type !== 'k' && !chess.attackers(p.square, p.color).length).map((p) => p.square));
    case 'hanging-pieces': {
      const hunter = new FastBoard(withTurn(fen, opposite(rule.color)));
      return inOrder(pieces.filter((p) => p.color === rule.color && p.type !== 'k' && exchangeGain(hunter, toIndex(p.square)) > 0).map((p) => p.square));
    }
    case 'pinned-pieces': {
      const board = new FastBoard(fen);
      const side = rule.color === 'w' ? 0 : 8;
      if (board.inCheck(side)) throw new Error('pins cannot be read off cleanly while that king is in check');
      return inOrder(
        pieces
          .filter((p) => p.color === rule.color && p.type !== 'k')
          .filter((p) => {
            const index = toIndex(p.square);
            const saved = board.squares[index]!;
            board.squares[index] = 0;
            const exposed = board.inCheck(side);
            board.squares[index] = saved;
            return exposed;
          })
          .map((p) => p.square),
      );
    }
    case 'king-escapes':
      return inOrder(
        chess.moves({ piece: 'k', verbose: true }).filter((m) => !m.isKingsideCastle() && !m.isQueensideCastle()).map((m) => m.to),
      );
    case 'key-squares':
      return keySquares(chess, rule.square);
    case 'squares':
      return null;
  }
}

/** If the attacking king reaches one of these, the pawn promotes whoever is to move. */
function keySquares(chess: Chess, square: Square): Square[] {
  const pawn = chess.get(square);
  if (pawn?.type !== 'p') throw new Error(`there is no pawn on ${square}`);
  const file = square.charCodeAt(0) - 97;
  const steps = pawn.color === 'w' ? Number(square[1]) : 9 - Number(square[1]);
  const at = (f: number, rankFromHome: number): Square =>
    `${String.fromCharCode(97 + f)}${pawn.color === 'w' ? rankFromHome : 9 - rankFromHome}` as Square;
  const result: Square[] = [];
  if (file === 0 || file === 7) {
    const beside = file === 0 ? 1 : 6;
    result.push(at(beside, 7), at(beside, 8));
  } else {
    const ranks = steps <= 4 ? [steps + 2] : [steps + 1, steps + 2].filter((r) => r <= 8);
    for (const r of ranks) for (const f of [file - 1, file, file + 1]) result.push(at(f, r));
  }
  return SQUARE_NAMES.filter((s) => result.includes(s));
}
