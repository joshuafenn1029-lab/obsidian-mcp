/** Skies: bands of gouache, a sun or a moon, and clouds that are lit from where it stands. */
import type { Vec } from '../../src/core/math';
import { Rng } from '../../src/core/rng';
import { Noise, smooth } from './noise';
import { over, pick, pixels, ramp, rgb } from './pixels';

export interface Cloud {
  /** Middle and half height of the band they float in. */
  y: number; tall: number;
  /** Size of a cloud: long and flat, or round. */
  sx: number; sy: number;
  /** 0-1, how much of the band they fill. */
  cover: number;
  dark: string; body: string; lit: string;
  alpha?: number; seed?: number; soft?: number;
  /** Lies in a ring of this radius around the sun or moon instead. */
  ring?: number;
}
export interface Sky {
  x0: number; y0: number; w: number; h: number; res: number;
  /** Colours from top to bottom at heights in game units. */
  bands: [y: number, color: string][];
  /** How strongly the brush shows in the bands. */
  brush?: number;
  light?: { at: Vec; r: number; color: string; glow: string; reach: number; strength?: number; moon?: boolean };
  clouds?: Cloud[];
  stars?: number;
  seed?: number;
}
export function sky(s: Sky): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const n = new Noise(s.seed ?? 3);
  const top = s.bands[0][0];
  const span = s.bands[s.bands.length - 1][0] - top;
  const colors = ramp(s.bands.map((b) => b[1]), s.bands.map((b) => (b[0] - top) / span));
  const light = s.light;
  const disc = light ? rgb(light.color) : [0, 0, 0];
  const glow = light ? rgb(light.glow) : [0, 0, 0];
  const clouds = (s.clouds ?? []).map((c, i) => ({ ...c, d: rgb(c.dark), b: rgb(c.body), l: rgb(c.lit), k: (c.seed ?? i + 1) * 19.3 }));
  const page = pixels(Math.round(s.w * s.res), Math.round(s.h * s.res), (px, py, out) => {
    const x = s.x0 + px / s.res;
    const y = s.y0 + py / s.res;
    const stroke = n.fbm(x * 0.0035, y * 0.014, 4) * 58 + n.at(x * 0.02, y * 0.09) * 13 + n.at(x * 0.05, y * 0.34) * 5;
    let t = (y + stroke * (s.brush ?? 1) - top) / span;
    const q = t * 22;
    t = t * 0.5 + ((Math.floor(q) + smooth(0.3, 0.7, q - Math.floor(q))) / 22) * 0.5;
    pick(colors, t, out);
    let sun = 0;
    if (light) {
      const d = Math.hypot(x - light.at.x, (y - light.at.y) * 1.05);
      const wob = n.at(x * 0.012, y * 0.012 + 7) * 0.09;
      sun = Math.max(0, 1 - d / (light.reach * (1 + wob)));
      const ring = sun * 9;
      const flat = (Math.floor(ring) + smooth(0.2, 0.8, ring - Math.floor(ring))) / 9;
      over(out, glow, Math.min(1, (sun * 0.4 + flat * 0.6) ** 1.7 * (light.strength ?? 1)));
      const e = d - light.r - n.at(x * 0.07, y * 0.07) * 0.9;
      if (e < 1) {
        const face = light.moon ? Math.max(0, n.fbm(x * 0.045 + 3, y * 0.045, 3) - 0.02) * 0.9 : 0;
        over(out, disc, Math.min(1, 1 - e) * (1 - face * 0.5));
      }
    }
    for (const c of clouds) {
      const v = c.ring && light ? (Math.hypot(x - light.at.x, (y - light.at.y) * 1.2) - c.ring) / c.tall : (y - c.y) / c.tall;
      if (v < -1.4 || v > 1.4) continue;
      // Tilted a little, or the noise shows its straight lines.
      const wx = (x + y * 0.6) / c.sx + n.at(x * 0.002 + c.k, y * 0.006) * 0.8;
      const wy = (y - x * 0.055 + n.fbm(x * 0.006 + c.k, y * 0.02, 3) * 16) / c.sy + c.k;
      const thick = (a: number, b: number): number => n.fbm(a, b, 5) + (c.cover - 0.5) * 1.1 - v * v * 0.55;
      const d = thick(wx, wy);
      const soft = c.soft ?? 0.05;
      const a = smooth(0, soft, d) * (c.alpha ?? 1);
      if (a <= 0) continue;
      // Which way the cloud gets thicker tells which side of it sees the light.
      const lx = light ? light.at.x - x : 0;
      const ly = light ? light.at.y - y : -1;
      const ll = Math.hypot(lx, ly) || 1;
      const e = d - thick(wx + (lx / ll) * 22 / c.sx, wy + (ly / ll) * 13 / c.sy);
      const lit = smooth(0.0, 0.07, e) * (0.45 + sun * 0.9);
      const deep = smooth(0.0, 0.4, d) * 0.75 + smooth(0.02, -0.08, e) * 0.35;
      const step = Math.round(Math.min(1, deep) * 3) / 3;
      const m = [0, 1, 2].map((i) => c.b[i] + (c.d[i] - c.b[i]) * step);
      const k = Math.min(1, Math.round(lit * 3) / 3 * 0.7 + lit * 0.3);
      over(out, [m[0] + (c.l[0] - m[0]) * k, m[1] + (c.l[1] - m[1]) * k, m[2] + (c.l[2] - m[2]) * k], a);
      // Thin cloud lets the glow through.
      if (light) over(out, glow, a * sun ** 2 * 0.55);
    }
    const tooth = 1 + n.at(px * 0.42, py * 0.42) * 0.014;
    out[0] *= tooth; out[1] *= tooth; out[2] *= tooth;
  });
  if (s.stars) {
    const rng = new Rng(s.seed ?? 3);
    const { ctx } = page;
    for (let i = 0; i < s.stars; i++) {
      const x = rng.next() * page.canvas.width;
      const y = rng.next() ** 1.4 * page.canvas.height * 0.8;
      if (light && Math.hypot(x / s.res + s.x0 - light.at.x, y / s.res + s.y0 - light.at.y) < light.r * 1.6) continue;
      ctx.globalAlpha = rng.range(0.25, 0.95) * (1 - y / page.canvas.height);
      ctx.fillStyle = rng.chance(0.25) ? '#ffe9c4' : '#e6eeff';
      const r = rng.chance(0.08) ? 1.7 : rng.range(0.5, 1.1);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  return page;
}
