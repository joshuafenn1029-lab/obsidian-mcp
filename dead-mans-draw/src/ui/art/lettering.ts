/**
 * The game's own capitals: heavy, condensed, split at the feet like circus wood type, with coffins for counters.
 * Only the letters of the wordmark exist. The same shapes shout "Draw!" in a duel, so the title and the call are one hand.
 * Cap height is 100, the baseline is y = 100, y points down.
 */
import { curve, type P } from '../../art/pen';
import type { Vec } from '../../core/math';

export interface Glyph { w: number; /** Solid shapes; they may overlap. */ solid: P[][]; holes: P[][] }
/** A finished outline: polylines ready for a path. */
export interface Outline { solid: Vec[][]; holes: Vec[][] }

const FLARE = 7;
/** The foot of a stem: spreads, then splits. Points run left to right along the bottom (`dir` 1) or the top (-1). */
const foot = (x0: number, x1: number, y: number, dir: 1 | -1, f = FLARE): P[] => [
  [x0, y - dir * 17], [x0 - f * 0.35, y - dir * 7], [x0 - f, y - dir * 1.5, 1], [x0 - f * 0.55, y, 1],
  [(x0 + x1) / 2 - 2.4, y - dir * 1.6], [(x0 + x1) / 2, y - dir * 5.4, 1], [(x0 + x1) / 2 + 2.4, y - dir * 1.6],
  [x1 + f * 0.55, y, 1], [x1 + f, y - dir * 1.5, 1], [x1 + f * 0.35, y - dir * 7], [x1, y - dir * 17],
];
const spur = (x: number, y: number, side: 1 | -1, down: 1 | -1, r = 5): P[] => [[x, y - down * 7, 1], [x + side * r, y, 1], [x, y + down * 7, 1]];
/** An upright: split at both ends, a thorn on each side halfway. */
const stem = (x0: number, x1: number, left = true, right = true, f = FLARE): P[] => [
  ...foot(x0, x1, 0, -1, f), ...(right ? spur(x1, 50, 1, 1) : []), ...foot(x0, x1, 100, 1, f).reverse(), ...(left ? spur(x0, 50, -1, -1) : []),
];
/** Toe-pincher, seen from above. */
const coffin = (cx: number, y0: number, y1: number, w: number): P[] => {
  const s = y0 + (y1 - y0) * 0.27;
  return [[cx - w * 0.27, y0, 1], [cx + w * 0.27, y0, 1], [cx + w / 2, s, 1], [cx + w * 0.22, y1, 1], [cx - w * 0.22, y1, 1], [cx - w / 2, s, 1]];
};

export const GLYPHS: Record<string, Glyph> = {
  D: {
    w: 66,
    solid: [[
      [0, 1.5, 1], [3.2, 0, 1], [14, 1.4], [30, 0.6], [44, 1.2], [56, 8], [61.5, 22], [62, 43, 1], [67, 50, 1], [62, 57, 1], [61.5, 78], [56, 92], [44, 98.8], [30, 99.4], [14, 98.6], [3.2, 100, 1], [0, 98.5, 1], [4.6, 92], [7, 83], [7, 57, 1], [2, 50, 1], [7, 43, 1], [7, 17], [4.6, 8],
    ]],
    holes: [coffin(36, 14, 86, 19)],
  },
  E: {
    w: 57,
    solid: [[
      [0, 1.5, 1], [3.2, 0, 1], [16, 1.6], [34, 0.8], [49, 1.6], [53.5, 0, 1], [55, 1.5, 1], [53.4, 14], [55.5, 27, 1], [53, 28.5, 1], [46, 19], [36, 16], [30, 16, 1],
      [30, 41, 1], [36, 41], [39.5, 35.5], [42, 34, 1], [43.4, 42], [47, 50, 1], [43.4, 58], [42, 66, 1], [39.5, 64.5], [36, 59], [30, 59, 1],
      [30, 84, 1], [36, 84], [46, 81], [53, 71.5, 1], [55.5, 73, 1], [53.4, 86], [55, 98.5, 1], [53.5, 100, 1], [49, 98.4], [34, 99.2], [16, 98.4], [3.2, 100, 1], [0, 98.5, 1], [4.6, 92], [7, 83], [7, 57, 1], [2, 50, 1], [7, 43, 1], [7, 17], [4.6, 8],
    ]],
    holes: [],
  },
  A: {
    w: 70,
    solid: [[
      [21, 1.5, 1], [23.4, 0, 1], [32, 1.6], [35, 5, 1], [38, 1.6], [46.6, 0, 1], [49, 1.5, 1], [47.6, 8], [49.4, 20], [60, 80], [64, 92], [70, 98.5, 1], [68.4, 100, 1], [57, 98.4], [53, 94.6, 1], [49, 98.4], [38.4, 100, 1], [37, 98.5, 1], [40, 92], [39.6, 84], [38.6, 76, 1],
      [26.4, 76, 1], [25.4, 84], [25, 92], [28, 98.5, 1], [26.6, 100, 1], [19, 98.4], [15, 94.6, 1], [11, 98.4], [1.6, 100, 1], [0, 98.5, 1], [6, 92], [9, 80], [22, 20], [23, 8],
    ]],
    holes: [[[31.6, 24, 1], [33.6, 24, 1], [37, 60, 1], [27.6, 60, 1]]],
  },
  M: {
    w: 88,
    solid: [stem(7, 27, true, false, 6), stem(61, 81, false, true, 6), [[4, 0, 1], [28, 0, 1], [32, 10], [44, 44], [56, 10], [60, 0, 1], [84, 0, 1], [62, 24], [47, 78, 1], [44, 83, 1], [41, 78, 1], [26, 24]]],
    holes: [],
  },
  N: {
    w: 72,
    solid: [stem(7, 24, true, false, 6), stem(48, 65, false, true, 6), [[2, 0, 1], [25, 0, 1], [30, 10], [66, 100, 1], [47, 100, 1], [42, 88], [6, 12]]],
    holes: [],
  },
  S: {
    w: 56,
    solid: [[
      [50, 0, 1], [52.4, 2, 1], [51, 14], [53.5, 30, 1], [50.6, 32, 1], [43, 20], [31, 14.4], [24.6, 19], [25.4, 27], [34, 35], [46, 45], [54.6, 58], [55, 76], [47, 92], [32, 100.6], [18, 98.6], [10.6, 96.6], [5.6, 100, 1], [3.2, 98, 1], [4.6, 86], [1.4, 68, 1], [4.4, 66, 1], [12, 79], [24, 86], [31.6, 82.4], [31.4, 74], [23, 65], [11, 55], [2.4, 42], [1.6, 24], [9, 8], [23, -0.6], [36, 1.2], [45, 3.6],
    ]],
    holes: [],
  },
  R: {
    w: 70,
    solid: [[
      [0, 1.5, 1], [3.2, 0, 1], [14, 1.4], [30, 0.6], [44, 1], [55.6, 6.6], [60.4, 18], [60.8, 26, 1], [65, 31, 1], [60.4, 36, 1], [57, 46], [49, 53], [56, 60], [59.6, 74], [62, 88], [70, 96.6, 1], [69.4, 99, 1], [58, 100.6], [46, 97], [39, 84], [36, 66], [30, 60, 1],
      [30, 83], [31.6, 92], [36.6, 98.5, 1], [34.6, 100, 1], [22, 98.4], [18.6, 94.6, 1], [15, 98.4], [3.2, 100, 1], [0, 98.5, 1], [4.6, 92], [7, 83], [7, 57, 1], [2, 50, 1], [7, 43, 1], [7, 17], [4.6, 8],
    ]],
    holes: [coffin(35, 13, 47, 14)],
  },
  W: {
    w: 98,
    solid: [[
      [0, 1.5, 1], [1.8, 0, 1], [11, 1.6], [15, 5, 1], [19, 1.6], [29.4, 0, 1], [31, 1.5, 1], [28.6, 9], [29.6, 22], [36, 60], [42, 22], [40.6, 9], [37, 1.5, 1], [38.6, 0, 1], [46, 1.6], [49, 5, 1], [52, 1.6], [59.4, 0, 1], [61, 1.5, 1], [58, 9], [59.6, 22],
      [67, 60], [71.6, 22], [71, 9], [67.6, 1.5, 1], [69.2, 0, 1], [80, 1.6], [84, 5, 1], [88, 1.6], [96.2, 0, 1], [98, 1.5, 1], [92.4, 9], [89, 22], [75, 90], [72.6, 100, 1], [58.4, 100, 1], [56, 90], [49.4, 54], [43, 90], [40.6, 100, 1], [26.4, 100, 1], [24, 90], [9, 22], [5.6, 9],
    ]],
    holes: [],
  },
  /** The apostrophe is a round that has just left. */
  '’': { w: 20, solid: [[[5, 27, 1], [4, 14], [6.4, 4], [10, -1.4], [13.6, 4], [16, 14], [15, 27, 1]], [[3.6, 29.4, 1], [16.4, 29.4, 1], [16.4, 34, 1], [3.6, 34, 1]]], holes: [] },
  '!': { w: 30, solid: [[[2, 1.5, 1], [4, 0, 1], [12, 1.6], [15, 5, 1], [18, 1.6], [26, 0, 1], [28, 1.5, 1], [26.4, 12], [25.6, 26], [19.6, 66, 1], [15, 71, 1], [10.4, 66, 1], [4.4, 26], [3.6, 12]], [[15, 75, 1], [26, 87.5, 1], [15, 100, 1], [4, 87.5, 1]]], holes: [] },
  ' ': { w: 30, solid: [], holes: [] },
};

/** Closer than their boxes: the pairs that would leave a gap. */
const KERN: Record<string, number> = { EA: -9, AD: -6, RA: -8, AW: -15, MA: -6, AN: -6, 'N’': -1, '’S': 0, 'W!': -7, DR: 1 };

/** Sets a word: x from 0, one outline per letter. `track` is the gap between boxes. */
export function setWord(word: string, track = 6): { letters: Outline[]; w: number } {
  let x = 0;
  const letters: Outline[] = [];
  [...word].forEach((ch, i) => {
    const g = GLYPHS[ch];
    if (!g) return;
    if (i) x += track + (KERN[(word[i - 1] ?? '') + ch] ?? 0);
    const flat = (shape: P[]): Vec[] => curve(shape, true, 0.5, 2).pts.map((p) => ({ x: p.x + x, y: p.y }));
    letters.push({ solid: g.solid.map(flat), holes: g.holes.map(flat) });
    x += g.w;
  });
  return { letters, w: x };
}
/** Long straight edges get extra points first, so they bend with the rest. */
const dense = (pts: Vec[], step: number): Vec[] => pts.flatMap((p, i) => {
  const q = pts[(i + 1) % pts.length] as Vec;
  const n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / step));
  return Array.from({ length: n }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n }));
});
export const bend = (letters: Outline[], fn: (p: Vec) => Vec, step = 5): Outline[] => letters.map((l) => ({ solid: l.solid.map((s) => dense(s, step).map(fn)), holes: l.holes.map((s) => dense(s, step).map(fn)) }));

const n1 = (v: number): string => (Math.round(v * 10) / 10).toString();
export const toPath = (shapes: Vec[][]): string => shapes.map((s) => `M${s.map((p) => `${n1(p.x)} ${n1(p.y)}`).join('L')}Z`).join('');
