/** One game against a bot, from the first move to the handshake. Knows nothing about React. */
import { Chess, DEFAULT_POSITION, type Color, type Move, type Square } from 'chess.js';
import { POINTS, playUci } from '../rules/position.ts';
import { chooseBotMove } from './choose.ts';
import type { Game, GameOptions } from './types.ts';

export type MatchState = Omit<Game, 'play' | 'undo' | 'reset'>;
type Ending = Pick<Game, 'status' | 'reason'>;

export const REASONS = {
  checkmate: 'Checkmate',
  stalemate: 'Stalemate',
  bare: 'Too few pieces left to checkmate',
  repeated: 'The same position three times',
  fifty: 'Fifty moves without a capture or a pawn move',
  outOfMoves: 'Out of moves',
  promoted: 'The pawn made it',
  noPawns: 'No pawns left to promote',
} as const;

const PLAYING: Ending = { status: 'playing', reason: '' };

function drawReason(chess: Chess): string | null {
  if (chess.isStalemate()) return REASONS.stalemate;
  if (chess.isInsufficientMaterial()) return REASONS.bare;
  if (chess.isThreefoldRepetition()) return REASONS.repeated;
  return chess.isDrawByFiftyMoves() ? REASONS.fifty : null;
}

export class Match {
  readonly player: Color;
  private readonly options: GameOptions;
  private readonly choose: typeof chooseBotMove;
  private readonly start: string;
  private chess: Chess;
  /** Kept here because asking chess.js for its history replays the whole game every time. */
  private log: Move[] = [];
  private ending: Ending = PLAYING;
  /** The player's newest piece, until the bot has had its chance to take it. */
  private crowned: Square | null = null;
  private thought: AbortController | null = null;
  private active = false;
  private readonly listeners = new Set<() => void>();
  private state: MatchState;

  constructor(options: GameOptions, choose: typeof chooseBotMove = chooseBotMove) {
    this.options = options;
    this.choose = choose;
    this.start = options.fen ?? DEFAULT_POSITION;
    this.chess = new Chess(this.start);
    this.player = options.player ?? this.chess.turn();
    this.state = this.describe();
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  readonly snapshot = (): MatchState => this.state;

  /** Lets the bot think. Call when the screen opens, and `stop` when it closes. */
  resume(): void {
    this.active = true;
    this.letBotMove();
  }

  stop(): void {
    this.active = false;
    this.interrupt();
  }

  readonly play = (uci: string): boolean => {
    if (this.ending.status !== 'playing' || this.chess.turn() !== this.player) return false;
    const move = this.commit(uci);
    if (!move) return false;
    this.crowned = move.promotion ? move.to : null;
    this.ending = this.judge();
    this.publish();
    this.letBotMove();
    return true;
  };

  readonly undo = (): boolean => {
    if (!this.movesMade()) return false;
    this.interrupt();
    let undone: Move | undefined;
    do {
      undone = this.log.pop();
      this.chess.undo();
    } while (undone?.color !== this.player);
    this.crowned = null;
    this.ending = PLAYING;
    this.publish();
    return true;
  };

  readonly reset = (): void => {
    this.interrupt();
    this.chess = new Chess(this.start);
    this.log = [];
    this.crowned = null;
    this.ending = PLAYING;
    this.publish();
    this.letBotMove();
  };

  private commit(uci: string): Move | null {
    const move = playUci(this.chess, uci);
    if (move) this.log.push(move);
    return move;
  }

  private interrupt(): void {
    this.thought?.abort();
    this.thought = null;
  }

  private letBotMove(): void {
    if (!this.active || this.thought || this.ending.status !== 'playing' || this.chess.turn() === this.player) return;
    const thought = new AbortController();
    this.thought = thought;
    this.publish();
    void this.replyWith(thought.signal).then((uci) => {
      if (this.thought !== thought) return;
      this.thought = null;
      if (uci) this.commit(uci);
      this.ending = this.judge();
      this.publish();
    });
  }

  private async replyWith(signal: AbortSignal): Promise<string | null> {
    const { level } = this.options;
    const seen = [this.start, ...this.log.map((move) => move.after)];
    const answer = await this.choose(this.chess.fen(), level, { signal, seen });
    // Even a sleepy bot must notice this one, or the player learns that unsafe promotions work.
    return answer && (this.takesTheCrown() ?? answer.uci);
  }

  private takesTheCrown(): string | null {
    if (!this.crowned || this.options.objective !== 'promote') return null;
    const takers = this.chess.moves({ verbose: true }).filter((move) => move.to === this.crowned && move.captured);
    return takers.sort((a, b) => POINTS[a.piece] - POINTS[b.piece])[0]?.lan ?? null;
  }

  /** Is the game over now that a move has been played? */
  private judge(): Ending {
    const { chess, player } = this;
    const { objective, maxMoves } = this.options;
    const botMoved = chess.turn() === player;
    if (chess.isCheckmate()) return { status: botMoved ? 'lost' : 'won', reason: REASONS.checkmate };

    if (objective === 'promote' && botMoved && this.crowned) {
      const survivor = chess.get(this.crowned);
      this.crowned = null;
      if (survivor?.color === player) return { status: 'won', reason: REASONS.promoted };
    }
    const draw = drawReason(chess);
    if (draw) return { status: 'drawn', reason: draw };
    if (this.crowned && objective === 'promote') return PLAYING;
    if (objective === 'promote' && !chess.findPiece({ type: 'p', color: player }).length) return { status: 'lost', reason: REASONS.noPawns };
    if (maxMoves !== undefined && this.movesMade() >= maxMoves) return { status: 'lost', reason: REASONS.outOfMoves };
    return PLAYING;
  }

  private movesMade(): number {
    return this.log.filter((move) => move.color === this.player).length;
  }

  private describe(): MatchState {
    const { chess, options, ending } = this;
    const last = this.log.at(-1);
    return {
      fen: chess.fen(),
      turn: chess.turn(),
      player: this.player,
      status: ending.status,
      reason: ending.reason,
      thinking: this.thought !== null,
      lastMove: last ? { from: last.from, to: last.to } : null,
      movesLeft: options.maxMoves === undefined ? null : Math.max(0, options.maxMoves - this.movesMade()),
      history: this.log.map((move) => move.san),
    };
  }

  private publish(): void {
    this.state = this.describe();
    for (const listener of [...this.listeners]) listener();
  }
}
