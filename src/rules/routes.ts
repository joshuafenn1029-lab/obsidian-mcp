/** Shortest routes for collect steps, where one piece moves and the enemy stands still. */
import { Chess, type Square } from 'chess.js';
import { FastBoard, moveFrom, movePromotion, moveTo, toIndex, toUci } from './fast-board.ts';

export interface RouteRules {
  fen: string;
  piece: Square;
  stars: Square[];
  sneak?: boolean;
}

interface State {
  at: number;
  /** Bit per star still to collect. */
  left: number;
  /** Enemy pieces captured on the way, as square indices. */
  taken: number[];
  path: string[];
}

/** The moves a piece can make from a state, honouring `sneak`. */
function stepsFrom(rules: RouteRules, state: State): { uci: string; to: number; captured: boolean }[] {
  const board = boardAt(rules, state);
  const enemy = board.turn ^ 8;
  const out: { uci: string; to: number; captured: boolean }[] = [];
  for (const m of board.pseudoMoves()) {
    if (moveFrom(m) !== state.at || movePromotion(m)) continue;
    const captured = board.squares[moveTo(m)] !== 0;
    if (!board.make(m)) continue;
    const caught = rules.sneak === true && board.attacked(moveTo(m), enemy);
    board.unmake(m);
    if (!caught) out.push({ uci: toUci(m), to: moveTo(m), captured });
  }
  return out;
}

function boardAt(rules: RouteRules, state: State): FastBoard {
  const board = new FastBoard(rules.fen);
  board.enPassant = -1;
  board.castling = 0;
  const from = toIndex(rules.piece);
  const piece = board.squares[from]!;
  for (const s of state.taken) board.squares[s] = 0;
  board.squares[from] = 0;
  board.squares[state.at] = piece;
  if ((piece & 7) === 6) board.kings[piece >> 3] = state.at;
  return board;
}

/** The fewest moves that collect every star, or null if it cannot be done within `limit`. */
export function shortestRoute(rules: RouteRules, limit = 12): string[] | null {
  const stars = rules.stars.map(toIndex);
  let frontier: State[] = [{ at: toIndex(rules.piece), left: (1 << stars.length) - 1, taken: [], path: [] }];
  const seen = new Set<string>();
  for (let depth = 0; depth < limit; depth++) {
    const next: State[] = [];
    for (const state of frontier) {
      for (const step of stepsFrom(rules, state)) {
        const star = stars.indexOf(step.to);
        const left = star >= 0 ? state.left & ~(1 << star) : state.left;
        const taken = step.captured ? [...state.taken, step.to].sort((a, b) => a - b) : state.taken;
        const path = [...state.path, step.uci];
        if (!left) return path;
        const id = `${step.to}|${left}|${taken.join()}`;
        if (seen.has(id)) continue;
        seen.add(id);
        next.push({ at: step.to, left, taken, path });
      }
    }
    if (!next.length) return null;
    frontier = next;
  }
  return null;
}

/** What is wrong with a route, or null if it collects every star legally. */
export function routeProblem(rules: RouteRules, route: string[]): string | null {
  const stars = rules.stars.map(toIndex);
  let state: State = { at: toIndex(rules.piece), left: (1 << stars.length) - 1, taken: [], path: [] };
  for (const uci of route) {
    const step = stepsFrom(rules, state).find((s) => s.uci === uci);
    if (!step) return `${uci} is not a legal${rules.sneak ? ' and unseen' : ''} move at that point`;
    const star = stars.indexOf(step.to);
    state = {
      at: step.to,
      left: star >= 0 ? state.left & ~(1 << star) : state.left,
      taken: step.captured ? [...state.taken, step.to] : state.taken,
      path: [...state.path, uci],
    };
  }
  return state.left ? 'the route misses at least one star' : null;
}

/** The position after a legal collect move, with the player to move again. Null if the move is illegal. */
export function collectMove(fen: string, uci: string): { fen: string; caught: boolean } | null {
  const chess = new Chess(fen);
  const us = chess.turn();
  try {
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
  } catch {
    return null;
  }
  const caught = chess.isAttacked(uci.slice(2, 4) as Square, chess.turn());
  const parts = chess.fen().split(' ');
  parts[1] = us;
  parts[3] = '-';
  return { fen: parts.join(' '), caught };
}
