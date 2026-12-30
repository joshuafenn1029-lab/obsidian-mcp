/** What the interface is built of: planks, paper, leather, brass, felt, and the small things that hold them together. */
import { BLOOD, INK, mix, tone } from '../../src/art/color';
import { curve, ellipse, Pen, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { Noise, smooth } from '../kit/noise';
import { blank, over, pick, pixels, ramp, rgb, type Paint } from '../kit/pixels';
import type { Output, Picture } from '../studio';

/** Everything is painted at twice its size and brought down, which is what gives the edges their softness. */
const SS = 2;
const half = (big: HTMLCanvasElement): HTMLCanvasElement => {
  const { canvas, ctx } = blank(big.width / SS, big.height / SS);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(big, 0, 0, canvas.width, canvas.height);
  return canvas;
};
/** Draws the same thing again one tile further, so strokes that leave on one side come back on the other. */
function around(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, fn: (pen: Pen, rng: Rng) => void, down = true): void {
  for (const dy of down ? [-h, 0, h] : [0]) for (const dx of [-w, 0, w]) {
    ctx.save();
    ctx.translate(dx, dy);
    fn(new Pen(ctx, seed), new Rng(seed + 77));
    ctx.restore();
  }
}

/* ------------------------------------------------------------------------------------------------ wood */

interface Plank { x: number; w: number; top: number; h: number; tone: number; seed: number; knots: { x: number; y: number; r: number }[] }
interface Timber { w: number; h: number; rows: number; colors: string[]; seed: number; /** How strongly the grain shows. */ grain: number; /** Differences between boards. */ patch: number; joints: number; gap: number; wear: number; light?: (x: number, y: number) => number }

function boards(t: Timber): Plank[] {
  const rng = new Rng(t.seed);
  const cuts = Array.from({ length: t.rows }, (_, i) => (i ? (i / t.rows) * t.h + rng.range(-0.08, 0.08) * (t.h / t.rows) : 0));
  const out: Plank[] = [];
  cuts.forEach((top, i) => {
    const h = (cuts[i + 1] ?? t.h) - top;
    const n = rng.int(1, t.joints);
    const from = rng.range(0, t.w);
    let at = 0;
    for (let k = 0; k < n; k++) {
      const w = k === n - 1 ? t.w - at : t.w / n * rng.range(0.75, 1.2);
      const knots = Array.from({ length: rng.chance(0.55) ? 1 : rng.chance(0.3) ? 2 : 0 }, () => ({ x: rng.range(0.15, 0.85) * w, y: rng.range(0.25, 0.75) * h, r: rng.range(0.1, 0.2) * h }));
      out.push({ x: (from + at) % t.w, w, top, h, tone: rng.normal(0, 1), seed: rng.int(1, 90), knots });
      at += w;
    }
  });
  return out;
}

/** Horizontal planks, seamless both ways. */
function wood(t: Timber): HTMLCanvasElement {
  const W = t.w * SS;
  const H = t.h * SS;
  const planks = boards(t);
  const noise = new Noise(t.seed + 1);
  const colors = ramp(t.colors);
  const page = pixels(W, H, (px, py, out) => {
    const x = px / SS;
    const y = py / SS;
    let p = planks[0];
    let u = 0;
    for (const q of planks) {
      if (y < q.top || y >= q.top + q.h) continue;
      const dx = (x - q.x + t.w) % t.w;
      if (dx < q.w) { p = q; u = dx; break; }
    }
    const v = y - p.top;
    // The grain is a set of level lines: they run along the board and bend around knots.
    let push = 0;
    let ring = 9;
    for (const k of p.knots) {
      const dx = (u - k.x) / 2.4;
      const dy = v - k.y;
      const d = Math.hypot(dx, dy) / k.r;
      push += Math.sign(dy) * k.r * 0.9 * Math.exp(-d * d * 0.42) * Math.min(1, d);
      ring = Math.min(ring, d);
    }
    const wx = (x / t.w) * 4;
    const flow = noise.fbm(wx + p.seed, (v / t.h) * 9 + p.seed, 3) * 13 + noise.at((x / t.w) * 16 + p.seed * 3, v * 0.09) * 1.6;
    const phase = ring < 0.8 ? ring * 3.6 : (v + push * 1.0 + flow) * 0.2;
    const f = Math.abs(phase - Math.floor(phase) - 0.5) * 2;
    const loud = noise.fbm((x / t.w) * 9 + 5, phase * 0.7 + p.seed, 2);
    const ink = 1 - smooth(0.12 + loud * 0.22, 0.4 + loud * 0.22, f);
    const fine = noise.at((x / t.w) * 14 + p.seed, v * 0.85) * 0.5 + noise.at((x / t.w) * 30, v * 1.9) * 0.5;
    const broad = noise.fbm((x / t.w) * 5 + p.seed, v * 0.035 + p.seed, 3);
    let value = 0.56 + p.tone * 0.05 * t.patch + Math.round(broad * 4) * 0.045 + broad * 0.05;
    value -= ink * 0.24 * t.grain;
    value += (fine > 0.2 ? 0.055 : 0) * t.grain - (fine < -0.34 ? 0.05 : 0) * t.grain;
    if (ring < 0.8) value -= 0.13 * (0.8 - ring) + 0.05;
    // Worn pale where hands and weather have been.
    const worn = noise.fbm((x / t.w) * 3 + 40, (y / t.h) * 3, 4, 3, 3);
    value += smooth(0.12, 0.42, worn) * t.wear * (0.6 + fine * 0.8);
    // One hard shadow under the upper board, one lit edge.
    const lip = 3.2 + noise.at((x / t.w) * 20, p.seed) * 1.6;
    if (v < lip) value -= 0.2; else if (v > p.h - 3.4 - noise.at((x / t.w) * 26, p.seed + 9)) value += 0.07;
    if (u < 2.6 && p.w < t.w - 1) value -= 0.16;
    if (t.light) value *= t.light(x, y);
    pick(colors, value, out);
  });
  const { ctx } = page;
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  const dark = mix(t.colors[0], INK, 0.6);
  around(ctx, t.w, t.h, t.seed + 2, (pen, rng) => {
    const rows = [...new Set(planks.map((p) => p.top))];
    for (const y of rows) {
      const pts: P[] = [];
      for (let x = 0; x <= t.w; x += 24) pts.push([x, y + noise.at((x / t.w) * 32, y, 32) * 1.1]);
      pen.line(curve(pts, false), t.gap, { color: dark, taper: [1, 1], wobble: 0.5 });
      for (let i = 0; i < t.w / 90; i++) { const x = rng.range(0, t.w); const l = rng.range(14, 60); pen.line([[x, y + 0.6], [x + l / 2, y + rng.range(0.4, 2)], [x + l, y + 0.4]], t.gap * rng.range(0.8, 1.7), { color: dark, taper: [0.1, 0.1] }); }
    }
    for (const p of planks) {
      if (p.w < t.w - 1) {
        pen.line([[p.x, p.top], [p.x + rng.range(-1, 1), p.top + p.h * 0.5], [p.x, p.top + p.h]], t.gap * 0.9, { color: dark, taper: [0.8, 0.8] });
        for (const side of [-1, 1]) for (const f of [0.24, 0.76]) nailHead(pen, p.x + side * rng.range(9, 12), p.top + p.h * f + rng.range(-2, 2), rng.range(2, 2.7), t.colors);
      }
      // Splits run in from the ends.
      const n = p.w < t.w - 1 ? rng.int(0, 2) : 0;
      for (let i = 0; i < n; i++) {
        const y = p.top + p.h * rng.range(0.2, 0.8);
        const l = rng.range(30, 120);
        const x = p.x + (rng.chance(0.5) ? 0 : p.w - l);
        const left = x === p.x;
        pen.line([[left ? x : x + l, y], [x + l * 0.5, y + rng.range(-3, 3)], [left ? x + l : x, y + rng.range(-4, 4)]], t.gap * 0.8, { color: dark, taper: [1, 0.02], alpha: 0.85 });
      }
      for (const k of p.knots) {
        const x = p.x + k.x;
        const y = p.top + k.y;
        pen.fill(ellipse(x, y, k.r * 0.62, k.r * 0.36), dark, 0.8);
        pen.line([[x - k.r * 1.1, y + k.r * 0.2], [x, y + k.r * 0.62], [x + k.r * 1.2, y + k.r * 0.1]], 1, { color: dark, alpha: 0.6 });
        pen.line([[x - k.r * 1.0, y - k.r * 0.2], [x, y - k.r * 0.6], [x + k.r * 1.1, y - k.r * 0.05]], 0.8, { color: dark, alpha: 0.5 });
      }
    }
  });
  return half(page.canvas);
}
function nailHead(pen: Pen, x: number, y: number, r: number, colors: string[]): void {
  pen.dry([[x - 0.5, y + r], [x - 1, y + r * 4], [x - 1.4, y + r * 8]], r * 1.7, '#3a1c12', 0.4, 4);
  pen.fill(ellipse(x - r * 0.35, y + r * 0.45, r * 1.25, r * 1.2), mix(colors[0], INK, 0.7), 0.75);
  pen.fill(ellipse(x, y, r, r), '#4a4340');
  pen.fill(ellipse(x + r * 0.28, y - r * 0.32, r * 0.42, r * 0.34), '#a9998a');
}

/* ----------------------------------------------------------------------------------------------- paper */

interface Sheet { w: number; h: number; colors: string[]; seed: number; /** How badly the edges have suffered, in units. */ torn: number; age: number; folds: boolean; holes: [number, number][] }

/** A loose sheet on transparent ground: torn edge, folds, stains. */
function paper(s: Sheet): HTMLCanvasElement {
  const noise = new Noise(s.seed);
  const rng = new Rng(s.seed);
  const colors = ramp(s.colors);
  const pad = 9;
  // Bites taken out of the edge: where along it, how wide, how deep.
  const bites = Array.from({ length: Math.round(5 + s.torn * 0.9) }, () => ({ side: rng.int(0, 3), at: rng.next(), w: rng.range(9, 40), d: rng.range(0.4, 1) * s.torn }));
  const corners = [0, 1, 2, 3].map(() => rng.range(0.4, 1.5) * s.torn);
  const inside = (x: number, y: number): number => {
    const rough = (k: number, a: number) => (noise.fbm(a * 0.012, k * 7.3, 4) + 0.5) * s.torn * 0.55 + noise.at(a * 0.22, k * 3.1) * 0.9;
    let d = Math.min(x - pad - rough(1, y), s.w - pad - x - rough(2, y), y - pad - rough(3, x), s.h - pad - y - rough(4, x));
    for (const b of bites) {
      const along = b.side < 2 ? y : x;
      const from = [x, s.w - x, y, s.h - y][b.side] - pad;
      const mid = b.at * (b.side < 2 ? s.h : s.w);
      const t = Math.abs(along - mid + noise.at(from * 0.15, b.at * 90) * 5) / b.w;
      if (t < 1) d = Math.min(d, from - b.d * (1 - t) - noise.at(along * 0.25, b.at * 50) * 1.2);
    }
    const c = [Math.hypot(x, y), Math.hypot(s.w - x, y), Math.hypot(s.w - x, s.h - y), Math.hypot(x, s.h - y)];
    const e = [x + y, s.w - x + y, s.w - x + s.h - y, x + s.h - y];
    for (let i = 0; i < 4; i++) if (c[i] < 90) d = Math.min(d, (e[i] - corners[i] * 1.5 - pad * 2 - noise.at(x * 0.1, y * 0.1) * 3) * 0.7);
    return d;
  };
  const stains = Array.from({ length: Math.round(3 + s.age * 5) }, () => ({ x: rng.range(0, s.w), y: rng.range(0, s.h), r: rng.range(40, 150), k: rng.range(0.3, 1) }));
  const page = pixels(s.w * SS, s.h * SS, (px, py, out) => {
    const x = px / SS;
    const y = py / SS;
    const d = inside(x, y);
    if (d <= 0) { out[3] = 0; return; }
    const blotch = noise.fbm(x * 0.006, y * 0.006, 5);
    let value = 0.8 + blotch * 0.12 + Math.round(noise.fbm(x * 0.012 + 9, y * 0.012, 3) * 3) * 0.018;
    // Fibres.
    const fibre = noise.at(x * 0.5 + noise.at(x * 0.03, y * 0.03) * 8, y * 0.07);
    value += fibre * 0.018 + noise.at(x * 1.1, y * 1.1) * 0.016;
    value -= smooth(90, 0, d + blotch * 40) * (0.12 + s.age * 0.2);
    value -= smooth(16, 0, d + blotch * 9) * (0.1 + s.age * 0.16);
    for (const q of stains) {
      const r = Math.hypot(x - q.x, y - q.y) / (q.r * (1 + noise.fbm(x * 0.013 + q.x, y * 0.013, 3) * 0.5));
      if (r < 1) value -= (0.035 + smooth(0.86, 1, r) * 0.075) * q.k * (0.5 + s.age);
    }
    if (s.folds) {
      const fold = (a: number, b: number, k: number): void => { const o = a - k - noise.at(b * 0.01, k) * 2.2; if (o > -26 && o < 0) value -= (1 + o / 26) * 0.045; if (Math.abs(o) < 1.1) value += noise.at(b * 0.09, k) > -0.1 ? 0.12 : -0.14; if (o > 0 && o < 7) value += (1 - o / 7) * 0.035; };
      fold(x, y, s.w * 0.5);
      fold(y, x, s.h * 0.34);
      fold(y, x, s.h * 0.67);
    }
    pick(colors, value, out);
    // The torn edge shows the pale inside of the sheet.
    const core = 1.4 + noise.at(x * 0.12, y * 0.12) * 2.2;
    if (d < core) over(out, [248, 236, 208], 0.75);
    out[3] = Math.min(255, d * 400);
  });
  const { ctx } = page;
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  const pen = new Pen(ctx, s.seed + 5);
  pen.grain({ x: 0, y: 0, w: s.w, h: s.h }, 1300 + s.age * 2600, '#5a3a22', 0.4, 0.9);
  for (let i = 0; i < 26 + s.age * 40; i++) { const x = rng.range(0, s.w); const y = rng.range(0, s.h); pen.line([[x, y], [x + rng.range(-7, 7), y + rng.range(-5, 5)], [x + rng.range(-12, 12), y + rng.range(-9, 9)]], 0.5, { color: '#7a5a38', alpha: 0.45 }); }
  for (let i = 0; i < 6 + s.torn * 0.6; i++) {
    // Little tears running in from the edge.
    const side = rng.int(0, 3);
    const a = rng.range(0.08, 0.92);
    const l = rng.range(8, 14 + s.torn * 1.6);
    const [x, y] = [[pad, a * s.h], [s.w - pad, a * s.h], [a * s.w, pad], [a * s.w, s.h - pad]][side];
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][side];
    const mid: P = [x + dx * l * 0.5 + dy * rng.range(-3, 3), y + dy * l * 0.5 + dx * rng.range(-3, 3)];
    const end: P = [x + dx * l + dy * rng.range(-7, 7), y + dy * l + dx * rng.range(-7, 7)];
    pen.line([[x + 1, y + 1], [mid[0] + 1, mid[1] + 1], end], 1.6, { color: '#fff3d4', alpha: 0.7, taper: [1, 0] });
    pen.line([[x, y], mid, end], 1.2, { color: '#4a2f1c', alpha: 0.8, taper: [1, 0] });
  }
  for (const [hx, hy] of s.holes) {
    pen.dry([[hx, hy + 2], [hx - 1, hy + 24]], 5, '#7a3b1c', 0.35, 5);
    ctx.globalCompositeOperation = 'source-atop';
    pen.fill(ellipse(hx, hy, 5.4, 5), '#6b4426', 0.5);
    ctx.globalCompositeOperation = 'destination-out';
    pen.fill(curve([[hx - 2.6, hy], [hx, hy - 2.4], [hx + 2.8, hy + 0.4], [hx + 0.6, hy + 3.2]]), '#000');
  }
  ctx.globalCompositeOperation = 'source-over';
  return half(page.canvas);
}

const PAPER = ['#6d4526', '#a87c47', '#cfa76c', '#e4c894', '#efdcb2', '#f6ead0'];
const PAPER_OLD = ['#4a2c18', '#8a5f33', '#b98d54', '#d4b07a', '#e2c796', '#ecdab2'];

function parchment(): HTMLCanvasElement {
  const n = 512;
  const noise = new Noise(31);
  const colors = ramp(PAPER);
  const page = pixels(n * SS, n * SS, (px, py, out) => {
    const u = px / SS / n;
    const v = py / SS / n;
    const blotch = noise.fbm(u * 3, v * 3, 5, 3, 3);
    const pool = noise.fbm(u * 2, v * 2, 4, 2, 2);
    const edge = Math.abs(pool - 0.16);
    let value = 0.8 + blotch * 0.09 + Math.round(noise.fbm(u * 6, v * 6, 3, 6, 6) * 3) * 0.016;
    value -= pool > 0.16 ? 0.025 : 0;
    value -= smooth(0.03, 0, edge) * 0.05;
    value += noise.at(u * 180 + noise.at(u * 12, v * 12, 12, 12) * 2, v * 32, 180, 32) * 0.02 + noise.at(u * 400, v * 400, 400, 400) * 0.014;
    pick(colors, value, out);
  });
  page.ctx.setTransform(SS, 0, 0, SS, 0, 0);
  around(page.ctx, n, n, 8, (pen, rng) => {
    for (let i = 0; i < 520; i++) { const x = rng.range(0, n); const y = rng.range(0, n); pen.fill(ellipse(x, y, rng.range(0.3, 0.9), rng.range(0.3, 0.8), 0, 6), '#6b4426', rng.range(0.12, 0.4)); }
    for (let i = 0; i < 60; i++) { const x = rng.range(0, n); const y = rng.range(0, n); pen.line([[x, y], [x + rng.range(-8, 8), y + rng.range(-6, 6)], [x + rng.range(-14, 14), y + rng.range(-9, 9)]], 0.5, { color: '#7a5a38', alpha: 0.35 }); }
  });
  return half(page.canvas);
}

/* --------------------------------------------------------------------------- leather, brass and table cloth */

function leather(): HTMLCanvasElement {
  const n = 512;
  const noise = new Noise(12);
  const colors = ramp(['#1d100d', '#35201a', '#4f3022', '#6b432c', '#8a5c3b', '#a87950']);
  const page = pixels(n * SS, n * SS, (px, py, out) => {
    const u = px / SS / n;
    const v = py / SS / n;
    const wu = u + noise.fbm(u * 5, v * 5, 3, 5, 5) * 0.03;
    const wv = v + noise.fbm(u * 5 + 5, v * 5, 3, 5, 5) * 0.03;
    const [a, b, id] = noise.cells(wu * 46, wv * 46, 46, 46);
    const [c, d] = noise.cells(wu * 17, wv * 17, 17, 17);
    const crease = smooth(0.16, 0.02, b - a) * 0.6 + smooth(0.07, 0.0, d - c) * 0.8;
    const broad = noise.fbm(u * 3, v * 3, 4, 3, 3);
    let value = 0.42 + broad * 0.12 + Math.round(broad * 5) * 0.02 + ((id % 7) / 7 - 0.5) * 0.045;
    // Every grain is a small cushion lit from the upper right.
    value += smooth(0.5, 0.1, a) * 0.05;
    value -= crease * 0.17;
    const rub = noise.fbm(u * 4 + 1, v * 4, 4, 4, 4);
    value += smooth(0.16, 0.5, rub) * (0.13 - crease * 0.05);
    pick(colors, value, out);
  });
  page.ctx.setTransform(SS, 0, 0, SS, 0, 0);
  around(page.ctx, n, n, 4, (pen, rng) => {
    for (let i = 0; i < 26; i++) { const x = rng.range(0, n); const y = rng.range(0, n); const a = rng.range(-0.6, 0.6); const l = rng.range(14, 60); pen.line([[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + rng.range(-2, 2)], [x + Math.cos(a) * l, y + Math.sin(a) * l]], rng.range(0.4, 0.9), { color: rng.chance(0.6) ? '#c79a6a' : '#1d100d', alpha: rng.range(0.15, 0.4) }); }
  });
  return half(page.canvas);
}

function brass(): HTMLCanvasElement {
  const n = 512;
  const noise = new Noise(21);
  const colors = ramp(['#2c1b10', '#5c3b1a', '#8e6428', '#b98a3c', '#d9b25c', '#f3dc95', '#fff4cf']);
  const page = pixels(n * SS, n * SS, (px, py, out) => {
    const u = px / SS / n;
    const v = py / SS / n;
    const hair = noise.at(u * 5, v * 190, 5, 190) * 0.55 + noise.at(u * 11, v * 380, 11, 380) * 0.45;
    const broad = noise.fbm(u * 2, v * 3, 4, 2, 3);
    let value = 0.56 + broad * 0.12 + Math.round(broad * 4) * 0.025 + hair * 0.075;
    // Tarnish gathers where nobody polishes.
    const dirt = noise.fbm(u * 5 + 3, v * 5, 5, 5, 5);
    const spot = smooth(0.02, 0.62, dirt + hair * 0.06);
    value -= spot * 0.13;
    const pit = noise.at(u * 70, v * 70, 70, 70) + dirt * 0.4;
    if (pit > 0.74) value -= 0.16;
    pick(colors, value, out);
    if (spot > 0) over(out, [96, 84, 52], spot * 0.22);
  });
  page.ctx.setTransform(SS, 0, 0, SS, 0, 0);
  around(page.ctx, n, n, 9, (pen, rng) => {
    for (let i = 0; i < 70; i++) {
      const x = rng.range(0, n); const y = rng.range(0, n); const a = rng.normal(0, 0.5); const l = rng.range(10, 70);
      const end: P = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      pen.line([[x, y], end], 0.7, { color: '#fff4cf', alpha: rng.range(0.15, 0.5) });
      pen.line([[x, y + 0.8], [end[0], end[1] + 0.8]], 0.6, { color: '#4a2f14', alpha: rng.range(0.15, 0.45) });
    }
  });
  return half(page.canvas);
}

function felt(): HTMLCanvasElement {
  const n = 512;
  const noise = new Noise(41);
  const colors = ramp(['#0a1a15', '#10271f', '#18382b', '#224a38', '#2f5d46']);
  const page = pixels(n * SS, n * SS, (px, py, out) => {
    const u = px / SS / n;
    const v = py / SS / n;
    const broad = noise.fbm(u * 3, v * 3, 4, 3, 3);
    const nap = noise.at(u * 120, v * 90, 120, 90) * 0.5 + noise.at(u * 260, v * 260, 260, 260) * 0.5;
    pick(colors, 0.48 + broad * 0.13 + Math.round(broad * 4) * 0.025 + nap * 0.2, out);
  });
  page.ctx.setTransform(SS, 0, 0, SS, 0, 0);
  around(page.ctx, n, n, 6, (pen, rng) => {
    for (let i = 0; i < 1500; i++) { const x = rng.range(0, n); const y = rng.range(0, n); const a = rng.normal(0.5, 0.8); const l = rng.range(3, 10); pen.line([[x, y], [x + Math.cos(a) * l * 0.5 + rng.range(-1.5, 1.5), y + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 0.7, { color: rng.chance(0.5) ? '#5b9274' : '#06110c', alpha: rng.range(0.2, 0.6) }); }
  });
  return half(page.canvas);
}

/* -------------------------------------------------------------------------------------------- small things */

function small(n: number, seed: number, fn: (pen: Pen, ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const { canvas, ctx } = blank(n * SS, n * SS);
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  fn(new Pen(ctx, seed), ctx);
  return half(canvas);
}
/** A square-cut nail, hammered in crooked. */
const nail = (): HTMLCanvasElement => small(72, 3, (pen) => {
  const iron = tone('#6a5f5a', 0.3);
  const head: P[] = [[21, 24, 1], [44, 19, 1], [51, 41, 1], [28, 48, 1]];
  pen.fill([[16, 30], [40, 26], [46, 48], [22, 57]], INK, 0.42);
  pen.form(head, iron, { depth: 5, core: 2.4, rim: 1.4, outline: 2.4 });
  pen.form([[28, 28, 1], [42, 25, 1], [45, 37, 1], [32, 41, 1]], tone('#83766c', 0.4), { depth: 2.6, core: 0, rim: 0.8, outline: 0.9 });
  pen.fill([[36, 27, 1], [42, 26, 1], [43, 31, 1]], '#f3e3c6', 0.9);
  pen.inside(curve(head), () => { pen.grain({ x: 18, y: 18, w: 36, h: 32 }, 60, '#7a3b1c', 0.55, 1.6); pen.hatch({ x: 18, y: 30, w: 20, h: 20 }, { alpha: 0.4, gap: 2.4 }); });
});
/** A brass tack. */
const pin = (): HTMLCanvasElement => small(72, 5, (pen) => {
  const metal = tone('#b98a3c', 0.6);
  pen.fill(ellipse(31, 43, 17, 14), INK, 0.4);
  pen.form(ellipse(36, 35, 17, 16.5), metal, { depth: 7, core: 3.2, rim: 1.4, outline: 2.2 });
  pen.fill(ellipse(38.5, 32, 10.5, 10), mix('#b98a3c', '#ffe9ad', 0.35), 0.9);
  pen.fill([[39, 25], [46, 27], [47.5, 32], [43, 29]], '#fff6da');
  pen.line([[25, 42], [31, 48], [40, 49]], 1.1, { color: '#ffe0a3', alpha: 0.55 });
});
/** Sealing wax with the ace of spades pressed into it. */
const wax = (): HTMLCanvasElement => small(200, 7, (pen) => {
  const rng = new Rng(14);
  const red = tone(BLOOD, 0.25);
  const blob: P[] = Array.from({ length: 17 }, (_, i): P => { const a = (i / 17) * Math.PI * 2; const r = 80 + rng.range(-6, 9); return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r * 0.97]; });
  const body = curve(blob);
  pen.fill({ closed: true, pts: body.pts.map((p) => ({ x: p.x - 4, y: p.y + 7 })) }, INK, 0.38);
  pen.form(body, red, { depth: 15, core: 7, rim: 3, outline: 3 });
  pen.fill([[128, 34], [158, 56], [170, 86], [163, 84], [150, 60]], '#f0806a', 0.75);
  const ring = ellipse(100, 100, 57, 56);
  // Pressed in: the shadow lies on the side towards the light.
  pen.form(ring, tone(mix(BLOOD, INK, 0.12)), { depth: 6, core: 2.6, rim: 2.2, outline: 1.8, light: { x: -0.6, y: 0.8 } });
  const spade: P[] = [[100, 60, 1], [112, 78], [130, 94], [128, 112], [114, 116], [104, 108, 1], [106, 122], [114, 134, 1], [86, 134, 1], [94, 122], [96, 108, 1], [86, 116], [72, 112], [70, 94], [88, 78]];
  pen.form(spade, tone(mix(BLOOD, '#f0806a', 0.3), 0.2), { depth: 5, core: 2, rim: 2, outline: 1.8 });
  pen.fill(ellipse(100, 95, 5, 5), INK, 0.85);
  pen.line([[96, 91], [91, 82], [92, 76]], 1.2, { taper: [1, 0] }); pen.line([[105, 98], [113, 97], [119, 103]], 1.1, { taper: [1, 0] }); pen.line([[97, 100], [89, 105]], 1, { taper: [1, 0] });
  pen.inside(body, () => pen.grain({ x: 18, y: 18, w: 164, h: 164 }, 170, '#5a0a0a', 0.35, 1.8));
});

/* ---------------------------------------------------------------------------------------- the bounty wall */

function board(): HTMLCanvasElement {
  const W = 2400;
  const H = 800;
  const noise = new Noise(61);
  // One lantern hangs over the middle of every stretch of wall; between two of them it gets dark.
  const lamp = (x: number, y: number): number => {
    const d = Math.hypot((x - W / 2) * 0.62, (y - 150) * 1.05) / 760;
    const ring = Math.max(0, 1 - d);
    return 0.42 + 0.86 * ring ** 1.15 + noise.fbm((x / W) * 6, (y / H) * 2, 3, 6, 2) * 0.05;
  };
  const canvas = wood({ w: W, h: H, rows: 7, colors: ['#120c10', '#2a1c1a', '#4a3429', '#6d5140', '#957457', '#bf9b72', '#e0c193'], seed: 5, grain: 1.05, patch: 1.3, joints: 3, gap: 3.4, wear: 0.13, light: lamp });
  const page = blank(W * SS, H * SS);
  const { ctx } = page;
  ctx.setTransform(SS, 0, 0, SS, 0, 0);
  ctx.drawImage(canvas, 0, 0, W, H);
  for (const [r, a] of [[980, 0.5], [420, 0.4]]) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.translate(W / 2, 150);
    ctx.scale(1.25, 0.8);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, `rgba(255,158,52,${a})`);
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-W, -H * 2, W * 2, H * 4);
    ctx.restore();
  }
  around(ctx, W, H, 19, (pen, rng) => {
    for (let i = 0; i < 210; i++) {
      const x = rng.range(0, W); const y = rng.range(10, H - 10); const r = rng.range(1.2, 2.6);
      pen.fill(ellipse(x, y, r, r * rng.range(0.8, 1.1), 0, 9), '#120a0c', 0.85);
      pen.line([[x - r * 1.4, y + r * 1.3], [x, y + r * 1.9], [x + r * 1.5, y + r]], 0.8, { color: '#c39c6d', alpha: 0.35 });
      if (rng.chance(0.3)) pen.dry([[x, y + r], [x - 1, y + rng.range(10, 34)]], r * 1.8, '#2c140c', 0.4, 4);
    }
    // What is left of older posters: corners under their nails.
    for (let i = 0; i < 30; i++) {
      const x = rng.range(0, W); const y = rng.range(40, H - 60); const s = rng.range(16, 46); const a = rng.range(-0.35, 0.35);
      const shade = Math.min(1, lamp(((x % W) + W) % W, y));
      const color = mix('#2a1c18', rng.pick(['#c9a56c', '#d9bd8b', '#b38f5a']), Math.min(1, 0.3 + shade * 0.62));
      // A corner of the sheet stays straight; the rest tore wherever it liked.
      const left = rng.range(0.25, 0.6) * s; const right = rng.range(0.25, 0.8) * s; const deep = rng.range(0.12, 0.5) * s;
      const tear = Array.from({ length: 9 }, (_, k): P => { const t = k / 8; return [right - (left + right) * t + rng.range(-0.05, 0.05) * s, deep * Math.sin(Math.PI * Math.min(1, t * rng.range(0.7, 1.1) + 0.12)) * rng.range(0.45, 1.2) - s * 0.06, 1]; });
      const pts: P[] = [[-left, -s * 0.3, 1], [right * 0.98, -s * 0.33, 1], ...tear];
      const turn = pts.map(([px, py, c]): P => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a), c]);
      pen.fill(turn.map(([px, py, c]): P => [px - 2.4, py + 3.6, c]), '#0e080a', 0.5);
      pen.form(turn, tone(color), { depth: 2, core: 0, rim: 0.7, outline: 1 });
      if (s > 28) pen.line([[x - left * 0.7, y - s * 0.1], [x + right * 0.6, y - s * 0.12]], 1.6, { color: '#3a241a', alpha: 0.5, taper: [1, 0.7] });
      pen.fill(ellipse(x, y - s * 0.2, 2.6, 2.5, 0, 12), '#211618');
      pen.fill(ellipse(x + 0.7, y - s * 0.2 - 0.8, 0.9, 0.8, 0, 8), '#c9b59a', shade);
    }
    for (let i = 0; i < 8; i++) {
      // Knife work and a bullet hole or two.
      const x = rng.range(0, W); const y = rng.range(80, H - 80);
      pen.fill(ellipse(x, y, 4.6, 4.2), '#0c0709');
      pen.line([[x - 6, y + 4], [x, y + 7], [x + 7, y + 3]], 1.6, { color: '#d8b483', alpha: 0.5 });
      for (let k = 0; k < 5; k++) { const a = rng.range(0, 6.28); const l = rng.range(8, 20); pen.line([[x + Math.cos(a) * 4, y + Math.sin(a) * 3], [x + Math.cos(a) * l * 1.4, y + Math.sin(a) * l * 0.5]], 1.2, { color: '#140c0e', taper: [1, 0] }); }
    }
  }, false);
  return half(page.canvas);
}

/* ------------------------------------------------------------------------------------------------- the list */

const WOOD: Omit<Timber, 'colors'> = { w: 768, h: 768, rows: 6, seed: 3, grain: 1, patch: 1, joints: 2, gap: 2.6, wear: 0.1 };
const LIST: Record<string, () => Omit<Picture, 'path'>> = {
  wood: () => ({ canvas: wood({ ...WOOD, colors: ['#2a1814', '#4c2f20', '#75492c', '#98663d', '#b98654', '#d8ad78'] }), quality: 0.84 }),
  'wood-dark': () => ({ canvas: wood({ ...WOOD, seed: 11, grain: 0.85, patch: 0.7, wear: 0.05, colors: ['#0f0a0c', '#1c1314', '#2b1d1a', '#3a2820', '#4b3428', '#634736'] }), quality: 0.84 }),
  paper: () => ({ canvas: paper({ w: 640, h: 860, colors: PAPER, seed: 17, torn: 9, age: 0.25, folds: true, holes: [[318, 30]] }), quality: 0.85 }),
  'paper-old': () => ({ canvas: paper({ w: 640, h: 860, colors: PAPER_OLD, seed: 23, torn: 24, age: 1, folds: true, holes: [[60, 44], [578, 52], [322, 34]] }), quality: 0.85 }),
  parchment: () => ({ canvas: parchment(), quality: 0.85 }),
  leather: () => ({ canvas: leather(), quality: 0.84 }),
  brass: () => ({ canvas: brass(), quality: 0.86 }),
  felt: () => ({ canvas: felt(), quality: 0.84 }),
  nail: () => ({ canvas: nail(), quality: 0.92 }),
  pin: () => ({ canvas: pin(), quality: 0.92 }),
  wax: () => ({ canvas: wax(), quality: 0.92 }),
  board: () => ({ canvas: board(), quality: 0.8 }),
};
export function surfaces(names: string[]): Output[] {
  return (names.length ? names : Object.keys(LIST)).map((n) => {
    const make = LIST[n];
    if (!make) throw new Error(`no surface called ${n}; there is ${Object.keys(LIST).join(', ')}`);
    return { path: `art/ui/${n}.webp`, ...make() };
  });
}
export type { Paint };
