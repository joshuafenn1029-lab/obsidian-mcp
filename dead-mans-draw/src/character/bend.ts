// How a flat painting follows the bones. Pure maths: the stage feeds the results to meshes, the posters to a canvas.
import { angleTo, clamp, lerp, type Vec } from '../core/math';
import type { BodySpec, Joint, Solved } from '../rig/skeleton';
import type { Box } from './costume';

/** A lattice over a region's box. `rest` are the points in region units, `uv` the same as fractions of the box. */
export interface Grid { cols: number; rows: number; rest: Float32Array; uv: Float32Array; index: Uint16Array; box: Box }
export function grid(box: Box, cols: number, rows: number, y0 = box.y, y1 = box.y + box.h): Grid {
  const n = cols * rows;
  const rest = new Float32Array(n * 2);
  const uv = new Float32Array(n * 2);
  const index = new Uint16Array((cols - 1) * (rows - 1) * 6);
  let k = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const v = j * cols + i;
    const y = lerp(y0, y1, j / (rows - 1));
    rest[v * 2] = box.x + (box.w * i) / (cols - 1); rest[v * 2 + 1] = y;
    uv[v * 2] = i / (cols - 1); uv[v * 2 + 1] = (y - box.y) / box.h;
    if (i < cols - 1 && j < rows - 1) { index[k++] = v; index[k++] = v + 1; index[k++] = v + cols; index[k++] = v + 1; index[k++] = v + cols + 1; index[k++] = v + cols; }
  }
  return { cols, rows, rest, uv, index, box };
}

export function rigid(out: Float32Array, g: Grid, x: number, y: number, r: number): void {
  const c = Math.cos(r); const s = Math.sin(r);
  for (let i = 0; i < out.length; i += 2) { const px = g.rest[i]!; const py = g.rest[i + 1]!; out[i] = x + px * c - py * s; out[i + 1] = y + px * s + py * c; }
}

/**
 * A limb in one piece. The centre line runs straight along both bones and rounds the joint; the cloth on the outside of the bend
 * is pushed out a little, so that a knee stays a knee and not a hose. `short` takes that much off the lower bone.
 */
export function limb(out: Float32Array, g: Grid, a: Joint, b: Joint, l1: number, l2: number, short = 0): void {
  const bend = angleTo(a.r, b.r);
  const half = Math.min(1.45, Math.abs(bend) / 2);
  const T = clamp(10.5 * Math.tan(half), 3.5, 13);
  const radius = T / Math.max(0.08, Math.tan(half));
  const [c1, s1, c2, s2] = [Math.cos(a.r), Math.sin(a.r), Math.cos(b.r), Math.sin(b.r)];
  const p0 = { x: a.x - s1 * (l1 - T), y: a.y + c1 * (l1 - T) };
  const p2 = { x: b.x - s2 * T, y: b.y + c2 * T };
  for (let j = 0; j < g.rows; j++) {
    const row = j * g.cols * 2;
    let y = g.rest[row + 1]!;
    if (short > 0 && y > l1 + T) y = l1 + T + (y - l1 - T) * (1 - short / (l2 - T));
    let cx: number; let cy: number; let r: number; let k = 0;
    if (y <= l1 - T) { cx = a.x - s1 * y; cy = a.y + c1 * y; r = a.r; }
    else if (y >= l1 + T) { cx = b.x - s2 * (y - l1); cy = b.y + c2 * (y - l1); r = b.r; }
    else {
      k = (y - l1 + T) / (2 * T);
      const q = 1 - k;
      cx = q * q * p0.x + 2 * q * k * b.x + k * k * p2.x;
      cy = q * q * p0.y + 2 * q * k * b.y + k * k * p2.y;
      r = a.r + bend * k * k * (3 - 2 * k);
    }
    const hump = Math.sin(k * Math.PI);
    const c = Math.cos(r); const s = Math.sin(r);
    for (let i = 0; i < g.cols; i++) {
      let u = g.rest[row + i * 2]!;
      if (hump > 0) {
        if (u * bend > 0) u *= 1 + 0.24 * hump * Math.min(1, Math.abs(bend) / 1.3);
        else if (Math.abs(u) > radius) u = Math.sign(u) * lerp(Math.abs(u), radius + (Math.abs(u) - radius) * 0.15, hump);
      }
      out[row + i * 2] = cx + u * c;
      out[row + i * 2 + 1] = cy + u * s;
    }
  }
}

/** The trunk: each height belongs to the nearest bone, and to two of them near a joint. */
export function trunk(out: Float32Array, g: Grid, s: Solved, body: BodySpec): void {
  const bones: { j: Joint; x: number; y: number; w: number }[] = [
    { j: s.pelvis, x: 0, y: 0, w: 0 },
    { j: s.spine, x: body.spine.x, y: body.spine.y, w: 9 },
    { j: s.chest, x: body.spine.x + body.chest.x, y: body.spine.y + body.chest.y, w: 8 },
    { j: s.neck, x: body.spine.x + body.chest.x + body.neck.x, y: body.spine.y + body.chest.y + body.neck.y, w: 5 },
    { j: s.head, x: body.spine.x + body.chest.x + body.neck.x + body.head.x, y: body.spine.y + body.chest.y + body.neck.y + body.head.y, w: 3.5 },
  ];
  for (let j = 0; j < g.rows; j++) {
    const row = j * g.cols * 2;
    const y = g.rest[row + 1]!;
    let at = 0;
    while (at < 4 && y < bones[at + 1]!.y) at++;
    // How much of the neighbour is in it.
    const up = bones[at + 1]; const own = bones[at]!;
    let other = own; let k = 0;
    if (up && y < up.y + up.w) { other = up; k = 0.5 * (1 - (y - up.y) / up.w); }
    else if (at > 0 && y > own.y - own.w) { other = bones[at - 1]!; k = 0.5 * (1 - (own.y - y) / own.w); }
    k = clamp(k, 0, 0.5);
    const [c1, s1, c2, s2] = [Math.cos(own.j.r), Math.sin(own.j.r), Math.cos(other.j.r), Math.sin(other.j.r)];
    for (let i = 0; i < g.cols; i++) {
      const x = g.rest[row + i * 2]!;
      const [ax, ay, bx, by] = [x - own.x, y - own.y, x - other.x, y - other.y];
      out[row + i * 2] = lerp(own.j.x + ax * c1 - ay * s1, other.j.x + bx * c2 - by * s2, k);
      out[row + i * 2 + 1] = lerp(own.j.y + ax * s1 + ay * c1, other.j.y + bx * s2 + by * c2, k);
    }
  }
}

/** Loose cloth, hair or leather: a hanging row of points. Position based, so it cannot explode; runs in its own fixed steps. */
export class Chain {
  private readonly p: Vec[] = [];
  private readonly q: Vec[] = [];
  private t = 0;
  private alive = false;
  constructor(readonly x: number, readonly y0: number, readonly length: number, readonly n: number, private readonly o: { stiff: number; limit: number; phase: number; lean?: number }) {
    for (let i = 0; i <= n; i++) { this.p.push({ x: 0, y: 0 }); this.q.push({ x: 0, y: 0 }); }
  }
  private restAt(j: Joint, i: number): Vec {
    const y = this.y0 + (this.length * i) / this.n;
    const x = this.x - (this.o.lean ?? 0) * (y - this.y0);
    const c = Math.cos(j.r); const s = Math.sin(j.r);
    return { x: j.x + x * c - y * s, y: j.y + x * s + y * c };
  }
  step(j: Joint, dt: number, wind: number): void {
    const { p, q, n } = this;
    const root = this.restAt(j, 0);
    const jump = Math.hypot(root.x - p[0]!.x, root.y - p[0]!.y) > 60;
    if (!this.alive || jump) { for (let i = 0; i <= n; i++) { const r = this.restAt(j, i); p[i] = { ...r }; q[i] = { ...r }; } this.alive = true; }
    const steps = Math.min(5, Math.ceil(dt / 0.011));
    const h = steps ? dt / steps : 0;
    const seg = this.length / n;
    for (let k = 0; k < steps; k++) {
      this.t += h;
      p[0] = root;
      for (let i = 1; i <= n; i++) {
        const a = p[i]!; const b = q[i]!;
        const loose = i / n;
        const rest = this.restAt(j, i);
        const gust = wind * (0.65 + 0.35 * Math.sin(this.t * 2.3 + this.o.phase)) + Math.abs(wind) * 0.22 * Math.sin(this.t * 6.1 + this.o.phase * 2 - i * 0.9);
        const vx = (a.x - b.x) * (1 - 2.6 * h); const vy = (a.y - b.y) * (1 - 2.6 * h);
        q[i] = { x: a.x, y: a.y };
        a.x += vx + (gust * 190 * loose + (rest.x - a.x) * this.o.stiff * 60) * h * h;
        a.y += vy + (520 + (rest.y - a.y) * this.o.stiff * 60) * h * h;
      }
      for (let it = 0; it < 4; it++) for (let i = 1; i <= n; i++) {
        const a = p[i - 1]!; const b = p[i]!;
        const dx = b.x - a.x; const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = (d - seg) / d;
        if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f * 0.5; a.y += dy * f * 0.5; b.x -= dx * f * 0.5; b.y -= dy * f * 0.5; }
        p[0] = root;
      }
      for (let i = 1; i <= n; i++) {
        // It may stray from where the body would carry it only so far, and never into the ground.
        const a = p[i]!; const r = this.restAt(j, i);
        const max = this.o.limit * ((this.length * i) / n);
        const d = Math.hypot(a.x - r.x, a.y - r.y);
        if (d > max) { a.x = r.x + ((a.x - r.x) * max) / d; a.y = r.y + ((a.y - r.y) * max) / d; }
        if (a.y > -0.6) a.y = -0.6;
      }
    }
  }
  /** Position and direction `y` units down in region space. */
  at(y: number): { x: number; y: number; r: number } {
    const f = clamp((y - this.y0) / this.length, 0, 0.9999) * this.n;
    const i = Math.floor(f);
    const a = this.p[i]!; const b = this.p[i + 1]!;
    const k = f - i;
    const over = y > this.y0 + this.length ? (y - this.y0 - this.length) : 0;
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const c = this.p[Math.max(0, i - 1)]!; const e = this.p[Math.min(this.n, i + 2)]!;
    const [tx, ty] = [lerp(b.x - c.x, e.x - a.x, k), lerp(b.y - c.y, e.y - a.y, k)];
    return { x: lerp(a.x, b.x, k) + ((b.x - a.x) / d) * over, y: lerp(a.y, b.y, k) + ((b.y - a.y) / d) * over, r: Math.atan2(-tx, ty) };
  }
}

/** A sheet hanging between two chains; above them it belongs to the hip. */
export function drape(out: Float32Array, g: Grid, j: Joint, left: Chain, right: Chain): void {
  const c = Math.cos(j.r); const s = Math.sin(j.r);
  for (let row = 0; row < g.rows; row++) {
    const y = g.rest[row * g.cols * 2 + 1]!;
    const hang = y > left.y0;
    const a = hang ? left.at(y) : null; const b = hang ? right.at(y) : null;
    for (let i = 0; i < g.cols; i++) {
      const v = (row * g.cols + i) * 2;
      const x = g.rest[v]!;
      if (a && b) { const k = (x - left.x) / (right.x - left.x); out[v] = lerp(a.x, b.x, k); out[v + 1] = Math.min(-0.3, lerp(a.y, b.y, k)); }
      else { out[v] = j.x + x * c - y * s; out[v + 1] = j.y + x * s + y * c; }
    }
  }
}
export function along(out: Float32Array, g: Grid, chain: Chain): void {
  for (let row = 0; row < g.rows; row++) {
    const y = g.rest[row * g.cols * 2 + 1]!;
    const p = chain.at(Math.max(0, y));
    const c = Math.cos(p.r); const s = Math.sin(p.r);
    const up = Math.min(0, y);
    for (let i = 0; i < g.cols; i++) { const v = (row * g.cols + i) * 2; const x = g.rest[v]!; out[v] = p.x + x * c - up * s; out[v + 1] = p.y + x * s + up * c; }
  }
}
