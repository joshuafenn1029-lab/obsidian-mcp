/**
 * Turns solids into a painting: ink and gouache.
 *
 * Light is worked out properly (skylight, one low sun or moon with real shadows, lamps) and then forgotten as physics:
 * it only decides which of five steps of paint a spot gets, deep, shade, half, lit or hot, with brushy borders between them.
 * The outline is drawn afterwards with the same pen that draws the people, along the edges that can be seen.
 */
import { INK, mix } from '../../src/art/color';
import { Pen } from '../../src/art/pen';
import type { Vec } from '../../src/core/math';
import { Noise, smooth } from './noise';
import { blank, rgb } from './pixels';
import { add, buffer, cross, dot, fit, raster, seen, sub, times, unit, window_, type Buffer, type Flat, type Lens, type Poly, type Solid, type Stuff, type Touch, type V3, type World } from './solid';

export interface Mood {
  /** The one big light: low sun, high sun or moon. `rake` stretches grazing light along walls. */
  sun: { at: V3; tint: string; lean: string; hot: string; power?: number; rake?: number } | null;
  /** Colour of the light that comes from everywhere, as a filter over the paint. */
  ambient: string;
  /** What shade and the darkest corners lean towards. */
  shade: string; deep: string;
  /** Lifts or lowers everything that no sun reaches, 0 is normal. */
  fill?: number;
  haze: { color: string; glow: string; /** Where the glow sits in the picture, and how wide. */ at: Vec; reach: number; density: number; from: number; /** Height above which the dust thins out. */ height: number; most?: number };
  lamps?: Lamp[];
  lampTint?: string;
  /** How strongly windows shine. */
  windows?: number;
  windowTint?: string;
  /** Whose windows: how much of that light there is at a point of the world. */
  home?: (p: V3) => number;
  rim?: string;
}
export interface Lamp { at: V3; reach: number; power: number }
export interface Slice {
  name: string;
  /** Which layers of solids belong to it. */
  layers: string[];
  x0: number; y0: number; x1: number; y1: number;
  /** Pixels per unit in the finished picture. */
  res: number;
  /** Weight of the ink, 1 is normal. */
  ink?: number;
  /** Paints over the light before the ink: grass, ruts, decals drawn straight into the picture. */
  under?: (ctx: CanvasRenderingContext2D, pen: Pen, tools: SliceTools) => void;
  over?: (ctx: CanvasRenderingContext2D, pen: Pen, tools: SliceTools) => void;
}
export interface SliceTools { haze(x: number, y: number, z: number, height?: number): number; hazeColor(x: number, y: number): string; put(p: V3): { x: number; y: number; k: number } }

const SS = 2;
const AO = 4;
const noise = new Noise(77);

/** Directions spread evenly over the sky. */
const SKY: V3[] = Array.from({ length: 64 }, (_, i) => { const y = (i + 0.5) / 64; const a = i * 2.399963; const r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });

interface Seen { slice: Slice; lens: Lens; buf: Buffer; /** Skylight for every fourth pixel. */ sky: Float32Array; aw: number; ah: number }

export class Easel {
  private readonly views = new Map<string, Seen>();
  private readonly casters: Poly[];
  private readonly corners: V3[];
  constructor(readonly world: World, private readonly bounds: { x: number; y0?: number; y1: number; z0: number; z1: number }) {
    this.casters = world.solids.filter((s) => s.casts).flatMap((s) => world.polys.slice(s.from, s.to));
    const b = bounds;
    this.corners = [-b.x, b.x].flatMap((x) => [b.y0 ?? 0, b.y1].flatMap((y) => [b.z0, b.z1].map((z): V3 => [x, y, z])));
  }

  /** What is seen where, and how much sky falls on it. The same for every hour of the day, so it is kept. */
  private look(slice: Slice): Seen {
    const old = this.views.get(slice.name);
    if (old) return old;
    const { world } = this;
    const lens = window_(world.eye, slice.x0, slice.y0, slice.x1, slice.y1, slice.res * SS);
    const buf = buffer(lens);
    for (const s of world.solids) if (slice.layers.includes(s.layer)) raster(world.polys, s.from, s.to, lens, buf);
    const aw = Math.ceil(lens.w / AO);
    const ah = Math.ceil(lens.h / AO);
    const view: Seen = { slice, lens, buf, sky: new Float32Array(aw * ah), aw, ah };
    this.views.set(slice.name, view);
    // Positions of every fourth pixel, then 64 looks at the sky.
    const spots: number[] = [];
    const at: number[] = [];
    const ids: number[] = [];
    for (let j = 0; j < ah; j++) for (let i = 0; i < aw; i++) {
      const x = Math.min(lens.w - 1, i * AO + 1);
      const y = Math.min(lens.h - 1, j * AO + 1);
      const id = (buf.id as Int32Array)[y * lens.w + x];
      if (id < 0) continue;
      const p = this.point(lens, x, y, buf.near[y * lens.w + x]);
      const n = this.facing(world.polys[id], lens);
      spots.push(p[0] + n[0] * 5, p[1] + n[1] * 5, p[2] + n[2] * 5);
      at.push(j * aw + i);
      ids.push(id);
    }
    const n = at.length;
    const sum = new Float32Array(n);
    let whole = 0;
    for (const dir of SKY) {
      whole += dir[1];
      const lens2 = fit(this.corners, add([0, 0, 1000], times(dir, 9000)), [0, 0, 1000], 900, true);
      const map = buffer(lens2, false);
      raster(this.casters, 0, this.casters.length, lens2, map);
      const { eye, r, u, f, k, cx, cy, w, h } = lens2;
      const { near } = map;
      for (let i = 0; i < n; i++) {
        const nn = this.facing(world.polys[ids[i]], lens);
        const c = nn[0] * dir[0] + nn[1] * dir[1] + nn[2] * dir[2];
        if (c <= 0) continue;
        const dx = spots[i * 3] - eye[0];
        const dy = spots[i * 3 + 1] - eye[1];
        const dz = spots[i * 3 + 2] - eye[2];
        const x = (cx + k * (dx * r[0] + dy * r[1] + dz * r[2])) | 0;
        const y = (cy - k * (dx * u[0] + dy * u[1] + dz * u[2])) | 0;
        if (x >= 0 && y >= 0 && x < w && y < h && near[y * w + x] > -(dx * f[0] + dy * f[1] + dz * f[2]) + 9) continue;
        sum[i] += c;
      }
    }
    for (let i = 0; i < n; i++) view.sky[at[i]] = sum[i] / whole;
    return view;
  }
  private facing(p: Poly, lens: Lens): V3 { return p.both && dot(p.n, lens.eye) - p.q < 0 ? times(p.n, -1) : p.n; }
  private point(lens: Lens, x: number, y: number, near: number): V3 {
    const z = 1 / near;
    return [lens.eye[0] + ((x + 0.5 - lens.cx) / lens.k) * z, lens.eye[1] - ((y + 0.5 - lens.cy) / lens.k) * z, lens.eye[2] + z];
  }

  private shadow(from: V3, size: number, target?: V3): { lens: Lens; near: Float32Array } {
    const lens = fit(this.corners, from, target ?? times(this.corners.reduce((m, p) => add(m, p), [0, 0, 0] as V3), 1 / 8), size, false);
    const map = buffer(lens, false);
    raster(this.casters, 0, this.casters.length, lens, map);
    return { lens, near: map.near };
  }
  /** Six looks around a lamp. */
  private around(at: V3, size: number): { lens: Lens; near: Float32Array }[] {
    const dirs: [V3, V3][] = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]];
    return dirs.map(([f, up]) => {
      const r = unit(cross(up, f));
      const lens: Lens = { eye: at, r, u: cross(f, r), f, k: size / 2, cx: size / 2, cy: size / 2, w: size, h: size, flat: false };
      const map = buffer(lens, false);
      raster(this.casters, 0, this.casters.length, lens, map);
      return { lens, near: map.near };
    });
  }

  /** How thick the air is in front of a point. */
  private haze(m: Mood, z: number, y: number): number {
    const h = m.haze;
    const f = 1 - Math.exp(-Math.max(0, z - h.from) * h.density * (0.45 + 0.55 * Math.exp(-Math.max(0, y) / h.height)));
    return Math.min(h.most ?? 0.94, f);
  }
  private hazeAt(m: Mood, x: number, y: number): number { return Math.exp(-(((x - m.haze.at.x) / m.haze.reach) ** 2 + ((y - m.haze.at.y) / (m.haze.reach * 0.8)) ** 2)); }

  paint(slice: Slice, mood: Mood): HTMLCanvasElement {
    const { world } = this;
    const { polys } = world;
    const { lens, buf, sky, aw } = this.look(slice);
    const { w, h, k, cx, cy, eye } = lens;
    const id = buf.id as Int32Array;
    const { near } = buf;
    const sun = mood.sun;
    const cast = sun ? this.shadow(sun.at, 4096) : null;
    const lamps = (mood.lamps ?? []).map((l) => ({ ...l, maps: this.around(l.at, 512) }));
    const steps = ladder(mood);
    const bases = new Map<string, [number, number, number]>();
    const color = (c: string) => { let v = bases.get(c); if (!v) { v = rgb(c); bases.set(c, v); } return v; };
    const hz = rgb(mood.haze.color);
    const hg = rgb(mood.haze.glow);
    const lampTint = rgb(mood.lampTint ?? '#ffb257').map((v) => v / 255);
    const windowTint = rgb(mood.windowTint ?? '#ffc266');
    const out = new Uint8ClampedArray(w * h * 4);
    const touch: Touch = { v: 0, ink: 0, mix: 0, r: 0, g: 0, b: 0, bump: 0 };
    const inkColor = rgb(INK);
    const rake = sun?.rake ?? 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const at = y * w + x;
      const i = id[at];
      if (i < 0) continue;
      const poly = polys[i];
      const { skin, grid } = poly;
      const z = 1 / near[at];
      const px = eye[0] + ((x + 0.5 - cx) / k) * z;
      const py = eye[1] - ((y + 0.5 - cy) / k) * z;
      const pz = eye[2] + z;
      const p: V3 = [px, py, pz];
      const n = this.facing(poly, lens);
      const dx = px - grid.o[0];
      const dy = py - grid.o[1];
      const dz = pz - grid.o[2];
      const u = dx * grid.u[0] + dy * grid.u[1] + dz * grid.u[2];
      const v = dx * grid.v[0] + dy * grid.v[1] + dz * grid.v[2];
      // A pixel on a surface seen at a slant covers more of it.
      const view = Math.abs(((x + 0.5 - cx) / k) * n[0] - ((y + 0.5 - cy) / k) * n[1] + n[2]);
      const fp = (z / k) / Math.max(0.12, Math.sqrt(view));
      touch.v = skin.lift ?? 0; touch.ink = 0; touch.mix = 0; touch.bump = 0;
      let [r, g, b] = color(skin.color);
      let glow = 0;
      if (skin.finish) skin.finish(u, v, fp, touch, p);
      if (touch.mix > 0) { r += (touch.r - r) * touch.mix; g += (touch.g - g) * touch.mix; b += (touch.b - b) * touch.mix; }
      if (skin.art) {
        const s = sample(skin.art, u, v, fp);
        const a = poly.cut ? 1 : s[3];
        r += (s[0] - r) * a; g += (s[1] - g) * a; b += (s[2] - b) * a;
        glow = s[4] * (mood.home ? mood.home(p) : 1);
        if (a > 0.5) { touch.v *= 0.3; touch.ink *= 0.2; }
      }
      const f = this.haze(mood, z, py);
      const gx = x / (slice.res * SS) + slice.x0;
      const gy = y / (slice.res * SS) + slice.y0;
      const hot = this.hazeAt(mood, gx, gy);
      if (!skin.plain) {
        const brush = noise.at(gx * 0.045 + n[0] * 9, gy * 0.12 + n[2] * 7) * 0.6 + noise.at(gx * 0.2, gy * 0.34) * 0.4;
        // Skylight, from the nearest measured spot on the same face.
        let s = 0;
        { const ai = (x / AO) | 0; const aj = (y / AO) | 0; s = sky[aj * aw + ai]; const near_ = (di: number, dj: number): boolean => { const q = Math.min(h - 1, (aj + dj) * AO + 1) * w + Math.min(w - 1, (ai + di) * AO + 1); return ai + di < aw && id[q] === i; }; if (!near_(0, 0)) s = near_(1, 0) ? sky[aj * aw + ai + 1] : near_(0, 1) ? sky[(aj + 1) * aw + ai] : near_(1, 1) ? sky[(aj + 1) * aw + ai + 1] : s; }
        let t = 0.05 + 0.36 * Math.pow(Math.min(1, s), 0.62) + (n[1] < -0.5 ? 0.05 : 0) + (mood.fill ?? 0);
        t += brush * 0.035;
        // Three flat steps of shade with brushy borders, half blended so that large faces keep some life.
        const q = t * 8 + brush * 0.4;
        t = t * 0.45 + ((Math.floor(q) + smooth(0.35, 0.65, q - Math.floor(q))) / 8) * 0.55;
        if (sun && cast) {
          const lx = sun.at[0] - px;
          const ly = sun.at[1] - py;
          const lz = sun.at[2] - pz;
          const ll = Math.hypot(lx, ly, lz);
          const m = poly.round ?? n;
          const c = (m[0] * lx + m[1] * ly + m[2] * lz) / ll;
          if (c > 0) {
            // Light that only grazes a wall breaks up along its boards.
            const drag = Math.abs(n[1]) > 0.5 ? brush * 0.1 : noise.at(u * 0.0065 + n[0] * 3, v * 0.055) * 0.11 + noise.at(u * 0.03, v * 0.3) * 0.05;
            const raw = c * rake * (1 + touch.bump) + drag;
            const amount = smooth(0.12, 0.3, raw) * 0.62 + smooth(0.36, 0.62, raw) * 0.38;
            if (amount > 0) {
              const o = 1.6 + z * 0.0012;
              const j = brush * 1.6;
              const L = cast.lens;
              const ex = px + n[0] * o + j - L.eye[0];
              const ey = py + n[1] * o + j - L.eye[1];
              const ez = pz + n[2] * o - L.eye[2];
              const d = ex * L.f[0] + ey * L.f[1] + ez * L.f[2];
              const mx = (L.cx + (L.k * (ex * L.r[0] + ey * L.r[1] + ez * L.r[2])) / d) | 0;
              const my = (L.cy - (L.k * (ex * L.u[0] + ey * L.u[1] + ez * L.u[2])) / d) | 0;
              const free = mx < 0 || my < 0 || mx >= L.w || my >= L.h || cast.near[my * L.w + mx] <= (1 / d) * 1.0004;
              if (free) t += (0.42 + (sun.power ?? 1) * 0.36 * amount - t * 0.55) * Math.min(1, amount * 1.6);
            }
          }
        }
        if (skin.thin) t = Math.max(t, 0.3 + skin.thin * 0.45);
        t += touch.v * (0.55 + t * 0.8);
        const e = (t <= 0 ? 0 : t >= 1 ? 255 : (t * 255) | 0) * 6;
        let lr = 0;
        let lg = 0;
        let lb = 0;
        for (const l of lamps) {
          const lx = l.at[0] - px;
          const ly = l.at[1] - py;
          const lz = l.at[2] - pz;
          const d2 = lx * lx + ly * ly + lz * lz;
          if (d2 > l.reach * l.reach) continue;
          const d = Math.sqrt(d2);
          const c = (n[0] * lx + n[1] * ly + n[2] * lz) / d;
          if (c <= 0) continue;
          if (blocked(l.maps, px + n[0] * 3, py + n[1] * 3, pz + n[2] * 3)) continue;
          const fall = (1 - d / l.reach) ** 1.6;
          let a = l.power * fall * (0.3 + 0.7 * Math.min(1, c * 1.7)) + brush * 0.05 * fall;
          const qa = a * 5;
          a = a * 0.45 + ((Math.floor(qa) + smooth(0.3, 0.7, qa - Math.floor(qa))) / 5) * 0.55;
          lr += a * lampTint[0]; lg += a * lampTint[1]; lb += a * lampTint[2];
        }
        const [br, bg, bb] = [r, g, b];
        // Light bleaches pale things. Iron and pine stay dark in it.
        const dim = 1 - smooth(0.4, 0.72, t) * (1 - Math.min(1, 0.22 + (br * 0.3 + bg * 0.59 + bb * 0.11) / 190));
        r = br * steps[e] + steps[e + 3] * dim; g = bg * steps[e + 1] + steps[e + 4] * dim; b = bb * steps[e + 2] + steps[e + 5] * dim;
        if (lr > 0) {
          const lift = 1 + touch.v * 1.4;
          r += (br * 0.86 + 26) * lr * lift; g += (bg * 0.86 + 20) * lg * lift; b += (bb * 0.86 + 12) * lb * lift;
        }
        if (glow > 0 && mood.windows) { const a = glow * mood.windows; r += (windowTint[0] * (0.62 + s_(r)) - r) * a; g += (windowTint[1] * (0.62 + s_(g)) - g) * a; b += (windowTint[2] * (0.62 + s_(b)) - b) * a; }
        if (touch.ink > 0) { const a = Math.min(0.9, touch.ink * 0.85); r += (inkColor[0] - r) * a; g += (inkColor[1] - g) * a; b += (inkColor[2] - b) * a; }
      }
      const keep = glow > 0 && mood.windows ? f * (1 - 0.6 * glow * mood.windows) : f;
      const hr = hz[0] + (hg[0] - hz[0]) * hot;
      const hg_ = hz[1] + (hg[1] - hz[1]) * hot;
      const hb = hz[2] + (hg[2] - hz[2]) * hot;
      const o = at * 4;
      out[o] = r + (hr - r) * keep;
      out[o + 1] = g + (hg_ - g) * keep;
      out[o + 2] = b + (hb - b) * keep;
      out[o + 3] = 255;
    }
    const page = settle(out, w, h);
    const pen = new Pen(page.ctx, 5);
    page.ctx.setTransform(slice.res, 0, 0, slice.res, -slice.x0 * slice.res, -slice.y0 * slice.res);
    const tools: SliceTools = {
      haze: (_x, y, z, height = 0) => { void y; return this.haze(mood, z + world.eye.d, height); },
      hazeColor: (x, y) => mix(mood.haze.color, mood.haze.glow, this.hazeAt(mood, x, y)),
      put: (p) => seen(world.eye, p),
    };
    slice.under?.(page.ctx, pen, tools);
    if ((slice.ink ?? 1) > 0) this.ink(slice, mood, page.ctx, lens, buf, cast);
    slice.over?.(page.ctx, pen, tools);
    return page.canvas;
  }

  /** Draws the edges that can be seen: heavy outside, light inside, broken where light eats them, and warm where the sun is behind. */
  private ink(slice: Slice, mood: Mood, ctx: CanvasRenderingContext2D, lens: Lens, buf: Buffer, cast: { lens: Lens; near: Float32Array } | null): void {
    const { world } = this;
    const pen = new Pen(ctx, 9);
    const { sun } = mood;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const lines: { pts: Vec[]; w: number; color: string; a: number; z: number }[] = [];
    for (const s of world.solids) {
      if (!s.ink || !slice.layers.includes(s.layer)) continue;
      for (const e of edges(world.polys, s, lens)) {
        const pts: { x: number; y: number; z: number; p: V3 }[] = [];
        for (let i = 0; i + 1 < e.pts.length; i++) {
          const [a, b] = [e.pts[i], e.pts[i + 1]];
          const [za, zb] = [a[2] - lens.eye[2], b[2] - lens.eye[2]];
          if (za < 20 && zb < 20) continue;
          const ka = Math.max(20, za);
          const kb = Math.max(20, zb);
          const l = Math.hypot(lens.k * (a[0] - lens.eye[0]) / ka - lens.k * (b[0] - lens.eye[0]) / kb, lens.k * (a[1] - lens.eye[1]) / ka - lens.k * (b[1] - lens.eye[1]) / kb) / SS;
          const steps = Math.max(1, Math.min(600, Math.ceil(l / 4)));
          for (let j = i ? 1 : 0; j <= steps; j++) {
            // Even steps in the picture, not in the world.
            const q = j / steps;
            const t = (q * ka) / (kb + q * (ka - kb));
            const p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
            const z = p[2] - lens.eye[2];
            if (z < 20) continue;
            pts.push({ x: (lens.cx + (lens.k * (p[0] - lens.eye[0])) / z) / SS, y: (lens.cy - (lens.k * (p[1] - lens.eye[1])) / z) / SS, z, p });
          }
        }
        let run: typeof pts = [];
        const flush = (): void => {
          if (run.length > 1) this.stroke(run, e, s, slice, mood, lines, cast, sun);
          run = [];
        };
        for (const q of pts) { if (visible(buf, q.x * SS, q.y * SS, 1 / q.z)) run.push(q); else flush(); }
        flush();
      }
    }
    lines.sort((a, b) => b.z - a.z);
    for (const l of lines) pen.line({ pts: l.pts, closed: false }, l.w, { color: l.color, alpha: l.a, taper: [0.45, 0.25], wobble: 0.22 });
    ctx.restore();
  }
  private stroke(run: { x: number; y: number; z: number; p: V3 }[], e: Edge, s: Solid, slice: Slice, mood: Mood, lines: { pts: Vec[]; w: number; color: string; a: number; z: number }[], cast: { lens: Lens; near: Float32Array } | null, sun: Mood['sun']): void {
    const { eye } = this.world;
    const mid = run[run.length >> 1];
    const kk = eye.d / mid.z;
    const length = Math.hypot(run[0].x - run[run.length - 1].x, run[0].y - run[run.length - 1].y);
    if (length < 1.6) return;
    const fade = this.haze(mood, mid.z, mid.p[1]);
    const gx = mid.x / slice.res + slice.x0;
    const gy = mid.y / slice.res + slice.y0;
    const air = mix(mood.haze.color, mood.haze.glow, this.hazeAt(mood, gx, gy));
    const weight = (e.outer ? 1.75 : 0.95) * s.ink * (slice.ink ?? 1) * Math.pow(Math.min(1.5, kk), 0.62) * slice.res;
    const lit = Boolean(sun && e.hidden && dot(e.hidden, sub(sun.at, mid.p)) > 0 && cast && !dark(cast, add(mid.p, times(e.hidden, 3))));
    const line = run.map((q) => { const o = sway(q.x, q.y); return { x: q.x + o.x + noise.at(q.x * 0.05 + s.seed, q.y * 0.05) * 0.5, y: q.y + o.y + noise.at(q.x * 0.05, q.y * 0.05 + s.seed) * 0.5 }; });
    const a = Math.pow(1 - fade, 1.15) * (e.outer ? 0.96 : 0.8);
    if (a > 0.05 && weight * a > 0.16) lines.push({ pts: line, w: Math.max(0.5, weight * (lit ? 0.62 : 1)), color: mix(INK, air, fade * 0.7), a, z: mid.z });
    if (lit && e.inward) {
      // The sun gets round the edge: a thin warm line just inside the ink.
      const off = weight * 0.62 + 0.5;
      const rim = line.map((q, i) => { const o = run[i]; const c = e.inward as V3; const z = o.z; const dx = (c[0] - ((o.p[0] - eye.x) * c[2]) / z); const dy = -(c[1] - ((o.p[1] - eye.h) * c[2]) / z); const l = Math.hypot(dx, dy) || 1; return { x: q.x + (dx / l) * off, y: q.y + (dy / l) * off }; });
      const glow = 0.35 + 0.65 * this.hazeAt(mood, gx, gy);
      lines.push({ pts: rim, w: Math.max(0.7, 1.5 * slice.res * Math.pow(kk, 0.5) * (sun?.power ?? 1)), color: mood.rim ?? sun?.hot ?? '#ffe0a3', a: (1 - fade * 0.75) * glow * 0.9, z: mid.z - 1 });
    }
  }

  /** What a bullet finds, for a coarse grid over the picture: one letter per cell. */
  stuff(slice: Slice, cell: number): { x: number; y: number; w: number; h: number; cell: number; map: string } {
    const { lens, buf } = this.look(slice);
    const step = cell * slice.res * SS;
    const w = Math.ceil(lens.w / step);
    const h = Math.ceil(lens.h / step);
    const letters: Record<Stuff, string> = { air: '.', wood: 'w', dirt: 'd', glass: 'g', metal: 'm' };
    let map = '';
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = Math.min(lens.w - 1, Math.floor((i + 0.5) * step));
      const y = Math.min(lens.h - 1, Math.floor((j + 0.5) * step));
      const id = (buf.id as Int32Array)[y * lens.w + x];
      map += letters[id < 0 ? 'air' : this.world.polys[id].skin.what ?? 'wood'];
    }
    return { x: slice.x0, y: slice.y0, w, h, cell, map };
  }
}
const s_ = (v: number): number => (v / 255) * 0.4;

/** Five steps of paint as a filter and something added, 256 fine steps between them. */
function ladder(m: Mood): Float32Array {
  const amb = rgb(m.ambient).map((v) => v / 255);
  const tint = m.sun ? rgb(m.sun.tint).map((v) => (v / 255) * 1.12) : amb;
  const rung = (filter: number[], lean: string, a: number): number[] => [...filter.map((v) => v * (1 - a)), ...rgb(lean).map((v) => v * a)];
  const deep = rung(amb.map((v) => v * 0.8), m.deep, 0.66);
  const shade = rung(amb, m.shade, 0.32);
  const lit = m.sun ? rung(tint, m.sun.lean, 0.14) : rung(amb.map((v) => v * 1.3), m.shade, 0.05);
  const hot = m.sun ? rung(tint, m.sun.hot, 0.5) : rung(amb.map((v) => v * 1.5), m.shade, 0);
  const halfway = shade.map((v, i) => v * 0.5 + lit[i] * 0.5);
  const at: [number, number[]][] = [[0, deep], [0.3, shade], [0.5, halfway], [0.74, lit], [1, hot]];
  const out = new Float32Array(256 * 6);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let j = 0;
    while (j < at.length - 2 && t > at[j + 1][0]) j++;
    const f = (t - at[j][0]) / (at[j + 1][0] - at[j][0]);
    for (let c = 0; c < 6; c++) out[i * 6 + c] = at[j][1][c] + (at[j + 1][1][c] - at[j][1][c]) * f;
  }
  return out;
}

const texel = new Float32Array(5);
function sample(art: Flat, u: number, v: number, fp: number): Float32Array {
  const { levels } = art;
  const per = levels[0].w / art.w;
  const l = levels[Math.max(0, Math.min(levels.length - 1, Math.round(Math.log2(Math.max(1, fp * per)))))];
  const x = (u / art.w) * l.w - 0.5;
  const y = (1 - v / art.h) * l.h - 0.5;
  const x0 = Math.max(0, Math.min(l.w - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(l.h - 1, Math.floor(y)));
  const x1 = Math.min(l.w - 1, x0 + 1);
  const y1 = Math.min(l.h - 1, y0 + 1);
  const fx = Math.min(1, Math.max(0, x - x0));
  const fy = Math.min(1, Math.max(0, y - y0));
  let r = 0; let g = 0; let b = 0; let a = 0; let s = 0;
  for (const [cx, cy, c] of [[x0, y0, (1 - fx) * (1 - fy)], [x1, y0, fx * (1 - fy)], [x0, y1, (1 - fx) * fy], [x1, y1, fx * fy]]) {
    const i = (cy * l.w + cx) * 4;
    const al = (l.data[i + 3] / 255) * c;
    r += l.data[i] * al; g += l.data[i + 1] * al; b += l.data[i + 2] * al; a += al;
    if (l.glow) s += (l.glow[i] / 255) * (l.glow[i + 3] / 255) * c;
  }
  texel[0] = a ? r / a : 0; texel[1] = a ? g / a : 0; texel[2] = a ? b / a : 0; texel[3] = a; texel[4] = s;
  return texel;
}

const dark = (m: { lens: Lens; near: Float32Array }, p: V3): boolean => {
  const L = m.lens;
  const d = sub(p, L.eye);
  const z = dot(d, L.f);
  const x = (L.cx + (L.k * dot(d, L.r)) / z) | 0;
  const y = (L.cy - (L.k * dot(d, L.u)) / z) | 0;
  return z > 1 && x >= 0 && y >= 0 && x < L.w && y < L.h && m.near[y * L.w + x] > (1 / z) * 1.001;
};
function blocked(maps: { lens: Lens; near: Float32Array }[], px: number, py: number, pz: number): boolean {
  const e = maps[0].lens.eye;
  const x = px - e[0];
  const y = py - e[1];
  const z = pz - e[2];
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  const side = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
  return dark(maps[side], [px, py, pz]);
}

/** The hand is not a ruler: everything wanders by about a pixel, slowly. In pixels of the finished picture. */
function sway(x: number, y: number): Vec {
  return { x: noise.at(x * 0.017, y * 0.017) * 1.5 + noise.at(x * 0.09 + 40, y * 0.09) * 0.6, y: noise.at(x * 0.017 + 80, y * 0.017 + 9) * 1.5 + noise.at(x * 0.09, y * 0.09 + 60) * 0.6 };
}
/** Brings the large picture down to size with the wander of the hand in it, and lays the tooth of the paper over the paint. */
function settle(big: Uint8ClampedArray, w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const W = Math.floor(w / SS);
  const H = Math.floor(h / SS);
  const page = blank(W, H);
  const image = page.ctx.createImageData(W, H);
  const { data } = image;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = sway(x, y);
    const sx = Math.round((x - o.x) * SS);
    const sy = Math.round((y - o.y) * SS);
    let r = 0; let g = 0; let b = 0; let a = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const px = Math.min(w - 1, Math.max(0, sx + i));
      const py = Math.min(h - 1, Math.max(0, sy + j));
      const q = (py * w + px) * 4;
      if (!big[q + 3]) continue;
      r += big[q]; g += big[q + 1]; b += big[q + 2]; a++;
    }
    if (!a) continue;
    const q = (y * W + x) * 4;
    const tooth = 1 + noise.at(x * 0.42, y * 0.42) * 0.022 + noise.at(x * 0.11, y * 0.6) * 0.012;
    data[q] = (r / a) * tooth; data[q + 1] = (g / a) * tooth; data[q + 2] = (b / a) * tooth; data[q + 3] = (a / (SS * SS)) * 255;
  }
  page.ctx.putImageData(image, 0, 0);
  return page;
}

/* --------------------------------------------------------------------------------------------- finding the edges */

interface Edge { pts: V3[]; outer: boolean; /** The way the face looks that lies behind the edge. */ hidden: V3 | null; /** Into the face that is seen. */ inward: V3 | null }
const key = (p: V3): string => `${Math.round(p[0] * 8)},${Math.round(p[1] * 8)},${Math.round(p[2] * 8)}`;
function edges(polys: readonly Poly[], s: Solid, lens: Lens): Edge[] {
  const all = new Map<string, { a: V3; b: V3; faces: Poly[] }>();
  for (let i = s.from; i < s.to; i++) {
    const p = polys[i];
    if (p.cut) continue;
    for (let j = 0; j < p.pts.length; j++) {
      const a = p.pts[j];
      const b = p.pts[(j + 1) % p.pts.length];
      const [ka, kb] = [key(a), key(b)];
      if (ka === kb) continue;
      const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const e = all.get(k);
      if (e) e.faces.push(p); else all.set(k, { a, b, faces: [p] });
    }
  }
  const out: Edge[] = [];
  for (const { a, b, faces } of all.values()) {
    const front = faces.filter((f) => f.both || dot(f.n, lens.eye) - f.q > 0);
    if (!front.length) continue;
    const back = faces.find((f) => !front.includes(f)) ?? null;
    const outer = front.length === 1;
    if (!outer) {
      const c = dot(front[0].n, front[1].n);
      if (c > (s.creases ? 0.985 : 0.6)) continue;
    }
    const f = front[0];
    const mid = times(f.pts.reduce((m, p) => add(m, p), [0, 0, 0] as V3), 1 / f.pts.length);
    out.push({ pts: [a, b], outer, hidden: back?.n ?? null, inward: sub(mid, times(add(a, b), 0.5)) });
  }
  return chain(out);
}
/** Joins short edges that carry on in the same direction, so that a barrel gets one line and not ten. */
function chain(list: Edge[]): Edge[] {
  const out: Edge[] = [];
  const used = new Set<Edge>();
  const ends = new Map<string, Edge[]>();
  for (const e of list) for (const p of [e.pts[0], e.pts[1]]) { const k = key(p); (ends.get(k) ?? ends.set(k, []).get(k) as Edge[]).push(e); }
  for (const e of list) {
    if (used.has(e)) continue;
    used.add(e);
    let pts = [...e.pts];
    for (let side = 0; side < 2; side++) {
      for (;;) {
        const end = pts[pts.length - 1];
        const dir = unit(sub(end, pts[pts.length - 2]));
        const next = (ends.get(key(end)) ?? []).find((o) => !used.has(o) && o.outer === e.outer && dot(unit(sub(key(o.pts[0]) === key(end) ? o.pts[1] : o.pts[0], end)), dir) > 0.8);
        if (!next) break;
        used.add(next);
        pts.push(key(next.pts[0]) === key(end) ? next.pts[1] : next.pts[0]);
      }
      pts = pts.reverse();
    }
    out.push({ ...e, pts });
  }
  return out;
}
/** An edge is seen if any pixel next to it is not nearer than the edge itself. */
function visible(buf: Buffer, x: number, y: number, near: number): boolean {
  const X = Math.round(x);
  const Y = Math.round(y);
  if (X < -40 || Y < -40 || X > buf.w + 40 || Y > buf.h + 40) return false;
  const most = near * 1.004;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const px = Math.min(buf.w - 1, Math.max(0, X + i * 2));
    const py = Math.min(buf.h - 1, Math.max(0, Y + j * 2));
    if (buf.near[py * buf.w + px] <= most) return true;
  }
  return false;
}
