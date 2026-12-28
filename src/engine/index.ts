/** CONTRACT (T1). Keep these names and signatures; replace the placeholder bodies and split into files as you like. */
import type { Color, PieceSymbol, Square } from 'chess.js';
import type { BossLook, PuzzleStep } from '../types/lesson';

/** What a mistaken move actually did, worst thing first. Feeds the roasts. */
export interface MoveReport {
  kind: 'allows-mate' | 'missed-mate' | 'stalemate' | 'hangs-queen' | 'hangs-piece' | 'bad-trade' | 'missed-win' | 'harmless';
  san: string;
  /** The piece lost or left hanging. */
  piece?: PieceSymbol;
  square?: Square;
  /** The opponent's best reply, as SAN. */
  reply?: string;
}

export type MoveVerdict =
  | { ok: true; via: 'line' | 'goal' | 'also-good' }
  /** `text` is the written reply from the lesson, when there is one for this move. */
  | { ok: false; text?: string; report: MoveReport };

/** Judges a legal move at `ply` of a puzzle's line (0 = first player move, 2 = second, ...). */
export function judgeMove(step: PuzzleStep, ply: number, uci: string): MoveVerdict {
  const ok = step.line[ply]?.uci === uci;
  return ok ? { ok: true, via: 'line' } : { ok: false, report: describeMistake(step.board.fen, uci) };
}

export function describeMistake(_fen: string, uci: string): MoveReport {
  return { kind: 'harmless', san: uci };
}

export type BotLevel = 1 | 2 | 3 | 4 | 5;

export interface BotProfile {
  id: string;
  name: string;
  title: string;
  level: BotLevel;
  look: BossLook;
  /** Said before the game, when it wins and when it loses. */
  hello: string;
  gloat: string;
  concede: string;
}

export const BOTS: BotProfile[] = [];

/** The bot's move. Never blocks the interface for more than a frame or two at a time. */
export async function chooseBotMove(_fen: string, _level: BotLevel): Promise<{ uci: string; san: string } | null> {
  return null;
}

export interface GameOptions {
  fen?: string;
  player?: Color;
  level: BotLevel;
  /** Duel steps: win by checkmate, or by promoting a pawn that survives the reply. */
  objective?: 'checkmate' | 'promote';
  /** Player moves allowed before the game counts as lost. */
  maxMoves?: number;
}

export interface Game {
  fen: string;
  turn: Color;
  player: Color;
  status: 'playing' | 'won' | 'lost' | 'drawn';
  /** Plain words: "Checkmate", "Stalemate", "Out of moves"... Empty while playing. */
  reason: string;
  thinking: boolean;
  lastMove: { from: Square; to: Square } | null;
  /** Player moves left, or null without a limit. */
  movesLeft: number | null;
  /** SAN of every move so far. */
  history: string[];
  /** Plays a move for the player. False if it is not legal or not the player's turn. */
  play: (uci: string) => boolean;
  /** Takes back the last move of each side. False if there is nothing to take back. */
  undo: () => boolean;
  reset: () => void;
}

export function useGame(options: GameOptions): Game {
  return {
    fen: options.fen ?? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    turn: 'w', player: options.player ?? 'w', status: 'playing', reason: '', thinking: false, lastMove: null,
    movesLeft: options.maxMoves ?? null, history: [], play: () => false, undo: () => false, reset: () => {},
  };
}
