// The measurements every garment is cut to. Pure maths.
//
// Contours are tables of x at height y, in the space of the region they belong to (see regions.ts). Garments are drawn in (u, y):
// u runs from 0 at the contour of his back to 1 at the contour of his front, so one drawing fits every build.
import { lerp } from '../core/math';
import type { P } from '../art/pen';
import { bodySpec, type BodySpec } from '../rig/skeleton';
import type { BodyType, Build } from '../types/appearance';

type Table = readonly (readonly [y: number, x: number])[];

/** Smooth (monotone enough) reading of a table. */
function read(t: Table, y: number): number {
  const n = t.length;
  if (y <= (t[0] as readonly number[])[0]!) return t[0]![1];
  if (y >= t[n - 1]![0]) return t[n - 1]![1];
  let i = 0;
  while (y > t[i + 1]![0]) i++;
  const p1 = t[i]!;
  const p2 = t[i + 1]!;
  const p0 = t[i - 1] ?? p1;
  const p3 = t[i + 2] ?? p2;
  const h = p2[0] - p1[0];
  const k = (y - p1[0]) / h;
  const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * h;
  const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * h;
  const k2 = k * k;
  const k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * p1[1] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2[1] + (k3 - k2) * m2;
}

export interface Contour {
  /** x of the contour at height y, `ease` units of room added outwards. */
  back(y: number, ease?: number): number;
  front(y: number, ease?: number): number;
  /** A point at `u` across the body, 0 back to 1 front. */
  at(u: number, y: number, ease?: number): [number, number];
}
export interface Body {
  spec: BodySpec;
  type: BodyType;
  build: Build;
  female: boolean;
  trunk: Contour & {
    /** u of the line down the middle of the chest: buttons, buckle, tie. */
    mid(y: number): number;
    /** Point on that line. */
    middle(y: number, dx?: number): [number, number];
  };
  arm: Contour;
  leg: Contour;
  /** Trunk space. */
  shoulderN: { x: number; y: number };
  shoulderF: { x: number; y: number };
}

const contour = (back: Table, front: Table): Contour => ({
  back: (y, ease = 0) => read(back, y) - ease,
  front: (y, ease = 0) => read(front, y) + ease,
  at(u, y, ease = 0) { return [lerp(this.back(y, ease), this.front(y, ease), u), y]; },
});

export function measure(type: BodyType, build: Build): Body {
  const spec = bodySpec(type, build);
  const female = type === 'female';
  const heavy = build === 'heavy';
  const g = spec.girth;
  // Broader than the skeleton asks for: thick chests, sloping shoulders, arms that have done work. Only the drawing, never the hit shapes.
  const w = spec.limb * (female ? 1.09 : 1.17) * (heavy ? 1.05 : 1);
  const top = spec.spine.y + spec.chest.y;
  const N = { x: spec.shoulderN.x, y: top + spec.shoulderN.y };
  const F = { x: spec.shoulderF.x, y: top + spec.shoulderF.y };
  const belly = heavy ? (female ? 5.4 : 9.6) : 0;
  const neck = female ? 0.86 : heavy ? 1.26 : build === 'lean' ? 1.02 : 1.12;
  const r = 9.4 * w;

  const back: Table = female ? [
    [-92, -3.8 * neck], [-84, -4.3 * neck], [-80.5, -6.8], [-77.5, N.x + 3], [-74.5, N.x - 3], [-71, N.x - r + 1.6], [-67, N.x - r], [-59, N.x - r + 1.2], [-49, -18.8 * g], [-39, -16.8 * g], [-29, -14.4 * g], [-22, -13.8 * g], [-14, -15 * g], [-5, -19 * g], [4, -20.4 * g], [11, -20 * g], [18, -18 * g],
  ] : [
    [-92, -4.9 * neck], [-84, -5.5 * neck], [-80.5, -8.4], [-77.5, N.x + 2], [-74.5, N.x - 3.6], [-71, N.x - r + 1.4], [-67, N.x - r], [-59, N.x - r + 0.7], [-49, -21.4 * lerp(1, g, 0.7)], [-39, -19.6 * lerp(1, g, 0.9)], [-29, -17.6 * g], [-21, -16.8 * g], [-12, -17 * g], [-4, -18.2 * g], [4, -18.4 * lerp(1, g, 0.85)], [11, -18.7 * lerp(1, g, 0.8)], [18, -17.4 * lerp(1, g, 0.8)],
  ];
  const front: Table = female ? [
    [-92, 7 * neck + 1], [-84, 7.8 * neck + 1], [-80, 10.4], [-77.5, F.x - 1.6], [-74.5, F.x + 2.6], [-71, F.x + r * 0.66], [-67, F.x + r * 0.8], [-59, F.x + r * 0.92], [-52, F.x + r * 0.86 + 1.4], [-45, 20.6 * g], [-37, 17.2 * g + belly * 0.4], [-29, 14.8 * g + belly * 0.8], [-22, 14.4 * g + belly], [-14, 15.6 * g + belly], [-5, 18 * g + belly * 0.6], [4, 19 * g], [11, 18.4 * g], [18, 16 * g],
  ] : [
    [-92, 7.8 * neck], [-84, 8.8 * neck], [-80, 11.4], [-77.5, F.x - 1], [-74.5, F.x + 3.4], [-71, F.x + r * 0.74], [-67, F.x + r * 0.88], [-59, F.x + r * 0.9], [-49, 24.4 * lerp(1, g, 0.6)], [-39, 22 * lerp(1, g, 0.9) + belly * 0.5], [-29, 19 * g + belly * 0.9], [-21, 17.6 * g + belly], [-12, 16.6 * g + belly], [-4, 17.2 * g + belly * 0.6], [4, 17.9 * lerp(1, g, 0.85)], [11, 17.7 * lerp(1, g, 0.8)], [18, 16 * lerp(1, g, 0.8)],
  ];
  const t = contour(back, front);
  const bulge = heavy ? 0.03 : 0;
  const mid = (y: number): number => (y < -70 ? lerp(0.62, 0.67, Math.min(1, (y + 92) / 22)) : y < -40 ? lerp(0.67, 0.69 + bulge, (y + 70) / 30) : lerp(0.69 + bulge, 0.675, Math.min(1, (y + 40) / 45)));

  const arm = contour(
    [[-16, -5 * w], [-9, -7 * w], [-4, -8.8 * w], [3, -9.4 * w], [11, -9.1 * w], [20, -8 * w], [30, -6.9 * w], [36, -6.9 * w], [42, -7.7 * w], [50, -7.4 * w], [60, -5.4 * w], [69, -4.1 * w], [84, -4.1 * w]],
    [[-16, 4 * w], [-9, 5.2 * w], [-4, 6.4 * w], [3, 7.6 * w], [11, 8.1 * w], [20, 7.7 * w], [30, 6 * w], [36, 5.4 * w], [42, 6.7 * w], [50, 6.6 * w], [60, 5 * w], [69, 3.9 * w], [84, 3.9 * w]],
  );
  const h = female ? lerp(w, 1.04, 0.45) : w * 0.96;
  const leg = contour(
    [[-10, -10.6 * h], [2, -11.6 * h], [14, -11.6 * h], [28, -10 * h], [42, -8.1 * w], [52, -7.6 * w], [60, -8.5 * w], [70, -8.8 * w], [82, -6.9 * w], [94, -5.2 * w], [101, -5 * w], [116, -5 * w]],
    [[-10, 10 * h], [2, 11.4 * h], [14, 11.7 * h], [28, 10.4 * h], [42, 8.7 * w], [50, 8.9 * w], [58, 7.4 * w], [70, 6.3 * w], [82, 5.5 * w], [94, 4.9 * w], [101, 4.9 * w], [116, 4.9 * w]],
  );
  return { spec, type, build, female, arm, leg, shoulderN: N, shoulderF: F, trunk: { ...t, mid, middle(y, dx = 0) { return [lerp(t.back(y), t.front(y), mid(y)) + dx, y]; } } };
}

/** A closed shape that follows both contours from y0 to y1. `top` and `bottom` are the points that join them (back to front for the top, front to back for the bottom). */
export function hull(c: Contour, ys: readonly number[], ease: number | ((y: number) => number), top: readonly P[] = [], bottom: readonly P[] = []): P[] {
  const e = typeof ease === 'number' ? () => ease : ease;
  const last = ys.length - 1;
  const front: P[] = ys.map((y, i) => [c.front(y, e(y)), y, i === 0 || i === last ? 1 : 0]);
  const back: P[] = [...ys].reverse().map((y, i) => [c.back(y, e(y)), y, i === 0 || i === last ? 1 : 0]);
  return [...top, ...front, ...bottom, ...back];
}
