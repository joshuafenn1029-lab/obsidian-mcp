/** What nobody built: hills, stones, grass, and how sprites are made to belong to the air they hang in. */
import { INK, mix, tone } from '../../src/art/color';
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
  pen.inside(shape, () => {
    // Faces that look towards the light.
    for (let x = from; x < to; x += 7) {
      const slope = top(x + 7) - top(x);
      const towards = x < sunX ? slope > 0.4 : slope < -0.4;
      const h = r.base - top(x);
      if ((r.kind === 'peak' ? Math.abs(slope) > 0.4 && slope > 0 === (Math.floor(x / 90) % 5 !== 0) : towards) && h > r.tall * 0.12) pen.line([[x, top(x) + 0.5], [x + (x < sunX ? 4 : -4), top(x) + h * pen.rng.range(0.3, r.kind === 'peak' ? 0.62 : 0.85)]], pen.rng.range(5, 10), { color: r.lit, alpha: r.kind === 'peak' ? 0.85 : 0.55, taper: [1, 0.1] });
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
