// Belts and buckles. Drawn on the trunk, over whatever is tucked in.
import type { P, Pen } from '../art/pen';
import { mix, tone, type Tone } from '../art/color';
import { cartridge, crease, gleam, ink, stud } from './brush';
import type { Costume, Painter } from './costume';

/** A band around the hips. `tilt` lets it hang towards the holster. */
export function band(c: Costume, y: number, h: number, tilt = 0): { shape: P[]; at: (u: number, v: number) => P } {
  const b = c.body.trunk;
  const at = (u: number, v: number): P => {
    const yy = y + v * h + tilt * (0.5 - u) + Math.sin(u * Math.PI) * 1.5;
    return [b.back(y + v * h, 1.5) + (b.front(y + v * h, 1.4) - b.back(y + v * h, 1.5)) * u, yy];
  };
  const us = [0, 0.18, 0.36, 0.54, 0.7, 0.85, 1];
  return { at, shape: [...us.map((u): P => { const [x, yy] = at(u, 0); return [x, yy, u === 0 || u === 1 ? 1 : 0]; }), ...[...us].reverse().map((u): P => { const [x, yy] = at(u, 1); return [x, yy, u === 0 || u === 1 ? 1 : 0]; })] };
}

export function strapBelt(c: Costume, pen: Pen, t: Tone, y: number, h: number, tilt: number, decorate?: (at: (u: number, v: number) => P) => void): (u: number, v: number) => P {
  const { shape, at } = band(c, y, h, tilt);
  pen.form(shape, t, { depth: 0, rim: 0, outline: 0 });
  pen.inside(shape, () => {
    pen.fill([at(-0.1, -0.4), at(0.3, -0.4), at(0.34, 0.5), at(0.28, 1.4), at(-0.1, 1.4)].map(([x, yy]): P => [x, yy, 1]), t.shade);
    pen.fill([at(-0.1, 0.72), at(0.4, 0.74), at(1.1, 0.8), at(1.1, 1.4), at(-0.1, 1.4)].map(([x, yy]): P => [x, yy, 1]), t.shade);
    pen.line([at(0.36, 0.2), at(0.6, 0.18), at(0.98, 0.2)], h * 0.15, { color: t.light, alpha: 0.8, taper: [0.1, 0.3] });
  });
  decorate?.(at);
  pen.stitch([at(0.02, 0.14), at(0.35, 0.14), at(0.7, 0.14), at(0.98, 0.14)], t.light, 1, 0.9, 0.36);
  pen.stitch([at(0.02, 0.87), at(0.35, 0.87), at(0.7, 0.87), at(0.98, 0.87)], t.light, 1, 0.9, 0.36);
  ink(pen, shape, 1.35, { color: t.line });
  return at;
}

export const BELT_Y = -11.4;
export const BELT_H = 6.6;

export const BELTS: Record<string, Painter> = {
  plain: (c, item) => {
    const pen = c.pen('trunk', 'belt');
    const t = tone(item.colors[0]!, 0.2);
    const at = strapBelt(c, pen, t, BELT_Y, BELT_H, 0);
    // The free end, past the buckle and curling away.
    const [x, y] = at(0.8, 0.5);
    for (const u of [0.76, 0.8, 0.84]) pen.fill([[at(u, 0.5)[0] - 0.4, at(u, 0.5)[1] - 0.4], [at(u, 0.5)[0] + 0.4, at(u, 0.5)[1] - 0.4], [at(u, 0.5)[0] + 0.4, at(u, 0.5)[1] + 0.4], [at(u, 0.5)[0] - 0.4, at(u, 0.5)[1] + 0.4]], t.line);
    pen.form([[x + 2.6, y - 2.4, 1], [x + 5.4, y - 2.2], [x + 5.8, y + 2.6], [x + 2.8, y + 2.8, 1]], t, { depth: 0.8, outline: 0.8, rim: 0.3 });
    for (const u of [0.24, 0.47, 0.93]) loop(pen, at, u, t);
  },
  cartridge: (c, item) => {
    const pen = c.pen('trunk', 'belt');
    const t = tone(item.colors[0]!, 0.35);
    const brass = tone(item.colors[1]!, 0.7);
    // Trousers belt above, gun belt slung lower towards the holster.
    strapBelt(c, pen, t, BELT_Y, 5.2, 0);
    gunBelt(c, pen, t, brass);
  },
};
function loop(pen: Pen, at: (u: number, v: number) => P, u: number, t: Tone): void {
  const [x0, y0] = at(u, -0.12);
  const [x1, y1] = at(u, 1.12);
  pen.form([[x0 - 1.1, y0, 1], [x0 + 1.1, y0, 1], [x1 + 1.1, y1, 1], [x1 - 1.1, y1, 1]], t, { depth: 0.7, outline: 0.8, rim: 0.3 });
}

/** The belt that carries the holster: wide, slung low on the gun side, a row of rounds in its loops. */
export function gunBelt(c: Costume, pen: Pen, t: Tone, brass: Tone, o: { tilt?: number; y?: number; rounds?: boolean } = {}): (u: number, v: number) => P {
  const { tilt = 7.5, y = -8.2, rounds = true } = o;
  const h = 7.2;
  const lead = tone(mix(brass.base, '#6a6468', 0.7), 0.4);
  // Shadow on the cloth below it.
  const { shape } = band(c, y + 1.4, h, tilt);
  pen.fill(shape.map(([x, yy, k]): P => [x, yy + 0.8, k ?? 0]), t.deep, 0.5);
  const at = strapBelt(c, pen, t, y, h, tilt);
  if (rounds) for (let i = 0; i < 9; i++) {
    const u = 0.17 + i * 0.047;
    const [x, yy] = at(u, 0.46);
    cartridge(pen, x, yy, 7, 1.75, -0.06, brass, lead);
    // Each round sits in its own loop.
    const [lx, ly] = at(u, 0.6);
    pen.form([[lx - 1.2, ly - 1.4, 1], [lx + 1.2, ly - 1.4, 1], [lx + 1.2, ly + 1.4, 1], [lx - 1.2, ly + 1.4, 1]], t, { depth: 0.6, outline: 0.6, rim: 0.4 });
  }
  return at;
}

/* ------------------------------------------------------------------ buckles */

/** Buckles are drawn around their own middle, 10 units wide, so the inventory can show them large. */
export const BUCKLE_DRAWINGS: Record<string, (pen: Pen, colors: string[]) => void> = {
  square: (pen, [a, b]) => {
    const m = tone(a!, 0.8);
    const d = tone(b!);
    frame(pen, [[-4.4, -4.4, 1], [4.4, -4.4, 1], [4.4, 4.4, 1], [-4.4, 4.4, 1]], [[-2.3, -2.4, 1], [2.4, -2.4, 1], [2.4, 2.4, 1], [-2.3, 2.4, 1]], m, d);
    pen.form([[-3, -0.7, 1], [4.7, -0.6], [4.9, 0.7], [-3, 0.7, 1]], m, { depth: 0.5, outline: 0.55, rim: 0.4 });
    gleam(pen, { x: -3.5, y: -3.4 }, { x: 3, y: -3.5 }, 0.55, m);
  },
  oval: (pen, [a, b]) => {
    const m = tone(a!, 0.8);
    const d = tone(b!, 0.4);
    pen.form([[-6, 0], [-4.2, -3.6], [0, -4.6], [4.2, -3.6], [6, 0], [4.2, 3.6], [0, 4.6], [-4.2, 3.6]], m, { depth: 1.4, core: 0.6, outline: 1.1, rim: 0.7 });
    pen.contour([[-4.7, 0], [-3.2, -2.7], [0, -3.4], [3.2, -2.7], [4.7, 0], [3.2, 2.7], [0, 3.4], [-3.2, 2.7]], 0.6, { color: d.deep });
    pen.line([[-2.8, 0.8], [-1.2, -1.2], [0.4, 0.8], [2, -1], [3, 0.6]], 0.7, { color: d.deep });
    pen.line([[-3.4, -2.2], [0, -3.1], [2.6, -2.6]], 0.7, { color: m.rim, taper: [0.1, 0.1] });
  },
};
function frame(pen: Pen, outer: P[], inner: P[], m: Tone, d: Tone): void {
  pen.form(outer, m, { depth: 1.1, core: 0.45, outline: 1.1, rim: 0.6 });
  pen.fill(inner, d.shade);
  pen.contour(inner, 0.7, { color: m.line, light: { x: -0.6, y: 0.8 } });
}

/** Puts a buckle on the belt. A gun belt carries it a little lower. */
export function paintBuckle(c: Costume, shape: string, colors: string[]): void {
  const pen = c.pen('trunk', 'buckle');
  const b = c.body.trunk;
  const [x] = b.middle(-8);
  const low = c.wears('belt')?.shape === 'cartridge' || c.wears('belt')?.shape === 'double';
  const { ctx } = pen;
  ctx.save();
  ctx.translate(x, low ? -4 : BELT_Y + BELT_H / 2 + 1.3);
  // Turned a little away from us with the rest of him.
  ctx.transform(0.9, low ? -0.05 : 0.02, 0, 1, 0, 0);
  (BUCKLE_DRAWINGS[shape] ?? BUCKLE_DRAWINGS.square!)(pen, colors);
  ctx.restore();
}
/** Metal dots along a strap. */
export function studs(pen: Pen, at: (u: number, v: number) => P, us: readonly number[], v: number, r: number, m: Tone): void { for (const u of us) { const [x, y] = at(u, v); stud(pen, x, y, r, m, 0.4); } }
export { crease };
