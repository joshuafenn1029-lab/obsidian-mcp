/** CONTRACT (T1). Keep these names and props; replace the placeholder bodies and split into files as you like. */
import type { Color, PieceSymbol, Square } from 'chess.js';
import { View } from 'react-native';
import { Txt, color } from '../../theme';
import type { PieceSet, BoardTheme } from '../../types/cosmetics';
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

export interface ChessBoardProps {
  fen: string;
  /** Width and height in points. */
  size: number;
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
  /** 'move' mode: only this piece may move (collect steps). */
  onlyPiece?: Square;
  /** 'tap' mode: squares switched on, and how to paint them once checked. */
  selected?: Square[];
  verdicts?: Partial<Record<Square, 'right' | 'wrong' | 'missed'>>;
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

export function ChessBoard({ fen, size }: ChessBoardProps) {
  return (
    <View style={{ width: size, height: size, backgroundColor: color.ash, alignItems: 'center', justifyContent: 'center', padding: 12 }}>
      <Txt variant="small" center>{fen}</Txt>
    </View>
  );
}

/** One piece on its own, for the shop, portraits and results. */
export function PieceArt({ type, size }: { type: PieceSymbol; color: Color; size: number; pieces?: PieceSet }) {
  return <Txt style={{ width: size }}>{type}</Txt>;
}
