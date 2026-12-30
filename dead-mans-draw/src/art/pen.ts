// CONTRACT: the pen and the brush. Characters, revolvers, streets, posters and icons are all drawn with this, and that is
// what makes them belong to one book. Plain Canvas 2D paths only: no ctx.filter (Safari lacks it), no Math.random.
//
// THE LOOK: a dime-novel illustration in ink and gouache. Flat paint, one hard-edged shadow, a thin warm rim, and a brush-pen
// outline that is thin towards the light and heavy away from it.
// THE LIGHT stands between the two duelists. In character space (facing right) it comes from the upper right.
import { clamp, lerp, TAU, type Vec } from '../core/math';
import { Rng } from '../core/rng';
import { INK, rgba, type Tone } from './color';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** x, y, and 1 for a sharp corner. Points without it are joined by smooth curves. */
export type P = readonly [x: number, y: number, corner?: 0 | 1];
/** A sampled line. `n` are the outward normals of closed shapes drawn clockwise on screen. */
export interface Curve { pts: Vec[]; closed: boolean }

/** Towards the light, character space. */
export const LIGHT: Vec = { x: 0.6, y: -0.8 };

/** A smooth line through points, with sharp corners where asked. */
export function curve(points: readonly P[], closed = true, tension = 0.5, step = 1.6): Curve {
  const n = points.length;
  if (n < 2) return { pts: points.map(([x, y]) => ({ x, y })), closed };
  const at = (i: number): P => (closed ? points[((i % n) + n) % n] : points[clamp(i, 0, n - 1)]) as P;
  const pts: Vec[] = [];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const t1 = p1[2] ? [p2[0] - p1[0], p2[1] - p1[1]].map((v) => v * tension) : [p2[0] - p0[0], p2[1] - p0[1]].map((v) => v * tension);
    const t2 = p2[2] ? [p2[0] - p1[0], p2[1] - p1[1]].map((v) => v * tension) : [p3[0] - p1[0], p3[1] - p1[1]].map((v) => v * tension);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(2, Math.min(28, Math.ceil(len / step)));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const t2_ = t * t;
      const t3 = t2_ * t;
      const [a, b, c, d] = [2 * t3 - 3 * t2_ + 1, t3 - 2 * t2_ + t, -2 * t3 + 3 * t2_, t3 - t2_];
      pts.push({ x: a * p1[0] + b * (t1[0] as number) + c * p2[0] + d * (t2[0] as number), y: a * p1[1] + b * (t1[1] as number) + c * p2[1] + d * (t2[1] as number) });
    }
  }
  if (!closed) { const e = points[n - 1] as P; pts.push({ x: e[0], y: e[1] }); }
  return { pts, closed };
}
export const ellipse = (x: number, y: number, rx: number, ry: number, turn = 0, steps = 28): Curve => ({
  closed: true,
  pts: Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * TAU;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    return { x: x + px * Math.cos(turn) - py * Math.sin(turn), y: y + px * Math.sin(turn) + py * Math.cos(turn) };
  }),
});
export const rect = (x: number, y: number, w: number, h: number): Curve => ({ closed: true, pts: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }] });
export const moved = (c: Curve, dx: number, dy: number): Curve => ({ closed: c.closed, pts: c.pts.map((p) => ({ x: p.x + dx, y: p.y + dy })) });
export const bounds = (c: Curve): { x: number; y: number; w: number; h: number } => {
  const xs = c.pts.map((p) => p.x);
  const ys = c.pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};

const isCurve = (v: Curve | readonly P[]): v is Curve => 'pts' in v;

export interface LineStyle {
  color?: string; alpha?: number;
  /** Width at the start and end as a fraction of the middle. A brush pen lifts off: [0.15, 0.1]. */
  taper?: [number, number];
  /** 0-1: how unsteady the hand is. */
  wobble?: number;
}
export interface FormStyle {
  /** Width of the hard shadow on the side away from the light. 0: none. */
  depth?: number;
  /** Width of the darkest band inside that shadow. */
  core?: number;
  /** Width of the warm edge on the lit side. */
  rim?: number;
  /** Outline width; 0 leaves it out (joints, layers that continue under others). */
  outline?: number;
  light?: Vec;
}
export interface HatchStyle { angle?: number; gap?: number; w?: number; color?: string; alpha?: number; /** Length of a stroke as a fraction of the area, and how much that varies. */ length?: number; loose?: number; /** 0-1 per place: where the hatching is allowed. */ where?: (x: number, y: number) => number }

export class Pen {
  readonly rng: Rng;
  constructor(readonly ctx: Ctx, seed = 1) { this.rng = new Rng(seed); }

  curve(points: readonly P[], closed = true, tension = 0.5): Curve { return curve(points, closed, tension); }
  private as(shape: Curve | readonly P[], closed = true): Curve { return isCurve(shape) ? shape : curve(shape, closed); }

  trace(shape: Curve | readonly P[]): this {
    const c = this.as(shape);
    const { ctx } = this;
    ctx.beginPath();
    c.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (c.closed) ctx.closePath();
    return this;
  }
  fill(shape: Curve | readonly P[], color: string | CanvasGradient, alpha = 1): this {
    this.trace(shape);
    const { ctx } = this;
    const old = ctx.globalAlpha;
    ctx.globalAlpha = old * alpha;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = old;
    return this;
  }
  /** Everything drawn by `fn` stays inside the shape. */
  inside(shape: Curve | readonly P[], fn: () => void): this {
    this.ctx.save();
    this.trace(shape);
    this.ctx.clip();
    fn();
    this.ctx.restore();
    return this;
  }

  /** Paints a solid thing: flat colour, hard shadow away from the light, warm rim towards it, brush outline. */
  form(shape: Curve | readonly P[], t: Tone, style: FormStyle = {}): this {
    const c = this.as(shape);
    const { depth = 3, core = depth * 0.42, rim = 0.9, outline = 1.5, light = LIGHT } = style;
    this.fill(c, t.base);
    if (depth > 0 || rim > 0) {
      this.inside(c, () => {
        if (depth > 0) this.crescent(c, t.shade, light.x * depth, light.y * depth);
        if (core > 0) this.crescent(c, t.deep, light.x * core, light.y * core);
        if (rim > 0) this.crescent(c, t.rim, -light.x * rim, -light.y * rim, 0.75);
      });
    }
    if (outline > 0) this.contour(c, outline, { color: t.line, light });
    return this;
  }
  /** Fills the part of the shape its own shifted copy does not cover. Call inside a clip of the shape. */
  crescent(shape: Curve, color: string, dx: number, dy: number, alpha = 1): this {
    const { ctx } = this;
    const b = bounds(shape);
    const pad = 4 + Math.abs(dx) + Math.abs(dy);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2);
    shape.pts.forEach((p, i) => (i ? ctx.lineTo(p.x + dx, p.y + dy) : ctx.moveTo(p.x + dx, p.y + dy)));
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.restore();
    return this;
  }

  /** The outline of a closed shape: thin where the light falls, up to twice as heavy where it does not. */
  contour(shape: Curve | readonly P[], w = 1.5, style: { color?: string; light?: Vec; alpha?: number } = {}): this {
    const c = this.as(shape);
    const { color = INK, light = LIGHT, alpha = 1 } = style;
    const n = c.pts.length;
    if (n < 3) return this;
    let area = 0;
    for (let i = 0; i < n; i++) { const a = c.pts[i] as Vec; const b = c.pts[(i + 1) % n] as Vec; area += a.x * b.y - b.x * a.y; }
    const side = area > 0 ? 1 : -1;
    const outer: Vec[] = [];
    const inner: Vec[] = [];
    for (let i = 0; i < n; i++) {
      const a = c.pts[(i - 1 + n) % n] as Vec;
      const p = c.pts[i] as Vec;
      const b = c.pts[(i + 1) % n] as Vec;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = ((b.y - a.y) / len) * side;
      const ny = (-(b.x - a.x) / len) * side;
      const dark = (1 - (nx * light.x + ny * light.y)) / 2;
      const width = w * lerp(0.42, 1.25, dark) * (0.92 + 0.16 * Math.sin(i * 0.37));
      outer.push({ x: p.x + nx * width * 0.62, y: p.y + ny * width * 0.62 });
      inner.push({ x: p.x - nx * width * 0.38, y: p.y - ny * width * 0.38 });
    }
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    outer.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    inner.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.restore();
    return this;
  }

  /** One stroke of the brush pen along an open line. */
  line(shape: Curve | readonly P[], w = 1.1, style: LineStyle = {}): this {
    const c = isCurve(shape) ? shape : curve(shape, false);
    const { color = INK, alpha = 1, taper = [0.25, 0.12], wobble = 0.15 } = style;
    const n = c.pts.length;
    if (n < 2) return this;
    const seed = this.rng.next() * 9;
    const left: Vec[] = [];
    const right: Vec[] = [];
    for (let i = 0; i < n; i++) {
      const a = c.pts[Math.max(0, i - 1)] as Vec;
      const p = c.pts[i] as Vec;
      const b = c.pts[Math.min(n - 1, i + 1)] as Vec;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = (b.y - a.y) / len;
      const ny = -(b.x - a.x) / len;
      const t = i / (n - 1);
      const open = t < 0.35 ? lerp(taper[0], 1, Math.sin((t / 0.35) * (Math.PI / 2))) : t > 0.6 ? lerp(taper[1], 1, Math.cos(((t - 0.6) / 0.4) * (Math.PI / 2))) : 1;
      const width = (w / 2) * open * (1 + wobble * Math.sin(t * 11 + seed));
      left.push({ x: p.x + nx * width, y: p.y + ny * width });
      right.push({ x: p.x - nx * width, y: p.y - ny * width });
    }
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    left.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    right.reverse().forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return this;
  }

  /** A fold in cloth: the ink line and the soft-sided shadow that hangs on it. */
  fold(points: readonly P[], t: Tone, w = 1, side: 1 | -1 = 1): this {
    const c = curve(points, false);
    this.line({ closed: false, pts: c.pts.map((p) => ({ x: p.x - side * w * 1.1, y: p.y + w * 0.3 })) }, w * 3, { color: t.shade, alpha: 0.75, taper: [0.1, 0.05] });
    return this.line(c, w, { color: t.line, taper: [0.15, 0.05] });
  }

  /** Parallel strokes over an area. Call inside `inside()` so they stop at the edge. */
  hatch(area: { x: number; y: number; w: number; h: number }, style: HatchStyle = {}): this {
    const { angle = -0.9, gap = 2.2, w = 0.6, color = INK, alpha = 0.5, length = 0.8, loose = 0.35, where } = style;
    const cx = area.x + area.w / 2;
    const cy = area.y + area.h / 2;
    const reach = Math.hypot(area.w, area.h) / 2;
    const dir = { x: Math.cos(angle), y: Math.sin(angle) };
    for (let d = -reach; d <= reach; d += gap * this.rng.range(1 - loose * 0.4, 1 + loose * 0.4)) {
      const half = reach * length * this.rng.range(1 - loose, 1);
      const slide = this.rng.range(-1, 1) * reach * loose * 0.4;
      const mid = { x: cx - dir.y * d + dir.x * slide, y: cy + dir.x * d + dir.y * slide };
      if (where) {
        // Split the stroke where it may not go.
        const steps = Math.max(4, Math.ceil((half * 2) / 3));
        let run: Vec[] = [];
        const flush = () => { if (run.length > 2) this.line({ pts: run, closed: false }, w, { color, alpha, taper: [0.2, 0.05] }); run = []; };
        for (let i = 0; i <= steps; i++) {
          const k = -half + (i / steps) * half * 2;
          const p = { x: mid.x + dir.x * k, y: mid.y + dir.y * k };
          if (where(p.x, p.y) > this.rng.next()) run.push(p); else flush();
        }
        flush();
      } else this.line([[mid.x - dir.x * half, mid.y - dir.y * half], [mid.x + dir.x * half, mid.y + dir.y * half]], w, { color, alpha, taper: [0.25, 0.05] });
    }
    return this;
  }

  /** Paper tooth and dirt: specks scattered over an area. */
  grain(area: { x: number; y: number; w: number; h: number }, count: number, color = INK, alpha = 0.16, size = 0.7): this {
    const { ctx, rng } = this;
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      ctx.globalAlpha = alpha * rng.range(0.3, 1);
      const s = size * rng.range(0.4, 1.4);
      ctx.fillRect(area.x + rng.next() * area.w, area.y + rng.next() * area.h, s, s * rng.range(0.6, 1.8));
    }
    ctx.restore();
    return this;
  }

  /** A stroke with a nearly dry brush: many hairs, some of them empty. */
  dry(points: readonly P[], w: number, color: string, alpha = 0.5, hairs = Math.ceil(w * 1.4)): this {
    const c = curve(points, false);
    for (let i = 0; i < hairs; i++) {
      if (this.rng.chance(0.25)) continue;
      const off = (i / Math.max(1, hairs - 1) - 0.5) * w;
      const from = Math.floor(this.rng.range(0, 0.25) * c.pts.length);
      const to = Math.floor(this.rng.range(0.6, 1) * c.pts.length);
      const pts = c.pts.slice(from, to).map((p, k, all) => {
        const q = all[Math.min(all.length - 1, k + 1)] as Vec;
        const o = all[Math.max(0, k - 1)] as Vec;
        const len = Math.hypot(q.x - o.x, q.y - o.y) || 1;
        return { x: p.x + ((q.y - o.y) / len) * off, y: p.y - ((q.x - o.x) / len) * off };
      });
      this.line({ pts, closed: false }, (w / hairs) * this.rng.range(0.5, 1.5), { color, alpha: alpha * this.rng.range(0.4, 1), taper: [0.4, 0.1] });
    }
    return this;
  }

  /** Thread along a line. */
  stitch(shape: Curve | readonly P[], color: string, len = 1.6, gap = 1.3, w = 0.5): this {
    const c = isCurve(shape) ? shape : curve(shape, false);
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.setLineDash([len, gap]);
    this.trace(c);
    ctx.stroke();
    ctx.restore();
    return this;
  }

  /** Wet spatter thrown along `dir`: one body, droplets, and a few threads. Used for blood. */
  spatter(x: number, y: number, r: number, dir: number, color: string, alpha = 1): this {
    const { rng } = this;
    const blob = (bx: number, by: number, br: number) => this.fill(curve(Array.from({ length: 9 }, (_, i): P => { const a = (i / 9) * TAU; const k = br * rng.range(0.72, 1.25); return [bx + Math.cos(a) * k, by + Math.sin(a) * k]; })), color, alpha);
    blob(x, y, r);
    const drops = Math.round(6 + r * 1.2);
    for (let i = 0; i < drops; i++) {
      const a = dir + rng.normal(0, 0.55);
      const d = r * rng.range(1.1, 4.2);
      const s = r * rng.range(0.06, 0.26) * (1 - d / (r * 6));
      blob(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(0.25, s));
      if (rng.chance(0.35)) this.line([[x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7], [x + Math.cos(a) * d, y + Math.sin(a) * d]], s * 1.1, { color, alpha, taper: [1, 0.2] });
    }
    return this;
  }
}

/** A canvas to paint on, `w` x `h` units at `scale` pixels per unit, with the origin moved to (ox, oy) units from its corner. */
export function sheet(w: number, h: number, scale: number, ox = 0, oy = 0): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; w: number; h: number; scale: number; ox: number; oy: number } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w * scale));
  canvas.height = Math.max(1, Math.ceil(h * scale));
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { canvas, ctx, w, h, scale, ox, oy };
}
export { rgba };
