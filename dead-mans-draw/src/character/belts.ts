// Belts and buckles. Drawn on the trunk, over whatever is tucked in.
import type { P, Pen } from '../art/pen';
import { mix, tone, type Tone } from '../art/color';
import { cartridge, crease, fringe, gleam, ink, stud } from './brush';
import { scales } from './boots';
import type { Costume, Painter } from './costume';
import { starShape } from './hats';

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
  double: (c, item) => { const pen = c.pen('trunk', 'belt'); const t = tone(item.colors[0]!, 0.35); const brass = tone(item.colors[1]!, 0.7); gunBelt(c, pen, t, brass, { tilt: -8, y: -11, h: 8.4 }); gunBelt(c, pen, t, brass, { y: -9, h: 8.8 }); },
  studded: (c, item) => { const pen = c.pen('trunk', 'belt'); const m = tone(item.colors[1]!, 0.8); const at = strapBelt(c, pen, tone(item.colors[0]!, 0.3), BELT_Y - 0.4, 7.6, 0); studs(pen, at, [0.06, 0.13, 0.2, 0.27, 0.34, 0.41, 0.48, 0.55, 0.84, 0.91, 0.97], 0.33, 1.05, m); studs(pen, at, [0.1, 0.17, 0.24, 0.31, 0.38, 0.45, 0.52, 0.81, 0.88, 0.94], 0.7, 1.05, m); },
  snake: (c, item) => { const pen = c.pen('trunk', 'belt'); const t = tone(item.colors[0]!, 0.35); const { shape } = band(c, BELT_Y, BELT_H + 0.6); pen.form(shape, t, { depth: 1.4, outline: 0 }); pen.inside(shape, () => scales(pen, -30, BELT_Y - 2, 62, 13, '#5a4526')); ink(pen, shape, 1.35, { color: t.line }); },
  sash: (c, item) => {
    const pen = c.pen('trunk', 'belt'); const t = tone(item.colors[0]!, 0.15);
    for (const [y, tilt] of [[-13.4, -2], [-9, 3]] as const) { const { shape, at } = band(c, y, 7, tilt); pen.form(shape, t, { depth: 1.8, outline: 1.3 }); pen.inside(shape, () => { for (const v of [0.3, 0.62]) crease(pen, [at(0.04, v), at(0.4, v + 0.1), at(0.96, v - 0.1)], t, 1.3, 1, { line: 0.6 }); }); }
    // Knotted over the near hip in front of the holster; the long end swings to his knee.
    const [x, y] = c.body.trunk.at(0.5, -8);
    const tail = c.pen('sash', 'sash'); const d = tone(item.colors[1]!);
    for (const [x0, l, w] of [[2.6, 34, 4.6], [-1.6, 48, 6]] as const) { const e = tail.curve([[x0 - w * 0.4, -3, 1], [x0 + w * 0.4, -3, 1], [x0 + w * 0.7, l * 0.5], [x0 + w * 0.9, l, 1], [x0 - w * 0.9, l + 1, 1], [x0 - w * 0.7, l * 0.5]]); tail.form(e, t, { depth: 2.4, outline: 1.5 }); tail.inside(e, () => { crease(tail, [[x0, 0], [x0 - 1, l * 0.5], [x0 + 0.6, l]], t, 2.2, 1, { peak: 0.6, lit: 0.7 }); for (const q of [6, 9]) tail.line([[x0 - 9, l - q], [x0 + 9, l - q - 0.6]], 1, { color: d.base, taper: [1, 1] }); }); fringe(tail, [[x0 - w * 0.85, l], [x0 + w * 0.85, l - 0.6]], 11, t, { gap: 1.4, w: 1.4 }); }
    c.hang.tails.push({ region: 'sash', bone: 'pelvis', at: { x: x + 1, y: y + 2 }, length: 58, rest: 0.05, stiff: 0.3, behind: false });
    pen.form([[x - 4, y - 4], [x + 4.4, y - 3.6], [x + 5, y + 2.4], [x, y + 4.4], [x - 4.4, y + 2]], t, { depth: 1.8, outline: 1.4 });
  },
};
function loop(pen: Pen, at: (u: number, v: number) => P, u: number, t: Tone): void {
  const [x0, y0] = at(u, -0.12);
  const [x1, y1] = at(u, 1.12);
  pen.form([[x0 - 1.1, y0, 1], [x0 + 1.1, y0, 1], [x1 + 1.1, y1, 1], [x1 - 1.1, y1, 1]], t, { depth: 0.7, outline: 0.8, rim: 0.3 });
}

/** The belt that carries the holster: wide, slung low on the gun side, a row of rounds in its loops. */
export function gunBelt(c: Costume, pen: Pen, t: Tone, brass: Tone, o: { tilt?: number; y?: number; h?: number } = {}): (u: number, v: number) => P {
  const { tilt = 7.5, y = -8.2, h = 7.6 } = o;
  const lead = tone(mix(brass.base, '#6a6468', 0.7), 0.4);
  // Shadow on the cloth below it.
  const { shape } = band(c, y + 1.4, h, tilt);
  pen.fill(shape.map(([x, yy, k]): P => [x, yy + 0.8, k ?? 0]), t.deep, 0.5);
  const at = strapBelt(c, pen, t, y, h, tilt);
  for (let i = 0; i < 9; i++) {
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
  star: (pen, [a, b]) => { plate(pen, tone(a!, 0.6)); starShape(pen, 0, 0, 3.7, tone(b!, 0.8), 5, false); },
  horseshoe: (pen, [a, b]) => { const m = tone(a!, 0.8); pen.form([[-5, -4.4, 1], [-5.4, 1], [-3, 4.8], [3, 4.8], [5.4, 1], [5, -4.4, 1], [2.6, -4.4, 1], [2.8, 0.6], [1.2, 2.4], [-1.2, 2.4], [-2.8, 0.6], [-2.6, -4.4, 1]], m, { depth: 1.1, outline: 1.1, rim: 0.7 }); for (const [x, y] of [[-4, -2.4], [4, -2.4], [-3.7, 1.4], [3.7, 1.4], [0, 3.7]] as const) stud(pen, x, y, 0.5, tone(b!), 0.25); },
  steer: (pen, [a, b]) => { const m = tone(a!, 0.4); pen.form([[-2.4, -2.6], [-5, -2.4], [-7, -5.6, 1], [-6, -0.4], [-2.8, 0], [-1.7, 3.8], [0, 5.4], [1.7, 3.8], [2.8, 0], [6, -0.4], [7, -5.6, 1], [5, -2.4], [2.4, -2.6], [0, -3.4]], m, { depth: 1, outline: 1, rim: 0.6 }); for (const s of [-1, 1]) pen.fill([[s * 0.8, -0.9], [s * 2, -1.2], [s * 1.9, 0.3], [s * 1, 0.4]], tone(b!).deep); for (const s of [-1, 1]) pen.fill([[s * 0.3, 3.6], [s * 0.8, 3.2], [s * 0.7, 4.4]], tone(b!).deep); },
  eagle: (pen, [a]) => { const m = tone(a!, 0.8); plate(pen, { ...m, base: m.shade }); pen.form([[0, -3.4], [1.4, -2.8], [2.2, -1.6], [5.6, -3.4, 1], [5, 0.4], [2, 1.8], [1.2, 3.8, 1], [0, 3], [-1.2, 3.8, 1], [-2, 1.8], [-5, 0.4], [-5.6, -3.4, 1], [-2.2, -1.6], [-1.2, -2.8]], m, { depth: 0.7, outline: 0.75, rim: 0.7 }); for (const s of [-1, 1]) for (const k of [0, 1, 2]) pen.line([[s * (2.2 + k), 0.8 - k * 0.3], [s * (2.8 + k), -1.6 - k * 0.4]], 0.4, { color: m.line }); },
  flush: (pen, [a, b]) => { const m = tone(a!, 0.8); plate(pen, m); for (let k = 0; k < 5; k++) { pen.ctx.save(); pen.ctx.translate(0, 4.6); pen.ctx.rotate((k - 2) * 0.32); pen.form([[-1.5, -8, 1], [1.5, -8, 1], [1.5, -3.2, 1], [-1.5, -3.2, 1]], tone('#efe4cb'), { depth: 0.4, outline: 0.55, rim: 0 }); pen.fill([[-0.8, -6.4], [0, -7.2], [0.8, -6.4], [0, -5.2]], tone(b!).base); pen.ctx.restore(); } },
  scorpion: (pen, [a, b]) => { const m = tone(b!, 0.8); plate(pen, m); const d = tone(a!, 0.5); pen.line([[1.6, 2.4], [3.8, 0.4], [3.4, -2.6], [0.8, -3.2]], 1.5, { color: d.base, taper: [1, 0.6] }); pen.form([[-2.6, 0.6], [-0.8, -0.8], [1.6, 0.4], [2.2, 2.4], [0, 3.2], [-2, 2.6]], d, { depth: 0.6, outline: 0.6, rim: 0.4 }); for (const s of [0, 1]) pen.line([[-2, 1 + s], [-4.2, -0.4 + s * 2], [-4.4, -2 + s * 3.4], [-3.2, -2.4 + s * 4.4]], 0.8, { color: d.base, taper: [0.9, 0.6] }); for (const x of [-1, 0.2, 1.4]) pen.line([[x, 3], [x + 0.4, 4.2]], 0.5, { color: d.base, taper: [1, 0.4] }); },
  jackal: (pen, [a, b]) => { const m = tone(a!, 0.7); pen.form([[-4.8, -6.4, 1], [-2.2, -3.4], [0, -3.9], [2.2, -3.4], [4.8, -6.4, 1], [4.6, -0.8], [2.4, 1.6], [1.3, 5.2], [0, 6], [-1.3, 5.2], [-2.4, 1.6], [-4.6, -0.8]], m, { depth: 1.2, outline: 1.2, rim: 0.8 }); for (const s of [-1, 1]) { pen.fill([[s * 0.8, -0.9, 1], [s * 3, -2, 1], [s * 2.4, -0.2]], b!); pen.fill([[s * 1.5, -1], [s * 1.8, -1.3], [s * 2.1, -1], [s * 1.8, -0.7]], '#e8884a'); pen.line([[s * 4.2, -5.2], [s * 3.2, -3]], 0.6, { color: m.deep }); } pen.fill([[-1, 3.2], [1, 3.2], [0, 4.4]], b!); pen.line([[-1.8, 4.6], [0, 5.2], [1.8, 4.6]], 0.6, { color: b! }); for (const x of [-1.1, 1.1]) pen.fill([[x - 0.35, 4.7, 1], [x + 0.35, 4.7, 1], [x, 6, 1]], '#efe4cb'); },
  shield: (pen, [a, b]) => { const m = tone(a!, 0.7); pen.form([[-5.4, -5.2, 1], [0, -4.2], [5.4, -5.2, 1], [5.2, 1], [0, 6.4, 1], [-5.2, 1]], m, { depth: 1.5, outline: 1.3, rim: 0.8 }); pen.contour([[-4.1, -3.8, 1], [0, -3], [4.1, -3.8, 1], [3.9, 0.6], [0, 4.7, 1], [-3.9, 0.6]], 0.6, { color: m.deep }); starShape(pen, 0, -0.2, 2.6, tone(b!, 0.8), 5, false); for (const [x, y] of [[-2.8, 1.6], [2.6, -2.2]] as const) { stud(pen, x, y, 0.85, { ...m, base: m.deep, rim: m.shade }, 0.3); pen.line([[x + 0.6, y - 0.7], [x + 1.5, y - 1.3]], 0.4, { color: m.rim }); } },
  coffin: (pen, [a, b]) => { const m = tone(a!, 0.6); pen.form([[-2.2, -6.2, 1], [2.2, -6.2, 1], [4, -2.6, 1], [2.4, 6.2, 1], [-2.4, 6.2, 1], [-4, -2.6, 1]], m, { depth: 1.3, outline: 1.2, rim: 0.8 }); pen.contour([[-1.5, -5, 1], [1.5, -5, 1], [2.8, -2.4, 1], [1.6, 5, 1], [-1.6, 5, 1], [-2.8, -2.4, 1]], 0.55, { color: m.deep }); pen.line([[0, -4], [0, 2]], 0.9, { color: b!, taper: [1, 1] }); pen.line([[-1.6, -2.2], [1.6, -2.2]], 0.9, { color: b!, taper: [1, 1] }); for (const y of [-3, 3]) stud(pen, 3.1 - (y > 0 ? 0.5 : 0), y, 0.5, m, 0.3); },
};
function plate(pen: Pen, m: Tone): void { pen.form([[-6, -4.4], [0, -5.2], [6, -4.4], [6.4, 0], [6, 4.4], [0, 5.2], [-6, 4.4], [-6.4, 0]], m, { depth: 1.3, core: 0.5, outline: 1.1, rim: 0.7 }); }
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
