/**
 * A small 0x88 board for searching.
 *
 * chess.js is the authority on legality everywhere else. It is not used for search because it
 * updates a BigInt hash on every move, which is far too slow on a phone. This board is checked
 * against chess.js move for move in src/rules/__tests__/fast-board.test.ts.
 *
 * Only erasable TypeScript here: Node runs this file directly for the lesson tools.
 */

import type { Square } from 'chess.js';

/** a1, b1 ... h8. */
export const SQUARE_NAMES: Square[] = Array.from({ length: 64 }, (_, i) => `${'abcdefgh'[i & 7]}${(i >> 3) + 1}` as Square);

export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;
export const WHITE = 0;
export const BLACK = 8;

/** Centipawns, indexed by piece type. */
export const PIECE_VALUE = [0, 100, 300, 300, 500, 900, 0];

const LETTERS = '.pnbrqk';
const DIAGONALS = [15, 17, -15, -17];
const STRAIGHTS = [1, -1, 16, -16];
const ALL_DIRECTIONS = [...DIAGONALS, ...STRAIGHTS];
const JUMPS = [31, 33, 14, 18, -31, -33, -14, -18];

const EN_PASSANT = 1;
const CASTLE = 2;
const DOUBLE_STEP = 3;

/** Castling rights kept when a square is touched. a1 = 0, h1 = 7, a8 = 112, h8 = 119. */
const RIGHTS_KEPT = new Int8Array(128).fill(15);
RIGHTS_KEPT[0] = 13;
RIGHTS_KEPT[4] = 12;
RIGHTS_KEPT[7] = 14;
RIGHTS_KEPT[112] = 7;
RIGHTS_KEPT[116] = 3;
RIGHTS_KEPT[119] = 11;

export function toIndex(square: string): number {
  return ((square.charCodeAt(1) - 49) << 4) | (square.charCodeAt(0) - 97);
}

export function toSquare(index: number): string {
  return String.fromCharCode(97 + (index & 7), 49 + (index >> 4));
}

/** A move packed into one number: from, to, promotion piece, special flag. */
export type FastMove = number;

const pack = (from: number, to: number, promotion = 0, flag = 0): FastMove =>
  from | (to << 7) | (promotion << 14) | (flag << 17);

export const moveFrom = (m: FastMove): number => m & 127;
export const moveTo = (m: FastMove): number => (m >> 7) & 127;
export const movePromotion = (m: FastMove): number => (m >> 14) & 7;
const moveFlag = (m: FastMove): number => (m >> 17) & 3;

export function toUci(m: FastMove): string {
  const promotion = movePromotion(m);
  return toSquare(moveFrom(m)) + toSquare(moveTo(m)) + (promotion ? LETTERS[promotion] : '');
}

export class FastBoard {
  squares = new Int8Array(128);
  turn = WHITE;
  castling = 0;
  enPassant = -1;
  /** King squares: [white, black]. */
  kings = [-1, -1];
  private undo: number[] = [];

  constructor(fen: string) {
    const [placement = '', turn = 'w', castling = '-', enPassant = '-'] = fen.split(' ');
    let rank = 7;
    let file = 0;
    for (const ch of placement) {
      if (ch === '/') {
        rank--;
        file = 0;
      } else if (ch >= '1' && ch <= '8') {
        file += Number(ch);
      } else {
        const type = LETTERS.indexOf(ch.toLowerCase());
        const color = ch === ch.toLowerCase() ? BLACK : WHITE;
        const index = (rank << 4) | file;
        this.squares[index] = type | color;
        if (type === KING) this.kings[color >> 3] = index;
        file++;
      }
    }
    this.turn = turn === 'b' ? BLACK : WHITE;
    for (const ch of castling) this.castling |= { K: 1, Q: 2, k: 4, q: 8 }[ch] ?? 0;
    this.enPassant = enPassant === '-' ? -1 : toIndex(enPassant);
  }

  /** Is `square` attacked by any piece of `color`? */
  attacked(square: number, color: number): boolean {
    const s = this.squares;
    const pawn = PAWN | color;
    const step = color === WHITE ? -16 : 16;
    for (const side of [-1, 1]) {
      const from = square + step + side;
      if (!(from & 0x88) && s[from] === pawn) return true;
    }
    const knight = KNIGHT | color;
    for (let i = 0; i < 8; i++) {
      const from = square + JUMPS[i]!;
      if (!(from & 0x88) && s[from] === knight) return true;
    }
    for (let i = 0; i < 8; i++) {
      const direction = ALL_DIRECTIONS[i]!;
      let from = square + direction;
      let distance = 1;
      while (!(from & 0x88)) {
        const piece = s[from]!;
        if (piece) {
          if ((piece & 8) === color) {
            const type = piece & 7;
            if (type === QUEEN || type === (i < 4 ? BISHOP : ROOK) || (type === KING && distance === 1)) return true;
          }
          break;
        }
        from += direction;
        distance++;
      }
    }
    return false;
  }

  inCheck(color: number = this.turn): boolean {
    const king = this.kings[color >> 3]!;
    return king >= 0 && this.attacked(king, color ^ 8);
  }

  /** Moves that may still leave the king in check. `make` rejects those. */
  pseudoMoves(noisyOnly = false): FastMove[] {
    const out: FastMove[] = [];
    const s = this.squares;
    const us = this.turn;
    const forward = us === WHITE ? 16 : -16;
    const homeRank = us === WHITE ? 1 : 6;
    const lastRank = us === WHITE ? 7 : 0;
    for (let from = 0; from < 128; from++) {
      if (from & 0x88) {
        from += 7;
        continue;
      }
      const piece = s[from]!;
      if (!piece || (piece & 8) !== us) continue;
      const type = piece & 7;
      if (type === PAWN) {
        const one = from + forward;
        const promotes = one >> 4 === lastRank;
        if (!s[one] && !(one & 0x88)) {
          if (promotes) this.addPromotions(out, from, one);
          else if (!noisyOnly) {
            out.push(pack(from, one));
            const two = one + forward;
            if (from >> 4 === homeRank && !s[two]) out.push(pack(from, two, 0, DOUBLE_STEP));
          }
        }
        for (const side of [-1, 1]) {
          const to = one + side;
          if (to & 0x88) continue;
          const target = s[to]!;
          if (target && (target & 8) !== us) {
            if (promotes) this.addPromotions(out, from, to);
            else out.push(pack(from, to));
          } else if (!target && to === this.enPassant) out.push(pack(from, to, 0, EN_PASSANT));
        }
        continue;
      }
      const directions =
        type === KNIGHT ? JUMPS : type === BISHOP ? DIAGONALS : type === ROOK ? STRAIGHTS : ALL_DIRECTIONS;
      const slides = type !== KNIGHT && type !== KING;
      for (let i = 0; i < directions.length; i++) {
        const direction = directions[i]!;
        let to = from + direction;
        while (!(to & 0x88)) {
          const target = s[to]!;
          if (target) {
            if ((target & 8) !== us) out.push(pack(from, to));
            break;
          }
          if (!noisyOnly) out.push(pack(from, to));
          if (!slides) break;
          to += direction;
        }
      }
      if (type === KING && !noisyOnly) this.addCastling(out, from);
    }
    return out;
  }

  private addPromotions(out: FastMove[], from: number, to: number): void {
    for (const piece of [QUEEN, KNIGHT, ROOK, BISHOP]) out.push(pack(from, to, piece));
  }

  private addCastling(out: FastMove[], from: number): void {
    const s = this.squares;
    const them = this.turn ^ 8;
    const rights = this.turn === WHITE ? this.castling & 3 : this.castling >> 2;
    if (!rights || from !== (this.turn === WHITE ? 4 : 116) || this.attacked(from, them)) return;
    if (rights & 1 && !s[from + 1] && !s[from + 2] && !this.attacked(from + 1, them)) {
      out.push(pack(from, from + 2, 0, CASTLE));
    }
    if (rights & 2 && !s[from - 1] && !s[from - 2] && !s[from - 3] && !this.attacked(from - 1, them)) {
      out.push(pack(from, from - 2, 0, CASTLE));
    }
  }

  /** Plays a move. Returns false, leaving the board as it was, if it would leave the king in check. */
  make(m: FastMove): boolean {
    const s = this.squares;
    const from = moveFrom(m);
    const to = moveTo(m);
    const flag = moveFlag(m);
    const promotion = movePromotion(m);
    const us = this.turn;
    const piece = s[from]!;
    this.undo.push(piece, s[to]!, this.castling, this.enPassant);
    s[from] = 0;
    s[to] = promotion ? promotion | us : piece;
    this.enPassant = -1;
    if (flag === EN_PASSANT) s[to + (us === WHITE ? -16 : 16)] = 0;
    else if (flag === DOUBLE_STEP) this.enPassant = (from + to) >> 1;
    else if (flag === CASTLE) {
      const kingside = to > from;
      s[kingside ? to + 1 : to - 2] = 0;
      s[kingside ? to - 1 : to + 1] = ROOK | us;
    }
    if ((piece & 7) === KING) this.kings[us >> 3] = to;
    this.castling &= RIGHTS_KEPT[from]! & RIGHTS_KEPT[to]!;
    this.turn = us ^ 8;
    if (this.inCheck(us)) {
      this.unmake(m);
      return false;
    }
    return true;
  }

  unmake(m: FastMove): void {
    const s = this.squares;
    const from = moveFrom(m);
    const to = moveTo(m);
    const flag = moveFlag(m);
    this.enPassant = this.undo.pop()!;
    this.castling = this.undo.pop()!;
    const captured = this.undo.pop()!;
    const piece = this.undo.pop()!;
    this.turn ^= 8;
    const us = this.turn;
    s[from] = piece;
    s[to] = captured;
    if (flag === EN_PASSANT) s[to + (us === WHITE ? -16 : 16)] = PAWN | (us ^ 8);
    else if (flag === CASTLE) {
      const kingside = to > from;
      s[kingside ? to + 1 : to - 2] = ROOK | us;
      s[kingside ? to - 1 : to + 1] = 0;
    }
    if ((piece & 7) === KING) this.kings[us >> 3] = from;
  }

  legalMoves(): FastMove[] {
    return this.pseudoMoves().filter((m) => {
      if (!this.make(m)) return false;
      this.unmake(m);
      return true;
    });
  }

  /** The legal move written as UCI, or undefined. */
  find(uci: string): FastMove | undefined {
    return this.legalMoves().find((m) => toUci(m) === uci);
  }

  /** Material in centipawns, from the side to move's point of view. */
  material(): number {
    let total = 0;
    for (let i = 0; i < 128; i++) {
      if (i & 0x88) {
        i += 7;
        continue;
      }
      const piece = this.squares[i]!;
      if (piece) total += (piece & 8) === WHITE ? PIECE_VALUE[piece & 7]! : -PIECE_VALUE[piece & 7]!;
    }
    return this.turn === WHITE ? total : -total;
  }
}
