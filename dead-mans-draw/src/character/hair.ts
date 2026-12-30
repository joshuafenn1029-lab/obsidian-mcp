// Hair and beards. The colour is the person's. Hair is one layer laid over every expression; beards move with the jaw.

import type { P, Pen } from '../art/pen';
import { mix, tone, type Tone } from '../art/color';
import type { FaceShape } from '../rig/skeleton';
import { between, fur, ink, lock, strands } from './brush';
import type { Costume, RegionId } from './costume';
import { mapHead, mouth, type HeadMap } from './head';

/** One lock of hair: flat, shaded on the side away from the light, outlined, with a few strands in it. */
function tress(pen: Pen, line: P[], w0: number, w1: number, h: Tone, o: { outline?: number; tip?: number; lines?: number } = {}): void {
  const { outline = 0.9, tip = 0, lines = 2 } = o;
  const spine = pen.curve(line, false);
  const s = lock(spine, w0, w1, tip);
  // Behind the ear there is no sun.
  if ((line[0]?.[0] ?? 0) < -5) h = { ...h, base: h.shade, shade: h.deep, light: h.base };
  pen.fill(s, h.base);
  pen.inside(s, () => {
    pen.crescent(s, h.shade, w1 * 0.24, -w1 * 0.3);
    for (let i = 0; i < lines; i++) { const off = ((i + 0.5) / lines - 0.5) * w1 * 0.7; pen.line({ closed: false, pts: spine.pts.map((p) => ({ x: p.x + off, y: p.y })) }, 0.45, { color: i % 2 ? h.light : h.deep, alpha: 0.75, taper: [0.2, 0.05] }); }
  });
  if (outline > 0) ink(pen, s, outline, { color: h.line });
}

const NAPE: P = [-7.2, -8.2];
/** The hair that follows the skull. `v` lifts it off, `low` lets the nape grow. */
function capShape(v: number, o: { low?: number; side?: number; brow?: number } = {}): P[] {
  const { low = 0, side = 0, brow = 0 } = o;
  return [
    [NAPE[0], NAPE[1] + low], [-10.4 - v * 0.9, -13 + low * 0.4], [-11.5 - v, -21], [-10 - v * 0.9, -29.4 - v * 0.4], [-4.4 - v * 0.3, -34.8 - v * 0.9], [3.6, -36.4 - v], [10.6 + v * 0.3, -33.8 - v * 0.7], [14.3 + v * 0.35, -29 + brow * 0.6],
    [12.4, -28.6 + brow, 1], [8.8, -28.8 + brow], [5.4, -27.6 + brow * 0.6], [3.4, -24.4], [2.3, -21.6, 1], [1.4, -18.4], [0.4, -14 + side], [-1.6, -12.8 + side, 1], [-2, -17], [-3.4, -21.4], [-6.2, -20.6], [-7, -15], [-6, -10],
  ];
}
function cap(pen: Pen, h: Tone, shape: P[], comb: (pen: Pen) => void, w = 1.55): void {
  const c = pen.curve(shape);
  pen.fill(c, h.base);
  pen.inside(c, () => {
    // Shade round the back and under the crown, a band of light where the skull turns to the sun.
    pen.fill([[-30, -50, 1], [-6.6, -50, 1], [-5.8, -34], [-7.6, -27], [-5.4, -22], [-3, -17], [0.4, -12], [-30, 4, 1]], h.shade);
    pen.fill([[-30, -50, 1], [-9.6, -50, 1], [-9.4, -26], [-8.2, -19], [-5.8, -14], [-5, 2], [-30, 4, 1]], h.deep, 0.8);
    pen.fill([[0.6, -34.6], [6.4, -35], [10.6, -32.4], [12.4, -29.4], [9.2, -31.4], [4.4, -32.6]], h.light, 0.75);
    comb(pen);
  });
  ink(pen, c, w, { color: h.line, keep: (x, y) => (x > -2.2 && x < 13 && y > -29.4 ? 0.55 : 1) });
}
const comb = (h: Tone, a: P[], b: P[], n: number, w = 0.5) => (pen: Pen): void => { strands(pen, a, b, n, w, h.deep, 0.8); strands(pen, a, b, Math.ceil(n * 0.45), w * 0.9, h.light, 0.7); };
/** From the hairline over the top to the back of the head, and from the temple round the ear: the way combed hair lies. */
const TOP: [P[], P[]] = [[[13, -29.4], [8, -35], [-2, -35.6], [-9.6, -29], [-11, -20], [-8.6, -10]], [[4, -26.4], [0, -29.6], [-5, -28], [-7, -22], [-7, -15], [-6.4, -9.4]]];
const backComb = (h: Tone, n = 15) => comb(h, TOP[0], TOP[1], n);

/** Loose hair falling behind the shoulders. */
function fall(c: Costume, h: Tone, len: number, wave: number): void {
  const pen = c.pen('hairBack', 'fall');
  const s: P[] = [[-8.4, -30], [-12.4, -20], [-13.4 - wave, -8], [-13 + wave, 2], [-14.4 - wave, len * 0.6], [-12.4, len, 1], [-9.8, len - 2.4], [-7.6, len + 1.2, 1], [-4.8, len - 3], [-2, len - 0.4, 1], [2, len * 0.6], [3, -2], [2, -18], [-2, -30]];
  const f = pen.curve(s);
  pen.fill(f, h.shade);
  pen.inside(f, () => {
    pen.fill([[-30, -40, 1], [-9.4, -40, 1], [-10, -8], [-9.4, 6], [-10.4, len + 4, 1], [-30, len + 4, 1]], h.deep);
    strands(pen, [[-9, -28], [-12.4, -10], [-12.4, len * 0.5], [-11.6, len]], [[0, -26], [1.6, -8], [0.6, len * 0.4], [-2, len]], 15, 0.55, h.line, 0.55);
    strands(pen, [[-9, -28], [-12.4, -10], [-12.4, len * 0.5], [-11.6, len]], [[0, -26], [1.6, -8], [0.6, len * 0.4], [-2, len]], 7, 0.55, h.base, 0.9);
  });
  ink(pen, f, 1.7, { color: h.line });
}

/** A plait on a tail region: links of rope between two outlines, tied at the end. */
function plait(c: Costume, region: RegionId, h: Tone, len: number, w: number): void {
  const pen = c.pen(region, 'plait');
  const n = Math.round(len / (w * 0.72));
  for (let i = 0; i < n; i++) {
    const y = (i / n) * len;
    const k = (1 - i / n) * 0.35 + 0.65;
    const r = w * k * 0.5;
    for (const s of i % 2 ? [1, -1] : [-1, 1]) {
      const link: P[] = [[s * r * 0.1, y - r * 0.9], [s * r * 1.05, y - r * 0.2], [s * r * 0.95, y + r * 0.85], [-s * r * 0.15, y + r * 1.5], [-s * r * 0.45, y + r * 0.5]];
      pen.form(link, h, { depth: r * 0.5, core: r * 0.16, outline: 0.75, rim: 0.35 });
      pen.line([[s * r * 0.3, y - r * 0.4], [s * r * 0.6, y + r * 0.3], [0, y + r]], 0.4, { color: h.deep, alpha: 0.8 });
    }
  }
  for (let i = 0; i < 4; i++) tress(pen, [[0, len - 1], [(i - 1.5) * 0.9, len + 4], [(i - 1.5) * 1.6, len + 8 - Math.abs(i - 1.5)]], 1.6, 1.8, h, { outline: 0.6, lines: 0 });
  const tie = tone('#5b3d27');
  pen.form([[-w * 0.36, len - 1.6, 1], [w * 0.36, len - 1.8, 1], [w * 0.34, len + 1.4, 1], [-w * 0.34, len + 1.6, 1]], tie, { depth: 0.8, outline: 0.7 });
}
function tailOf(c: Costume, region: RegionId, h: Tone, len: number, w: number): void {
  const pen = c.pen(region, 'tail');
  for (const [dx, k, lw] of [[-1.8, 0.86, 0.6], [1.9, 0.8, 0.6], [0, 1, 1]] as const) tress(pen, [[dx * 0.4, -3], [dx * 1.3, len * 0.34], [dx * 1.7, len * 0.7], [dx * 0.8, len * k]], w * 0.5 * lw + 1.4, w * lw, h, { lines: 5 });
  pen.form([[-w * 0.3, -2.4, 1], [w * 0.3, -2.4, 1], [w * 0.32, 1, 1], [-w * 0.32, 1, 1]], tone('#5b3d27'), { depth: 0.8, outline: 0.7 });
}

type HairPainter = (c: Costume, pen: Pen, h: Tone) => void;
export const HAIR: Record<string, HairPainter> = {
  short: (_c, pen, h) => cap(pen, h, capShape(0.3), (p) => { for (let i = 0; i < 46; i++) { const a = p.rng.range(2.4, 5.6); const r = p.rng.range(0.55, 1); const x = Math.cos(a) * 12 * r + 1; const y = -23 + Math.sin(a) * 13 * r; p.line([[x, y], [x + Math.cos(a) * 0.5 - 0.8, y + 1.7]], 0.42, { color: p.rng.chance(0.3) ? h.light : h.deep, alpha: 0.75 }); } }),
  side: (_c, pen, h) => {
    cap(pen, h, [...capShape(1, { side: 0.6 }).slice(0, 5), [2, -37.8], [9.4, -37.4], [14.6, -33.4], [15.4, -29.4], [12.6, -29.4, 1], [8.6, -30.4], [5.4, -28.6], ...capShape(1, { side: 0.6 }).slice(11)], (p) => {
      comb(h, [[2.6, -30.6], [8, -35.6], [12.8, -34], [15, -30]], [[4.6, -29], [8.4, -31.6], [11.6, -31], [13, -29.6]], 9)(p);
      comb(h, [[2, -32], [-5, -34], [-10.6, -27], [-11.4, -18], [-8.6, -10]], [[3, -27], [-1, -28], [-5.4, -25], [-6.6, -18], [-6.4, -10]], 12)(p);
      p.line([[4.6, -28.6], [2.4, -31.8], [-1.6, -34.6]], 0.8, { color: h.line });
    });
  },
  slick: (_c, pen, h) => { cap(pen, h, capShape(-0.2, { low: 1.8 }), (p) => { backComb(h, 20)(p); for (const t of [0.24, 0.5, 0.7]) p.line(between(TOP[0], TOP[1], t), 1, { color: h.rim, alpha: 0.5, taper: [0.05, 0.05] }); }); },
  shaggy: (_c, pen, h) => {
    for (const [x, y, dx, l] of [[-8.4, -13, -3, 10], [-6.2, -11, -1.6, 9.4], [-9.8, -18, -3.6, 9]] as const) tress(pen, [[x, y], [x + dx * 0.4, y + l * 0.5], [x + dx, y + l]], 3.4, 4, h);
    cap(pen, h, capShape(1.5, { low: 0.6 }), backComb(h, 14));
    // Over the ear, the temple and the forehead.
    for (const [x, y, dx, l, w] of [[-3.8, -22, -1.8, 9.6, 3.6], [-1, -23.4, 0.2, 10.8, 3.4], [2.4, -27, 0.4, 6.8, 3], [5.6, -30, 1, 6.6, 3.2], [8.8, -31, 2.4, 6, 3], [11.4, -31, 3, 4.8, 2.4]] as const) tress(pen, [[x, y], [x + dx * 0.2 - 0.9, y + l * 0.5], [x + dx, y + l]], w * 0.8, w, h, { outline: 0.8 });
  },
  long: (c, pen, h) => {
    fall(c, h, 21, 0.6);
    cap(pen, h, capShape(0.8, { low: 2 }), backComb(h, 16));
    tress(pen, [[0.6, -27], [-1.6, -20], [-1.8, -10], [-3.6, 2], [-2.6, 12]], 3.8, 5.2, h, { lines: 4, outline: 1 });
    tress(pen, [[-3.6, -26], [-6, -18], [-6.4, -8], [-8, 4], [-7.6, 15]], 4.4, 6.4, h, { lines: 5, outline: 1.1 });
  },
  tail: (c, pen, h) => {
    cap(pen, h, capShape(0.1, { low: 0.6 }), backComb(h, 18));
    tailOf(c, 'tailA', h, 27, 5.6);
    c.hang.tails.push({ region: 'tailA', bone: 'head', at: { x: -10, y: -14 }, length: 28, rest: 0.2, stiff: 0.5, behind: true });
    tress(pen, [[4.2, -27], [2.4, -22.4], [2.9, -17.6]], 1, 1.5, h, { outline: 0.55, lines: 0 });
  },
  braid: (c, pen, h) => {
    cap(pen, h, capShape(0.1, { low: 0.6 }), backComb(h, 18));
    plait(c, 'tailA', h, 46, 6.4);
    c.hang.tails.push({ region: 'tailA', bone: 'head', at: { x: -9.4, y: -11 }, length: 52, rest: 0.1, stiff: 0.35, behind: true });
  },
  twin: (c, pen, h) => {
    cap(pen, h, capShape(0.3, { low: 0.4 }), (p) => { comb(h, [[6.6, -29], [1, -34.8], [-6, -30], [-8, -18], [-6.4, -9.6]], [[5, -27.6], [1, -28], [-2.4, -24.6], [-4.4, -18], [-5.8, -10.4]], 14)(p); p.line([[7.4, -28.8], [5.4, -33], [0.4, -36.2]], 0.9, { color: h.line }); });
    for (const r of ['tailA', 'tailB'] as const) plait(c, r, h, 34, 5.4);
    c.hang.tails.push({ region: 'tailB', bone: 'head', at: { x: 9, y: -6 }, length: 40, rest: -0.05, stiff: 0.35, behind: true }, { region: 'tailA', bone: 'head', at: { x: -6.6, y: -10 }, length: 40, rest: 0.04, stiff: 0.35, behind: false });
  },
  bun: (c, pen, h) => {
    const back = c.pen('hairBack', 'bun');
    const bun = back.curve([[-9, -33.6], [-13.4, -34.4], [-17.4, -30.6], [-17.6, -25], [-14, -21.4], [-9.4, -22.4]]);
    back.form(bun, h, { depth: 3.4, outline: 1.6 });
    back.inside(bun, () => { for (let i = 0; i < 4; i++) back.line([[-9.4, -31.6 + i * 2], [-13.4, -32.6 + i * 2.6], [-16.4, -28 + i * 1.4], [-13, -23.4 + i * 0.3]], 0.6, { color: i % 2 ? h.light : h.deep }); });
    back.line([[-19, -34], [-8, -24]], 0.9, { color: '#c39a4a', taper: [1, 0.6], wobble: 0 });
    cap(pen, h, capShape(0.4), comb(h, [[13, -29], [6, -35.4], [-4, -35], [-10.6, -29]], [[1.6, -13.4], [-0.6, -19.6], [-5, -20], [-10.4, -25]], 18));
    tress(pen, [[1.6, -22], [0, -17], [1, -10.4]], 0.9, 1.4, h, { outline: 0.5, lines: 0 });
  },
  curls: (c, pen, h) => {
    const curl = (p: Pen, x: number, y: number, r: number, t: Tone) => {
      p.form([[x - r, y], [x - r * 0.6, y - r * 0.85], [x + r * 0.3, y - r], [x + r, y - r * 0.2], [x + r * 0.7, y + r * 0.8], [x - r * 0.3, y + r]], t, { depth: r * 0.42, core: r * 0.16, outline: 0.8, rim: 0.4 });
      p.line([[x + r * 0.5, y + r * 0.4], [x - r * 0.3, y + r * 0.4], [x - r * 0.4, y - r * 0.3], [x + r * 0.25, y - r * 0.35], [x + r * 0.2, y + r * 0.1]], 0.5, { color: t.line, alpha: 0.8 });
    };
    const b = c.pen('hairBack', 'curls');
    const dark = { ...h, base: h.shade, shade: h.deep };
    for (let i = 0; i < 24; i++) { const k = i / 24; curl(b, -10 + Math.sin(i * 2.4) * 5.6 + k * 2, -24 + k * 32, 3.6, dark); }
    cap(pen, h, capShape(0.6), () => undefined);
    for (const [x, y, r] of [[-11, -14, 3.4], [-12.4, -20.4, 3.6], [-11, -27, 3.8], [-6.6, -32.6, 3.8], [-0.6, -36, 3.8], [5.6, -36, 3.6], [11, -33, 3.2], [-7.4, -24, 3.4], [-2, -29.6, 3.6], [4, -31.4, 3.2], [9.4, -30.4, 2.6], [-4.4, -21.6, 3], [0, -25, 2.8], [-8.4, -9, 3.2], [-1.2, -19.4, 2.4], [-1, -14.6, 2.2]] as const) curl(pen, x, y, r, h);
  },
  wild: (c, pen, h) => {
    const b = c.pen('hairBack', 'wild');
    fur(b, [[2, -34], [-8, -33], [-12, -24], [-11, -12], [-7, -4]], 10, { ...h, base: h.shade }, { gap: 2, w: 3.6, lean: 0.4, side: -1, outline: 0.8 });
    cap(pen, h, capShape(1.2, { low: 0.8 }), backComb(h, 12));
    fur(pen, [[11, -32.6], [4, -36.4], [-4, -35.4], [-10, -30], [-12, -21], [-10.6, -11]], 7, h, { gap: 1.8, w: 3, lean: 0.5, side: -1, outline: 0.75 });
    for (const [x, y, dx, l] of [[-2.6, -23, -3.4, 8], [0.6, -24, -1, 8.4], [7, -30, 3.4, 4.4]] as const) tress(pen, [[x, y], [x + dx * 0.3, y + l * 0.55], [x + dx, y + l]], 2.4, 3, h, { outline: 0.75 });
  },
  balding: (c, pen, h) => {
    const s = c.skin;
    pen.fill([[2, -33.6], [8, -33], [10.4, -30.4], [5, -31], [0.6, -31.6]], s.rim, 0.55);
    for (let i = 0; i < 6; i++) pen.line([[7 - i * 1.6, -33.9 - i * 0.22], [1 - i, -35.4], [-6 - i * 0.6, -31.6 - i * 0.4]], 0.45, { color: h.base, alpha: 0.9 });
    cap(pen, h, [[-7.2, -7.6], [-11, -13], [-12.2, -20], [-11.4, -26], [-9, -28.6], [-6, -26.6], [-3, -24.6], [0.6, -23.6], [2.2, -21.8, 1], [1.4, -18], [0.2, -13], [-1.8, -12.4, 1], [-2, -17], [-3.4, -21.4], [-6.2, -20.6], [-7, -15], [-6, -10]], (p) => comb(h, [[-9.4, -28], [-11.6, -20], [-9, -9]], [[1, -22.6], [-3, -21.8], [-6.6, -10]], 13)(p), 1.2);
  },
  bald: (c, pen) => { const s = c.skin; pen.fill([[0.6, -33.8], [6, -33.6], [9.6, -31], [5.4, -31.2], [1, -31.8]], s.rim, 0.7); pen.hatch({ x: -11, y: -24, w: 9, h: 15 }, { angle: 1.2, gap: 1.1, w: 0.3, color: s.line, alpha: 0.24, length: 0.2, loose: 1, where: (x, y) => (((x + 1) / 11.6) ** 2 + ((y + 20) / 15) ** 2 < 0.94 ? 1 : 0) }); },
  crest: (c, pen, h) => {
    const s = c.skin;
    // Shaved sides, so the skull shows through a shadow of stubble.
    const sides = pen.curve(capShape(-0.5));
    pen.fill(sides, mix(s.shade, h.base, 0.4), 0.6);
    pen.inside(sides, () => pen.hatch({ x: -12, y: -36, w: 26, h: 28 }, { angle: 1.2, gap: 0.9, w: 0.3, color: h.line, alpha: 0.5, length: 0.12, loose: 1 }));
    const ridge: P[] = [[13.6, -29.6], [9.6, -34], [3, -36], [-4, -35.4], [-9.2, -30.6], [-11.4, -23], [-10.6, -15]];
    fur(pen, ridge, 9.4, h, { gap: 1.25, w: 3, lean: 0.75, side: -1, outline: 0.7 });
    fur(pen, ridge, 5.4, h, { gap: 1.7, w: 2.6, lean: 0.55, side: -1, outline: 0.55 });
    pen.line(ridge, 2.6, { color: h.shade, taper: [0.4, 0.4] });
  },
};

/* ------------------------------------------------------------------- beards */

type BeardPainter = (pen: Pen, m: HeadMap, h: Tone, c: Costume, variant: string) => void;
/** Outline of a beard that follows the jaw: `out` is how far it stands off, `chin` how far it hangs. */
function beardShape(m: HeadMap, out: number, chin: number): P[] {
  const [, corner, mid, near, bottom, , side, cheek] = m.jawLine as [P, P, P, P, P, P, P, P];
  return [
    [0.6, -14.6, 1], [1.6, -11.6], [4, -8.8], [7, -8.3], [10.4, -9], [13.4, -8.3], [14.8, -9.4, 1],
    [cheek[0] + out * 0.6, cheek[1]], [side[0] + out, side[1] + 0.6], [bottom[0] + 4.2 + out * 0.4, bottom[1] + chin * 0.45], [bottom[0] + 0.6, bottom[1] + chin], [near[0] - 0.4, near[1] + chin * 0.72], [mid[0] - out * 0.5, mid[1] + out * 1.1], [corner[0] - out * 0.8, corner[1] + out * 0.4], [-4.6 - out * 0.3, -11], [-1.8, -14.4, 1],
  ];
}
function hairy(pen: Pen, shape: P[], h: Tone, tips: number, m: HeadMap): void {
  const c = pen.curve(shape);
  pen.fill(c, h.base);
  const [bx, by] = m.chin;
  pen.inside(c, () => {
    pen.fill([[-20, -20, 1], [0, -16, 1], [2.6, -9], [5, -4], [bx - 3, by - 1], [bx - 2, by + 30, 1], [-20, by + 30, 1]], h.shade);
    pen.fill([[-20, -20, 1], [-2.4, -16, 1], [-0.4, -7], [bx - 6, by], [bx - 6, by + 30, 1], [-20, by + 30, 1]], h.deep, 0.8);
    pen.fill([[m.mouthM[0] - 3, m.mouthM[1] + 1.6], [m.mouthM[0] + 1.6, m.mouthM[1] + 1.6], [m.mouthM[0] + 0.8, m.mouthM[1] + 3.4], [m.mouthM[0] - 2, m.mouthM[1] + 3.2]], h.deep, 0.7);
    for (let i = 0; i < 44; i++) { const x = pen.rng.range(-4, 15); const y = pen.rng.range(-12, by + tips); const lean = (x - bx) * 0.12; pen.line([[x, y], [x + lean * 0.4, y + 2], [x + lean, y + 3.8]], 0.46, { color: pen.rng.chance(0.35) ? h.light : h.line, alpha: 0.6, taper: [0.5, 0.05] }); }
  });
  ink(pen, c, 1.35, { color: h.line, keep: (x, y) => (y < -8 && x > 0.8 && x < 14.4 ? 0.3 : 1) });
}
/** Two halves of a moustache under the nose. `ends` are where the tips go. */
function tash(pen: Pen, m: HeadMap, h: Tone, thick: number, near: P[], far: P[]): void {
  const [bx, by] = m.noseBase;
  tress(pen, [[bx - 0.9, by + 1.1], ...far], thick * 0.8, thick * 0.95, h, { outline: 0.75, lines: 2 });
  tress(pen, [[bx - 0.3, by + 1], ...near], thick, thick * 1.25, h, { outline: 0.9, lines: 3 });
}
export const BEARDS: Record<string, BeardPainter> = {
  stubble: (pen, m, h, c) => {
    const s = pen.curve(beardShape(m, -0.4, -0.2));
    pen.fill(s, mix(c.skin.shade, h.base, 0.5), 0.34);
    pen.inside(s, () => { for (let i = 0; i < 170; i++) { const x = pen.rng.range(-4, 15); const y = pen.rng.range(-13, m.chin[1] + 1); pen.line([[x, y], [x + 0.15, y + 0.75]], 0.34, { color: h.line, alpha: 0.7, taper: [0.8, 0.4] }); } });
  },
  moustache: (pen, m, h) => { const [nx, ny] = m.mouthN; const [fx, fy] = m.mouthF; tash(pen, m, h, 2.3, [[lerpP(m, 0.5)[0], ny - 1.9], [nx - 0.3, ny - 0.3], [nx - 0.9, ny + 1.3]], [[fx + 0.2, fy - 1.3], [fx + 0.9, fy + 0.6]]); },
  handlebar: (pen, m, h) => { const [nx, ny] = m.mouthN; const [fx, fy] = m.mouthF; tash(pen, m, h, 2.3, [[lerpP(m, 0.5)[0], ny - 1.9], [nx - 0.6, ny - 0.1], [nx - 3.4, ny - 0.1], [nx - 4.9, ny - 2.2], [nx - 3.6, ny - 3.4]], [[fx + 0.4, fy - 1.1], [fx + 2.6, fy - 0.6], [fx + 3.7, fy - 2.5], [fx + 2.6, fy - 3.3]]); },
  walrus: (pen, m, h) => {
    const [nx, ny] = m.mouthN; const [fx, fy] = m.mouthF; const [bx, by] = m.noseBase;
    for (let i = 0; i < 8; i++) { const k = i / 7; const x = nx - 1.6 + (fx - nx + 2.6) * k; tress(pen, [[bx - 1.4 + k * 1.6, by + 0.8], [x * 0.8 + bx * 0.2, by + 2.2], [x, (k < 0.6 ? ny : fy) + 2.7 - Math.abs(k - 0.5) * 1.4]], 1.6, 2.5, h, { outline: 0.75, lines: 1 }); }
  },
  goatee: (pen, m, h) => {
    const [cx, cy] = m.chin; const [mx, my] = m.mouthM;
    hairy(pen, [[mx - 3, my + 2], [mx, my + 1.7], [mx + 1.9, my + 2], [cx + 3.4, cy - 0.6], [cx + 1.6, cy + 3.4], [cx - 0.4, cy + 6.4, 1], [cx - 2.6, cy + 2.8], [cx - 3.8, cy - 0.8]], h, 6, m);
  },
  vandyke: (pen, m, h) => {
    const [cx, cy] = m.chin; const [mx, my] = m.mouthM;
    hairy(pen, [[mx - 1.6, my + 1.7], [mx + 1, my + 1.7], [cx + 2.2, cy - 0.4], [cx + 0.8, cy + 3.6], [cx + 0.2, cy + 7.8, 1], [cx - 1.6, cy + 3], [cx - 2.6, cy - 0.6]], h, 7, m);
    const [nx, ny] = m.mouthN; const [fx, fy] = m.mouthF;
    tash(pen, m, h, 1.6, [[lerpP(m, 0.5)[0], ny - 1.7], [nx - 0.8, ny - 0.5], [nx - 2.8, ny - 1.5]], [[fx + 0.5, fy - 1], [fx + 2.2, fy - 1.9]]);
  },
  beard: (pen, m, h, _c, variant) => {
    const long = variant === 'long';
    const [cx, cy] = m.chin;
    if (long) {
      for (const [dx, l, lean] of [[4.6, 11, 1], [-6, 12, -1.4], [2.6, 17, 0.8], [-3.6, 18, -0.6], [-0.4, 21, 0.4]] as const) tress(pen, [[cx + dx * 0.9, cy - 3], [cx + dx * 1.15, cy + l * 0.45], [cx + dx * 0.7 + lean, cy + l]], 6, 7, h, { lines: 5, outline: 1.1 });
    }
    hairy(pen, beardShape(m, long ? 1.9 : 1.5, long ? 6 : 4.2), h, long ? 6 : 4, m);
    const [nx, ny] = m.mouthN; const [fx, fy] = m.mouthF;
    tash(pen, m, h, 2.2, [[lerpP(m, 0.5)[0], ny - 1.9], [nx - 0.4, ny + 0.2], [nx - 1, ny + 2.4]], [[fx + 0.3, fy - 1], [fx + 0.7, fy + 1.6]]);
  },
  chops: (pen, m, h) => {
    const [, corner, mid, near] = m.jawLine as [P, P, P, P];
    hairy(pen, [[0.8, -15.4, 1], [2.4, -11.4], [5.2, -8.4], [6.6, -5.6], [5.4, -2.6], [near[0] - 1.6, near[1] + 1.2], [mid[0], mid[1] + 1.8], [corner[0] - 1.6, corner[1] + 1], [-5.4, -10], [-2, -15.2, 1]], h, 1, m);
    const [nx, ny] = m.mouthN; const [fx, fy] = m.mouthF;
    tash(pen, m, h, 1.9, [[lerpP(m, 0.5)[0], ny - 1.8], [nx - 0.6, ny - 0.8], [5.4, ny - 0.8]], [[fx + 0.4, fy - 1], [fx + 1.3, fy - 1.4]]);
  },
};
const lerpP = (m: HeadMap, t: number): [number, number] => [m.mouthN[0] + (m.noseBase[0] - m.mouthN[0]) * t, m.mouthN[1] + (m.noseBase[1] - m.mouthN[1]) * t];

export function paintBeard(c: Costume, shape: FaceShape): void {
  const item = c.wears('facialHair');
  const paint = item && BEARDS[item.shape];
  if (!item || !paint) return;
  const pen = c.pen(`head.${shape}`, 'beard');
  const m = mapHead(c, shape);
  paint(pen, m, c.hair, c, item.id.slice(item.id.indexOf('-') + 1));
  // The mouth shows through all but the walrus.
  if (item.shape === 'beard') mouth(pen, m, c.skin, shape);
}
/** Painted once and laid over every expression. */
export function paintHair(c: Costume): void { const item = c.wears('hair'); (HAIR[item?.shape ?? 'short'] ?? HAIR.short!)(c, c.pen('hairFront', 'hair'), c.hair); }

