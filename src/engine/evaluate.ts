/** Positional judgement for the bots, in centipawns. Tables are built from a few rules so they can be read and argued with. */
import { BISHOP, BLACK, KING, KNIGHT, PAWN, QUEEN, ROOK, WHITE, type FastBoard } from '../rules/fast-board.ts';

/** Indexed by piece type. Close to the lesson values, with bishops a shade above knights. */
const MATERIAL_MIDDLE = [0, 90, 315, 330, 490, 950, 0];
const MATERIAL_END = [0, 115, 300, 325, 530, 960, 0];
/** How much each piece keeps the game a middlegame. Both full armies add up to 24. */
const PHASE = [0, 0, 1, 1, 2, 4, 0];
const FULL_PHASE = 24;

const PASSED_MIDDLE = [0, 0, 5, 12, 28, 55, 95, 0];
const PASSED_END = [0, 8, 16, 34, 64, 115, 180, 0];

/** Value of a white piece standing on a square. `file` and `rank` run from 0. */
function placement(type: number, file: number, rank: number): [middle: number, end: number] {
  /** 0 on the corners, 6 on d4, e4, d5 and e5. */
  const centre = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
  const central = file === 3 || file === 4;
  switch (type) {
    case PAWN: {
      const step = rank - 1;
      if (central) return [[-14, 4, 24, 30, 36, 46, 60][step] ?? 0, step * 6];
      const edge = file === 0 || file === 7;
      return [(file === 2 && rank === 3 ? 12 : 0) + step * (edge ? 1 : 3) - (edge ? 4 : 0), step * 6];
    }
    case KNIGHT:
      return [centre * 9 - 36, centre * 7 - 28];
    case BISHOP:
      return [centre * 4 - 12 - (rank === 0 ? 10 : 0), centre * 3 - 10];
    case ROOK:
      return [(rank === 6 ? 18 : 0) + (central ? 6 : 0) - (rank > 1 && rank < 5 ? 5 : 0), rank === 6 ? 14 : 0];
    case QUEEN:
      return [centre - (rank > 1 ? 4 : 0), centre * 4 - 12];
    case KING: {
      const tucked = file === 6 || file === 2 || file === 1 ? 32 : file === 7 || file === 0 ? 20 : 0;
      return [rank === 0 ? tucked : rank === 1 ? -22 : -28 - rank * 10, centre * 9 - 30];
    }
    default:
      return [0, 0];
  }
}

/** Indexed by piece code * 128 + square. Black entries are mirrored and negative, so a plain sum favours White. */
const MIDDLE = new Int16Array(16 * 128);
const END = new Int16Array(16 * 128);
for (let type = PAWN; type <= KING; type++) {
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const [middle, end] = placement(type, file, rank);
      const white = ((type | WHITE) << 7) | (rank << 4) | file;
      const black = ((type | BLACK) << 7) | ((7 - rank) << 4) | file;
      MIDDLE[white] = MATERIAL_MIDDLE[type]! + middle;
      END[white] = MATERIAL_END[type]! + end;
      MIDDLE[black] = -MIDDLE[white]!;
      END[black] = -END[white]!;
    }
  }
}

const distance = (a: number, b: number): number => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));

const DIAGONAL_STEPS = [15, 17, -15, -17];
const STRAIGHT_STEPS = [1, -1, 16, -16];

/** Scratch space, reused so that judging a position allocates nothing. Files are offset by one to skip edge checks. */
const pawnCount = [new Int8Array(10), new Int8Array(10)] as const;
/** For White the rearmost pawn on each file, for Black the same seen from White's side: its highest rank. */
const rearWhite = new Int8Array(10);
const rearBlack = new Int8Array(10);
const pawns = new Int16Array(64);
const rooks = new Int16Array(64);

/** Free squares along each line, which is most of what a slider wants. */
function reach(squares: Int8Array, from: number, steps: number[]): number {
  let count = 0;
  for (let i = 0; i < 4; i++) {
    const step = steps[i]!;
    let to = from + step;
    while (!(to & 0x88)) {
      count++;
      if (squares[to]) break;
      to += step;
    }
  }
  return count;
}

/** Pawns standing in front of a castled king, out of three. A missing one costs more while queens are on. */
function shelter(squares: Int8Array, king: number, side: number): number {
  const file = king & 7;
  const rank = king >> 4;
  if (side === WHITE ? rank > 1 : rank < 6) return 0;
  if (file > 2 && file < 5) return 0;
  const forward = side === WHITE ? 16 : -16;
  const pawn = PAWN | side;
  let cover = 0;
  for (let aside = -1; aside <= 1; aside++) {
    const near = king + forward + aside;
    if (near & 0x88) {
      cover += 6;
      continue;
    }
    if (squares[near] === pawn) cover += 12;
    else if (!((near + forward) & 0x88) && squares[near + forward] === pawn) cover += 7;
  }
  return cover;
}

/** How good the position is for the side to move. */
export function evaluate(board: FastBoard): number {
  const { squares, kings } = board;
  let middle = 0;
  let end = 0;
  let phase = 0;
  let pawnTotal = 0;
  let rookTotal = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let whiteForce = 0;
  let blackForce = 0;
  pawnCount[0].fill(0);
  pawnCount[1].fill(0);
  rearWhite.fill(8);
  rearBlack.fill(-1);

  for (let at = 0; at < 120; at++) {
    if (at & 0x88) {
      at += 7;
      continue;
    }
    const piece = squares[at]!;
    if (!piece) continue;
    const type = piece & 7;
    const white = piece < BLACK;
    middle += MIDDLE[(piece << 7) | at]!;
    end += END[(piece << 7) | at]!;
    if (type === KING) continue;
    phase += PHASE[type]!;
    if (white) whiteForce += MATERIAL_END[type]!;
    else blackForce += MATERIAL_END[type]!;
    if (type === PAWN) {
      const file = (at & 7) + 1;
      const rank = at >> 4;
      pawns[pawnTotal++] = at;
      if (white) {
        pawnCount[0][file]!++;
        if (rank < rearWhite[file]!) rearWhite[file] = rank;
      } else {
        pawnCount[1][file]!++;
        if (rank > rearBlack[file]!) rearBlack[file] = rank;
      }
    } else if (type !== KNIGHT) {
      let freedom = 0;
      if (type !== ROOK) freedom += reach(squares, at, DIAGONAL_STEPS);
      if (type !== BISHOP) freedom += reach(squares, at, STRAIGHT_STEPS);
      const worth = type === QUEEN ? freedom : type === ROOK ? freedom * 2 : freedom * 3;
      middle += white ? worth : -worth;
      end += white ? worth : -worth;
      if (type === ROOK) rooks[rookTotal++] = at;
      else if (type === BISHOP) {
        if (white) whiteBishops++;
        else blackBishops++;
      }
    }
  }

  if (!pawnTotal && whiteForce <= MATERIAL_END[BISHOP]! && blackForce <= MATERIAL_END[BISHOP]!) return 0;

  if (whiteBishops > 1) {
    middle += 26;
    end += 40;
  }
  if (blackBishops > 1) {
    middle -= 26;
    end -= 40;
  }

  for (let i = 0; i < pawnTotal; i++) {
    const at = pawns[i]!;
    const white = squares[at]! < BLACK;
    const sign = white ? 1 : -1;
    const file = (at & 7) + 1;
    const rank = at >> 4;
    const own = pawnCount[white ? 0 : 1];
    if (own[file]! > 1) {
      middle -= sign * 9;
      end -= sign * 14;
    }
    if (!own[file - 1] && !own[file + 1]) {
      middle -= sign * 13;
      end -= sign * 10;
    }
    const free = white
      ? rearBlack[file - 1]! <= rank && rearBlack[file]! <= rank && rearBlack[file + 1]! <= rank
      : rearWhite[file - 1]! >= rank && rearWhite[file]! >= rank && rearWhite[file + 1]! >= rank;
    if (!free) continue;
    const step = white ? rank : 7 - rank;
    const ahead = at + (white ? 16 : -16);
    middle += sign * PASSED_MIDDLE[step]!;
    let bonus = PASSED_END[step]!;
    if (squares[ahead]) bonus = bonus * 0.6;
    const mine = kings[white ? 0 : 1]!;
    const theirs = kings[white ? 1 : 0]!;
    end += sign * (bonus + (distance(theirs, ahead) - distance(mine, ahead)) * (4 + step * 2));
  }

  for (let i = 0; i < rookTotal; i++) {
    const at = rooks[i]!;
    const white = squares[at]! < BLACK;
    const file = (at & 7) + 1;
    if (pawnCount[white ? 0 : 1][file]) continue;
    const road = pawnCount[white ? 1 : 0][file] ? 10 : 20;
    middle += white ? road : -road;
  }

  middle += shelter(squares, kings[0]!, WHITE) - shelter(squares, kings[1]!, BLACK);

  const weight = phase > FULL_PHASE ? FULL_PHASE : phase;
  let score = (middle * weight + end * (FULL_PHASE - weight)) / FULL_PHASE;

  // With nothing left to fight for, chase the bare king to the edge and walk your own king up to it.
  if (whiteForce > blackForce + 400 && blackForce < 400) score += chase(kings[0]!, kings[1]!);
  else if (blackForce > whiteForce + 400 && whiteForce < 400) score -= chase(kings[1]!, kings[0]!);

  return Math.round(board.turn === WHITE ? score : -score) + 8;
}

function chase(hunter: number, prey: number): number {
  const centre = Math.abs((prey & 7) - 3.5) + Math.abs((prey >> 4) - 3.5);
  return centre * 14 + (14 - distance(hunter, prey)) * 6;
}
