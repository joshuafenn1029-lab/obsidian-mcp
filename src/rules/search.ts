/** Alpha-beta search and forced-mate proofs on top of FastBoard. */
import { FastBoard, PIECE_VALUE, moveFrom, movePromotion, moveTo, toIndex, toUci, type FastMove } from './fast-board.ts';

export const MATE = 1_000_000;
const MATE_ZONE = MATE - 1000;

export interface SearchOptions {
  /** Half-moves to look ahead before only captures are followed. */
  depth: number;
  /** Stop after this many positions. The result is then the best found so far. */
  maxNodes?: number;
  /** Centipawns from the side to move's point of view. Defaults to material. */
  evaluate?: (board: FastBoard) => number;
}

export interface ScoredMove {
  uci: string;
  /** Centipawns for the side to move. */
  score: number;
  /** Half-moves until mate: positive if the side to move delivers it, negative if it suffers it. */
  mate?: number;
}

const materialOnly = (board: FastBoard): number => board.material();

export class Searcher {
  nodes = 0;
  readonly board: FastBoard;
  private readonly maxNodes: number;
  private readonly evaluate: (board: FastBoard) => number;
  private readonly killers: FastMove[] = [];

  constructor(board: FastBoard, options: Omit<SearchOptions, 'depth'> = {}) {
    this.board = board;
    this.maxNodes = options.maxNodes ?? 2_000_000;
    this.evaluate = options.evaluate ?? materialOnly;
  }

  get exhausted(): boolean {
    return this.nodes >= this.maxNodes;
  }

  /** Score of playing `m` now, for the side playing it. Undefined if illegal. */
  scoreMove(m: FastMove, depth: number, alpha = -Infinity, beta = Infinity): number | undefined {
    if (!this.board.make(m)) return undefined;
    const score = -this.negamax(depth - 1, -beta, -alpha, 1);
    this.board.unmake(m);
    return score;
  }

  /** Score of the current position for the side to move, looking `depth` half-moves ahead. */
  value(depth: number): number {
    return this.negamax(depth, -Infinity, Infinity, 0);
  }

  /** Captures first, biggest victim by smallest attacker. */
  order(moves: FastMove[], ply: number): FastMove[] {
    const s = this.board.squares;
    const killer = this.killers[ply];
    const weight = (m: FastMove): number => {
      const victim = s[moveTo(m)]! & 7;
      if (victim) return 10_000 + PIECE_VALUE[victim]! * 10 - PIECE_VALUE[s[moveFrom(m)]! & 7]!;
      if (movePromotion(m)) return 9_000 + movePromotion(m);
      return m === killer ? 8_000 : 0;
    };
    return moves
      .map((m) => [weight(m), m] as const)
      .sort((a, b) => b[0] - a[0])
      .map(([, m]) => m);
  }

  private negamax(depth: number, alpha: number, beta: number, ply: number): number {
    const { board } = this;
    const inCheck = board.inCheck();
    if (inCheck && ply < 12) depth++;
    if (depth <= 0 || this.exhausted) return this.quiesce(alpha, beta, ply);
    this.nodes++;
    let best = -Infinity;
    for (const m of this.order(board.pseudoMoves(), ply)) {
      if (!board.make(m)) continue;
      const score = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      board.unmake(m);
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (!board.squares[moveTo(m)]) this.killers[ply] = m;
        break;
      }
    }
    if (best === -Infinity) return inCheck ? ply - MATE : 0;
    return best;
  }

  private quiesce(alpha: number, beta: number, ply: number): number {
    this.nodes++;
    const { board } = this;
    const inCheck = board.inCheck() && ply < 16;
    let best = -Infinity;
    if (!inCheck) {
      best = this.evaluate(board);
      if (best >= beta || this.exhausted) return best;
      if (best > alpha) alpha = best;
    }
    let legal = 0;
    for (const m of this.order(board.pseudoMoves(!inCheck), ply)) {
      if (!board.make(m)) continue;
      legal++;
      const score = -this.quiesce(-beta, -alpha, ply + 1);
      board.unmake(m);
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    if (inCheck && !legal) return ply - MATE;
    return best;
  }
}

function describe(uci: string, score: number): ScoredMove {
  if (Math.abs(score) < MATE_ZONE) return { uci, score };
  return { uci, score, mate: score > 0 ? MATE - score : -MATE - score };
}

/** Every legal move with its score, best first. */
export function rankMoves(fen: string, options: SearchOptions): ScoredMove[] {
  const board = new FastBoard(fen);
  const searcher = new Searcher(board, options);
  const scored: ScoredMove[] = [];
  for (const m of searcher.order(board.pseudoMoves(), 0)) {
    const score = searcher.scoreMove(m, options.depth);
    if (score !== undefined) scored.push(describe(toUci(m), score));
  }
  return scored.sort((a, b) => b.score - a.score);
}

/** The moves both sides would play from here, a few deep. */
export function bestLine(fen: string, options: SearchOptions): string[] {
  const board = new FastBoard(fen);
  const line: string[] = [];
  for (let depth = options.depth; depth > 0; depth--) {
    const searcher = new Searcher(board, options);
    let best: { m: FastMove; score: number } | undefined;
    for (const m of searcher.order(board.pseudoMoves(), 0)) {
      const score = searcher.scoreMove(m, depth);
      if (score !== undefined && (!best || score > best.score)) best = { m, score };
    }
    if (!best) break;
    line.push(toUci(best.m));
    board.make(best.m);
  }
  return line;
}

/**
 * The most material (centipawns) the side to move can net by capturing on `square`,
 * with both sides free to stop trading whenever it stops paying.
 */
export function exchangeGain(board: FastBoard, square: number): number {
  let best = 0;
  const victim = board.squares[square]! & 7;
  if (!victim) return 0;
  for (const m of board.pseudoMoves(true)) {
    if (moveTo(m) !== square) continue;
    const promotion = movePromotion(m);
    if (promotion && promotion !== 5) continue;
    if (!board.make(m)) continue;
    const won = PIECE_VALUE[victim]! + (promotion ? PIECE_VALUE[promotion]! - PIECE_VALUE[1]! : 0);
    const gain = won - exchangeGain(board, square);
    board.unmake(m);
    if (gain > best) best = gain;
  }
  return best;
}

/** `exchangeGain` for a square by name. `mover` overrides whose turn it is. */
export function canWin(fen: string, square: string, mover?: 'w' | 'b'): number {
  const board = new FastBoard(fen);
  if (mover) board.turn = mover === 'w' ? 0 : 8;
  return exchangeGain(board, toIndex(square));
}

class MateProver {
  nodes = 0;
  private readonly board: FastBoard;
  private readonly maxNodes: number;

  constructor(board: FastBoard, maxNodes: number) {
    this.board = board;
    this.maxNodes = maxNodes;
  }

  get gaveUp(): boolean {
    return this.nodes > this.maxNodes;
  }

  /** After the attacker has moved: is the defender mated now, or within `left` more attacker moves whatever it plays? */
  sealed(left: number): boolean {
    const { board } = this;
    const checked = board.inCheck();
    if (left === 0 && !checked) return false;
    let replies = 0;
    for (const reply of board.pseudoMoves()) {
      if (!board.make(reply)) continue;
      replies++;
      const caught = left > 0 && this.mates(left);
      board.unmake(reply);
      if (!caught) return false;
    }
    return replies > 0 ? true : checked;
  }

  /** Can the side to move force mate within `left` of its own moves? */
  mates(left: number): boolean {
    if (++this.nodes > this.maxNodes) return false;
    const { board } = this;
    const quiet: FastMove[] = [];
    for (const m of board.pseudoMoves()) {
      if (!board.make(m)) continue;
      const checks = board.inCheck();
      const done = checks && this.sealed(left - 1);
      board.unmake(m);
      if (done) return true;
      if (!checks && left > 1) quiet.push(m);
    }
    for (const m of quiet) {
      board.make(m);
      const done = this.sealed(left - 1);
      board.unmake(m);
      if (done) return true;
    }
    return false;
  }
}

/** First moves that force mate within `inMoves`, against every defence. `complete` is false if the position was too big to finish. */
export function matingMoves(fen: string, inMoves: number, maxNodes = 1_500_000): { moves: string[]; complete: boolean } {
  const board = new FastBoard(fen);
  const prover = new MateProver(board, maxNodes);
  const moves: string[] = [];
  for (const m of board.legalMoves()) {
    board.make(m);
    if (prover.sealed(inMoves - 1)) moves.push(toUci(m));
    board.unmake(m);
  }
  return { moves, complete: !prover.gaveUp };
}
