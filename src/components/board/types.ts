import type { Color, PieceSymbol, Square } from 'chess.js';
import type { BoardTheme, PieceSet } from '../../types/cosmetics';
import type { BoardScene } from '../../types/lesson';

export interface BoardMove {
  from: Square;
  to: Square;
  san: string;
  /** Includes the promotion piece, e.g. "a7a8q". */
  uci: string;
  captured?: PieceSymbol;
  givesCheck: boolean;
}

export type Verdict = 'right' | 'wrong' | 'missed';

export interface ChessBoardProps {
  fen: string;
  /** Width and height in points. */
  size: number;
  /** Which side sits at the bottom. Defaults to the side to move in the first position shown. */
  orientation?: Color;
  /** 'move': pick up pieces by tap or drag. 'tap': squares toggle. 'view': look, don't touch. */
  mode: 'move' | 'tap' | 'view';
  /**
   * Called with a legal move, after any promotion choice. Return true to accept it: the piece stays put until the new
   * `fen` arrives. Return false to refuse it: the board shakes and the piece glides home.
   */
  onMove?: (move: BoardMove) => boolean;
  onSquarePress?: (square: Square) => void;
  /** Dots and rings on legal squares of the picked-up piece. Default true. */
  showLegal?: boolean;
  /** Letters and numbers along the edge. Default true. */
  showCoordinates?: boolean;
  /** 'move' mode: only this piece may move (collect steps). */
  onlyPiece?: Square;
  /** 'tap' mode: squares switched on, and how to paint them once checked. */
  selected?: Square[];
  verdicts?: Partial<Record<Square, Verdict>>;
  marks?: BoardScene['marks'];
  arrows?: BoardScene['arrows'];
  stars?: Square[];
  lastMove?: { from: Square; to: Square } | null;
  /** Squares that glow to help, from hints. */
  glow?: Square[];
  disabled?: boolean;
  /** Defaults to what the player has equipped. */
  theme?: BoardTheme;
  pieces?: PieceSet;
}
