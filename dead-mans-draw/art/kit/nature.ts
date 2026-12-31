/** What nobody built: hills, stones, grass, and how sprites are made to belong to the air they hang in. */
import { INK, mix, rgba, tone } from '../../src/art/color';
import { curve, Pen, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { Noise, smooth } from './noise';
import { blank } from './pixels';
import type { SliceTools } from './render';
import type { V3 } from './solid';

const noise = new Noise(808);
export interface Range { base: number; tall: number; color: string; lit: string; kind: 'mesa' | 'hill' | 'peak'; seed: number; size?: number; from?: number; to?: number; hatch?: number; /** Lower in the middle, so that the light has room. */ gap?: number }
/** A line of hills along the horizon, in flat paint with one lit side. Draw the far ones first. */
export function range(pen: Pen, r: Range, sunX = 0): void {
  const { from = -1100, to = 1100, size = 260 } = r;
  const top = (x: number): number => {
    const u = x / size + r.seed * 11.3;
    let v = 0;
    if (r.kind === 'hill') v = 0.5 + noise.fbm(u, r.seed, 4) * 0.8;
    if (r.kind === 'peak') { v = 1 - Math.abs(noise.at(u, r.seed)) * 1.5; v = v * 0.75 + (1 - Math.abs(noise.at(u * 2.7, r.seed + 5))) * 0.3 + noise.at(u * 9, 3) * 0.07; }
    if (r.kind === 'mesa') { const m = noise.fbm(u, r.seed, 2) + 0.18; v = smooth(0.0, 0.09, m) * 0.55 + smooth(0.24, 0.3, m) * 0.4 + 0.06 + noise.at(u * 7, 1) * 0.025; }
    const g = r.gap ? 1 - r.gap * Math.exp(-(((x - sunX) / 190) ** 2)) : 1;
    return r.base - Math.max(0.02, v) * r.tall * g;
  };
  const pts: P[] = [[from, r.base + 3, 1]];
  for (let x = from; x <= to; x += 5) pts.push([x, top(x), 1]);
  pts.push([to, r.base + 3, 1]);
  const shape = { closed: true, pts: pts.map(([x, y]) => ({ x, y })) };
  pen.fill(shape, r.color);
  const fade = (color: string, y0: number, y1: number, strong: number): CanvasGradient => { const g = pen.ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, rgba(color, strong)); g.addColorStop(0.55, rgba(color, strong * 0.7)); g.addColorStop(1, rgba(color, 0)); return g; };
  if (r.kind === 'peak') pen.inside(shape, () => {
    // Every summit has a lit face towards the sun that sinks into the mist, and ribs of rock on its other side.
    const step = 5;
    for (let x = from + step; x < to - step; x += step) {
      if (!(top(x) < top(x - step) && top(x) <= top(x + step))) continue;
      const side = x < sunX ? 1 : -1;
      const h = r.base - top(x);
      if (h < r.tall * 0.2) continue;
      let far = x;
      while (Math.abs(far - x) < size && top(far + side * step) >= top(far) - 0.8) far += side * step;
      const reach = Math.abs(far - x);
      if (reach < 14) continue;
      const face: P[] = [];
      for (let q = x; side > 0 ? q <= far : q >= far; q += side * step) face.push([q, top(q) - 1, 1]);
      face.push([far, r.base, 1]);
      let out = x + side * reach * 0.34;
      const turn: P[] = [[out, r.base, 1]];
      for (let i = 9; i > 0; i--) { out = x + side * reach * (0.04 + 0.3 * (i / 10) ** 1.3 + (i % 2 ? -0.05 : 0.06) * (i / 10)) + pen.rng.range(-2, 2); turn.push([out, top(x) + (h * i) / 10 + pen.rng.range(-3, 3), 1]); }
      pen.fill([...face, ...turn], fade(r.lit, top(x), top(x) + h * 0.92, 0.95));
      for (let i = 0; i < 5; i++) { const t = pen.rng.range(0.25, 0.85); const q = x + side * reach * t; pen.line([[q, top(q) + 2], [q - side * reach * 0.1, top(q) + h * 0.16], [q - side * reach * 0.06, top(q) + h * 0.3]], 2.4, { color: r.color, alpha: 0.45, taper: [0.9, 0.05] }); }
      for (let i = 0; i < 9; i++) { const q = x - side * h * (0.04 + i * 0.075); const l = h * pen.rng.range(0.16, 0.4); pen.line([[q, top(q) + 2], [q - side * l * 0.12, top(q) + l * 0.5], [q - side * l * 0.3, top(q) + l]], 1.5, { color: mix(r.color, INK, 0.5), alpha: (r.hatch ?? 0.2) * 1.2, taper: [0.9, 0.05] }); }
      pen.fill([[x, top(x) - 1, 1], [x - side * h * 0.16, top(x - side * h * 0.16) - 1, 1], [x - side * h * 0.1, top(x) + h * 0.22, 1], [x - side * h * 0.06, top(x) + h * 0.15, 1], [x - side * h * 0.02, top(x) + h * 0.27, 1]], r.lit, 0.4);
    }
  }); else if (r.kind === 'hill') pen.inside(shape, () => {
    // Light lies along the slopes that face the sun.
    let run: P[] = [];
    const lay = (): void => { if (run.length > 4) { const n = run.length; pen.fill([...run, ...run.map(([x, y], i): P => [x, y + Math.sin((i / (n - 1)) * Math.PI) * Math.min(16, n * 0.7), 1]).reverse()], r.lit, 0.45); } run = []; };
    for (let x = from; x < to; x += 7) { const slope = top(x + 7) - top(x); if (x < sunX ? slope > 0.25 : slope < -0.25) run.push([x, top(x) - 1, 1]); else lay(); }
    lay();
  }); else pen.inside(shape, () => {
    // Faces that look towards the light.
    for (let x = from; x < to; x += 7) {
      const slope = top(x + 7) - top(x);
      const towards = x < sunX ? slope > 0.4 : slope < -0.4;
      const h = r.base - top(x);
      if (towards && h > r.tall * 0.12) pen.line([[x, top(x)], [x + (x < sunX ? 4 : -4), top(x) + h * pen.rng.range(0.35, 0.85)]], pen.rng.range(4, 9), { color: r.lit, alpha: 0.55, taper: [1, 0.1] });
      else if (r.hatch && h > r.tall * 0.25 && pen.rng.chance(0.55)) pen.line([[x, top(x) + pen.rng.range(1, 6)], [x + pen.rng.range(-3, 3), top(x) + h * pen.rng.range(0.25, 0.7)]], 0.9, { color: mix(r.color, INK, 0.5), alpha: r.hatch, taper: [0.8, 0.05] });
    }
    if (r.kind === 'mesa') for (const k of [0.3, 0.52, 0.72]) { const c: P[] = []; for (let x = from; x <= to; x += 26) c.push([x, r.base - r.tall * k + noise.at(x * 0.01, k * 9) * 5]); pen.line(c, 1.2, { color: mix(r.color, INK, 0.35), alpha: 0.28 }); }
  });
}

/** Scatters things over the floor from far to near. */
export function scatter(rng: Rng, n: number, area: { x: number; z0: number; z1: number }, fn: (p: V3, rng: Rng) => void): void {
  const spots = Array.from({ length: n }, (): V3 => [rng.range(-area.x, area.x), 0, area.z0 + (area.z1 - area.z0) * rng.next() ** 1.7]).sort((a, b) => b[2] - a[2]);
  for (const p of spots) fn(p, rng);
}
/** A pebble with the sun behind it: warm on top, its shadow towards us. */
export function pebble(pen: Pen, t: SliceTools, p: V3, r: number, color: string): void {
  const { x, y, k } = t.put(p);
  const s = r * k;
  if (s < 0.5) return;
  const c = tone(mix(color, t.hazeColor(x, y), t.haze(x, y, p[2])));
  const shape = curve([[x - s, y], [x - s * 0.72, y - s * 0.6], [x + s * 0.1, y - s * 0.82], [x + s * 0.8, y - s * 0.5], [x + s, y], [x + s * 0.3, y + s * 0.2], [x - s * 0.5, y + s * 0.2]]);
  pen.fill([[x - s * 1.02, y], [x + s * 1.02, y], [x + s * 0.9, y + s * 0.5], [x - s * 0.7, y + s * 0.62]], INK, 0.3);
  if (s < 1.6) { pen.fill(shape, c.shade); return; }
  pen.form(shape, c, { depth: s * 0.4, core: s * 0.15, rim: Math.min(1.1, s * 0.16), outline: Math.min(1.5, 0.4 + s * 0.09), light: { x: x > 0 ? -0.45 : 0.45, y: -0.9 } });
}

/** A small picture of its own, for things that move. `w` x `h` units at `res` pixels each. */
export function sprite(w: number, h: number, res: number, draw: (pen: Pen, ctx: CanvasRenderingContext2D) => void, air?: { filter?: string; haze?: string; amount?: number }): HTMLCanvasElement {
  const { canvas, ctx } = blank(Math.round(w * res), Math.round(h * res));
  ctx.setTransform(res, 0, 0, res, 0, 0);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(new Pen(ctx, 4), ctx);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (air?.filter) { ctx.save(); const keep = blank(canvas.width, canvas.height); keep.ctx.drawImage(canvas, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = air.filter; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(keep.canvas, 0, 0); ctx.restore(); }
  if (air?.haze) { ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = air.amount ?? 0.3; ctx.fillStyle = air.haze; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore(); }
  return canvas;
}
/** Out of focus and dark, for the edges of the screen. */
export function blurred(canvas: HTMLCanvasElement, r: number): HTMLCanvasElement {
  const page = blank(canvas.width, canvas.height);
  page.ctx.filter = `blur(${r}px)`;
  page.ctx.drawImage(canvas, 0, 0);
  return page.canvas;
}
