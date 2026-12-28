/** Turns "Nxe4+" into something a beginner can hear. */
import type { PieceSymbol } from 'chess.js';

export const PIECE_WORDS: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export interface SpokenMove {
  piece: PieceSymbol;
  /** Where it lands, or null for castling. */
  to: string | null;
  takes: boolean;
  becomes: PieceSymbol | null;
  check: boolean;
}

export function readMove(san: string): SpokenMove | null {
  if (/^O-O(-O)?[+#]?$/.test(san)) return { piece: 'k', to: null, takes: false, becomes: null, check: san.endsWith('+') };
  const parts = /^(?:([KQRBN])[a-h]?[1-8]?(x)?|[a-h](x)|)([a-h][1-8])(?:=([QRBN]))?([+#])?$/.exec(san);
  if (!parts) return null;
  return {
    piece: (parts[1]?.toLowerCase() ?? 'p') as PieceSymbol,
    to: parts[4]!,
    takes: Boolean(parts[2] ?? parts[3]),
    becomes: (parts[5]?.toLowerCase() as PieceSymbol | undefined) ?? null,
    check: parts[6] === '+',
  };
}

const STEPS: Record<PieceSymbol, string> = { p: 'steps to', n: 'jumps to', b: 'slides to', r: 'slides to', q: 'sweeps to', k: 'walks to' };

/** "the enemy knight takes on e4, with check". Mate is left for the line itself to announce. */
export function sayEnemyMove(move: SpokenMove): string {
  const who = move.piece === 'p' ? 'an enemy pawn' : `the enemy ${PIECE_WORDS[move.piece]}`;
  const check = move.check ? ', with check' : '';
  if (!move.to) return `the enemy king castles${check}`;
  if (move.becomes) return `an enemy pawn ${move.takes ? 'takes on' : 'reaches'} ${move.to} and becomes a ${PIECE_WORDS[move.becomes]}${check}`;
  return `${who} ${move.takes ? 'takes on' : STEPS[move.piece]} ${move.to}${check}`;
}
