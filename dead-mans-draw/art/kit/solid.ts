/**
 * The solids a place is built of, and the lens that looks at them.
 *
 * X right, Y up, Z away from us. The duelists stand in the plane Z = 0, where one unit is one unit of the game.
 * The eye is at height `h` and `d` units in front of them, so the horizon lies at y = -h in game coordinates and every
 * street, track and rafter that runs along Z points at (eye.x, -h).
 */
export type V3 = readonly [x: number, y: number, z: number];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const between = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export interface Eye { h: number; d: number; x: number }
/** Where a point lands in the picture, in game units, and how large things are there. */
export function seen(eye: Eye, p: V3): { x: number; y: number; k: number } {
  const k = eye.d / Math.max(1, eye.d + p[2]);
  return { x: eye.x + (p[0] - eye.x) * k, y: -(eye.h + (p[1] - eye.h) * k), k };
}

/** What a bullet finds there. */
export type Stuff = 'dirt' | 'wood' | 'glass' | 'metal' | 'air';

/** What the finish of a surface does to one spot of it. */
export interface Touch {
  /** Lighter or darker than the base colour, about -0.4 to 0.3. */
  v: number;
  /** 0-1 of ink lying on it. */
  ink: number;
  /** Another colour showing through, and how much of it. */
  mix: number; r: number; g: number; b: number;
  /** Tilts the surface towards (+) or away from (-) raking light. */
  bump: number;
}
/** `fp` is the size of a pixel on the surface, in units: detail smaller than that has to fade. */
export type Finish = (u: number, v: number, fp: number, out: Touch, p: V3) => void;

/** A drawing made flat, then hung on a surface. `glow` is where lamplight comes through. */
export interface Flat { w: number; h: number; levels: { w: number; h: number; data: Uint8ClampedArray; glow: Uint8ClampedArray | null }[] }

export interface Skin {
  color: string;
  finish?: Finish;
  art?: Flat;
  what?: Stuff;
  /** Moves the whole surface up or down the scale of light. */
  lift?: number;
  /** Shines through by itself, 0-1 (canvas, paper blinds). */
  thin?: number;
  /** Takes no light and no shadow: already painted as it should look. */
  plain?: boolean;
}

/** How a surface is laid out: distances along `u` and `v` from `o`. */
export interface Grid { o: V3; u: V3; v: V3 }
export interface Poly {
  pts: V3[]; n: V3; q: number; skin: Skin; grid: Grid; solid: number;
  /** Has holes: the drawing's alpha decides. */
  cut: boolean;
  /** Seen from both sides. */
  both: boolean;
  /** Which way it leans for the light, where that is rounder than the face itself. */
  round?: V3;
}
export interface Solid { from: number; to: number; layer: string; /** Weight of its ink, 1 is normal, 0 none. */ ink: number; /** Throws a shadow. */ casts: boolean; /** Corners inside it are drawn too, not only the outline. */ creases: boolean; seed: number }

/** A corner of the world with its own directions: `a` along a wall, `n` out of it. */
export class Spot {
  constructor(readonly o: V3, readonly a: V3 = [1, 0, 0], readonly n: V3 = [0, 0, -1]) {}
  at(a: number, y: number, n = 0): V3 { return [this.o[0] + this.a[0] * a + this.n[0] * n, this.o[1] + y, this.o[2] + this.a[2] * a + this.n[2] * n]; }
  move(a: number, y = 0, n = 0): Spot { return new Spot(this.at(a, y, n), this.a, this.n); }
  /** Turned around the upright by an angle, seen from above. */
  turn(r: number): Spot {
    const spin = (v: V3): V3 => [v[0] * Math.cos(r) - v[2] * Math.sin(r), v[1], v[0] * Math.sin(r) + v[2] * Math.cos(r)];
    return new Spot(this.o, spin(this.a), spin(this.n));
  }
}
const UP: V3 = [0, 1, 0];

export interface Make { ink?: number; casts?: boolean; creases?: boolean }
export type Faces = Skin | { top?: Skin; bottom?: Skin; front?: Skin; back?: Skin; left?: Skin; right?: Skin; rest: Skin };

export class World {
  readonly polys: Poly[] = [];
  readonly solids: Solid[] = [];
  layer = 'near';
  /** Bends everything that is built while it is set: leaning towers, sagging roofs. */
  warp: ((p: V3) => V3) | null = null;
  private seed = 1;
  constructor(readonly eye: Eye) {}

  /** Everything added inside `fn` is one solid. */
  solid(make: Make, fn: () => void): void {
    const from = this.polys.length;
    const id = this.solids.length;
    this.solids.push({ from, to: from, layer: this.layer, ink: make.ink ?? 1, casts: make.casts ?? true, creases: make.creases ?? true, seed: this.seed++ });
    fn();
    this.solids[id].to = this.polys.length;
  }
  /** One flat face with straight edges, corners in order. `towards`: a point its front looks away from (the inside of a solid). */
  face(pts: V3[], skin: Skin, grid?: Partial<Grid>, inside?: V3, cut = false, round = 0): void {
    if (this.warp) { pts = pts.map(this.warp); if (inside) inside = this.warp(inside); if (grid?.o) grid = { ...grid, o: this.warp(grid.o) }; }
    let n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    if (pts.length > 3 && Math.hypot(...cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))) < 1e-6) n = unit(cross(sub(pts[2], pts[1]), sub(pts[3], pts[1])));
    const both = !inside;
    if (inside && dot(n, sub(pts[0], inside)) < 0) n = times(n, -1);
    const o = grid?.o ?? pts[0];
    const u = grid?.u ?? (Math.abs(n[1]) > 0.99 ? [1, 0, 0] as V3 : unit(cross(UP, n)));
    const v = grid?.v ?? unit(cross(n, u));
    this.polys.push({ pts, n, q: dot(n, pts[0]), skin, grid: { o, u, v }, solid: this.solids.length - 1, cut, both, ...(round && inside ? { round: unit(add(times(n, 1 - round), times(unit(sub(times(pts.reduce((m, p) => add(m, p), [0, 0, 0] as V3), 1 / pts.length), inside)), round))) } : {}) });
  }

  /** A block between two corners of a spot: along the wall, up, and out of it. */
  box(s: Spot, a0: number, a1: number, y0: number, y1: number, n0: number, n1: number, faces: Faces, make: Make = {}, bend: (p: V3, corner: number) => V3 = (p) => p): void {
    const f = 'rest' in faces ? faces : { rest: faces };
    const c = [s.at(a0, y0, n0), s.at(a1, y0, n0), s.at(a1, y1, n0), s.at(a0, y1, n0), s.at(a0, y0, n1), s.at(a1, y0, n1), s.at(a1, y1, n1), s.at(a0, y1, n1)].map(bend);
    const mid = times(c.reduce((m, p) => add(m, p), [0, 0, 0] as V3), 1 / 8);
    const o = s.at(0, 0, 0);
    this.solid(make, () => {
      const wall = (i: number[], skin: Skin, u: V3) => this.face(i.map((k) => c[k]), skin, { o, u, v: UP }, mid);
      wall([4, 5, 6, 7], f.front ?? f.rest, s.a);
      wall([1, 0, 3, 2], f.back ?? f.rest, s.a);
      wall([0, 4, 7, 3], f.left ?? f.rest, s.n);
      wall([5, 1, 2, 6], f.right ?? f.rest, s.n);
      this.face([7, 6, 2, 3].map((k) => c[k]), f.top ?? f.rest, { o, u: s.a, v: s.n }, mid);
      this.face([0, 1, 5, 4].map((k) => c[k]), f.bottom ?? f.rest, { o, u: s.a, v: s.n }, mid);
    });
  }
  /** A beam from one point to another, square in section. */
  beam(a: V3, b: V3, w: number, h: number, skin: Skin, make: Make = {}): void {
    const along = unit(sub(b, a));
    const side = unit(Math.abs(along[1]) > 0.96 ? [1, 0, 0] : cross(UP, along));
    const up = unit(cross(along, side));
    const corner = (p: V3, i: number, j: number): V3 => add(p, add(times(side, (i * w) / 2), times(up, (j * h) / 2)));
    const c = [corner(a, -1, -1), corner(a, 1, -1), corner(a, 1, 1), corner(a, -1, 1), corner(b, -1, -1), corner(b, 1, -1), corner(b, 1, 1), corner(b, -1, 1)];
    const mid = between(a, b, 0.5);
    this.solid(make, () => {
      for (const [i, v] of [[[0, 1, 5, 4], side], [[2, 3, 7, 6], side], [[1, 2, 6, 5], up], [[3, 0, 4, 7], up]] as [number[], V3][]) this.face(i.map((k) => c[k]), skin, { o: a, u: along, v }, mid);
      this.face([0, 1, 2, 3].map((k) => c[k]), skin, { o: a, u: side, v: up }, mid);
      this.face([4, 5, 6, 7].map((k) => c[k]), skin, { o: b, u: side, v: up }, mid);
    });
  }
  /** Any outline in the plane of a wall, pushed out by `depth` (gables, false fronts, brackets). Convex. */
  slab(s: Spot, outline: readonly (readonly [a: number, y: number])[], n0: number, n1: number, faces: { front: Skin; edge: Skin; back?: Skin }, make: Make = {}): void {
    const front = outline.map(([a, y]) => s.at(a, y, n1));
    const back = outline.map(([a, y]) => s.at(a, y, n0));
    const mid = times([...front, ...back].reduce((m, p) => add(m, p), [0, 0, 0] as V3), 1 / (outline.length * 2));
    const o = s.at(0, 0, 0);
    this.solid(make, () => {
      this.face(front, faces.front, { o, u: s.a, v: UP }, mid);
      this.face([...back].reverse(), faces.back ?? faces.front, { o, u: s.a, v: UP }, mid);
      for (let i = 0; i < outline.length; i++) {
        const j = (i + 1) % outline.length;
        const along = unit(sub(front[j], front[i]));
        this.face([front[i], front[j], back[j], back[i]], faces.edge, { o: front[i], u: along, v: s.n }, mid);
      }
    });
  }
  /** Turned on a lathe: rings of (radius, height). Barrels, posts, bells, poles. */
  lathe(at: V3, rings: readonly (readonly [r: number, y: number])[], skin: Skin | ((ring: number) => Skin), make: Make & { sides?: number; caps?: boolean; squash?: number } = {}): void {
    const n = make.sides ?? 12;
    const spot = (r: number, y: number, i: number): V3 => { const a = ((i + 0.5) / n) * Math.PI * 2; return [at[0] + Math.cos(a) * r, at[1] + y, at[2] + Math.sin(a) * r * (make.squash ?? 1)]; };
    this.solid({ creases: false, ...make }, () => {
      for (let k = 0; k + 1 < rings.length; k++) {
        const [r0, y0] = rings[k];
        const [r1, y1] = rings[k + 1];
        const paint = typeof skin === 'function' ? skin(k) : skin;
        for (let i = 0; i < n; i++) {
          const pts = [spot(r0, y0, i), spot(r0, y0, i + 1), spot(r1, y1, i + 1), spot(r1, y1, i)].filter((p, j, all) => j === 0 || Math.hypot(...sub(p, all[j - 1])) > 1e-4);
          if (pts.length < 3) continue;
          const mid: V3 = [at[0], at[1] + (y0 + y1) / 2, at[2]];
          const c = (i + 0.5) / n;
          this.face(pts, paint, { o: spot(r0, 0, i), u: unit(sub(spot(Math.max(r0, r1), y0, i + 1), spot(Math.max(r0, r1), y0, i))), v: UP }, mid);
          void c;
        }
      }
      if (make.caps !== false) {
        const [r, y] = rings[rings.length - 1];
        const paint = typeof skin === 'function' ? skin(rings.length - 1) : skin;
        if (r > 0.5) this.face(Array.from({ length: n }, (_, i) => spot(r, y, i)), paint, { o: at, u: [1, 0, 0], v: [0, 0, 1] }, [at[0], at[1] + y - 10, at[2]]);
      }
    });
  }
  /** A drawing cut out and stood up, facing us. `x` is its middle, `y` its foot. */
  card(at: V3, w: number, h: number, art: Flat, skin: Partial<Skin> = {}, make: Make & { turn?: number } = {}): void {
    const r = make.turn ?? 0;
    const u: V3 = [Math.cos(r), 0, Math.sin(r)];
    const l = add(at, times(u, -w / 2));
    const e = add(at, times(u, w / 2));
    this.solid({ ink: 0, ...make }, () => {
      this.face([l, e, [e[0], e[1] + h, e[2]], [l[0], l[1] + h, l[2]]], { color: '#ffffff', what: 'wood', ...skin, art }, { o: l, u, v: UP }, undefined, true);
    });
  }
}

/* -------------------------------------------------------------------------------------------------- the lens */

export interface Lens { eye: V3; r: V3; u: V3; f: V3; k: number; cx: number; cy: number; w: number; h: number; flat: boolean }
/** The view of the game: the part of the picture between two corners, in game units, at `res` pixels per unit. */
export function window_(eye: Eye, x0: number, y0: number, x1: number, y1: number, res: number): Lens {
  return { eye: [eye.x, eye.h, -eye.d], r: [1, 0, 0], u: UP, f: [0, 0, 1], k: eye.d * res, cx: (eye.x - x0) * res, cy: (-eye.h - y0) * res, w: Math.round((x1 - x0) * res), h: Math.round((y1 - y0) * res), flat: false };
}
/** Looks along `f` and fits the given points into `size` pixels. */
export function fit(points: V3[], eye: V3, target: V3, size: number, flat: boolean): Lens {
  const f = unit(sub(target, eye));
  const r = unit(cross(Math.abs(f[1]) > 0.98 ? [0, 0, 1] : UP, f));
  const u = cross(f, r);
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
  for (const p of points) {
    const d = sub(p, eye);
    const z = flat ? 1 : Math.max(1, dot(d, f));
    const x = dot(d, r) / z;
    const y = -dot(d, u) / z;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const k = Math.min((size - 4) / (x1 - x0), (size - 4) / (y1 - y0));
  return { eye, r, u, f, k, cx: 2 - x0 * k, cy: 2 - y0 * k, w: Math.ceil((x1 - x0) * k) + 4, h: Math.ceil((y1 - y0) * k) + 4, flat };
}

/** Which face is seen in each pixel, and how near it is: 1/distance, or minus the distance for a flat lens. Larger is nearer. */
export interface Buffer { w: number; h: number; id: Int32Array | null; near: Float32Array }
export const buffer = (lens: Lens, ids = true): Buffer => ({ w: lens.w, h: lens.h, id: ids ? new Int32Array(lens.w * lens.h).fill(-1) : null, near: new Float32Array(lens.w * lens.h).fill(lens.flat ? -1e30 : 0) });

/** Distances along the grid of a face, for a point on it. */
const alpha = (art: Flat, u: number, v: number): number => {
  const l = art.levels[0];
  const x = Math.floor((u / art.w) * l.w);
  const y = Math.floor((1 - v / art.h) * l.h);
  return x < 0 || y < 0 || x >= l.w || y >= l.h ? 0 : l.data[(y * l.w + x) * 4 + 3];
};

const X = new Float64Array(64);
const Y = new Float64Array(64);
export function raster(polys: readonly Poly[], from: number, to: number, lens: Lens, buf: Buffer): void {
  const { eye, r, u, f, k, cx, cy, w, h, flat } = lens;
  const { id, near } = buf;
  for (let i = from; i < to; i++) {
    const p = polys[i];
    const { n } = p;
    const q = p.q - dot(n, eye);
    const nf = dot(n, f);
    const nr = dot(n, r);
    const nu = dot(n, u);
    if (flat ? Math.abs(nf) < 1e-4 : Math.abs(q) < 1e-4) continue;
    if (!p.both && (flat ? nf > 0 : q > 0)) continue;
    // Corners behind the eye are cut off first.
    let m = 0;
    const pts = p.pts;
    const depth = (a: V3): number => (a[0] - eye[0]) * f[0] + (a[1] - eye[1]) * f[1] + (a[2] - eye[2]) * f[2];
    const put = (a: V3, z: number): void => {
      const x = (a[0] - eye[0]) * r[0] + (a[1] - eye[1]) * r[1] + (a[2] - eye[2]) * r[2];
      const y = (a[0] - eye[0]) * u[0] + (a[1] - eye[1]) * u[1] + (a[2] - eye[2]) * u[2];
      X[m] = cx + (k * x) / (flat ? 1 : z);
      Y[m++] = cy - (k * y) / (flat ? 1 : z);
    };
    const edge = 8;
    for (let j = 0; j < pts.length; j++) {
      const a = pts[j];
      const b = pts[(j + 1) % pts.length];
      const za = depth(a);
      const zb = depth(b);
      if (flat || za > edge) put(a, za);
      if (!flat && za > edge !== zb > edge) put(between(a, b, (edge - za) / (zb - za)), edge);
    }
    if (m < 3) continue;
    // How near the face is, as a plane over the picture.
    let A: number;
    let B: number;
    let C: number;
    if (flat) { A = nr / k / nf; B = -nu / k / nf; C = -q / nf - A * cx - B * cy; } else { A = nr / k / q; B = -nu / k / q; C = nf / q - A * cx - B * cy; }
    let y0 = 1e9;
    let y1 = -1e9;
    for (let j = 0; j < m; j++) { if (Y[j] < y0) y0 = Y[j]; if (Y[j] > y1) y1 = Y[j]; }
    const from_ = Math.max(0, Math.ceil(y0 - 0.5));
    const to_ = Math.min(h - 1, Math.floor(y1 - 0.5));
    for (let y = from_; y <= to_; y++) {
      const c = y + 0.5;
      let x0 = 1e9;
      let x1 = -1e9;
      for (let j = 0; j < m; j++) {
        const l = j + 1 === m ? 0 : j + 1;
        const ya = Y[j];
        const yb = Y[l];
        if (ya <= c === yb <= c) continue;
        const x = X[j] + ((c - ya) / (yb - ya)) * (X[l] - X[j]);
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
      const a = Math.max(0, Math.ceil(x0 - 0.5));
      const b = Math.min(w - 1, Math.floor(x1 - 0.5));
      let at = y * w + a;
      let z = A * (a + 0.5) + B * c + C;
      for (let x = a; x <= b; x++, at++, z += A) {
        if (z <= near[at]) continue;
        if (p.cut && p.skin.art) {
          const d = flat ? -z : 1 / z;
          const sx = (x + 0.5 - cx) / k * (flat ? 1 : d);
          const sy = (cy - c) / k * (flat ? 1 : d);
          const px = eye[0] + r[0] * sx + u[0] * sy + f[0] * d - p.grid.o[0];
          const py = eye[1] + r[1] * sx + u[1] * sy + f[1] * d - p.grid.o[1];
          const pz = eye[2] + r[2] * sx + u[2] * sy + f[2] * d - p.grid.o[2];
          const g = p.grid;
          if (alpha(p.skin.art, px * g.u[0] + py * g.u[1] + pz * g.u[2], px * g.v[0] + py * g.v[1] + pz * g.v[2]) < 120) continue;
        }
        near[at] = z;
        if (id) id[at] = i;
      }
    }
  }
}
