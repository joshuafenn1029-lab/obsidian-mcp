// Strokes the figure artist needs on top of the shared pen: ink that lifts off, creases, locks of hair, fur, fringe, dirt.
import { clamp, lerp, TAU, type Vec } from '../core/math';
import { curve, LIGHT, type Curve, type P, type Pen } from '../art/pen';
import { INK, type Tone } from '../art/color';

export type Shape = Curve | readonly P[];
export const asCurve = (s: Shape, closed = true): Curve => ('pts' in s ? s : curve(s, closed));

/** Straight run between two points as a curve, sampled so that it can be bent or tapered. */
export const run = (a: Vec, b: Vec, n = 8): Curve => ({ closed: false, pts: Array.from({ length: n + 1 }, (_, i) => ({ x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n) })) });

export interface InkStyle { color?: string; alpha?: number; light?: Vec; /** 0-1 per place: how hard the pen presses. 0 lifts it off the paper. */ keep?: (x: number, y: number) => number }

/** The outline of a closed shape like Pen.contour, but it may lift off where two parts of a body or a garment run into each other. */
export function ink(pen: Pen, shape: Shape, w = 1.6, style: InkStyle = {}): void {
  const c = asCurve(shape);
  const { color = INK, alpha = 1, light = LIGHT, keep } = style;
  const n = c.pts.length;
  if (n < 3) return;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = c.pts[i] as Vec; const b = c.pts[(i + 1) % n] as Vec; area += a.x * b.y - b.x * a.y; }
  const side = area > 0 ? 1 : -1;
  const { ctx } = pen;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  // Runs of points where the pen touches the paper, each filled as one ribbon.
  let outer: Vec[] = [];
  let inner: Vec[] = [];
  const flush = () => {
    if (outer.length > 1) {
      ctx.beginPath();
      outer.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      for (let i = inner.length - 1; i >= 0; i--) ctx.lineTo((inner[i] as Vec).x, (inner[i] as Vec).y);
      ctx.closePath();
      ctx.fill();
    }
    outer = [];
    inner = [];
  };
  for (let k = 0; k <= n; k++) {
    const i = k % n;
    const p = c.pts[i] as Vec;
    const press = keep ? keep(p.x, p.y) : 1;
    if (press <= 0.02) { flush(); continue; }
    const a = c.pts[(i - 1 + n) % n] as Vec;
    const b = c.pts[(i + 1) % n] as Vec;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = ((b.y - a.y) / len) * side;
    const ny = (-(b.x - a.x) / len) * side;
    const dark = (1 - (nx * light.x + ny * light.y)) / 2;
    const width = w * lerp(0.42, 1.25, dark) * (0.9 + 0.12 * Math.sin(i * 0.37) + 0.08 * Math.sin(i * 0.93 + 2)) * press;
    outer.push({ x: p.x + nx * width * 0.6, y: p.y + ny * width * 0.6 });
    inner.push({ x: p.x - nx * width * 0.4, y: p.y - ny * width * 0.4 });
  }
  flush();
  ctx.restore();
}

/** The sliver between a line and the same line bulging out by `w` to one side. */
export function lens(line: Shape, w: number, side: 1 | -1 = 1, peak = 0.42): Curve {
  const c = asCurve(line, false);
  const n = c.pts.length;
  const back: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = c.pts[Math.max(0, i - 1)] as Vec;
    const b = c.pts[Math.min(n - 1, i + 1)] as Vec;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const t = i / (n - 1);
    const k = t < peak ? Math.sin((t / peak) * (Math.PI / 2)) : Math.cos(((t - peak) / (1 - peak)) * (Math.PI / 2));
    const p = c.pts[i] as Vec;
    back.push({ x: p.x - ((b.y - a.y) / len) * w * k * side, y: p.y + ((b.x - a.x) / len) * w * k * side });
  }
  return { closed: true, pts: [...c.pts, ...back.reverse()] };
}

export interface CreaseStyle { /** Ink line on top; 0 leaves only the shadow. */ line?: number; alpha?: number; /** Highlight on the other side of the crease. */ lit?: number; peak?: number }
/** A fold in cloth: a wedge of shadow with one sharp edge, a darker heart, and a pen line that lifts off. `side` 1: the shadow lies to the right of the stroke's direction. */
export function crease(pen: Pen, points: readonly P[], t: Tone, w = 2.4, side: 1 | -1 = 1, style: CreaseStyle = {}): void {
  const { line = 0.75, alpha = 1, lit = 0, peak = 0.38 } = style;
  const c = curve(points, false);
  if (lit > 0) pen.fill(lens(c, lit, side === 1 ? -1 : 1, 0.5), t.light, 0.8 * alpha);
  pen.fill(lens(c, w, side, peak), t.shade, alpha);
  if (w > 1.6) pen.fill(lens(c, w * 0.42, side, peak * 0.8), t.deep, 0.8 * alpha);
  if (line > 0) pen.line(c, line, { color: t.line, alpha: 0.92 * alpha, taper: [0.55, 0.05] });
}

/**
 * The shadow side of a piece of cloth, drawn the way an inker does it: a ragged edge with fingers that follow the folds into the light.
 * `edge` runs along the terminator; everything between it and `outside` (a point safely beyond the dark side) is shadow.
 */
export function fingers(edge: readonly [number, number][], tips: readonly { at: number; reach: number; drop?: number; w?: number }[], outside: number): P[] {
  const pts: P[] = [];
  const first = edge[0] as [number, number];
  const last = edge[edge.length - 1] as [number, number];
  const xAt = (y: number): number => {
    for (let i = 0; i < edge.length - 1; i++) {
      const a = edge[i] as [number, number];
      const b = edge[i + 1] as [number, number];
      if (y <= b[1]) return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1)));
    }
    return last[0];
  };
  pts.push([outside, first[1], 1], [first[0], first[1], 1]);
  const marks: { y: number; pts: P[] }[] = edge.slice(1, -1).map(([x, y]) => ({ y, pts: [[x, y] as P] }));
  for (const { at, reach, drop = 1.5, w = 2.4 } of tips) {
    const x = xAt(at);
    marks.push({ y: at, pts: [[x, at - w], [x + reach * 0.45, at - w * 0.32 + drop * 0.5], [x + reach, at + drop, 1], [x + reach * 0.4, at + w * 0.35 + drop * 0.6], [x, at + w]] });
  }
  // Points of the plain edge that fall inside a finger would tie a knot in it.
  const plain = marks.filter((m) => m.pts.length > 1 || !tips.some((t) => Math.abs(t.at - m.y) < (t.w ?? 2.4) + 0.6));
  plain.sort((a, b) => a.y - b.y).forEach((m) => pts.push(...m.pts));
  pts.push([last[0], last[1], 1], [outside, last[1], 1]);
  return pts;
}

/** Paints `color` over the part of `area` that lies inside `shape`. */
export const over = (pen: Pen, shape: Shape, area: Shape, color: string, alpha = 1): void => { pen.inside(shape, () => pen.fill(area, color, alpha)); };

/** A tapering lock: hair, a tail of cloth, a leaf. Width runs from `w0` at the root through `w1` in the middle to a point. */
export function lock(line: Shape, w0: number, w1 = w0 * 1.15, tip = 0): Curve {
  const c = asCurve(line, false);
  const n = c.pts.length;
  const left: Vec[] = [];
  const right: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = c.pts[Math.max(0, i - 1)] as Vec;
    const b = c.pts[Math.min(n - 1, i + 1)] as Vec;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const t = i / (n - 1);
    const w = (t < 0.4 ? lerp(w0, w1, t / 0.4) : lerp(w1, tip, ((t - 0.4) / 0.6) ** 1.5)) / 2;
    const p = c.pts[i] as Vec;
    left.push({ x: p.x + ((b.y - a.y) / len) * w, y: p.y - ((b.x - a.x) / len) * w });
    right.push({ x: p.x - ((b.y - a.y) / len) * w, y: p.y + ((b.x - a.x) / len) * w });
  }
  return { closed: true, pts: [...left, ...right.reverse()] };
}

/** Points on the way between two lines, for strands that follow a form. */
export function between(a: Shape, b: Shape, t: number): Curve {
  const x = asCurve(a, false).pts;
  const y = asCurve(b, false).pts;
  const n = Math.max(x.length, y.length);
  const at = (c: Vec[], k: number): Vec => {
    const f = k * (c.length - 1);
    const i = Math.min(c.length - 2, Math.floor(f));
    const p = c[i] as Vec;
    const q = c[i + 1] as Vec;
    return { x: lerp(p.x, q.x, f - i), y: lerp(p.y, q.y, f - i) };
  };
  return { closed: false, pts: Array.from({ length: n }, (_, i) => { const k = i / (n - 1); const p = at(x, k); const q = at(y, k); return { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) }; }) };
}
/** Strands between two guide lines. */
export function strands(pen: Pen, a: Shape, b: Shape, n: number, w: number, color: string, alpha = 0.7, taper: [number, number] = [0.3, 0.05]): void {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5 + pen.rng.range(-0.35, 0.35)) / n;
    const c = between(a, b, t);
    const from = Math.floor(pen.rng.range(0, 0.3) * c.pts.length);
    const to = Math.ceil(pen.rng.range(0.65, 1) * c.pts.length);
    pen.line({ closed: false, pts: c.pts.slice(from, to) }, w * pen.rng.range(0.6, 1.3), { color, alpha: alpha * pen.rng.range(0.5, 1), taper });
  }
}

/** Hairs or fur standing off along a line. `lean` tilts them along it, `len` is their length. */
export function fur(pen: Pen, line: Shape, len: number, t: Tone, o: { gap?: number; w?: number; lean?: number; side?: 1 | -1; outline?: number; droop?: number } = {}): void {
  const { gap = 1.7, w = 1.9, lean = 0.5, side = 1, outline = 0.55, droop = 0 } = o;
  const c = asCurve(line, false);
  const { rng } = pen;
  let walked = 0;
  let next = 0;
  for (let i = 1; i < c.pts.length; i++) {
    const a = c.pts[i - 1] as Vec;
    const b = c.pts[i] as Vec;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    walked += d;
    while (walked >= next) {
      next += gap * rng.range(0.7, 1.3);
      const tx = (b.x - a.x) / (d || 1);
      const ty = (b.y - a.y) / (d || 1);
      const nx = ty * side;
      const ny = -tx * side;
      const L = len * rng.range(0.65, 1.25);
      const k = lean * rng.range(0.5, 1.4);
      const base = { x: b.x - nx * len * 0.25, y: b.y - ny * len * 0.25 };
      const mid = { x: b.x + nx * L * 0.5 + tx * L * 0.2 * k, y: b.y + ny * L * 0.5 + ty * L * 0.2 * k + droop * 0.3 };
      const tip = { x: b.x + nx * L + tx * L * k, y: b.y + ny * L + ty * L * k + droop };
      const l = lock([[base.x, base.y], [mid.x, mid.y], [tip.x, tip.y]], w, w * 1.05);
      pen.fill(l, rng.chance(0.3) ? t.shade : rng.chance(0.22) ? t.light : t.base);
      if (outline > 0) pen.line([[base.x + nx * L * 0.35, base.y + ny * L * 0.35], [mid.x, mid.y], [tip.x, tip.y]], outline, { color: t.line, alpha: 0.75, taper: [0.1, 0.4] });
    }
  }
}

/** Cut leather or wool strands hanging from a line. */
export function fringe(pen: Pen, line: Shape, len: number, t: Tone, o: { gap?: number; w?: number; dx?: number; sway?: number } = {}): void {
  const { gap = 2, w = 1.25, dx = 0, sway = 0.12 } = o;
  const c = asCurve(line, false);
  const { rng } = pen;
  let walked = 0;
  let next = gap * 0.4;
  for (let i = 1; i < c.pts.length; i++) {
    const a = c.pts[i - 1] as Vec;
    const b = c.pts[i] as Vec;
    walked += Math.hypot(b.x - a.x, b.y - a.y);
    while (walked >= next) {
      next += gap * rng.range(0.8, 1.2);
      const L = len * rng.range(0.78, 1.12);
      const s = rng.range(-sway, sway) * L + dx;
      const strand = lock([[b.x, b.y - 0.3], [b.x + s * 0.35, b.y + L * 0.55], [b.x + s, b.y + L]], w, w * 0.95, w * 0.45);
      pen.fill(strand, rng.chance(0.4) ? t.shade : t.base);
      pen.line([[b.x - w * 0.5, b.y], [b.x + s * 0.35 - w * 0.5, b.y + L * 0.55], [b.x + s - w * 0.3, b.y + L]], 0.5, { color: t.line, alpha: 0.85, taper: [0.8, 0.3] });
    }
  }
}

/** Road dust and dirt: dry specks that thin out away from the hem. */
export function grime(pen: Pen, shape: Shape, area: { x: number; y: number; w: number; h: number }, color: string, amount: number, up = true): void {
  const { rng, ctx } = pen;
  pen.inside(shape, () => {
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < amount; i++) {
      const k = rng.next() ** 1.9;
      const y = up ? area.y + area.h * (1 - k) : area.y + area.h * k;
      const x = area.x + rng.next() * area.w;
      ctx.globalAlpha = 0.34 * (1 - k) * rng.range(0.4, 1);
      const s = rng.range(0.35, 1.5) * (1 - k * 0.5);
      ctx.beginPath();
      ctx.ellipse(x, y, s * rng.range(0.8, 2.2), s * 0.7, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  });
}

/** A soft-looking patch built from a few hard, thin layers: sweat, soot, old blood gone brown. */
export function stain(pen: Pen, x: number, y: number, r: number, color: string, alpha = 0.16): void {
  for (let k = 0; k < 3; k++) {
    const q = r * (1 - k * 0.24);
    const n = 9;
    pen.fill(curve(Array.from({ length: n }, (_, i): P => { const a = (i / n) * TAU; const d = q * pen.rng.range(0.74, 1.2); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85]; })), color, alpha);
  }
}

/** A round thing that shines: button, rivet, pearl, bullet base. */
export function stud(pen: Pen, x: number, y: number, r: number, t: Tone, outline = 0.5): void {
  const { ctx } = pen;
  const dot = (dx: number, dy: number, q: number, c: string) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx, y + dy, q, 0, TAU); ctx.fill(); };
  dot(-r * 0.08, r * 0.1, r + outline, t.line);
  dot(0, 0, r, t.shade);
  dot(r * 0.14, -r * 0.16, r * 0.78, t.base);
  dot(r * 0.32, -r * 0.38, r * 0.3, t.rim);
}

/** A cartridge standing in its loop: the case, and the nose of the bullet above it. */
export function cartridge(pen: Pen, x: number, y: number, len: number, w: number, angle: number, brass: Tone, lead: Tone): void {
  const { ctx } = pen;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  pen.form([[-w / 2, -len * 0.42, 1], [-w * 0.34, -len * 0.62], [0, -len * 0.74], [w * 0.34, -len * 0.62], [w / 2, -len * 0.42, 1]], lead, { depth: w * 0.35, outline: 0.55, rim: 0.2 });
  pen.form([[-w / 2, -len * 0.42, 1], [w / 2, -len * 0.42, 1], [w / 2, len * 0.42, 1], [-w / 2, len * 0.42, 1]], brass, { depth: w * 0.36, outline: 0.55, rim: 0.3 });
  ctx.restore();
}

/** A hard streak of light next to a hard dark one: what makes a flat shape read as metal. */
export function gleam(pen: Pen, a: Vec, b: Vec, w: number, t: Tone): void {
  pen.line(run(a, b), w, { color: t.rim, taper: [0.2, 0.2], wobble: 0 });
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = ((b.y - a.y) / len) * w * 0.95;
  const ny = (-(b.x - a.x) / len) * w * 0.95;
  pen.line(run({ x: a.x - nx, y: a.y - ny }, { x: b.x - nx, y: b.y - ny }), w * 0.7, { color: t.deep, taper: [0.2, 0.2], wobble: 0, alpha: 0.9 });
}
