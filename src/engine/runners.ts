/** Proves that a pawn will promote whatever the other side does. When in doubt the answer is no. */
import { KING, PAWN, QUEEN, WHITE, moveFrom, movePromotion, moveTo, type FastBoard, type FastMove } from '../rules/fast-board.ts';

/** Beyond this many pushes only the rule of the square is used. */
const SHORT_RUN = 3;
const BUDGET = 1_500;
/** Times the run may be held up by a check before the proof is given up. */
const DETOURS = 2;

const distance = (a: number, b: number): number => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));

/** Pushes a pawn needs to promote if nothing is in its way. */
function pushesLeft(square: number, side: number): number {
  const step = side === WHITE ? square >> 4 : 7 - (square >> 4);
  return step === 1 ? 5 : 7 - step;
}

function piecesOf(board: FastBoard, side: number): { pawns: number[]; others: number } {
  const pawns: number[] = [];
  let others = 0;
  for (let at = 0; at < 120; at++) {
    if (at & 0x88) {
      at += 7;
      continue;
    }
    const piece = board.squares[at]!;
    if (!piece || (piece & 8) !== side) continue;
    if ((piece & 7) === PAWN) pawns.push(at);
    else if ((piece & 7) !== KING) others++;
  }
  return { pawns, others };
}

/**
 * The rule of the square: a lone king further from the promotion square than the pawn is cannot catch it.
 * Only used when the defender has nothing but pawns, none of which can block, take, promote first or buy time with a check.
 */
function outruns(board: FastBoard, pawn: number): boolean {
  const side = board.turn;
  const other = side ^ 8;
  const forward = side === WHITE ? 16 : -16;
  const defence = piecesOf(board, other);
  if (defence.others) return false;
  const pushes = pushesLeft(pawn, side);
  let goal = pawn;
  for (let at = pawn + forward; !(at & 0x88); at += forward) {
    if (board.squares[at]) return false;
    goal = at;
  }
  const king = board.kings[side >> 3]!;
  const ahead = (from: number, at: number): boolean => (side === WHITE ? at >> 4 > from >> 4 : at >> 4 < from >> 4);
  let checks = 0;
  for (const at of defence.pawns) {
    if (Math.abs((at & 7) - (pawn & 7)) <= 1 && ahead(pawn, at)) return false;
    if (pushesLeft(at, other) < pushes) return false;
    if (Math.abs((at & 7) - (king & 7)) <= 1 && ahead(king, at)) checks++;
  }
  return distance(board.kings[other >> 3]!, goal) > pushes + checks;
}

class Proof {
  private spent = 0;
  private readonly board: FastBoard;

  constructor(board: FastBoard) {
    this.board = board;
  }

  /** A move by the side to move after which its pawn on `pawn` promotes and survives, against every reply. */
  run(pawn: number, pushes: number, detours = DETOURS): FastMove | null {
    const { board } = this;
    const moves = board.pseudoMoves();
    for (const move of moves) {
      if (moveFrom(move) !== pawn) continue;
      const promotion = movePromotion(move);
      if (promotion && promotion !== QUEEN) continue;
      if (this.holds(move, moveTo(move), pushes - 1, detours)) return move;
    }
    if (!detours || !board.inCheck()) return null;
    for (const move of moves) {
      if (moveFrom(move) !== pawn && this.holds(move, pawn, pushes, detours - 1)) return move;
    }
    return null;
  }

  /** After `move`, does the pawn now on `pawn` get through whatever is replied? */
  private holds(move: FastMove, pawn: number, pushes: number, detours: number): boolean {
    const { board } = this;
    if (++this.spent > BUDGET || !board.make(move)) return false;
    const promoted = (board.squares[pawn]! & 7) !== PAWN;
    let replies = 0;
    let safe = true;
    for (const reply of board.pseudoMoves()) {
      if (!board.make(reply)) continue;
      replies++;
      safe = moveTo(reply) !== pawn && board.squares[pawn] !== 0 && (promoted || (pushes > 0 && this.run(pawn, pushes, detours) !== null));
      board.unmake(reply);
      if (!safe) break;
    }
    const over = replies === 0 && !board.inCheck();
    board.unmake(move);
    return safe && !over;
  }
}

/** The first move of a pawn that can no longer be stopped, for the side to move. Null if no pawn is certain to get through. */
export function unstoppablePawn(board: FastBoard): FastMove | null {
  const { pawns } = piecesOf(board, board.turn);
  pawns.sort((a, b) => pushesLeft(a, board.turn) - pushesLeft(b, board.turn));
  for (const pawn of pawns) {
    const pushes = pushesLeft(pawn, board.turn);
    if (pushes <= SHORT_RUN) {
      const move = new Proof(board).run(pawn, pushes);
      if (move !== null) return move;
    }
    if (board.inCheck() || !outruns(board, pawn)) continue;
    const [step, leap] = board.pseudoMoves().filter((m) => moveFrom(m) === pawn && !((moveTo(m) - pawn) & 7));
    return leap ?? step ?? null;
  }
  return null;
}
