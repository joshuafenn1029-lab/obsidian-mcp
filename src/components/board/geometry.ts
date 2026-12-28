/** Squares as numbers, a1 = 0, b1 = 1 ... h8 = 63, and where they are on screen. Safe to call from gestures. */
import type { Color, Square } from 'chess.js';
import { SQUARE_NAMES } from '../../rules';

export const squareIndex = (square: Square): number => (Number(square[1]) - 1) * 8 + square.charCodeAt(0) - 97;
export const squareName = (index: number): Square => SQUARE_NAMES[index]!;
export const isLightSquare = (index: number): boolean => ((index & 7) + (index >> 3)) % 2 === 1;

export function colOf(square: number, flipped: boolean): number {
  'worklet';
  const file = square & 7;
  return flipped ? 7 - file : file;
}

export function rowOf(square: number, flipped: boolean): number {
  'worklet';
  const rank = square >> 3;
  return flipped ? rank : 7 - rank;
}

/** The square under a point on the board, or -1 outside it. */
export function squareAt(x: number, y: number, cell: number, flipped: boolean): number {
  'worklet';
  const col = Math.floor(x / cell);
  const row = Math.floor(y / cell);
  if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
  return flipped ? row * 8 + 7 - col : (7 - row) * 8 + col;
}

/** Squares in reading order, top left to bottom right. */
export const readingOrder = (flipped: boolean): number[] =>
  Array.from({ length: 64 }, (_, i) => (flipped ? (i >> 3) * 8 + 7 - (i & 7) : (7 - (i >> 3)) * 8 + (i & 7)));

export interface Metrics {
  /** Whole points, so the squares never leave hairline gaps. */
  cell: number;
  board: number;
  frame: number;
}

export function measureBoard(size: number): Metrics {
  const thinnest = Math.max(3, Math.floor(size * 0.01));
  const cell = Math.max(1, Math.floor((size - thinnest * 2) / 8));
  return { cell, board: cell * 8, frame: (size - cell * 8) / 2 };
}

export const turnOf = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'b' : 'w');
