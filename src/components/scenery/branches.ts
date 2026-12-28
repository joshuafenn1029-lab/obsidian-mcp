/**
 * The Tree of Might-Have-Beens, grown once from a seed. It branches like a diagram of moves: every fork is two games.
 * Everything lies between 0 and 430 across and 36 and 420 down, with the foot of the trunk at 203, 420.
 */
import { dice } from '../kit/dice';

const DEPTH = 7;
/** Stroke width of a branch by how often it has forked. The trunk itself is a filled shape. */
export const THICK = [23, 15, 10, 6.4, 4.1, 2.6, 1.6];

interface Tip {
  x: number;
  y: number;
}

function grow(seed: number): { branches: string[]; tips: Tip[] } {
  const roll = dice(seed);
  const branches = Array.from({ length: DEPTH }, () => '');
  const tips: Tip[] = [];
  /** `lean` is in radians from straight up. Branches bend outwards first and up again near the end, like old oaks. */
  const branch = (x: number, y: number, lean: number, length: number, depth: number) => {
    const bend = lean + roll(-0.16, 0.16);
    const mx = x + Math.sin(bend) * length * 0.52;
    const my = y - Math.cos(bend) * length * 0.52;
    const late = lean * (depth < 3 ? 1.08 : 0.8) + roll(-0.14, 0.14);
    const ex = mx + Math.sin(late) * length * 0.5;
    const ey = my - Math.cos(late) * length * 0.5;
    branches[depth] += `M${x.toFixed(1)} ${y.toFixed(1)}L${mx.toFixed(1)} ${my.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`;
    if (depth === DEPTH - 1) {
      tips.push({ x: ex, y: ey });
      return;
    }
    const spread = roll(0.36, 0.56) * (1 - depth * 0.03);
    const shorter = roll(0.7, 0.8);
    branch(ex, ey, late - spread * roll(0.75, 1.1), length * shorter * roll(0.88, 1.08), depth + 1);
    branch(ex, ey, late + spread * roll(0.75, 1.1), length * shorter * roll(0.88, 1.08), depth + 1);
  };
  branch(190, 268, -0.86, 64, 0);
  branch(210, 262, 0.82, 66, 0);
  branch(200, 252, -0.08, 58, 0);
  return { branches, tips };
}

const { branches, tips } = grow(29);
export const BRANCHES = branches;

/** Older than the board: it leans into its own roots, and the board has had to grow round them. */
export const TRUNK =
  'M182 270C176 296 180 318 174 340C168 366 154 388 128 400C108 408 84 410 62 420H150C160 413 168 408 177 406C174 411 172 416 171 420H238C236 415 234 410 231 406C240 408 249 413 258 420H350C328 411 302 408 282 399C256 387 242 366 236 340C230 318 232 292 222 258L212 266L200 250L190 268Z';
export const BARK =
  'M188 286C196 316 184 342 166 376C156 390 142 398 122 406M200 268C206 292 200 306 192 318M216 278C212 304 224 330 236 364C246 384 264 396 288 404M176 352C172 372 160 388 146 398M228 326C232 352 240 372 254 386M184 398C176 402 166 408 158 414M226 398C236 402 244 408 252 414';
/** A hollow in the trunk, in the shape of the one piece nobody asked about. */
export const HOLLOW = 'M189 404L192 396C195 390 197 383 197 376H190V371H196.500C190 367 187.500 360 189.500 353.500C191.500 347 196.500 343.500 203 343.500S214.500 347 216.500 353.500C218.500 360 216 367 209.500 371H216V376H209C209 383 211 390 214 396L217 404Z';

/** Which tips wake first: the lowest branches, then the crown, a little out of order. One for every lesson. */
export const LIGHTS: readonly Tip[] = (() => {
  const roll = dice(77);
  const pool = tips.map((tip) => ({ ...tip, key: tip.y + roll(-70, 70) })).sort((a, b) => b.key - a.key);
  const chosen: Tip[] = [];
  for (const { x, y } of pool) {
    if (chosen.length === 100) break;
    if (chosen.every((other) => Math.hypot(other.x - x, other.y - y) > 7)) chosen.push({ x, y });
  }
  for (const { x, y } of pool) {
    if (chosen.length === 100) break;
    if (!chosen.some((other) => other.x === x && other.y === y)) chosen.push({ x, y });
  }
  return chosen;
})();

const dot = ({ x, y }: Tip, r: number): string => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** The first `count` lights as one path. */
export const lightPath = (count: number, radius: number): string => LIGHTS.slice(0, Math.max(0, Math.min(100, count))).map((tip) => dot(tip, radius)).join('');
