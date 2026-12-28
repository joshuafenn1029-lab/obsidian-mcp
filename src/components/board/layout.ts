/** Which piece is which. Follows pieces from one position to the next so that they can slide instead of jumping. */
import type { Color, PieceSymbol } from 'chess.js';

export interface Standing {
  type: PieceSymbol;
  color: Color;
  square: number;
}

export interface Placed extends Standing {
  /** Stays with a piece for as long as it is on the board. */
  id: number;
}

export interface Change {
  pieces: Placed[];
  /** Ids of the pieces that changed square. */
  moved: number[];
  /** Taken off the board. */
  gone: Placed[];
  /** Ids of the pieces that were not there before. */
  born: number[];
  /** Too different to be a move or two: a new position altogether. */
  fresh: boolean;
}

/** More pieces than a board can hold, so that a captured one can fade out while its slot is still in use. */
export const SLOTS = 40;

export function readPlacement(fen: string): Standing[] {
  const pieces: Standing[] = [];
  let rank = 7;
  let file = 0;
  for (const ch of fen.split(' ')[0] ?? '') {
    if (ch === '/') {
      rank--;
      file = 0;
    } else if (ch >= '1' && ch <= '8') file += Number(ch);
    else {
      const type = ch.toLowerCase() as PieceSymbol;
      pieces.push({ type, color: ch === type ? 'b' : 'w', square: rank * 8 + file });
      file++;
    }
  }
  return pieces;
}

export const firstLayout = (fen: string): Placed[] => readPlacement(fen).map((piece, id) => ({ ...piece, id }));

const steps = (a: number, b: number): number => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));

/** A pawn becoming something else one step on, or the same thing being taken back. */
function isPromotion(before: Standing, after: Standing): boolean {
  const pawn = before.type === 'p' ? before : after;
  const grown = pawn === before ? after : before;
  if (pawn.type !== 'p' || grown.type === 'p' || grown.type === 'k' || before.color !== after.color) return false;
  const last = before.color === 'w' ? 7 : 0;
  return grown.square >> 3 === last && steps(before.square, after.square) === 1;
}

export function reconcile(current: Placed[], fen: string): Change {
  const target = readPlacement(fen);
  const there = new Map(target.map((piece) => [piece.square, piece]));
  const pieces: Placed[] = [];
  const loose: Placed[] = [];
  for (const piece of current) {
    const same = there.get(piece.square);
    if (same && same.type === piece.type && same.color === piece.color) {
      pieces.push(piece);
      there.delete(piece.square);
    } else loose.push(piece);
  }

  const moved: number[] = [];
  const claim = (matches: (from: Placed, to: Standing) => boolean): void => {
    for (const wanted of [...there.values()]) {
      const candidates = loose.filter((from) => matches(from, wanted)).sort((a, b) => steps(a.square, wanted.square) - steps(b.square, wanted.square));
      const found = candidates[0];
      if (!found) continue;
      loose.splice(loose.indexOf(found), 1);
      there.delete(wanted.square);
      pieces.push({ ...wanted, id: found.id });
      moved.push(found.id);
    }
  };
  claim((from, to) => from.type === to.type && from.color === to.color);
  claim(isPromotion);

  const fresh = moved.length > 4 || there.size > 2 || loose.length > 2;
  const taken = new Set([...pieces, ...(fresh ? [] : loose)].map((piece) => piece.id));
  const born: number[] = [];
  let id = 0;
  for (const piece of there.values()) {
    while (taken.has(id)) id++;
    taken.add(id);
    born.push(id);
    pieces.push({ ...piece, id });
  }
  return { pieces, moved, gone: loose, born, fresh };
}
