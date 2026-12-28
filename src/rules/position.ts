/** Small helpers around chess.js, including the legality checks it leaves out. */
import { Chess, validateFen, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

/** The values taught in lesson 11. */
export const POINTS: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king',
};

export const opposite = (color: Color): Color => (color === 'w' ? 'b' : 'w');

/** The same position with the other side to move. En passant is cleared. */
export function withTurn(fen: string, color: Color): string {
  const parts = fen.split(' ');
  if (parts[1] === color) return fen;
  parts[1] = color;
  parts[3] = '-';
  return parts.join(' ');
}

/** Plays a UCI move. Returns null if it is illegal. */
export function playUci(chess: Chess, uci: string): Move | null {
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

export interface PlacedPiece { square: Square; type: PieceSymbol; color: Color }

export function piecesOf(chess: Chess): PlacedPiece[] {
  return chess.board().flat().filter((p): p is PlacedPiece => p !== null);
}

/** Points on the board for one side. */
export function pointsFor(chess: Chess, color: Color): number {
  return piecesOf(chess).reduce((sum, p) => (p.color === color ? sum + POINTS[p.type] : sum), 0);
}

/** Everything wrong with a FEN. An empty list means the position could be put in front of a player. */
export function fenProblems(fen: string): string[] {
  const { ok, error } = validateFen(fen);
  if (!ok) return [error ?? 'invalid FEN'];
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch (e) {
    return [e instanceof Error ? e.message : String(e)];
  }
  const problems: string[] = [];
  const pieces = piecesOf(chess);
  const kings = pieces.filter((p) => p.type === 'k');
  if (kings.length !== 2) return [`expected one king per side, found ${kings.length} in total`];
  const [a, b] = kings as [PlacedPiece, PlacedPiece];
  if (Math.abs(a.square.charCodeAt(0) - b.square.charCodeAt(0)) <= 1 && Math.abs(Number(a.square[1]) - Number(b.square[1])) <= 1) {
    problems.push(`the kings on ${a.square} and ${b.square} are touching`);
  }
  const mover = chess.turn();
  const waiting = kings.find((k) => k.color !== mover)!;
  if (chess.isAttacked(waiting.square, mover)) {
    problems.push(`it is ${mover === 'w' ? 'White' : 'Black'}'s move but the other king on ${waiting.square} is already in check`);
  }
  for (const color of ['w', 'b'] as const) {
    const own = pieces.filter((p) => p.color === color);
    const count = (type: PieceSymbol) => own.filter((p) => p.type === type).length;
    const side = color === 'w' ? 'White' : 'Black';
    if (count('p') > 8) problems.push(`${side} has ${count('p')} pawns`);
    const promoted =
      Math.max(0, count('q') - 1) + Math.max(0, count('r') - 2) + Math.max(0, count('b') - 2) + Math.max(0, count('n') - 2);
    if (promoted > 8 - count('p')) problems.push(`${side} has more pieces than promotions could explain`);
  }
  const checkers = chess.attackers(kings.find((k) => k.color === mover)!.square, opposite(mover));
  if (checkers.length > 2) problems.push('a king is in check from three pieces at once');
  const rights = fen.split(' ')[2] ?? '-';
  const needs: Record<string, [Square, Square, Color]> = {
    K: ['e1', 'h1', 'w'], Q: ['e1', 'a1', 'w'], k: ['e8', 'h8', 'b'], q: ['e8', 'a8', 'b'],
  };
  for (const right of rights === '-' ? '' : rights) {
    const [king, rook, color] = needs[right]!;
    const k = chess.get(king);
    const r = chess.get(rook);
    if (k?.type !== 'k' || k.color !== color || r?.type !== 'r' || r.color !== color) {
      problems.push(`castling right "${right}" needs a king on ${king} and a rook on ${rook}`);
    }
  }
  const ep = fen.split(' ')[3];
  if (ep && ep !== '-') {
    const pawnRank = mover === 'w' ? '5' : '4';
    const pawn = chess.get(`${ep[0]}${pawnRank}` as Square);
    if (pawn?.type !== 'p' || pawn.color === mover) problems.push(`en passant square ${ep} has no pawn that just moved past it`);
  }
  return problems;
}
