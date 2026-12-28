/**
 * Exact results for king and pawn against king, worked out backwards from the end.
 * Used by the lesson tools to prove `hold` goals and `outcome` claims. Too slow to build on a phone,
 * so the app never imports it.
 */
const UNKNOWN = 0;
const DRAW = 1;
const WIN = 2;
const IMPOSSIBLE = 3;

const STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]] as const;
const file = (s: number): number => s & 7;
const rank = (s: number): number => s >> 3;
const apart = (a: number, b: number): number => Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b)));

const NEIGHBOURS = Array.from({ length: 64 }, (_, s) =>
  STEPS.map(([df, dr]) => [file(s) + df, rank(s) + dr] as const)
    .filter(([f, r]) => f >= 0 && f < 8 && r >= 0 && r < 8)
    .map(([f, r]) => r * 8 + f),
);

/** White has the pawn. Pawn squares 8-55 map to 0-47. */
const key = (whiteToMove: boolean, wk: number, bk: number, pawn: number): number =>
  ((((whiteToMove ? 1 : 0) * 64 + wk) * 64 + bk) * 48) + (pawn - 8);

const pawnHits = (pawn: number, s: number): boolean => rank(s) === rank(pawn) + 1 && Math.abs(file(s) - file(pawn)) === 1;

let table: Uint8Array | undefined;

function classify(white: boolean, wk: number, bk: number, pawn: number): number {
  if (wk === pawn || bk === pawn || apart(wk, bk) <= 1 || (white && pawnHits(pawn, bk))) return IMPOSSIBLE;
  if (white) {
    const goal = pawn + 8;
    if (rank(pawn) === 6 && goal !== wk && goal !== bk && (apart(bk, goal) > 1 || apart(wk, goal) === 1)) return WIN;
    return UNKNOWN;
  }
  if (apart(bk, pawn) === 1 && apart(wk, pawn) > 1) return DRAW;
  const canMove = NEIGHBOURS[bk]!.some((s) => apart(s, wk) > 1 && !pawnHits(pawn, s) && s !== pawn);
  return canMove ? UNKNOWN : DRAW;
}

function build(): Uint8Array {
  const t = new Uint8Array(2 * 64 * 64 * 48);
  const open: [boolean, number, number, number][] = [];
  for (const white of [true, false])
    for (let wk = 0; wk < 64; wk++)
      for (let bk = 0; bk < 64; bk++)
        for (let pawn = 8; pawn < 56; pawn++) {
          const verdict = classify(white, wk, bk, pawn);
          t[key(white, wk, bk, pawn)] = verdict;
          if (verdict === UNKNOWN) open.push([white, wk, bk, pawn]);
        }
  let pending = open;
  for (let changed = true; changed; ) {
    changed = false;
    const still: typeof open = [];
    for (const position of pending) {
      const [white, wk, bk, pawn] = position;
      const next: number[] = [];
      if (white) {
        for (const s of NEIGHBOURS[wk]!) if (s !== pawn && apart(s, bk) > 1) next.push(t[key(false, s, bk, pawn)]!);
        const one = pawn + 8;
        if (one < 56 && one !== wk && one !== bk) {
          next.push(t[key(false, wk, bk, one)]!);
          const two = one + 8;
          if (rank(pawn) === 1 && two !== wk && two !== bk) next.push(t[key(false, wk, bk, two)]!);
        }
      } else {
        for (const s of NEIGHBOURS[bk]!) if (s !== pawn && apart(s, wk) > 1 && !pawnHits(pawn, s)) next.push(t[key(true, wk, s, pawn)]!);
      }
      const [good, bad] = white ? [WIN, DRAW] : [DRAW, WIN];
      const verdict = next.includes(good) ? good : next.every((v) => v === bad) ? bad : UNKNOWN;
      if (verdict === UNKNOWN) still.push(position);
      else {
        t[key(white, wk, bk, pawn)] = verdict;
        changed = true;
      }
    }
    pending = still;
  }
  // Whatever never resolves is a position White cannot make progress in.
  for (const [white, wk, bk, pawn] of pending) t[key(white, wk, bk, pawn)] = DRAW;
  return t;
}

/** 'w' or 'b' for the side that wins, 'draw', or null if this is not king and pawn against king. */
export function kpkResult(fen: string): 'w' | 'b' | 'draw' | null {
  const [placement = '', turn] = fen.split(' ');
  const found: Record<string, number[]> = {};
  placement.split('/').forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (ch >= '1' && ch <= '8') f += Number(ch);
      else (found[ch] ??= []).push((7 - i) * 8 + f++);
    }
  });
  const pieces = Object.keys(found).sort().join('');
  if (pieces !== 'KPk' && pieces !== 'Kkp') return null;
  if ((found.P ?? found.p)!.length !== 1) return null;
  table ??= build();
  const whiteHasPawn = Boolean(found.P);
  const flip = (s: number): number => (whiteHasPawn ? s : s ^ 56);
  const strongKing = flip((whiteHasPawn ? found.K : found.k)![0]!);
  const weakKing = flip((whiteHasPawn ? found.k : found.K)![0]!);
  const pawn = flip((found.P ?? found.p)![0]!);
  const strongToMove = (turn === 'w') === whiteHasPawn;
  const verdict = table[key(strongToMove, strongKing, weakKing, pawn)];
  if (verdict === IMPOSSIBLE) return null;
  return verdict === WIN ? (whiteHasPawn ? 'w' : 'b') : 'draw';
}
