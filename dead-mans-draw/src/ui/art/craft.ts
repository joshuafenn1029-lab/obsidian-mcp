/** How the things on the screens are made: cutting, tearing, nailing, stitching. Used when a sheet is painted on the phone and when the small sprites are baked. */
import { INK, tone, type Tone } from '../../art/color';
import { curve, ellipse, moved, type Curve, type P, type Pen } from '../../art/pen';
import type { Vec } from '../../core/math';
import { Rng } from '../../core/rng';

/** A straight-sided outline cut by hand: every edge gets a few points that miss the ruler. */
export function cut(points: readonly (readonly [number, number])[], seed: number, off = 0.6, step = 26): P[] {
  const rng = new Rng(seed);
  return points.flatMap(([x, y], i): P[] => {
    const [nx, ny] = points[(i + 1) % points.length] as readonly [number, number];
    const len = Math.hypot(nx - x, ny - y) || 1;
    const n = Math.floor(len / step);
    const out: P[] = [[x, y, 1]];
    for (let k = 1; k <= n; k++) { const t = k / (n + 1); out.push([x + (nx - x) * t + rng.range(-off, off) * Math.abs(ny - y) / len, y + (ny - y) * t + rng.range(-off, off) * Math.abs(nx - x) / len]); }
    return out;
  });
}
/** Paper that was torn, not cut. `sides` says which edges were: top, right, bottom, left. */
export function torn(x: number, y: number, w: number, h: number, seed: number, rough = 1.6, sides: readonly [number, number, number, number] = [1, 1, 1, 1]): P[] {
  const rng = new Rng(seed);
  const out: P[] = [];
  const side = (x0: number, y0: number, x1: number, y1: number, r: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    if (r <= 0) { out.push([x0, y0, 1]); return; }
    const n = Math.max(2, Math.round(len / 5));
    const [nx, ny] = [(y1 - y0) / len, -(x1 - x0) / len];
    let bite = 0;
    for (let i = 0; i < n; i++) {
      bite = bite * 0.72 + rng.range(-r, r) * 0.6;
      const inward = -Math.abs(bite) - (rng.chance(0.05) ? r * 1.6 : 0);
      out.push([x0 + ((x1 - x0) * i) / n + nx * inward, y0 + ((y1 - y0) * i) / n + ny * inward, rng.chance(0.4) ? 1 : 0]);
    }
  };
  side(x, y, x + w, y, rough * sides[0]); side(x + w, y, x + w, y + h, rough * sides[1]); side(x + w, y + h, x, y + h, rough * sides[2]); side(x, y + h, x, y, rough * sides[3]);
  return out;
}
/** Long grain, and the knots it flows around. */
export function grain(pen: Pen, shape: Curve, box: readonly [number, number, number, number], t: Tone, lines = 9, knots: readonly (readonly [number, number, number])[] = []): void {
  const [x, y, w, h] = box;
  const parts = Math.max(8, Math.round(w / 60));
  pen.inside(shape, () => {
    for (let i = 0; i < lines; i++) {
      const gy = y + ((i + 0.5) / lines) * h + pen.rng.range(-1.2, 1.2);
      const pts: P[] = [];
      for (let k = 0; k <= parts; k++) {
        const px = x - 4 + (k / parts) * (w + 8);
        let py = gy + pen.rng.range(-0.9, 0.9);
        for (const [kx, ky, kr] of knots) { const d = Math.abs(px - kx); if (d < kr * 4) py += Math.sign(gy - ky || 1) * kr * 0.9 * Math.cos((d / (kr * 4)) * (Math.PI / 2)); }
        pts.push([px, py]);
      }
      const light = pen.rng.chance(0.28);
      pen.line(pts, pen.rng.range(0.5, 1.15), { color: light ? t.light : t.deep, alpha: light ? 0.4 : 0.5, taper: [0.5, 0.4], wobble: 0.35 });
    }
    for (const [kx, ky, kr] of knots) { pen.fill(ellipse(kx, ky, kr * 1.25, kr * 0.75), t.deep, 0.75); pen.line(ellipse(kx, ky, kr * 1.9, kr * 1.15), 0.6, { color: t.deep, alpha: 0.7 }); }
    pen.grain({ x, y, w, h }, Math.min(500, Math.round((w * h) / 90)), t.deep, 0.35, 0.8);
  });
}
export function nail(pen: Pen, x: number, y: number, r = 2.4, color = '#6a6660'): void {
  pen.fill(ellipse(x - r * 0.5, y + r * 0.7, r * 1.15, r), INK, 0.5);
  pen.form(ellipse(x, y, r, r), tone(color, 0.7), { depth: r * 0.55, outline: 0.7, rim: 0.4 });
}
export function screw(pen: Pen, x: number, y: number, r: number, t: Tone, turn: number): void {
  pen.form(ellipse(x, y, r, r), t, { depth: r * 0.45, outline: 0.7, rim: 0.5 });
  const [cx, cy] = [Math.cos(turn) * r * 0.72, Math.sin(turn) * r * 0.72];
  pen.line([[x - cx, y - cy], [x + cx, y + cy]], 1.1, { color: t.line, taper: [0.8, 0.8] });
}
/** What a thing throws on the wall behind it: one hard shape, down and away from the light. */
export const cast = (pen: Pen, shape: Curve, dx = -2.2, dy = 3.2, alpha = 0.55): void => { pen.fill(moved(shape, dx, dy), INK, alpha); };

/** Saddle stitch: each stitch leans, casts a speck of shadow, and is not quite as long as the last. */
export function thread(pen: Pen, path: Curve, color: string, len = 5.2, gap = 3.2, w = 1.45): void {
  const pts = path.closed ? [...path.pts, path.pts[0] as Vec] : path.pts;
  const at: number[] = [0];
  for (let i = 1; i < pts.length; i++) at.push((at[i - 1] as number) + Math.hypot((pts[i] as Vec).x - (pts[i - 1] as Vec).x, (pts[i] as Vec).y - (pts[i - 1] as Vec).y));
  const total = at[at.length - 1] as number;
  let i = 1;
  const point = (d: number): Vec => {
    while (i < pts.length - 1 && (at[i] as number) < d) i++;
    const [a, b] = [pts[i - 1] as Vec, pts[i] as Vec];
    const k = (d - (at[i - 1] as number)) / ((at[i] as number) - (at[i - 1] as number) || 1);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
  const count = Math.floor(total / (len + gap));
  const pitch = total / count;
  for (let n = 0; n < count; n++) {
    const a = point(n * pitch);
    const b = point(n * pitch + len * pen.rng.range(0.86, 1.06));
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [ux, uy] = [((b.x - a.x) / d) * 0.55, ((b.y - a.y) / d) * 0.55];
    const s: P[] = [[a.x - uy, a.y + ux], [b.x + uy, b.y - ux]];
    pen.line(s.map(([px, py]): P => [px - 0.5, py + 0.8]), w * 1.2, { color: INK, alpha: 0.6, taper: [0.7, 0.7], wobble: 0 });
    pen.line(s, w, { color, taper: [0.6, 0.6], wobble: 0 });
  }
}
/** A five-pointed star with straight sides. */
export const star = (x: number, y: number, r: number, inner = 0.42, turn = -Math.PI / 2): P[] => Array.from({ length: 10 }, (_, i): P => {
  const a = turn + (i / 10) * Math.PI * 2;
  const k = i % 2 ? r * inner : r;
  return [x + Math.cos(a) * k, y + Math.sin(a) * k, 1];
});
/** The same star in tin: every point has a lit and a dark side. */
export function tinStar(pen: Pen, x: number, y: number, r: number, t: Tone, outline = 1): void {
  const pts = star(x, y, r);
  pen.fill(curve(pts), t.base);
  for (let i = 0; i < 10; i += 2) {
    const [tip, next] = [pts[i] as P, pts[i + 1] as P];
    pen.fill([[x, y, 1], [tip[0], tip[1], 1], [next[0], next[1], 1]], i === 0 || i === 2 ? t.shade : t.deep, 0.75);
    const before = pts[(i + 9) % 10] as P;
    if (i === 0 || i === 2) pen.fill([[x, y, 1], [tip[0], tip[1], 1], [before[0], before[1], 1]], t.light, 0.7);
  }
  if (outline > 0) pen.contour(curve(pts), outline, { color: t.line });
}
