/**
 * Alpha-beta search that can stop after any position and carry on later, so a phone keeps drawing while a bot thinks.
 * It keeps its own stack instead of recursing. The same input and the same number of positions always give the same
 * move, however the work was sliced.
 */
import {
  BLACK, FastBoard, KING, PAWN, PIECE_VALUE, ROOK, WHITE, moveFrom, movePromotion, moveTo, toUci, type FastMove,
} from '../rules/fast-board.ts';
import { MATE } from '../rules/search.ts';
import { evaluate } from './evaluate.ts';

const MAX_PLY = 40;
const INFINITE = 2 * MATE;
/** Anything beyond this is a forced mate rather than an opinion. */
export const MATE_ZONE = MATE - 1000;
const NO_MOVE = 0;

/** How the position being searched was reached from the one above it. */
const FULL = 0;
/** A late, unpromising move looked at one step shallower. Searched again if it turns out well. */
const REDUCED = 1;
/** The side to move passed. If that is already good enough, so is a real move. */
const PASSED = 2;

const EXACT = 1;
const AT_LEAST = 2;
const AT_MOST = 3;


// ---------------------------------------------------------------- position keys

let seed = 0x2545f491;
function random32(): number {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed | 0;
}
const randomTable = (size: number): Int32Array => Int32Array.from({ length: size }, random32);

const PIECE_A = randomTable(16 * 128);
const PIECE_B = randomTable(16 * 128);
const CASTLING_A = randomTable(16);
const CASTLING_B = randomTable(16);
const PASSANT_A = randomTable(8);
const PASSANT_B = randomTable(8);
const TURN_A = random32();
const TURN_B = random32();

/** File of a pawn that can really be taken in passing, or -1. FENs from different sources disagree about the rest. */
function passantFile(board: FastBoard): number {
  const to = board.enPassant;
  if (to < 0) return -1;
  const from = to + (board.turn === WHITE ? -16 : 16);
  const pawn = PAWN | board.turn;
  const beside = (!((from - 1) & 0x88) && board.squares[from - 1] === pawn) || (!((from + 1) & 0x88) && board.squares[from + 1] === pawn);
  return beside ? to & 7 : -1;
}

function piecesKey(board: FastBoard, table: Int32Array, turn: number): number {
  let key = board.turn === WHITE ? 0 : turn;
  for (let at = 0; at < 120; at++) {
    if (at & 0x88) at += 7;
    else if (board.squares[at]) key ^= table[(board.squares[at]! << 7) | at]!;
  }
  return key;
}

const keyText = (a: number, b: number): string => `${a},${b}`;

/** Same text for the same position, whatever the move counters say. */
export function positionKey(position: string | FastBoard): string {
  const board = typeof position === 'string' ? new FastBoard(position) : position;
  const file = passantFile(board);
  return keyText(
    piecesKey(board, PIECE_A, TURN_A) ^ CASTLING_A[board.castling]! ^ (file < 0 ? 0 : PASSANT_A[file]!),
    piecesKey(board, PIECE_B, TURN_B) ^ CASTLING_B[board.castling]! ^ (file < 0 ? 0 : PASSANT_B[file]!),
  );
}

// ---------------------------------------------------------------- search

export interface RootMove {
  move: FastMove;
  uci: string;
  /** Centipawns for the side to move, before `bias`. Only exact for moves that led at some point. */
  score: number;
  /** Added when comparing moves: taste, moods and mistakes. */
  bias: number;
  /** Goes back to a position this game has already been in. */
  repeats: boolean;
}

export interface ThinkerOptions {
  /** Deepest look-ahead in half-moves. Captures are followed further. */
  depth: number;
  bias?: (board: FastBoard, move: FastMove) => number;
  /** `positionKey` of every position the game has been through. */
  seen?: ReadonlySet<string>;
  /** Only consider these first moves. */
  only?: (board: FastBoard, move: FastMove) => boolean;
  /** Centipawns for the side to move. Defaults to the bots' own judgement. */
  judge?: (board: FastBoard) => number;
  /** Positions remembered, as a power of two. */
  memory?: number;
}

function copyOf(board: FastBoard): FastBoard {
  const copy = new FastBoard('');
  copy.squares.set(board.squares);
  copy.turn = board.turn;
  copy.castling = board.castling;
  copy.enPassant = board.enPassant;
  copy.kings = [...board.kings];
  return copy;
}

export class Thinker {
  /** Positions looked at so far. */
  nodes = 0;
  /** Look-ahead of the pass in progress. */
  depth = 1;
  done = false;
  /** The move it would play if stopped now. */
  choice: RootMove | null = null;
  readonly roots: RootMove[] = [];

  private readonly board: FastBoard;
  private readonly judge: (board: FastBoard) => number;
  private readonly maxDepth: number;
  private rootIndex = 0;
  private rootBest = -INFINITE;

  private ply = 0;
  private resolved = false;
  private value = 0;

  private readonly moves: FastMove[][] = Array.from({ length: MAX_PLY }, () => []);
  private readonly weights: number[][] = Array.from({ length: MAX_PLY }, () => []);
  private readonly next = new Int32Array(MAX_PLY);
  private readonly legal = new Int32Array(MAX_PLY);
  private readonly left = new Int32Array(MAX_PLY);
  private readonly alpha = new Int32Array(MAX_PLY);
  private readonly beta = new Int32Array(MAX_PLY);
  private readonly floor = new Int32Array(MAX_PLY);
  private readonly best = new Int32Array(MAX_PLY);
  private readonly bestMove = new Int32Array(MAX_PLY);
  private readonly current = new Int32Array(MAX_PLY);
  private readonly stage = new Uint8Array(MAX_PLY);
  private readonly checked = new Uint8Array(MAX_PLY);
  private readonly savedPassant = new Int32Array(MAX_PLY);
  /** Keys without castling and en passant, then with them. */
  private readonly baseA = new Int32Array(MAX_PLY);
  private readonly baseB = new Int32Array(MAX_PLY);
  private readonly keyA = new Int32Array(MAX_PLY);
  private readonly keyB = new Int32Array(MAX_PLY);

  private readonly killers = new Int32Array(MAX_PLY * 2);
  private readonly history = new Int32Array(16 * 128);
  /** What is remembered about positions already searched. `tableInfo` holds depth * 4 + bound. */
  private readonly mask: number;
  private readonly tableA: Int32Array;
  private readonly tableB: Int32Array;
  private readonly tableMove: Int32Array;
  private readonly tableScore: Int32Array;
  private readonly tableInfo: Int32Array;

  constructor(position: string | FastBoard, options: ThinkerOptions) {
    const board = typeof position === 'string' ? new FastBoard(position) : copyOf(position);
    this.board = board;
    this.maxDepth = options.depth;
    this.judge = options.judge ?? evaluate;
    const size = 1 << (options.memory ?? 15);
    this.mask = size - 1;
    this.tableA = new Int32Array(size);
    this.tableB = new Int32Array(size);
    this.tableMove = new Int32Array(size);
    this.tableScore = new Int32Array(size);
    this.tableInfo = new Int32Array(size);
    this.baseA[0] = piecesKey(board, PIECE_A, TURN_A);
    this.baseB[0] = piecesKey(board, PIECE_B, TURN_B);
    this.sign(0);
    for (const move of board.legalMoves()) {
      if (options.only && !options.only(board, move)) continue;
      const bias = Math.round(options.bias?.(board, move) ?? 0);
      this.play(move, 0);
      const repeats = options.seen?.has(keyText(this.keyA[1]!, this.keyB[1]!)) ?? false;
      board.unmake(move);
      this.roots.push({ move, uci: toUci(move), score: 0, bias, repeats });
    }
    this.choice = this.roots[0] ?? null;
    this.done = this.roots.length === 0;
  }

  /** Works until it is finished or `pause` says so, which is asked every few dozen positions. */
  run(pause: () => boolean): void {
    while (!this.done) {
      const until = this.nodes + 32;
      while (!this.done && this.nodes < until) this.step();
      if (pause()) return;
    }
  }

  private step(): void {
    if (this.resolved) {
      this.resolved = false;
      this.fold();
    } else if (this.ply === 0) this.nextRoot();
    else this.nextMove();
  }

  // -------------------------------------------------------------- the moves on the board

  private nextRoot(): void {
    if (this.rootIndex === this.roots.length) {
      const best = this.choice!;
      this.roots.splice(this.roots.indexOf(best), 1);
      this.roots.unshift(best);
      if (this.depth >= this.maxDepth || this.roots.length === 1 || Math.abs(best.score) > MATE_ZONE) {
        this.done = true;
        return;
      }
      this.depth++;
      this.rootIndex = 0;
      this.rootBest = -INFINITE;
      return;
    }
    const root = this.roots[this.rootIndex]!;
    this.play(root.move, 0);
    this.current[0] = root.move;
    this.stage[0] = FULL;
    const alpha = this.rootBest === -INFINITE ? -INFINITE : this.rootBest - root.bias;
    if (root.repeats) {
      this.ply = 1;
      this.resolve(0);
    } else this.enter(1, this.depth - 1, -INFINITE, -alpha);
  }

  private foldRoot(score: number): void {
    const root = this.roots[this.rootIndex]!;
    root.score = score;
    const total = score + root.bias;
    if (total > this.rootBest) {
      this.rootBest = total;
      this.choice = root;
    }
    this.rootIndex++;
  }

  // -------------------------------------------------------------- everything below them

  /** Plays a move that is known to be legal at `ply`, or returns false. Keys for the next ply come with it. */
  private play(move: FastMove, ply: number): boolean {
    const { board } = this;
    const s = board.squares;
    const from = moveFrom(move);
    const to = moveTo(move);
    const promotion = movePromotion(move);
    const piece = s[from]!;
    const victim = s[to]!;
    const us = board.turn;
    if (!board.make(move)) return false;
    const landed = promotion ? promotion | us : piece;
    let a = this.baseA[ply]! ^ TURN_A ^ PIECE_A[(piece << 7) | from]! ^ PIECE_A[(landed << 7) | to]!;
    let b = this.baseB[ply]! ^ TURN_B ^ PIECE_B[(piece << 7) | from]! ^ PIECE_B[(landed << 7) | to]!;
    if (victim) {
      a ^= PIECE_A[(victim << 7) | to]!;
      b ^= PIECE_B[(victim << 7) | to]!;
    } else if ((piece & 7) === PAWN && (from & 7) !== (to & 7)) {
      const taken = ((PAWN | (us ^ BLACK)) << 7) | (to + (us === WHITE ? -16 : 16));
      a ^= PIECE_A[taken]!;
      b ^= PIECE_B[taken]!;
    } else if ((piece & 7) === KING && Math.abs(to - from) === 2) {
      const rook = (ROOK | us) << 7;
      const corner = to > from ? to + 1 : to - 2;
      const inside = to > from ? to - 1 : to + 1;
      a ^= PIECE_A[rook | corner]! ^ PIECE_A[rook | inside]!;
      b ^= PIECE_B[rook | corner]! ^ PIECE_B[rook | inside]!;
    }
    this.baseA[ply + 1] = a;
    this.baseB[ply + 1] = b;
    this.sign(ply + 1);
    return true;
  }

  /** Finishes the key of the position on the board. */
  private sign(ply: number): void {
    const { board } = this;
    const file = passantFile(board);
    this.keyA[ply] = this.baseA[ply]! ^ CASTLING_A[board.castling]! ^ (file < 0 ? 0 : PASSANT_A[file]!);
    this.keyB[ply] = this.baseB[ply]! ^ CASTLING_B[board.castling]! ^ (file < 0 ? 0 : PASSANT_B[file]!);
  }

  private resolve(value: number): void {
    this.value = value;
    this.resolved = true;
  }

  /** Starts on the position now on the board. It may settle at once, or leave moves to try. */
  private enter(ply: number, depth: number, alpha: number, beta: number): void {
    const { board } = this;
    this.nodes++;
    this.ply = ply;
    for (let back = ply - 4; back >= 0; back -= 2) {
      if (this.keyA[back] === this.keyA[ply] && this.keyB[back] === this.keyB[ply]) return this.resolve(0);
    }
    const check = board.inCheck();
    let left = depth;
    if (check && ply < this.depth * 2 + 2) left = Math.max(left, 0) + 1;
    if (ply >= MAX_PLY - 1) return this.resolve(this.judge(board));
    this.left[ply] = left;
    this.checked[ply] = check ? 1 : 0;
    this.next[ply] = 0;
    this.legal[ply] = 0;
    this.floor[ply] = alpha;
    this.beta[ply] = beta;
    this.best[ply] = -INFINITE;
    this.bestMove[ply] = NO_MOVE;

    if (left <= 0) {
      const standing = this.judge(board);
      if (standing >= beta) return this.resolve(standing);
      this.best[ply] = standing;
      this.alpha[ply] = standing > alpha ? standing : alpha;
      this.rank(ply, board.pseudoMoves(true), NO_MOVE);
      return;
    }

    this.alpha[ply] = alpha;
    let known = NO_MOVE;
    const slot = this.keyA[ply]! & this.mask;
    if (this.tableInfo[slot] && this.tableA[slot] === this.keyA[ply] && this.tableB[slot] === this.keyB[ply]) {
      known = this.tableMove[slot]!;
      const info = this.tableInfo[slot]!;
      const score = this.tableScore[slot]!;
      const bound = info & 3;
      if (info >> 2 >= left && Math.abs(score) < MATE_ZONE) {
        if (bound === EXACT || (bound === AT_LEAST && score >= beta) || (bound === AT_MOST && score <= alpha)) return this.resolve(score);
      }
    }

    if (!check && left >= 3 && beta < MATE_ZONE && this.stage[ply - 1] !== PASSED && this.hasPieces() && this.judge(board) >= beta) {
      this.stage[ply] = PASSED;
      this.savedPassant[ply] = board.enPassant;
      board.enPassant = -1;
      board.turn ^= BLACK;
      this.baseA[ply + 1] = this.baseA[ply]! ^ TURN_A;
      this.baseB[ply + 1] = this.baseB[ply]! ^ TURN_B;
      this.sign(ply + 1);
      this.rank(ply, null, known);
      this.enter(ply + 1, left - 3, -beta, 1 - beta);
      return;
    }
    this.stage[ply] = FULL;
    this.rank(ply, board.pseudoMoves(), known);
  }

  /** Passing only proves something while there are pieces to move: in pawn endings being forced to move matters. */
  private hasPieces(): boolean {
    const { squares, turn } = this.board;
    for (let at = 0; at < 120; at++) {
      if (at & 0x88) {
        at += 7;
        continue;
      }
      const piece = squares[at]!;
      if (piece && (piece & BLACK) === turn && (piece & 7) !== PAWN && (piece & 7) !== KING) return true;
    }
    return false;
  }

  /** Weighs the moves of a position: remembered best, good captures, killers, then whatever has worked elsewhere. */
  private rank(ply: number, list: FastMove[] | null, known: FastMove): void {
    this.bestMove[ply] = NO_MOVE;
    this.current[ply] = known;
    const moves = list ?? [];
    this.moves[ply] = moves;
    const weights = this.weights[ply]!;
    const s = this.board.squares;
    const first = this.killers[ply * 2]!;
    const second = this.killers[ply * 2 + 1]!;
    for (let i = 0; i < moves.length; i++) {
      const move = moves[i]!;
      const victim = s[moveTo(move)]! & 7;
      const mover = s[moveFrom(move)]!;
      let weight: number;
      if (move === known) weight = 1e9;
      else if (victim) weight = 1e8 + PIECE_VALUE[victim]! * 16 - PIECE_VALUE[mover & 7]!;
      else if (movePromotion(move)) weight = 9e7 + movePromotion(move);
      else if (move === first) weight = 8e7;
      else if (move === second) weight = 7e7;
      else weight = this.history[(mover << 7) | moveTo(move)]!;
      weights[i] = weight;
    }
  }

  private nextMove(): void {
    const { board, ply } = this;
    const moves = this.moves[ply]!;
    const weights = this.weights[ply]!;
    const i = this.next[ply]!;
    if (i >= moves.length) return this.settle(ply);

    let top = i;
    for (let j = i + 1; j < moves.length; j++) if (weights[j]! > weights[top]!) top = j;
    const move = moves[top]!;
    if (top !== i) {
      moves[top] = moves[i]!;
      moves[i] = move;
      const w = weights[top]!;
      weights[top] = weights[i]!;
      weights[i] = w;
    }
    this.next[ply] = i + 1;

    const left = this.left[ply]!;
    const to = moveTo(move);
    const victim = board.squares[to]! & 7;
    const promotes = movePromotion(move) !== 0;
    if (left <= 0) {
      const gain = PIECE_VALUE[victim || PAWN]!;
      if (promotes ? movePromotion(move) !== 5 : this.best[ply]! + gain + 160 <= this.alpha[ply]!) return;
      const cost = PIECE_VALUE[board.squares[moveFrom(move)]! & 7]!;
      if (!promotes && cost > gain + 50 && board.attacked(to, board.turn ^ BLACK)) return;
    }
    if (!this.play(move, ply)) return;
    const order = this.legal[ply]!++;
    this.current[ply] = move;
    const quiet = !victim && !promotes;
    const alpha = this.alpha[ply]!;
    if (left >= 3 && order >= 4 && quiet && !this.checked[ply] && !board.inCheck()) {
      this.stage[ply] = REDUCED;
      this.enter(ply + 1, left - 2 - (order > 14 ? 1 : 0), -alpha - 1, -alpha);
      return;
    }
    this.stage[ply] = FULL;
    this.enter(ply + 1, left - 1, -this.beta[ply]!, -alpha);
  }

  /** Takes the result of the position below back to the one that led to it. */
  private fold(): void {
    const { board } = this;
    const value = -this.value;
    const ply = --this.ply;
    if (this.stage[ply] === PASSED && ply > 0) {
      board.turn ^= BLACK;
      board.enPassant = this.savedPassant[ply]!;
      if (value >= this.beta[ply]!) return this.resolve(value > MATE_ZONE ? this.beta[ply]! : value);
      this.stage[ply] = FULL;
      this.rank(ply, board.pseudoMoves(), this.current[ply]!);
      return;
    }
    const move = this.current[ply]!;
    if (ply === 0) {
      board.unmake(move);
      return this.foldRoot(value);
    }
    if (this.stage[ply] === REDUCED && value > this.alpha[ply]!) {
      this.stage[ply] = FULL;
      this.enter(ply + 1, this.left[ply]! - 1, -this.beta[ply]!, -this.alpha[ply]!);
      return;
    }
    board.unmake(move);
    if (value > this.best[ply]!) {
      this.best[ply] = value;
      this.bestMove[ply] = move;
    }
    if (value > this.alpha[ply]!) this.alpha[ply] = value;
    if (value < this.beta[ply]!) return;
    const left = this.left[ply]!;
    if (left > 0 && !board.squares[moveTo(move)] && !movePromotion(move)) {
      if (this.killers[ply * 2] !== move) {
        this.killers[ply * 2 + 1] = this.killers[ply * 2]!;
        this.killers[ply * 2] = move;
      }
      const at = (board.squares[moveFrom(move)]! << 7) | moveTo(move);
      this.history[at] = Math.min(1e6, this.history[at]! + left * left);
    }
    this.settle(ply);
  }

  /** Every move worth trying has been tried, or one was too good to need the rest. */
  private settle(ply: number): void {
    const left = this.left[ply]!;
    if (left > 0 && this.legal[ply] === 0) return this.resolve(this.checked[ply] ? ply - MATE : 0);
    const score = this.best[ply]!;
    if (left > 0) {
      const slot = this.keyA[ply]! & this.mask;
      this.tableA[slot] = this.keyA[ply]!;
      this.tableB[slot] = this.keyB[ply]!;
      this.tableMove[slot] = this.bestMove[ply]!;
      this.tableScore[slot] = score;
      this.tableInfo[slot] = left * 4 + (score >= this.beta[ply]! ? AT_LEAST : score > this.floor[ply]! ? EXACT : AT_MOST);
    }
    this.resolve(score);
  }
}
