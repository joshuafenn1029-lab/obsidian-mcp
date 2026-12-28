import type { Color, PieceSymbol, Square } from 'chess.js';
import type { BossLook } from '../types/lesson.ts';

/**
 * What a mistaken move actually did, worst thing first. Feeds the roasts, so every field is proved on the board.
 *
 * - `allows-mate`: the opponent can now force mate. `reply` is the mate, or starts it when `later` is set.
 * - `missed-mate`: there was a forced mate and this move lets it go.
 * - `stalemate`: the opponent has no legal move and is not in check. The game is drawn on the spot.
 * - `allows-promotion`: an enemy pawn can no longer be stopped from promoting. `reply` promotes, or starts the run
 *   when `later` is set; `reply` may be missing.
 * - `hangs-queen`: the queen on `square` is lost for nothing worth mentioning. `reply` takes her.
 * - `hangs-piece`: the same for another `piece`, pawns included.
 * - `bad-trade`: `reply` takes `piece` on `square`. You get something for it, but less than it was worth.
 * - `missed-win`: nothing is lost, but another move would have won at least two points.
 * - `harmless`: none of the above. Not the answer, and no harm done.
 */
export interface MoveReport {
  kind:
    | 'allows-mate' | 'missed-mate' | 'stalemate' | 'allows-promotion' | 'hangs-queen' | 'hangs-piece' | 'bad-trade'
    | 'missed-win' | 'harmless';
  san: string;
  /** The piece lost or left hanging. */
  piece?: PieceSymbol;
  square?: Square;
  /** The opponent's best reply, as SAN. Only given for the kinds that need one. */
  reply?: string;
  /** The damage comes later: `reply` is a fork, pin, threat or pawn push that forces it, not the capture or mate itself. */
  later?: true;
}

export type MoveVerdict =
  | { ok: true; via: 'line' | 'goal' | 'also-good' }
  /** `text` is the written reply from the lesson, when there is one for this move. */
  | { ok: false; text?: string; report: MoveReport };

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

export interface GameOptions {
  fen?: string;
  /** Defaults to the side to move in `fen`. */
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
