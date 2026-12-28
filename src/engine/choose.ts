/** How each level picks its move, and how the thinking is spread out so the interface never stalls. */
import { Chess } from 'chess.js';
import {
  FastBoard, KNIGHT, KING, PAWN, PIECE_VALUE, moveFrom, moveTo, toUci, type FastMove,
} from '../rules/fast-board.ts';
import { playUci } from '../rules/position.ts';
import { exchangeGain } from '../rules/search.ts';
import { bookMove } from './book.ts';
import { Thinker, positionKey } from './thinker.ts';
import type { BotLevel } from './types.ts';

interface Mind {
  /** Half-moves looked ahead before only captures are followed. */
  depth: number;
  /** Random centipawns, either way, added to its opinion of every move. */
  wobble: number;
  /** How often it plays the first thing that comes to mind instead of thinking. */
  daydream: number;
  /** When daydreaming, how often it notices something is free. */
  notices: number;
  /** Knows the opening book. */
  reads: boolean;
  /** Shortest and longest pause before it moves, in milliseconds. */
  pause: readonly [number, number];
}

const MINDS: Record<BotLevel, Mind> = {
  1: { depth: 0, wobble: 0, daydream: 1, notices: 0.4, reads: false, pause: [500, 900] },
  2: { depth: 1, wobble: 130, daydream: 0.33, notices: 0.65, reads: false, pause: [500, 1000] },
  3: { depth: 2, wobble: 60, daydream: 0.09, notices: 0.9, reads: true, pause: [550, 1100] },
  4: { depth: 3, wobble: 35, daydream: 0.02, notices: 1, reads: true, pause: [650, 1200] },
  5: { depth: 14, wobble: 5, daydream: 0, notices: 1, reads: true, pause: [700, 1200] },
};

/** The longest any bot thinks, in milliseconds. */
export const THINKING_CAP = 1200;
/** Milliseconds of work before letting the interface have a turn. */
const SLICE = 8;
/** Positions, as a limit that does not depend on a clock: plenty for level 5, and only fast computers get this far. */
const MOST_NODES = 400_000;
const NODES_PER_SLICE = 12_000;

export interface ChooseOptions {
  /** Stops the thinking at once. The answer is then null. */
  signal?: AbortSignal;
  /** FENs the game has been through, so that a winning bot does not repeat itself into a draw. */
  seen?: readonly string[];
  /** Skips the pause that makes a quick answer feel considered. */
  hurry?: boolean;
  random?: () => number;
}

/** Each opponent leans a little towards what it loves. Never enough to matter more than a pawn. */
function taste(level: BotLevel, board: FastBoard, move: FastMove): number {
  const piece = board.squares[moveFrom(move)]! & 7;
  const victim = board.squares[moveTo(move)]! & 7;
  switch (level) {
    case 2:
      return victim ? 20 + PIECE_VALUE[victim]! / 20 : 0;
    case 3: {
      board.make(move);
      const check = board.inCheck();
      board.unmake(move);
      return (piece === KNIGHT ? 14 : 0) + (check ? 18 : 0);
    }
    case 4:
      return piece === KING && Math.abs(moveTo(move) - moveFrom(move)) === 2 ? 25 : 0;
    default:
      return 0;
  }
}

/** A move without looking ahead: something free if it happens to notice, otherwise whatever is nearest. */
function impulse(board: FastBoard, moves: FastMove[], notices: number, random: () => number): FastMove {
  if (random() < notices) {
    let gift: FastMove | undefined;
    let most = 0;
    for (const move of moves) {
      const victim = board.squares[moveTo(move)]! & 7;
      if (!victim) continue;
      board.make(move);
      const gain = PIECE_VALUE[victim]! - exchangeGain(board, moveTo(move));
      board.unmake(move);
      if (gain > most) {
        most = gain;
        gift = move;
      }
    }
    if (gift !== undefined) return gift;
  }
  // Kings and rook pawns shuffling about at random look broken rather than naive.
  const weights = moves.map((move) => {
    const piece = board.squares[moveFrom(move)]! & 7;
    const file = moveTo(move) & 7;
    if (piece === KING) return 1;
    return piece === PAWN && (file === 0 || file === 7) ? 2 : 4;
  });
  let pick = random() * weights.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < moves.length; i++) {
    pick -= weights[i]!;
    if (pick < 0) return moves[i]!;
  }
  return moves[moves.length - 1]!;
}

/** Either a move at once, or a search to be run for as long as the caller likes. Null when the game is over. */
function consider(fen: string, level: BotLevel, random: () => number, seen: readonly string[]): string | Thinker | null {
  const board = new FastBoard(fen);
  const moves = board.legalMoves();
  if (!moves.length) return null;
  if (moves.length === 1) return toUci(moves[0]!);
  const mind = MINDS[level];
  const known = mind.reads ? bookMove(fen, random) : undefined;
  if (known) return known;
  if (random() < mind.daydream) return toUci(impulse(board, moves, mind.notices, random));
  return new Thinker(fen, {
    depth: mind.depth,
    bias: (at, move) => (random() * 2 - 1) * mind.wobble + taste(level, at, move),
    seen: new Set(seen.map((past) => positionKey(past))),
  });
}

/** The same choice without any waiting, for a fixed amount of work. For tests and tools. */
export function chooseMoveNow(fen: string, level: BotLevel, maxNodes: number, random: () => number, seen: readonly string[] = []): string | null {
  const thought = consider(fen, level, random, seen);
  if (!(thought instanceof Thinker)) return thought;
  thought.run(() => thought.nodes >= maxNodes);
  return thought.choice?.uci ?? null;
}

function rest(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const wake = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', wake);
      resolve();
    };
    const timer = setTimeout(wake, ms);
    signal?.addEventListener('abort', wake);
  });
}

/** The bot's move, or null if the game is over or it was told to stop. Works in short slices with breaks between them. */
export async function chooseBotMove(fen: string, level: BotLevel, options: ChooseOptions = {}): Promise<{ uci: string; san: string } | null> {
  const { signal, seen = [], hurry = false, random = Math.random } = options;
  if (signal?.aborted) return null;
  const started = performance.now();
  const thought = consider(fen, level, random, seen);
  if (thought === null) return null;

  if (thought instanceof Thinker) {
    while (!thought.done && thought.nodes < MOST_NODES && performance.now() - started < THINKING_CAP) {
      const slice = performance.now();
      const enough = thought.nodes + NODES_PER_SLICE;
      thought.run(() => performance.now() - slice >= SLICE || thought.nodes >= enough);
      await rest(0, signal);
      if (signal?.aborted) return null;
    }
  }
  if (!hurry) {
    const [least, most] = MINDS[level].pause;
    const planned = least + random() * (most - least);
    await rest(Math.max(0, planned - (performance.now() - started)), signal);
    if (signal?.aborted) return null;
  }

  const uci = thought instanceof Thinker ? thought.choice?.uci : thought;
  const move = uci ? playUci(new Chess(fen), uci) : null;
  return move ? { uci: move.lan, san: move.san } : null;
}
