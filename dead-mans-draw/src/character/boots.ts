// Boots: the shaft lies on the leg, the foot turns in the ankle.
import type { Curve, P, Pen } from '../art/pen';
import { INK, mix, SHADOW, tone, type Tone } from '../art/color';
import { crease, grime, ink, stain, stud } from './brush';
import type { Costume, Painter } from './costume';

export interface BootCut {
  /** Top of the shaft on the leg (knee is at 52). 0: hidden under the trousers. */
  top: number;
  toe: 'round' | 'square' | 'point' | 'soft';
  heel: number;
  shaft?: (pen: Pen, shape: Curve, c: Costume) => void;
  vamp?: (pen: Pen, shape: Curve) => void;
  /** Scalloped top edge like a cowboy boot, straight, or folded over. */
  edge?: 'scallop' | 'straight' | 'fold';
  spur?: string;
  wear: number;
  gloss: number;
}

const FOOT: Record<BootCut['toe'], P[]> = {
  round: [[-6.8, -9], [5.8, -9], [7.6, -4], [12.4, -0.6], [18.2, 1.2], [23.4, 3], [26, 6], [25.6, 8.2, 1], [-7.4, 8.2, 1], [-8.2, 3], [-7, -3]],
  square: [[-6.8, -9], [5.8, -9], [7.6, -4], [12.6, -0.2], [19, 1.4], [25, 2.9], [27, 4.8, 1], [26.8, 8.2, 1], [-7.4, 8.2, 1], [-8.2, 3], [-7, -3]],
  point: [[-6.6, -9], [5.6, -9], [7.4, -4], [12.4, -0.2], [18.6, 1.8], [25.4, 4.4], [29.6, 7.2, 1], [27.6, 8.4, 1], [-7.2, 8.2, 1], [-8.2, 2.8], [-6.8, -3]],
  soft: [[-6.4, -9], [5.6, -9], [7, -4], [11.6, -0.4], [17.6, 1.4], [22.6, 3.6], [24.4, 6.6], [23, 9, 1], [-6.6, 9, 1], [-7.8, 4.4], [-6.6, -3]],
};

export function paintBoots(c: Costume, colors: string[], cut: BootCut): void {
  const leather = tone(colors[0]!, cut.gloss);
  const shaft = tone(colors[1] ?? colors[0]!, cut.gloss);
  const metal = tone(colors[2] ?? '#8a8f92', 0.7);
  for (const side of ['F', 'N'] as const) {
    const far = side === 'F';
    const t = far ? { ...leather, base: mix(leather.base, SHADOW, 0.1) } : leather;
    const s = far ? { ...shaft, base: mix(shaft.base, SHADOW, 0.1) } : shaft;
    if (cut.top > 0) drawShaft(c, side, s, t, cut);
    drawFoot(c, side, t, s, metal, cut);
  }
}

function drawShaft(c: Costume, side: 'N' | 'F', s: Tone, t: Tone, cut: BootCut): void {
  const pen = c.pen(`leg${side}`, 'boots');
  const { leg: b } = c.body;
  const { top } = cut;
  const e = (y: number): number => (y < top + 8 ? 3.1 : y < 88 ? 2.1 : 1.6);
  const x = (u: number, y: number): number => { const l = b.back(y, e(y)); return l + (b.front(y, e(y)) - l) * u; };
  const ys = [top, top + 6, top + 14, 78, 86, 93, 99, 106].filter((y, i, all) => i === 0 || y > (all[i - 1] ?? 0));
  const lip: P[] = cut.edge === 'scallop'
    ? [[x(0, top), top + 1.6, 1], [x(0.2, top), top + 1.8], [x(0.42, top), top + 5.4], [x(0.6, top), top + 6.2, 1], [x(0.8, top), top + 3.4], [x(1, top), top - 2.4, 1]]
    : [[x(0, top), top - 0.4, 1], [x(0.34, top), top + 2.4], [x(0.7, top), top + 2.2], [x(1, top), top - 0.8, 1]];
  const shape = pen.curve([...lip, ...ys.slice(1).map((y): P => [x(1, y), y, y === 106 ? 1 : 0]), ...[...ys.slice(1)].reverse().map((y): P => [x(0, y), y, y === 106 ? 1 : 0])]);
  // The dark inside of the boot shows behind the front edge.
  pen.fill([[x(0, top), top - 0.6, 1], [x(0.4, top), top - 2.4], [x(1, top), top - 3, 1], [x(1, top), top + 2, 1], [x(0.5, top), top + 6], [x(0, top), top + 2.4, 1]], s.deep);
  pen.fill(shape, s.base);
  pen.inside(shape, () => {
    pen.fill([[-40, top - 4, 1], [x(0.36, top), top - 4, 1], [x(0.32, 70), 70], [x(0.36, 80), 80], [x(0.44, 86), 85], [x(0.6, 88), 87.4, 1], [x(0.4, 90), 90.4], [x(0.42, 98), 98], [x(0.44, 108), 108, 1], [-40, 108, 1]], s.shade);
    pen.fill([[-40, top - 4, 1], [x(0.15, top), top - 4, 1], [x(0.12, 74), 74], [x(0.18, 88), 88], [x(0.14, 108), 108, 1], [-40, 108, 1]], s.deep, 0.85);
    // Leather gives in the ankle.
    crease(pen, [[x(1.02, 88), 87], [x(0.8, 90), 90], [x(0.5, 90), 90.4]], s, 2, -1, { line: 0.8, lit: 0.9 });
    crease(pen, [[x(1.02, 93), 93], [x(0.78, 95.4), 95.4], [x(0.52, 95), 95]], s, 1.8, -1, { line: 0.75, lit: 0.7 });
    crease(pen, [[x(0, 91), 91], [x(0.22, 93), 93], [x(0.42, 92.6), 92.6]], s, 1.5, 1, { line: 0.65 });
    crease(pen, [[x(1, 80), 80], [x(0.84, 82.4), 82.4], [x(0.7, 82), 82]], s, 1.3, 1, { line: 0.55 });
    // A streak of light down the shin.
    pen.line([[x(0.8, top + 10), top + 10], [x(0.8, 76), 76], [x(0.82, 84), 84]], 1.5, { color: s.light, alpha: 0.85, taper: [0.1, 0.1] });
    cut.shaft?.(pen, shape, c);
    if (cut.edge !== 'fold') pen.stitch(lip.map(([px, py, k]): P => [px, py + 1.7, k ?? 0]), s.light, 1, 0.8, 0.42);
    // Pull strap.
    pen.crescent(shape, s.rim, -0.8, 0.4, 0.55);
  });
  pen.form([[x(0.1, top) - 1.3, top - 2.6], [x(0.1, top) + 1.5, top - 3], [x(0.1, top) + 1.9, top + 7.4, 1], [x(0.1, top) - 1.1, top + 7.6, 1]], t, { depth: 0.9, outline: 0.7, rim: 0.3 });
  grime(pen, shape, { x: -16, y: 76, w: 32, h: 32 }, '#b59a6b', 60 * cut.wear);
  ink(pen, shape, 1.95, { color: s.line, keep: (_, y) => (y > 100 ? 0 : 1) });
}

function drawFoot(c: Costume, side: 'N' | 'F', t: Tone, s: Tone, metal: Tone, cut: BootCut): void {
  const pen = c.pen(`foot${side}`, 'boots');
  const { ctx } = pen;
  const k = c.body.female ? 0.97 : 1.09;
  ctx.save();
  // Whatever their size, they stand on the ground.
  ctx.translate(0, 9 * (1 - k));
  ctx.scale(k, k);
  const upper = pen.curve(FOOT[cut.toe]);
  const sole = tone('#3a2a1e');
  if (cut.toe !== 'soft') {
    pen.form([[-8.3, 5.4, 1], [1.4, 6.6, 1], [0.6, 9.4 + cut.heel * 0.2, 1], [-7.6, 9.4 + cut.heel * 0.2, 1]], sole, { depth: 1, outline: 1.1, rim: 0.3 });
    pen.line([[-7.9, 7.2], [0.9, 8]], 0.5, { color: sole.line, alpha: 0.8 });
    const tip = FOOT[cut.toe][6]!;
    pen.form([[0.8, 7, 1], [8, 6.6], [16, 7.6], [tip[0] - 1.4, 7.4], [tip[0] + 0.7, 7, 1], [tip[0] - 0.4, 9.2, 1], [15, 9.3], [8, 8.4], [1, 8.4, 1]], sole, { depth: 0.8, outline: 1.1, rim: 0.4 });
  }
  pen.fill(upper, t.base);
  pen.inside(upper, () => {
    pen.fill([[-20, -12, 1], [-1.4, -12, 1], [-2, -4], [1.4, 1], [8, 3.8], [16, 5.2], [22, 6.4], [30, 7.4, 1], [30, 14, 1], [-20, 14, 1]], t.shade);
    pen.fill([[-20, -12, 1], [-5, -12, 1], [-5.6, -3], [-3.4, 3.4], [6, 6.2], [18, 7.2], [30, 8.2, 1], [30, 14, 1], [-20, 14, 1]], t.deep, 0.85);
    // Creases where the foot bends, the heel counter, the shine on the toe.
    crease(pen, [[7.4, -4.6], [5, -2], [1.4, -1.4]], t, 1.8, -1, { line: 0.75, lit: 0.8 });
    crease(pen, [[11.4, -1.2], [9.4, 2], [6.4, 3.4]], t, 1.5, -1, { line: 0.65, lit: 0.7 });
    crease(pen, [[14.4, 0.2], [13, 3], [10.8, 4.6]], t, 1.2, -1, { line: 0.55 });
    pen.line([[-3.6, -3], [-1.6, 2], [-1.2, 8]], 0.75, { color: t.line, taper: [0.5, 0.8] });
    pen.stitch([[-2.6, -3], [-0.6, 2], [-0.2, 8]], t.light, 0.9, 0.8, 0.36);
    pen.line([[18.4, 2.8], [21.4, 3.6], [23.6, 5]], 1.3, { color: t.rim, alpha: 0.4 + cut.gloss * 0.5, taper: [0.1, 0.1] });
    cut.vamp?.(pen, upper);
    if (cut.wear > 0.3) { stain(pen, 20, 5.6, 3.4, '#b59a6b', 0.2 * cut.wear); for (let i = 0; i < 5; i++) { const x = pen.rng.range(12, 23); const y = pen.rng.range(2.4, 6); pen.line([[x, y], [x + pen.rng.range(1.4, 3.4), y + pen.rng.range(-0.6, 0.9)]], 0.42, { color: t.rim, alpha: 0.6 * cut.wear }); } }
    pen.crescent(upper, t.rim, -0.6, 0.8, 0.55);
  });
  grime(pen, upper, { x: -9, y: 1, w: 38, h: 9 }, '#b59a6b', 60 * cut.wear);
  ink(pen, upper, 1.8, { color: t.line, keep: (_, y) => (y < -7.4 ? 0 : 1) });
  if (cut.spur) {
    const m = tone(cut.spur, 0.8);
    // Heel band, shank and rowel, and the strap over the instep.
    pen.line([[8.6, -2.4], [3, 1.4], [-3, 3], [-8.4, 3]], 1.9, { color: s.line, taper: [0.8, 1] });
    pen.line([[8.6, -2.6], [3, 1.1], [-3, 2.7], [-8.2, 2.7]], 1.2, { color: s.base, taper: [0.8, 1] });
    pen.form([[-7.6, 1.2, 1], [-13.4, 2.4], [-13.4, 4], [-7.6, 4.2, 1]], m, { depth: 0.6, outline: 0.7, rim: 0.4 });
    const star: P[] = Array.from({ length: 16 }, (_, i): P => { const a = (i / 16) * Math.PI * 2; const r = i % 2 ? 1.5 : 3.7; return [-14.4 + Math.cos(a) * r, 3.4 + Math.sin(a) * r, 1]; });
    pen.form(star, m, { depth: 0.8, outline: 0.7, rim: 0.5 });
    stud(pen, -14.4, 3.4, 0.8, m, 0.3);
    stud(pen, 5, 0.2, 1.2, m, 0.4);
  } else if (metal && cut.toe === 'square') stud(pen, -4.4, 0.6, 0.9, metal, 0.3);
  ctx.restore();
}

export const BOOTS: Record<string, Painter> = {
  plain: (c, item) => paintBoots(c, item.colors, { top: 0, toe: 'round', heel: 1, wear: 1, gloss: 0.1 }),
  spurred: (c, item) => paintBoots(c, item.colors, { top: 68, toe: 'round', heel: 2, edge: 'scallop', spur: item.colors[2]!, wear: 0.8, gloss: 0.25 }),
  twotone: (c, item) => paintBoots(c, item.colors, { top: 60, toe: 'point', heel: 2, edge: 'scallop', wear: 0.2, gloss: 0.45, shaft: (pen) => { const d = tone(item.colors[0]!).base; for (const k of [0, 2.4]) pen.line([[-6 + k * 0.4, 78 - k], [-4, 70 - k], [1, 66 - k], [4.6, 71 - k], [1, 76 - k], [-2, 72 - k]], 0.95, { color: d }); }, vamp: (pen) => { pen.line([[12, 0.6], [14.6, 3], [14, 6.6]], 0.8, { color: item.colors[1]! }); pen.line([[16.4, 2.6], [18.6, 4.4], [21.4, 4.4]], 0.8, { color: item.colors[1]! }); } }),
  snake: (c, item) => paintBoots(c, item.colors, { top: 61, toe: 'point', heel: 2, edge: 'scallop', wear: 0.1, gloss: 0.5, shaft: (pen) => scales(pen, -14, 58, 28, 50, item.colors[1]!), vamp: (pen) => scales(pen, -9, -9, 40, 19, item.colors[1]!) }),
  moccasin: (c, item) => paintBoots(c, item.colors, { top: 60, toe: 'soft', heel: 0, edge: 'straight', wear: 0.5, gloss: 0, shaft: (pen) => { for (const y of [66, 76, 86, 95]) { pen.line([[-12, y], [0, y + 2.4], [12, y - 0.6]], 1.4, { color: item.colors[2]!, taper: [1, 1] }); pen.line([[-12, y + 0.9], [0, y + 3.3], [12, y + 0.3]], 0.5, { color: INK, taper: [1, 1] }); } }, vamp: (pen) => { pen.stitch([[8, -1.6], [15, 2.4], [21, 4]], item.colors[2]!, 1.4, 1, 0.8); for (const x of [11, 14, 17]) stud(pen, x, 3.6, 0.7, tone('#4f9a94'), 0.3); } }),
  laced: (c, item) => paintBoots(c, item.colors, { top: 56, toe: 'round', heel: 1.4, edge: 'straight', wear: 0.4, gloss: 0.3, shaft: (pen, _s, cc) => { const b = cc.body.leg; const m = tone(item.colors[2]!, 0.8); for (let y = 60; y < 99; y += 4.4) { const [x0] = b.at(0.66, y); const [x1] = b.at(0.98, y); pen.line([[x0, y], [x1, y + 3.6]], 0.9, { color: '#c8b48c', taper: [1, 1] }); pen.line([[x1, y], [x0, y + 3.6]], 0.9, { color: '#a8946c', taper: [1, 1] }); stud(pen, x0, y, 0.65, m, 0.3); stud(pen, x1, y, 0.65, m, 0.3); } } }),
  silver: (c, item) => {
    paintBoots(c, item.colors, { top: 60, toe: 'point', heel: 2, edge: 'scallop', wear: 0, gloss: 0.9, spur: item.colors[2]!, shaft: (pen) => { for (const k of [0, 2]) pen.line([[-5, 80 - k], [-3, 70 - k], [2, 65 - k], [5, 71 - k], [2, 79 - k], [-1, 74 - k]], 0.8, { color: item.colors[2]! }); }, vamp: (pen) => { const m = tone(item.colors[2]!, 0.8); pen.form([[17.6, 1, 1], [16.6, 4.6], [17.8, 9, 1], [31, 9, 1], [31, 6.4], [25.4, 4.2]], m, { depth: 1.8, outline: 1.1, rim: 0.8 }); pen.line([[20, 5.4], [22, 4.4], [24, 6], [26, 5.6]], 0.6, { color: m.deep }); } });
  },
  riding: (c, item) => paintBoots(c, item.colors, { top: 60, toe: 'point', heel: 2, edge: 'scallop', wear: 0.35, gloss: 0.7 }),
};
/** Diamonds of snakeskin. */
export function scales(pen: Pen, x0: number, y0: number, w: number, h: number, dark: string): void {
  for (let y = y0, r = 0; y < y0 + h; y += 2.1, r++) for (let x = x0 + (r % 2) * 1.6; x < x0 + w; x += 3.2) pen.fill([[x - 1.3, y], [x, y - 1.4], [x + 1.3, y], [x, y + 1.4]], dark, r % 5 === 2 ? 0.95 : 0.42);
}
/** Shapes whose shaft is worn over the trousers. */
export const TALL_BOOTS: ReadonlySet<string> = new Set(['riding', 'twotone', 'snake', 'moccasin', 'laced', 'silver', 'spurred']);
