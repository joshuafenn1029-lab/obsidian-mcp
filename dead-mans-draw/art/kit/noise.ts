/** Noise for painting: seeded, and seamless wherever a period is given, so that a surface can repeat. */
import { Rng } from '../../src/core/rng';

export class Noise {
  private readonly p = new Uint8Array(512);
  private readonly gx = new Float32Array(256);
  private readonly gy = new Float32Array(256);
  constructor(seed: number | string) {
    const rng = new Rng(seed);
    const order = rng.shuffle(Array.from({ length: 256 }, (_, i) => i));
    for (let i = 0; i < 512; i++) this.p[i] = order[i & 255];
    for (let i = 0; i < 256; i++) { const a = (i / 256) * Math.PI * 2; this.gx[i] = Math.cos(a); this.gy[i] = Math.sin(a); }
  }

  /** About -1 to 1. `px`, `py`: whole numbers of lattice steps after which it repeats; 0 for never. */
  at(x: number, y: number, px = 0, py = 0): number {
    const { p, gx, gy } = this;
    let x0 = Math.floor(x);
    let y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    let x1 = x0 + 1;
    let y1 = y0 + 1;
    if (px) { x0 = ((x0 % px) + px) % px; x1 = ((x1 % px) + px) % px; }
    if (py) { y0 = ((y0 % py) + py) % py; y1 = ((y1 % py) + py) % py; }
    const a = p[(p[x0 & 255] + y0) & 255];
    const b = p[(p[x1 & 255] + y0) & 255];
    const c = p[(p[x0 & 255] + y1) & 255];
    const d = p[(p[x1 & 255] + y1) & 255];
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const na = gx[a] * fx + gy[a] * fy;
    const nb = gx[b] * (fx - 1) + gy[b] * fy;
    const nc = gx[c] * fx + gy[c] * (fy - 1);
    const nd = gx[d] * (fx - 1) + gy[d] * (fy - 1);
    const top = na + (nb - na) * u;
    const bottom = nc + (nd - nc) * u;
    return (top + (bottom - top) * v) * 1.42;
  }

  /** Several sizes of noise on top of each other. */
  fbm(x: number, y: number, octaves = 4, px = 0, py = 0): number {
    let sum = 0;
    let amp = 0.5;
    let f = 1;
    let total = 0;
    for (let i = 0; i < octaves; i++) {
      sum += this.at(x * f + i * 17 * (px ? px : 1), y * f + i * 31 * (py ? py : 1), px * f, py * f) * amp;
      total += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / total;
  }

  /** Distance to the nearest scattered point and to the second nearest, both in lattice steps. */
  cells(x: number, y: number, px = 0, py = 0): [near: number, second: number, id: number] {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    let near = 9;
    let second = 9;
    let id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = x0 + i;
      const cy = y0 + j;
      const wx = px ? ((cx % px) + px) % px : cx;
      const wy = py ? ((cy % py) + py) % py : cy;
      const h = this.p[(this.p[wx & 255] + wy) & 255];
      const h2 = this.p[(h + 71) & 255];
      const d = Math.hypot(cx + h / 256 - x, cy + h2 / 256 - y);
      if (d < near) { second = near; near = d; id = h; } else if (d < second) second = d;
    }
    return [near, second, id];
  }
}

/** 0 at `a`, 1 at `b`, whichever of the two is larger. */
export const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
