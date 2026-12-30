/** What surfaces are made of: boards, shingles, stone, iron. Each one fades to a plain tone where it gets too small to draw. */
import { Pen } from '../../src/art/pen';
import { Noise, smooth } from './noise';
import { blank, rgb } from './pixels';
import type { Finish, Flat, Touch } from './solid';

const noise = new Noise(404);
/** 0-1, always the same for the same pair. */
export const hash = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** How much of a pixel `fp` wide a line covers whose middle is `d` away. */
export const cover = (line: number, d: number, fp: number): number => {
  const c = (line / 2 - d) / fp + 0.5;
  return c <= 0 ? 0 : Math.min(1, c) * Math.min(1, line / fp + 0.12);
};
const paintOn = (out: Touch, color: readonly number[], a: number): void => { out.mix = a; out.r = color[0]; out.g = color[1]; out.b = color[2]; };

export interface Boards {
  size?: number; gap?: number; /** Boards run up instead of along. */ tall?: boolean; /** Each board overlaps the one below. */ lap?: boolean;
  /** Paint over the wood, and how much of it has come off (0-1). */ paint?: string; worn?: number;
  seed?: number; length?: number; patch?: number; grain?: number;
}
export function boards(o: Boards = {}): Finish {
  const { size = 22, gap = 1.7, tall = false, lap = false, worn = 0.4, seed = 1, length = 230, patch = 1, grain = 1 } = o;
  const paint = o.paint ? rgb(o.paint) : null;
  return (u, v, fp, out, p) => {
    const a = tall ? v : u;
    const b = (tall ? u : v) + seed * 13.7;
    const row = Math.floor(b / size);
    const t = b / size - row;
    const len = length * (0.7 + 0.7 * hash(row, seed));
    const s = (a + hash(row, seed + 3) * len) / len;
    const seg = Math.floor(s);
    const id = hash(row * 7.3 + seg * 3.1, seed);
    const far = fp / size;
    if (far > 0.9) { out.v -= 0.035; out.ink = Math.max(out.ink, 0.06); return; }
    const near = 1 - smooth(0.25, 0.9, far);
    out.v += (id - 0.5) * 0.17 * patch * near;
    // Broad dry strokes along the board, then hairs.
    const broad = noise.at(a * 0.013 + id * 60, b * 0.11);
    out.v += (broad > 0.22 ? 0.05 : broad < -0.3 ? -0.045 : 0) * grain;
    if (fp < 2.4) {
      const hair = noise.at(a * 0.03 + id * 90, b * 0.75);
      out.v += (hair > 0.28 ? 0.05 : hair < -0.34 ? -0.07 : 0) * grain * (1 - fp / 2.4);
    }
    const w = gap * (0.75 + 0.7 * (noise.at(a * 0.02, row * 5.1) + 0.5));
    const d = Math.min(t, 1 - t) * size;
    let ink = cover(w, d, fp);
    ink = Math.max(ink, cover(gap * 0.8, Math.min(s - seg, 1 - (s - seg)) * len, fp) * 0.9);
    if (fp < 1.6 && (s - seg) * len < 13 && (s - seg) * len > 5 && Math.abs(t - 0.5) > 0.16 && Math.abs(t - 0.5) < 0.16 + 2.6 / size) ink = Math.max(ink, 0.75);
    if (lap && !tall) {
      if (t > 0.78) out.v -= 0.11 * near;
      if (t < 0.13) { out.v += 0.05 * near; out.bump += 0.8 * near; }
    }
    if (paint) {
      const low = Math.max(0, 1 - p[1] / 130) * 0.4;
      const flake = noise.fbm(a * 0.011 + seed, b * 0.045, 4) + (id - 0.5) * 0.5 + noise.at(a * 0.09, b * 0.3) * 0.18;
      const keep = smooth(-0.05, 0.05, flake - (worn - 0.5) * 1.1 - low);
      if (keep > 0) { paintOn(out, paint, keep * 0.92); if (keep < 0.75 && keep > 0.1) out.v -= 0.08; }
    }
    // Rain and dust have been at the foot of every wall.
    out.v -= smooth(60, 0, p[1]) * 0.06;
    out.ink = Math.max(out.ink, ink * (0.35 + 0.65 * near));
  };
}

/** Rows of split shingles; `v` runs up the slope. */
export function shingles(o: { size?: number; row?: number; seed?: number; missing?: number } = {}): Finish {
  const { size = 17, row = 24, seed = 5, missing = 0.03 } = o;
  return (u, v, fp, out) => {
    const j = Math.floor(v / row);
    const far = fp / row;
    if (far > 0.8) { out.v -= 0.03; return; }
    const near = 1 - smooth(0.2, 0.8, far);
    const w = size * (0.8 + 0.5 * hash(j, seed));
    const x = u / w + hash(j, seed + 1) * 7;
    const i = Math.floor(x);
    const id = hash(i * 1.7, j * 3.3 + seed);
    const hang = (id - 0.5) * 5;
    const t = (v - hang) / row - Math.floor((v - hang) / row);
    out.v += (id - 0.5) * 0.2 * near;
    if (hash(i * 9.1, j + seed) < missing) out.v -= 0.2 * near;
    const s = x - i;
    let ink = cover(1.5, Math.min(s, 1 - s) * w, fp) * 0.8;
    ink = Math.max(ink, cover(2.4, Math.min(t, 1 - t) * row, fp));
    if (t > 0.8) out.v -= 0.1 * near;
    if (t < 0.14) out.bump += 0.7 * near;
    out.v += noise.at(u * 0.4, v * 0.03) > 0.3 ? 0.04 * near : 0;
    out.ink = Math.max(out.ink, ink * near);
  };
}

/** Rough blocks in courses: foundations, chimneys, the bank. */
export function blocks(o: { w?: number; h?: number; gap?: number; seed?: number; rough?: number } = {}): Finish {
  const { w = 40, h = 20, gap = 2, seed = 7, rough = 1 } = o;
  return (u, v, fp, out) => {
    const wob = noise.at(u * 0.05, v * 0.05) * 2.2 * rough;
    const j = Math.floor((v + wob) / h);
    const far = fp / h;
    if (far > 0.8) { out.v -= 0.03; return; }
    const near = 1 - smooth(0.25, 0.8, far);
    const ww = w * (0.8 + 0.4 * hash(j, seed));
    const x = (u + wob) / ww + (j % 2) * 0.5 + hash(j, seed) * 0.3;
    const i = Math.floor(x);
    const id = hash(i * 2.3, j * 5.7 + seed);
    out.v += (id - 0.5) * 0.2 * near + noise.at(u * 0.12, v * 0.12) * 0.05 * rough;
    const s = x - i;
    const t = (v + wob) / h - j;
    const d = Math.min(Math.min(s, 1 - s) * ww, Math.min(t, 1 - t) * h);
    if (t > 0.72) out.v += 0.05 * near;
    if (t < 0.2) out.v -= 0.07 * near;
    out.ink = Math.max(out.ink, cover(gap, d, fp) * 0.75 * near);
  };
}

/** Mud plaster with cracks, and bricks showing where it fell off. */
export function adobe(o: { seed?: number; bare?: number } = {}): Finish {
  const { seed = 9, bare = 0.3 } = o;
  const brick = blocks({ w: 34, h: 14, gap: 1.8, seed });
  return (u, v, fp, out, p) => {
    const a = noise.fbm(u * 0.012 + seed, v * 0.014, 4);
    if (a > 0.52 - bare) { out.v -= 0.1; brick(u, v, fp, out, p); return; }
    if (a > 0.49 - bare) out.ink = Math.max(out.ink, 0.5);
    out.v += Math.round(noise.fbm(u * 0.02, v * 0.03 + seed, 3) * 5) * 0.03;
    const c = Math.abs(noise.fbm(u * 0.022 + 9, v * 0.022, 3));
    if (fp < 1.6) out.ink = Math.max(out.ink, cover(1.1, c * 34, fp) * smooth(0, 0.25, noise.at(u * 0.01, v * 0.01 + 4)) * 0.8);
    out.v -= smooth(50, 0, p[1]) * 0.1;
  };
}

/** Sheet iron: ribs, seams, rust. */
export function iron(o: { rib?: number; seed?: number; rust?: number; tall?: boolean } = {}): Finish {
  const { rib = 0, seed = 3, rust = 0.4, tall = true } = o;
  const red = rgb('#7a3d22');
  return (u, v, fp, out) => {
    const a = tall ? u : v;
    if (rib && fp < rib * 0.6) { const t = a / rib - Math.floor(a / rib); out.v += (t < 0.45 ? 0.09 : t > 0.7 ? -0.12 : 0) * (1 - fp / rib / 0.6); }
    const r = noise.fbm(u * 0.014 + seed, v * 0.02, 4) + noise.at(u * 0.12, v * 0.05) * 0.15;
    const k = smooth(0.42 - rust, 0.6 - rust, r);
    if (k > 0) { out.mix = k * 0.8; out.r = red[0]; out.g = red[1]; out.b = red[2]; }
    out.v += noise.at(u * 0.05, v * 0.4) * 0.04;
  };
}

/** Rock laid down in bands, cracked across. */
export function strata(o: { band?: number; seed?: number; tilt?: number; crack?: number } = {}): Finish {
  const { band = 40, seed = 2, tilt = 0, crack = 1 } = o;
  return (u, v, fp, out, p) => {
    const y = p[1] + tilt * p[0] + noise.fbm(u * 0.006 + seed, v * 0.006, 3) * band * 0.9;
    const t = y / band;
    const j = Math.floor(t);
    const f = t - j;
    const id = hash(j, seed);
    out.v += (id - 0.5) * 0.17;
    if (id > 0.62) { out.v += 0.05; }
    const thin = noise.at(u * 0.004 + j, y * 0.14);
    out.v += (thin > 0.25 ? 0.035 : thin < -0.3 ? -0.05 : 0) * (1 - Math.min(1, fp / 7));
    if (f > 0.86) out.v -= 0.07;
    out.ink = Math.max(out.ink, cover(1.6 + id * 2, Math.min(f, 1 - f) * band, fp) * smooth(-0.1, 0.35, noise.at(u * 0.012, j * 3.7)) * 0.7);
    if (crack && fp < 5) {
      const c = Math.abs(noise.at(u * 0.02 * crack + j * 0.3, v * 0.005 + seed));
      out.ink = Math.max(out.ink, cover(1.8, c * 46, fp) * smooth(0.05, 0.4, noise.at(u * 0.008 + 3, v * 0.01)) * 0.65);
    }
  };
}
/** Uneven paint and nothing else. */
export function rough(o: { size?: number; amount?: number; seed?: number; along?: number } = {}): Finish {
  const { size = 60, amount = 1, seed = 1, along = 1 } = o;
  return (u, v, _fp, out) => { out.v += Math.round(noise.fbm((u / size) * along + seed, v / size, 3) * 5) * 0.035 * amount + noise.at((u / size) * 6 * along, (v / size) * 9) * 0.035 * amount; };
}

/* --------------------------------------------------------------------------------- drawings to hang on things */

/** Draws something flat, `w` x `h` units, origin at the upper left corner. `glow` draws where light comes through, in white. */
export function flat(w: number, h: number, res: number, draw: (pen: Pen, ctx: CanvasRenderingContext2D) => void, glow?: (pen: Pen, ctx: CanvasRenderingContext2D) => void, seed = 1): Flat {
  const make = (fn: (pen: Pen, ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement => {
    const { canvas, ctx } = blank(Math.max(1, Math.round(w * res)), Math.max(1, Math.round(h * res)));
    ctx.setTransform(res, 0, 0, res, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    fn(new Pen(ctx, seed), ctx);
    return canvas;
  };
  let picture = make(draw);
  let light = glow ? make(glow) : null;
  const levels: Flat['levels'] = [];
  for (;;) {
    const cw = picture.width;
    const ch = picture.height;
    const read = (c: HTMLCanvasElement) => (c.getContext('2d') as CanvasRenderingContext2D).getImageData(0, 0, cw, ch).data;
    levels.push({ w: cw, h: ch, data: read(picture), glow: light ? read(light) : null });
    if (cw < 6 || ch < 6) break;
    const smaller = (c: HTMLCanvasElement): HTMLCanvasElement => { const n = blank(Math.max(1, cw >> 1), Math.max(1, ch >> 1)); n.ctx.imageSmoothingQuality = 'high'; n.ctx.drawImage(c, 0, 0, n.canvas.width, n.canvas.height); return n.canvas; };
    picture = smaller(picture);
    if (light) light = smaller(light);
  }
  return { w, h, levels };
}
