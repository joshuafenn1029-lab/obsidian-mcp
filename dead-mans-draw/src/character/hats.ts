// Hats and what is stuck in their bands. Head space, facing right; the band sits from (-13,-28.6) at the back to (17,-29.4) in front.
import { TAU } from '../core/math';
import type { Curve, P, Pen } from '../art/pen';
import { INK, mix, tone, type Tone } from '../art/color';
import { cartridge, crease, fur, gleam, grime, ink, lens, stain, stud } from './brush';
import { Costume, type Painter } from './costume';

interface Cut {
  /** Outline of the crown from the back of the band over the top to the front of it. */
  crown: P[];
  /** 'curl': the near side is rolled up and we see its outside. 'flat': we look a little down on it. */
  brim: 'curl' | 'flat' | 'none';
  back: [number, number]; front: [number, number];
  /** Flat: how deep the ellipse is. Curl: how high the roll stands. */
  dip: number;
  creases: [P[], 1 | -1, number][];
  band: number;
  wear?: number;
  gloss?: number;
  cloth?: (pen: Pen, shape: Curve) => void;
  /** Ragged edge. */
  frayed?: number;
  edge?: string;
}
const BACK: P = [-13, -28.4, 1];
const FRONT: P = [17, -29.4, 1];
/** The near edge of the band, seen as a shallow arc. */
const arc = (dy: number, k = 1): P[] => [[16.8 * k + 2 * (1 - k), -29.4 - dy], [11, -27.2 - dy], [3, -26 - dy], [-6, -26.6 - dy], [-12.8 * k + 2 * (1 - k), -28.4 - dy]];

function build(c: Costume, colors: string[], cut: Cut): { pen: Pen; felt: Tone; band: Tone; metal: Tone; crown: Curve } {
  const pen = c.pen('hat', 'hat');
  const felt = tone(colors[0]!, cut.gloss ?? 0);
  const bandT = tone(colors[1] ?? '#2b2426', 0.15);
  const metal = tone(colors[2] ?? '#c39a4a', 0.7);
  const { ctx } = pen;
  // Pulled down a little over the eyes.
  ctx.translate(2, -28); ctx.rotate(0.05); ctx.translate(-2, 28);
  const [bx, by] = cut.back;
  const [fx, fy] = cut.front;
  const rough = (p: P[]): P[] => (cut.frayed ? p.map(([x, y, k]): P => [x + pen.rng.range(-1, 1) * cut.frayed!, y + pen.rng.range(-1, 1) * cut.frayed! * 0.7, k ?? 0]) : p);
  if (cut.brim !== 'none') {
    const near = cut.brim === 'flat' ? -28.6 + cut.dip : -24.2;
    const far = cut.brim === 'flat' ? -29.6 - cut.dip * 0.8 : -33;
    const whole = pen.curve(rough([[bx, by, 0], [bx * 0.68, by + (near - by) * 0.66], [-8, near - 0.5], [3, near], [13, near + 0.1], [fx * 0.72, fy + (near - fy) * 0.62], [fx, fy, 0], [fx * 0.75, far + (fy - far) * 0.2], [3, far], [bx * 0.7, far + (by - far) * 0.2]]));
    pen.fill(whole, felt.base);
    pen.inside(whole, () => {
      cut.cloth?.(pen, whole);
      pen.fill([[bx - 6, far - 9, 1], [-9, far - 9, 1], [-14, -27], [-5, near + 6, 1], [bx - 6, near + 6, 1]], felt.shade);
      // What the crown throws on the brim.
      pen.fill([[-22, -30], [-12, -31], [4, -27.4], [15, -28.4], [10, -25.4], [0, -24.6], [-13, -25.2]], felt.deep, 0.7);
      pen.line([[bx * 0.8, by + 0.8], [-6, near - 1], [6, near - 0.8], [fx * 0.84, fy + 1.5]], 0.8, { color: felt.light, alpha: 0.8, taper: [0.1, 0.1] });
      pen.crescent(whole, felt.deep, 0, -1.2);
    });
    ink(pen, whole, 1.9, { color: felt.line });
    if (cut.edge) pen.line([[bx, by], [bx * 0.68, by + (near - by) * 0.66], [-8, near - 0.7], [3, near - 0.2], [13, near - 0.1], [fx * 0.72, fy + (near - fy) * 0.62], [fx, fy]], 1.25, { color: cut.edge, taper: [0.3, 0.3] });
  }
  const crown = pen.curve([BACK, ...cut.crown, FRONT, ...arc(0).slice(1, -1)]);
  pen.fill(crown, felt.base);
  pen.inside(crown, () => {
    cut.cloth?.(pen, crown);
    pen.fill([[-40, -90, 1], [-4, -90, 1], [-5.4, -60], [-6.4, -48], [-4.4, -40], [-7, -34], [-6, -24, 1], [-40, -24, 1]], felt.shade);
    pen.fill([[-40, -90, 1], [-10, -90, 1], [-10.4, -50], [-9.6, -40], [-11, -33], [-10.4, -24, 1], [-40, -24, 1]], felt.deep, 0.8);
    for (const [line, side, w] of cut.creases) crease(pen, line, felt, w, side, { line: 0.85, lit: w * 0.42 });
    pen.crescent(crown, felt.rim, -1, 0.8, 0.7);
    pen.hatch({ x: -14, y: -48, w: 12, h: 22 }, { angle: 1.05, gap: 1.7, w: 0.42, color: felt.line, alpha: 0.32, length: 0.55, loose: 0.8 });
  });
  if (cut.band > 0) {
    const h = cut.band;
    const b = pen.curve([...arc(0), ...arc(h).reverse()].map(([x, y], i): P => [x, y, i === 0 || i === 4 || i === 5 || i === 9 ? 1 : 0]));
    pen.inside(crown, () => {
      pen.fill(b, bandT.base);
      pen.inside(b, () => { pen.fill([[-20, -50, 1], [-6, -50, 1], [-5, -20, 1], [-20, -20, 1]], bandT.shade); pen.crescent(b, bandT.deep, 0, -h * 0.3); pen.line(arc(h * 0.72), 0.5, { color: bandT.light, alpha: 0.7 }); });
      ink(pen, b, 0.95, { color: INK });
    });
  }
  ink(pen, crown, 1.95, { color: felt.line, keep: (x, y) => (y > -27.9 && x > -11 && x < 15.6 ? 0.3 : 1) });
  if (cut.brim === 'curl') {
    // The near brim, rolled up against the crown.
    const r = cut.dip;
    const roll = pen.curve(rough([[bx, by], [bx * 0.7, by + 3.6], [-9, -24.6], [2, -23.4], [13, -23.8], [fx * 0.74, fy + 3.6], [fx, fy], [fx * 0.66, -28.6 - r * 0.5], [10, -27 - r * 0.82], [0, -26.4 - r], [-9, -27.2 - r * 0.86], [bx * 0.66, by - r * 0.32]]));
    const under = { ...felt, base: mix(felt.base, felt.shade, 0.3) };
    pen.fill(roll, under.base);
    pen.inside(roll, () => {
      cut.cloth?.(pen, roll);
      pen.fill([[bx - 5, by - 14, 1], [-7, -44, 1], [-9, -30], [-3, -26.6], [10, -25.4], [fx + 3, -26, 1], [fx + 3, -16, 1], [bx - 5, -16, 1]], felt.shade);
      pen.fill([[bx - 5, by - 14, 1], [-16, -40, 1], [-15, -28], [-4, -24.8], [12, -24.4], [fx, -25, 1], [fx, -16, 1], [bx - 5, -16, 1]], felt.deep, 0.75);
      pen.hatch({ x: bx, y: -32, w: 26, h: 9 }, { angle: 0.7, gap: 1.6, w: 0.4, color: felt.line, alpha: 0.4, length: 0.6 });
      pen.line([[fx * 0.7, -28.6 - r * 0.38], [10, -26.5 - r * 0.74], [0, -25.8 - r * 0.9], [-9, -26.7 - r * 0.76]], 0.8, { color: felt.light, taper: [0.2, 0.1] });
    });
    ink(pen, roll, 1.85, { color: felt.line });
    if (cut.edge) pen.line([[fx, fy], [fx * 0.66, -28.3 - r * 0.46], [10, -26.6 - r * 0.8], [0, -26 - r * 0.96], [-9, -26.8 - r * 0.84], [bx, by]], 1.2, { color: cut.edge, taper: [0.3, 0.3] });
  }
  const wear = cut.wear ?? 0.4;
  if (wear > 0) { pen.inside(crown, () => stain(pen, -4, -33, 6, felt.deep, 0.14 * wear)); grime(pen, crown, { x: -14, y: -44, w: 32, h: 18 }, '#c4a878', 40 * wear); }
  return { pen, felt, band: bandT, metal, crown };
}

/* the crowns several hats share */
const CATTLE: P[] = [[-13.6, -36], [-12, -45.4], [-8.4, -50.6], [-3.2, -51.6], [1.6, -49.2], [7.6, -52.4], [13, -50.2], [16, -43], [17.2, -36]];
const CATTLE_FOLDS: [P[], 1 | -1, number][] = [[[[1.6, -49.4], [-0.4, -45], [0.6, -39.6]], 1, 2.6], [[[11, -50.4], [9.4, -44], [11, -37.4]], 1, 2.4], [[[-7.4, -50], [-6, -44.6], [-7.4, -39]], -1, 1.8]];
const ROUND: P[] = [[-13.6, -37], [-10.8, -46.4], [-3, -50.6], [6.4, -50.8], [14, -46.6], [17.2, -37.4]];
const LOW: P[] = [[-13.8, -37], [-12.8, -43.2], [-6, -45.2], [2, -43.8], [10, -45.6], [16, -43.6], [17.4, -37]];
const STOVE = (top: number): P[] => [[-12.4, -42], [-13.8, top + 6], [-13.8, top + 1, 1], [-6, top - 0.4], [9, top - 1], [17.8, top - 0.2, 1], [18, top + 5], [16.4, -42]];
const weave = (t: string) => (pen: Pen, shape: Curve): void => { void shape; for (const a of [0.42, -0.5]) pen.hatch({ x: -34, y: -54, w: 72, h: 36 }, { angle: a, gap: 1.5, w: 0.36, color: t, alpha: 0.4, length: 1, loose: 0.15 }); };
const flower = (pen: Pen, x: number, y: number, r: number, t: Tone): void => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; pen.form([[x, y], [x + Math.cos(a - 0.5) * r * 0.8, y + Math.sin(a - 0.5) * r * 0.8], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 0.5) * r * 0.8, y + Math.sin(a + 0.5) * r * 0.8]], t, { depth: r * 0.25, outline: 0.65, rim: 0.3 }); } pen.line([[x - r * 0.3, y], [x, y - r * 0.35], [x + r * 0.3, y], [x, y + r * 0.25]], 0.7, { color: t.line }); };
const holes = (pen: Pen, at: [number, number][], light = '#f0d9a8'): void => { for (const [x, y] of at) { pen.fill([[x - 1.3, y], [x, y - 1.2], [x + 1.3, y + 0.1], [x, y + 1.3]], INK); pen.fill([[x - 0.4, y - 0.2], [x + 0.3, y - 0.5], [x + 0.6, y + 0.4]], light, 0.9); for (let i = 0; i < 5; i++) { const a = i * 1.3; pen.line([[x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2], [x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4]], 0.45, { color: INK }); } } };
const concho = (pen: Pen, x: number, y: number, r: number, m: Tone): void => { const n = 10; pen.form(Array.from({ length: n * 2 }, (_, i): P => { const a = (i / (n * 2)) * TAU; const q = i % 2 ? r * 0.86 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.92]; }), m, { depth: r * 0.35, outline: 0.75, rim: 0.5 }); stud(pen, x, y, r * 0.32, m, 0.3); };

export const HATS: Record<string, Painter> = {
  straw: (c, i) => {
    const worn = Costume.variant(i) === 'worn';
    const { pen, felt } = build(c, i.colors, { crown: [[-13.4, -35], [-12.6, -43], [-8, -48.4], [-1.6, -47.4], [4.6, -49.8], [11.6, -47.6], [16, -41], [17, -35]], brim: 'curl', back: [-28, -30.6], front: [31, -26.8], dip: 3.4, creases: [[[[-1.6, -47.6], [-2.6, -42.6], [-1, -38]], 1, 2.4], [[[11, -47.6], [9.6, -42], [11.4, -37]], 1, 1.8]], band: 3.6, wear: worn ? 1 : 0.4, cloth: weave(mix(i.colors[0]!, INK, 0.5)), frayed: worn ? 0.75 : 0.3 });
    // Broken straws at the edge, and a hole nobody mended.
    for (let k = 0; k < (worn ? 15 : 5); k++) { const x = pen.rng.range(-27, 29); const y = -24.6 - Math.abs(x) * 0.12; pen.line([[x, y], [x + pen.rng.range(-2.4, 2.4), y + pen.rng.range(1, 3)]], 0.55, { color: pen.rng.chance(0.5) ? felt.light : felt.shade, taper: [0.9, 0.3] }); }
    if (worn) { pen.fill([[5.6, -45.4, 1], [8.4, -44.6], [8, -42.4, 1], [5.4, -42.8]], felt.deep); pen.stitch([[5, -46], [9, -45]], felt.light, 1, 0.7, 0.5); }
  },
  cattleman: (c, i) => { const { pen, metal } = build(c, i.colors, { crown: CATTLE, brim: 'curl', back: [-28, -30.4], front: [32, -27.4], dip: 4.6, creases: CATTLE_FOLDS, band: 3.4, wear: i.rarity === 'rare' ? 0.1 : 0.6 }); stud(pen, 12.6, -30.4, 1.1, metal, 0.4); },
  plainsman: (c, i) => { build(c, i.colors, { crown: ROUND, brim: 'flat', back: [-27, -29.4], front: [32, -28.8], dip: 4.6, creases: [[[[3, -50], [1.6, -46.4], [3.4, -43]], 1, 1.6]], band: 3, wear: 0.5 }); },
  gambler: (c, i) => { const { pen, metal } = build(c, i.colors, { crown: LOW, brim: 'flat', back: [-27, -31], front: [31.4, -30.4], dip: 4.9, creases: [[[[-9, -43.4], [1, -41.6], [12, -43.6]], -1, 1.6]], band: 4.6, wear: 0.15, gloss: 0.2, edge: i.colors[2]! }); concho(pen, 11.4, -31.6, 1.9, metal); },
  bowler: (c, i) => { const { pen, felt } = build(c, i.colors, { crown: [[-13.8, -36], [-11.2, -45], [-4, -49.8], [6, -50.4], [14, -46], [17.4, -37]], brim: 'curl', back: [-20, -31.4], front: [24.6, -31.6], dip: 3, creases: Costume.variant(i) === 'brown' ? [[[[1, -48], [5, -45.6], [9.6, -46.6]], -1, 2]] : [], band: 3.6, wear: 0.3, gloss: 0.25 }); pen.line([[8.6, -47.4], [13, -43.6], [14.6, -38.6]], 1.3, { color: felt.rim, alpha: 0.6, taper: [0.1, 0.1] }); },
  stovepipe: (c, i) => { const { felt, pen } = build(c, i.colors, { crown: STOVE(-68), brim: 'curl', back: [-22, -31], front: [26.4, -31.4], dip: 3, creases: [[[[-6, -62], [3, -57.4], [13, -60]], -1, 2.6], [[[-8, -47], [2, -44.4], [14, -47.4]], -1, 2]], band: 4.6, wear: 0.9, gloss: 0.2 }); pen.line([[13.4, -64], [13, -52], [13.6, -39]], 1.4, { color: felt.rim, alpha: 0.45, taper: [0.1, 0.1] }); pen.form([[-9, -58, 1], [-3, -57, 1], [-3.6, -50.4, 1], [-9.4, -51, 1]], tone('#4a4038'), { depth: 1, outline: 0.8 }); pen.stitch([[-9.6, -58.6], [-2.4, -57.4], [-3, -50], [-10, -50.6]], '#a39d92', 1, 0.9, 0.5); },
  sombrero: (c, i) => {
    const silver = Costume.variant(i) === 'silver';
    const { pen } = build(c, i.colors, { crown: [[-13, -36], [-9.6, -48], [-4, -57], [2, -59.4], [8, -57], [13.6, -48], [17, -36]], brim: 'curl', back: [-45, -37], front: [50, -36], dip: 6.4, creases: [[[[2, -58], [0.6, -51], [2.4, -45]], 1, 2.2]], band: 4, wear: silver ? 0 : 0.5, edge: i.colors[2]! });
    const z = tone(i.colors[2]!, 0.4);
    pen.line(Array.from({ length: 22 }, (_, k): P => { const u = k / 21; return [-32 + u * 68, -26.9 - 5.2 * (2 * u - 1) ** 2 - (k % 2) * 1.9, 1]; }), 0.85, { color: z.base, taper: [0.8, 0.8] });
    if (silver) for (let k = 0; k < 7; k++) { const u = (k + 0.5) / 7; stud(pen, -32 + u * 68, -29.4 - 5.4 * (2 * u - 1) ** 2, 0.95, z, 0.35); }
    pen.line([[-6, -52], [-1.4, -48], [2.4, -52.6], [6.6, -48], [10.6, -51.6]], 0.9, { color: z.base });
  },
  slouch: (c, i) => { const { pen, metal } = build(c, i.colors, { crown: [[-13.8, -36], [-12.6, -43.6], [-7, -47.4], [0, -45], [7, -47.6], [14, -45.4], [17.2, -37]], brim: 'flat', back: [-28, -26], front: [31.4, -25.6], dip: 4.8, creases: [[[[-9, -45.4], [0, -42.6], [10, -45.4]], -1, 2.4], [[[10.6, -45], [9.4, -40], [11, -36]], 1, 1.8]], band: 2.4, wear: 0.9, frayed: 0.45 }); pen.line([[16, -31.8], [4, -28.4], [-11, -30.6]], 1.2, { color: metal.base, taper: [0.8, 0.8] }); for (const [x, y] of [[13.6, -29.4], [16.2, -29]] as const) { stud(pen, x, y, 1.1, metal, 0.4); for (let k = 0; k < 4; k++) pen.line([[x - 0.8 + k * 0.5, y + 1], [x - 1.2 + k * 0.8, y + 4]], 0.5, { color: metal.base, taper: [0.9, 0.6] }); } },
  preacher: (c, i) => { build(c, i.colors, { crown: [[-13.6, -36], [-12, -41.4], [-4, -43.4], [8, -43.6], [15.6, -41.6], [17.2, -36]], brim: 'flat', back: [-34, -29.4], front: [38.4, -29], dip: 4.9, creases: [], band: 3.4, wear: 0.3 }); },
  campaign: (c, i) => { const { pen, metal } = build(c, i.colors, { crown: [[-13.6, -36], [-10.8, -44], [-5, -50.6], [2, -55.4], [9.4, -50.6], [15.2, -44], [17.2, -36]], brim: 'flat', back: [-27, -29], front: [31.4, -28.6], dip: 4.4, creases: [[[[1.8, -54.6], [-1.6, -48], [-2, -41]], 1, 2.4], [[[3, -54], [7.4, -47.6], [8.6, -41]], 1, 2.6], [[[-3, -51], [-8, -45], [-9, -39]], -1, 1.8]], band: 2.8, wear: 0.5 }); stud(pen, 13.4, -30.6, 1.1, metal, 0.4); },
  tengallon: (c, i) => { const { pen, metal } = build(c, i.colors, { crown: [[-13.4, -38], [-14, -52], [-11, -60.4], [-4, -62.6], [2, -59.8], [8.4, -63.4], [15, -60.6], [18, -52], [17.4, -38]], brim: 'curl', back: [-33, -32.6], front: [37, -29.6], dip: 5.8, creases: [[[[2, -60], [0, -52], [1.4, -43]], 1, 3.2], [[[12.4, -60.6], [10.6, -52], [12.4, -42]], 1, 2.8], [[[-9, -60], [-7, -52], [-8.6, -44]], -1, 2.2]], band: 3.6, wear: 0.2 }); concho(pen, 11.6, -30.8, 2, metal); },
  kepi: (c, i) => {
    const { pen, metal, band } = build(c, i.colors, { crown: [[-13.4, -34], [-11.6, -40.6], [-4, -44], [6, -42.6], [14.4, -38.4, 1], [17.4, -34]], brim: 'none', back: [0, 0], front: [0, 0], dip: 0, creases: [[[[-9, -41], [0, -38], [13, -38.2]], -1, 2.2], [[[-3, -36], [4, -33.4], [12, -34]], -1, 1.5]], band: 5, wear: 0.9 });
    pen.line([[-11.4, -40.4], [-1, -40.4], [14.6, -38]], 0.8, { color: INK });
    pen.form([[6.4, -27.4], [17, -30, 1], [23.4, -28.4], [27, -24.6], [22, -24.4], [14, -25.4]], tone('#1f1b20', 0.8), { depth: 1.4, outline: 1.5, rim: 0.9 });
    pen.line([[17.4, -30.6], [8, -28.2], [-4, -27.8]], 1.1, { color: metal.base, taper: [0.8, 0.8] }); stud(pen, 6.8, -28.4, 1, metal, 0.4);
    for (const x of [9.6, 13.4]) pen.line([[x - 1.6, -36.6], [x + 1.6, -33.2]], 0.8, { color: metal.base, taper: [0.8, 0.8] }); void band;
  },
  engineer: (c, i) => {
    const stripes = (pen: Pen): void => { for (let x = -20; x < 24; x += 2.8) pen.line([[x * 0.86 + 1, -46], [x, -36], [x * 0.96, -26]], 0.85, { color: i.colors[1]!, alpha: 0.85, taper: [0.8, 0.8], wobble: 0 }); };
    const { pen, felt } = build(c, i.colors, { crown: [[-14.6, -33], [-15.6, -40], [-9, -45.6], [2, -46.8], [13, -45], [18.4, -39], [17.8, -33]], brim: 'none', back: [0, 0], front: [0, 0], dip: 0, creases: [[[[-10, -36], [-8, -40.6], [-4, -43]], 1, 1.8], [[[6, -34.6], [8, -40], [7, -44]], 1, 1.8], [[[14, -34], [14.6, -39], [12, -42.6]], 1, 1.5]], band: 4.2, wear: 0.9, cloth: stripes });
    pen.form([[7, -27.2], [17, -30, 1], [24.6, -28.8], [28, -25.4], [21, -24.4], [13, -25]], felt, { depth: 1.6, outline: 1.5 }); stud(pen, -1.4, -46.4, 1.2, felt, 0.6);
  },
  miner: (c, i) => {
    const { pen, metal } = build(c, i.colors, { crown: [[-14, -33], [-13.4, -39.6], [-7, -44], [3, -45], [12.6, -43], [17.4, -38], [17.4, -33]], brim: 'none', back: [0, 0], front: [0, 0], dip: 0, creases: [[[[-9, -39], [-1, -36.4], [6, -38]], -1, 2], [[[2, -44.4], [3, -40.4], [1.4, -36]], 1, 1.6]], band: 3, wear: 1 });
    pen.form([[8, -27], [17, -29.8, 1], [23.4, -28.4], [25.6, -25.6], [19, -24.6]], tone('#2b2023', 0.5), { depth: 1.4, outline: 1.4 });
    const iron = tone(i.colors[1]!, 0.6);
    pen.form([[13, -38, 1], [20.6, -38.6, 1], [20, -34.6], [15, -33.4], [12.6, -34.6]], iron, { depth: 1.2, outline: 1, rim: 0.5 });
    pen.form([[15.2, -46.4, 1], [18.8, -46.6, 1], [19, -38.4, 1], [15.4, -38.2, 1]], metal, { depth: 1, outline: 0.9 }); pen.line([[16, -44], [15.6, -40.6]], 0.8, { color: metal.shade });
    pen.fill([[17, -55], [19.4, -50.4], [18.6, -47], [16, -46.8], [14.8, -49.6]], '#e8884a'); pen.fill([[17, -52.6], [18.3, -49.6], [17.4, -47], [16, -48.8]], '#fff0c4');
  },
  fur: (c, i) => {
    const { pen, felt } = build(c, i.colors, { crown: [[-14.4, -34], [-13.4, -42], [-6, -47.4], [5, -48], [14, -44], [18, -36]], brim: 'none', back: [0, 0], front: [0, 0], dip: 0, creases: [], band: 0, wear: 0 });
    const d = tone(i.colors[1]!);
    fur(pen, [[17, -36], [13, -44], [4, -48], [-6, -47], [-13.6, -41], [-14.6, -32]], 3.4, felt, { gap: 1.3, w: 2.6, side: -1 });
    for (let k = 0; k < 40; k++) { const x = pen.rng.range(-12, 15); const y = pen.rng.range(-45, -31); pen.line([[x, y], [x - 1, y + 1.4], [x - 0.8, y + 3]], 0.55, { color: pen.rng.chance(0.4) ? felt.light : felt.line, alpha: 0.6 }); }
    fur(pen, [[-13.4, -30], [-4, -27.6], [7, -28], [17, -30.6]], 3.6, d, { gap: 1.1, w: 2.6, side: -1, lean: 0.3, droop: 1 });
    // Ear flap, and the tail of whoever it was.
    pen.form([[-9.6, -29], [0, -27], [0.8, -17], [-3.4, -11.4], [-7.6, -16]], d, { depth: 2, outline: 1.2 }); fur(pen, [[0.4, -25], [0.4, -17], [-3.4, -11.6], [-7.8, -16.4], [-9.4, -26]], 2.2, d, { gap: 1.4, w: 2 });
    for (let k = 0; k < 7; k++) { const y = -27 + k * 5; pen.form([[-13.4 - k * 0.7, y], [-9.4 - k * 0.5, y + 0.6], [-9.8 - k * 0.6, y + 6], [-15.6 - k * 0.7, y + 5.6]], k % 2 ? d : felt, { depth: 1.4, outline: 1 }); }
    fur(pen, [[-13.6, -27], [-17.4, -8], [-19.4, 8]], 2.4, felt, { gap: 1.6, w: 2.2 });
  },
  bonnet: (c, i) => {
    const pen = c.pen('hat', 'hat');
    const t = tone(i.colors[0]!); const r = tone(i.colors[1]!);
    c.hang.hatLine = { back: -3, front: -30 };
    // The curtain at the nape, the gathered crown, then the stiff poke round the face.
    pen.form([[-9, -14], [-15.6, -9], [-17, 1, 1], [-12, 3], [-6, 1.4], [-1.4, 2.4, 1], [-3, -8]], t, { depth: 3, outline: 1.6 });
    for (const x of [-13, -9.4, -5.6]) crease(pen, [[x + 2, -11], [x + 0.4, -5], [x, 1]], t, 1.7);
    const crown = pen.curve([[2, -38], [-6, -40], [-14, -35], [-17, -25], [-14.6, -14], [-6, -8.6], [2, -11]]);
    pen.form(crown, t, { depth: 5, outline: 1.9 });
    pen.inside(crown, () => { for (const [x, y] of [[-15, -30], [-16.6, -23], [-15, -16], [-10, -36.6]] as const) crease(pen, [[0, -24 + (y + 24) * 0.5], [x * 0.6, y + 1], [x, y]], t, 2.2); });
    const poke = pen.curve([[1.4, -10.4, 1], [-1.4, -20], [0, -32], [5, -39.6], [13, -39.4], [20, -33], [15.4, -32.4], [9, -33.4], [5, -28.6], [3.4, -20], [3.4, -11.4, 1]]);
    pen.form(poke, t, { depth: 3, outline: 1.9 });
    pen.inside(poke, () => { for (let k = 0; k < 7; k++) pen.line([[-1 + k * 2.6, -20 - k * 3], [2 + k * 2.6, -21 - k * 2.4]], 0.55, { color: t.line, alpha: 0.6 }); });
    pen.line([[1, -10.6], [-1.6, -20], [-0.2, -32], [5, -39.4]], 2, { color: r.base, taper: [0.8, 0.8] });
    pen.line([[2, -11], [5.4, -3], [9.4, 2.4]], 1.8, { color: r.base, taper: [0.8, 0.8] });
    pen.form([[9.4, 2.4], [5, 0.4], [4.4, 5], [9.4, 3.4], [14, 6], [14, 1.4]], r, { depth: 1, outline: 1 }); pen.line([[9, 3.4], [6.6, 9.6]], 1.8, { color: r.shade, taper: [0.8, 0.5] }); pen.line([[10, 3.4], [12, 10]], 1.8, { color: r.base, taper: [0.8, 0.5] });
  },
  jackal: (c, i) => {
    const { pen, felt } = build(c, i.colors, { crown: CATTLE, brim: 'curl', back: [-31, -28], front: [35, -26], dip: 4.4, creases: CATTLE_FOLDS, band: 3.8, wear: 1, frayed: 1.1 });
    const bone = tone(i.colors[2]!, 0.3); const hide = tone(i.colors[1]!);
    // Teeth in the band, roots tucked behind a strip of hide.
    for (let k = 0; k < 9; k++) { const u = k / 8; const x = -10 + u * 25; const y = -29.6 - (2 * u - 1) ** 2 * 2.2 + 0.4; const l = k % 3 === 1 ? 6 : 4.6; pen.form([[x - 1.2, y - 2.6, 1], [x + 1.2, y - 2.6, 1], [x + 0.7, y + l * 0.3], [x - 0.2, y + l * 0.62, 1], [x - 0.9, y + l * 0.2]], bone, { depth: 0.8, outline: 0.75, rim: 0.5 }); }
    pen.line([[-12, -33], [3, -31.4], [16.4, -33.6]], 1.7, { color: hide.base, taper: [0.8, 0.8] });
    fur(pen, [[-12.4, -33], [-11, -37]], 5, hide, { gap: 1, w: 2, side: -1 });
    holes(pen, [[6.4, -43]]); pen.fill([[-24, -28.4, 1], [-21.4, -31.4, 1], [-19.6, -27.8, 1]], INK, 0.85); void felt;
  },
  matron: (c, i) => {
    const { pen } = build(c, i.colors, { crown: [[-13.4, -35], [-12.6, -41], [-6, -43.6], [8, -44], [15.4, -41.6], [17, -35]], brim: 'flat', back: [-32, -31], front: [36, -31.4], dip: 5.8, creases: [], band: 4, wear: 0.1 });
    const plum = tone(i.colors[1]!); const rose = tone(i.colors[2]!);
    for (const [x, y, a] of [[-10, -46, -2.2], [-14, -42, -2.6], [-4, -48, -1.9]] as const) { const e: P = [x + Math.cos(a) * 15, y + Math.sin(a) * 11]; pen.fill(lens([[x + 6, y + 9], [x, y], e], 4.4, 1), plum.deep); pen.line([[x + 6, y + 9], [x, y], e], 0.8, { color: INK }); }
    flower(pen, -7.4, -37.6, 5, plum); flower(pen, 0.6, -36, 4.2, rose); flower(pen, 7, -36.8, 3.4, plum);
    for (const [x, y] of [[-12.4, -33.4], [4.6, -32], [11, -33.8]] as const) pen.form([[x - 2.6, y], [x, y - 1.6], [x + 2.8, y], [x, y + 1.4]], tone('#4a5236'), { depth: 0.8, outline: 0.7 });
  },
  concho: (c, i) => { const { pen, metal, felt } = build(c, i.colors, { crown: CATTLE, brim: 'curl', back: [-29, -31.4], front: [33, -29], dip: 5.2, creases: CATTLE_FOLDS, band: 5, wear: 0, gloss: 0.6, edge: i.colors[2]! }); for (const [x, y] of [[-10, -32.2], [-4.4, -30.8], [1.6, -30.2], [7.6, -30.6], [13, -31.9]] as const) concho(pen, x, y, 2.6, metal); gleam(pen, { x: 13.4, y: -47 }, { x: 14.8, y: -38 }, 0.9, felt); },
  joker: (c, i) => {
    const { pen } = build(c, i.colors, { crown: LOW.map(([x, y, k]): P => [x, y - 2, k ?? 0]), brim: 'flat', back: [-28, -33], front: [32.4, -32], dip: 5.4, creases: [[[[-9, -45.4], [1, -43.4], [12, -45.6]], -1, 2]], band: 5, wear: 0.25, gloss: 0.3, edge: '#d9ae4e' });
    card(pen, -4, -38, 0.2, i.colors[2]!, 'heart', 1.15);
  },
  marshal: (c, i) => {
    const { pen, metal, felt } = build(c, i.colors, { crown: ROUND, brim: 'flat', back: [-29, -29], front: [33.4, -28.6], dip: 4.6, creases: [[[[3, -50], [1.4, -45], [3, -40]], 1, 2.4], [[[11.4, -48], [10, -43], [11, -38]], 1, 2]], band: 4.4, wear: 0.2, gloss: 0.55, edge: i.colors[2]! });
    for (const x of [-22, -15, -7, 2, 11, 19, 26]) stud(pen, x, -25.2 - Math.abs(x - 2) ** 2 * 0.0052, 0.8, metal, 0.35);
    starShape(pen, 9.4, -32.4, 3.8, metal); pen.line([[13.6, -46], [15.4, -38.6]], 1.4, { color: felt.rim, alpha: 0.7, taper: [0.1, 0.1] });
  },
  veil: (c, i) => {
    const { pen } = build(c, i.colors, { crown: [[-13.4, -35], [-12, -40.6], [-5, -43], [8, -43.4], [15.4, -41], [17, -35]], brim: 'flat', back: [-30, -31.4], front: [34, -31], dip: 5.6, creases: [], band: 4, wear: 0 });
    const lace = pen.curve([[-13, -27.6, 1], [-4, -24.2], [8, -24.4], [20, -27.4, 1], [21.6, -14], [20, -1], [15.6, 6], [8, 9.4], [0, 6.4], [-6, -1], [-11, -12]]);
    const { ctx } = pen;
    pen.fill(lace, i.colors[2]!, 0.3);
    pen.inside(lace, () => {
      for (const a of [0.62, -0.62]) pen.hatch({ x: -14, y: -30, w: 38, h: 42 }, { angle: a, gap: 2.3, w: 0.4, color: '#120d12', alpha: 0.72, length: 1.2, loose: 0.02 });
      for (const [x, y] of [[14, -2], [4, 3.6], [-3, -6], [18.4, -12]] as const) { ctx.globalAlpha = 0.85; flower(pen, x, y, 2.9, tone('#1a141b')); ctx.globalAlpha = 1; }
    });
    pen.line([[21.6, -14], [20, -1], [15.6, 6], [8, 9.4], [0, 6.4], [-6, -1], [-11, -12]], 1.5, { color: '#120d12', taper: [0.8, 0.8] });
    for (let k = 0; k < 13; k++) { const p = lace.pts[Math.floor((0.36 + k * 0.042) * lace.pts.length)]!; stud(pen, p.x, p.y + 0.8, 0.75, tone('#2a2028', 0.4), 0.3); }
    flower(pen, -8.6, -36, 4.8, tone(i.colors[1]!)); flower(pen, -1, -35, 3.8, tone(i.colors[2]!));
  },
  hangman: (c, i) => {
    const { pen } = build(c, i.colors, { crown: [[-13.8, -38], [-12.6, -47], [-6, -51], [2, -48.4], [9, -51.6], [15.6, -47.6], [17.4, -38]], brim: 'flat', back: [-37, -26.4], front: [41, -26], dip: 5.6, creases: CATTLE_FOLDS, band: 0, wear: 1, frayed: 0.7 });
    const rope = tone(i.colors[1]!);
    for (let k = 0; k < 5; k++) ropeLine(pen, arc(1 + k * 2.1), 2.5, rope);
    // The knot, and the end that hangs behind his ear.
    ropeLine(pen, [[-12, -31], [-15.6, -24], [-15, -14], [-17, -6]], 2.6, rope);
    pen.form([[-14.8, -32], [-9.6, -32.4], [-9.4, -27.4], [-14.6, -27]], rope, { depth: 1.4, outline: 1 }); pen.stitch([[-13.6, -31], [-11, -28]], rope.line, 0.8, 0.8, 0.6);
    for (let k = 0; k < 5; k++) pen.line([[-17, -6], [-18.6 + k * 0.9, -2 + (k % 2)]], 0.6, { color: rope.base });
  },
  undertaker: (c, i) => {
    const { pen, metal, felt } = build(c, i.colors, { crown: STOVE(-74), brim: 'curl', back: [-24, -32], front: [28.6, -32], dip: 3.4, creases: [], band: 0, wear: 0.1, gloss: 0.5 });
    const crepe = tone('#2a2630');
    pen.inside([[-13.8, -40, 1], [17.6, -40, 1], [17, -27, 1], [3, -25, 1], [-13, -27, 1]], () => { for (let k = 0; k < 4; k++) { pen.form([...arc(k * 3), ...arc(k * 3 + 3.8).reverse()], crepe, { depth: 1, outline: 0.7 }); } });
    // Mourning crepe trailing down his back.
    const tail = pen.curve([[-12, -38], [-19, -35], [-24, -22], [-27, -8], [-31, 6, 1], [-25, 3.4], [-21, 8.6, 1], [-18.4, -4], [-15, -20], [-10.6, -31]]);
    pen.form(tail, crepe, { depth: 3.4, outline: 1.5 }); pen.inside(tail, () => { crease(pen, [[-13, -34], [-20, -18], [-25, 4]], crepe, 2.4); crease(pen, [[-12, -32], [-17.4, -16], [-20, 4]], crepe, 1.8); });
    pen.line([[13.4, -70], [13, -56], [13.4, -42]], 2, { color: felt.rim, alpha: 0.55, taper: [0.1, 0.1] }); pen.line([[8.6, -70], [8.4, -50]], 0.7, { color: felt.light, alpha: 0.6 });
    pen.form([[2.4, -36, 1], [7.6, -36.4, 1], [8.8, -33.4], [7, -27.4, 1], [3.4, -27.2, 1], [1.6, -33]], metal, { depth: 1.1, outline: 0.9, rim: 0.6 });
  },
  reckoning: (c, i) => {
    const { pen, felt } = build(c, i.colors, { crown: [[-13.8, -38], [-13.2, -49], [-8.6, -54.6], [-2.6, -55.4], [2, -52], [8, -56.2], [14, -53.6], [17.4, -46], [17.6, -38]], brim: 'curl', back: [-33, -27], front: [37, -25.4], dip: 4.6, creases: [[[[2, -52.4], [-0.6, -46], [0.8, -39.6]], 1, 3.2], [[[11.6, -53.8], [9.6, -46], [11.4, -38.6]], 1, 2.8], [[[-8, -53.6], [-6, -46], [-8, -40]], -1, 2.2]], band: 4.6, wear: 0.8, frayed: 0.9 });
    const red = i.colors[2]!;
    pen.stitch(arc(2.3), red, 1.6, 1.3, 0.9);
    holes(pen, [[-3.6, -46.6], [6, -43.4]], '#2a0f12');
    // What came out of the holes a long time ago.
    for (const [x, y, l] of [[-3.6, -45, 9], [6, -42, 6.4], [6.9, -42.4, 4]] as const) pen.line([[x, y], [x - 0.3, y + l * 0.5], [x + 0.1, y + l]], 1.05, { color: mix(red, INK, 0.25), taper: [0.9, 0.5] });
    pen.fill([[24, -28.6, 1], [27, -25.2], [29.4, -28.4, 1], [27, -30]], INK, 0.9); pen.line([[-28, -26], [-22, -28.6], [-19, -26]], 0.8, { color: felt.line });
  },
};

/* ----------------------------------------------------------------- trinkets */

export function ropeLine(pen: Pen, line: P[], w: number, t: Tone): void {
  const c = pen.curve(line, false);
  pen.line(c, w + 1.1, { color: t.line, taper: [1, 1], wobble: 0 });
  pen.line(c, w, { color: t.base, taper: [1, 1], wobble: 0 });
  let d = 0;
  for (let i = 1; i < c.pts.length; i++) { const a = c.pts[i - 1]!; const b = c.pts[i]!; const l = Math.hypot(b.x - a.x, b.y - a.y); d += l; if (d < w * 0.62) continue; d = 0; const tx = (b.x - a.x) / l; const ty = (b.y - a.y) / l; pen.line([[b.x - ty * w * 0.46 - tx * w * 0.3, b.y + tx * w * 0.46 - ty * w * 0.3], [b.x + ty * w * 0.46 + tx * w * 0.3, b.y - tx * w * 0.46 + ty * w * 0.3]], 0.5, { color: t.line, alpha: 0.85, taper: [0.8, 0.8] }); }
}
export function starShape(pen: Pen, x: number, y: number, r: number, m: Tone, points = 5, balls = true): Curve {
  const s = pen.curve(Array.from({ length: points * 2 }, (_, i): P => { const a = (i / (points * 2)) * TAU - Math.PI / 2; const q = i % 2 ? r * 0.46 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q, 1]; }));
  pen.form(s, m, { depth: r * 0.24, core: r * 0.08, outline: Math.max(0.6, r * 0.18), rim: r * 0.1 });
  if (balls) for (let i = 0; i < points; i++) { const a = (i / points) * TAU - Math.PI / 2; stud(pen, x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, r * 0.15, m, Math.max(0.3, r * 0.08)); }
  return s;
}
export function card(pen: Pen, x: number, y: number, turn: number, paper: string, suit: 'spade' | 'heart', k = 1): void {
  const { ctx } = pen;
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k);
  pen.form([[-3.6, -5.2, 1], [3.6, -5.2, 1], [3.6, 5.2, 1], [-3.6, 5.2, 1]], tone(paper), { depth: 0.8, outline: 0.9, rim: 0.3 });
  const color = suit === 'heart' ? '#8a2a22' : INK;
  const s = suit === 'heart' ? 1 : -1;
  pen.fill([[0, 2.2 * s, 1], [-2.1, -0.2 * s], [-1.4, -1.9 * s], [0, -0.9 * s, 1], [1.4, -1.9 * s], [2.1, -0.2 * s]], color); if (s < 0) pen.fill([[0, 0.4], [1, 2.8], [-1, 2.8]], color);
  pen.fill([[-2.9, -4.6], [-1.9, -4.6], [-1.9, -2.9], [-2.9, -2.9]], color); ctx.restore();
}
/** Drawn around the point where they are tucked in, about 12 units tall, so the inventory can show them large. */
export const TRINKETS: Record<string, (pen: Pen, colors: string[], variant: string) => void> = {
  feather: (pen, [a, b]) => { const t = tone(a!); const d = tone(b!); const s = pen.curve([[0, 2, 1], [-2.6, -4], [-3.8, -11], [-6.4, -17.4, 1], [-1.4, -12.6], [0.8, -6]]); pen.form(s, t, { depth: 1, outline: 0.9 }); pen.inside(s, () => { pen.fill([[-9, -20, 1], [3, -20, 1], [1, -13.6], [-7, -12, 1]], d.base); for (let i = 0; i < 6; i++) pen.line([[-0.8 - i * 0.6, -2.4 - i * 2.2], [-3.6 - i * 0.5, -4.4 - i * 2.2]], 0.4, { color: d.line, alpha: 0.6 }); }); pen.line([[0.4, 3], [-1.6, -6], [-6.2, -17]], 0.75, { color: d.line }); },
  card: (pen, [a]) => card(pen, 0, -4.4, -0.24, a!, 'spade', 1.05),
  bullets: (pen, [a, b]) => { for (const x of [-3.4, 0, 3.4]) cartridge(pen, x, -2.4, 9, 2.3, x * 0.03, tone(a!, 0.8), tone(b!, 0.5)); },
  rattle: (pen, [a, b]) => { const t = tone(a!); for (let i = 0; i < 6; i++) { const r = 1.3 + i * 0.36; const y = -12 + i * 2.4; pen.form([[-r, y], [r, y - 0.2], [r * 1.12, y + 1.5], [0, y + 2.4], [-r * 1.12, y + 1.6]], i % 2 ? tone(b!) : t, { depth: 0.9, outline: 0.75 }); } },
  rose: (pen, [a, b]) => { pen.line([[1, 4], [0.4, 0], [-1, -4]], 1, { color: tone(b!).base }); pen.form([[0.4, 0.6], [4, -1.4], [5, 1.4], [2, 2.4]], tone(b!), { depth: 0.6, outline: 0.7 }); flower(pen, -1, -5.4, 4.6, tone(a!)); },
  skull: (pen, [a, b]) => { const t = tone(a!); pen.form([[-4, -3], [-4.4, -7], [-1.4, -10], [2.6, -9.2], [4.4, -6], [9.6, -2.6, 1], [4, -2.2], [1.4, -0.4], [-2, -0.6]], t, { depth: 1.4, outline: 1 }); pen.fill([[0, -5], [1.6, -7], [3, -5.4], [1.8, -3.8]], tone(b!).deep); pen.line([[4.4, -4.2], [9, -2.8]], 0.5, { color: t.line }); },
  goggles: (pen, [a, b]) => goggles(pen, a!, b!),
  star: (pen, [a]) => { const m = tone(a!, 0.8); starShape(pen, 0, -4, 5.4, m); pen.fill([[0.2, -5], [1.6, -4.4], [1.2, -3], [-0.2, -3.2]], INK); pen.line([[1, -4], [3.6, -2.4]], 0.6, { color: INK }); },
  horseshoe: (pen, [a, b]) => { const m = tone(a!, 0.6); const s: P[] = [[-4.4, 1.6, 1], [-5.4, -4], [-2.6, -8.4], [2.6, -8.4], [5.4, -4], [4.4, 1.6, 1], [2.4, 1.4, 1], [3, -3.6], [1.4, -5.8], [-1.4, -5.8], [-3, -3.6], [-2.4, 1.4, 1]]; pen.form(s, m, { depth: 1, outline: 0.95, rim: 0.6 }); for (const [x, y] of [[-4, -3], [4, -3], [-2.6, -6.6], [2.6, -6.6]] as const) stud(pen, x, y, 0.45, tone(b!), 0.25); },
};
export function goggles(pen: Pen, frame: string, glass: string): void {
  const m = tone(frame, 0.7); const g = tone(glass, 0.6);
  pen.line([[-14, -2.4], [0, -0.6], [13, -2.8]], 3, { color: '#3d2a20', taper: [1, 1] });
  for (const [x, w] of [[7.4, 3.2], [-0.6, 4.4]] as const) { const r = (k: number): P[] => [[x - w * k, -1.4], [x, -1.4 - 4.2 * k], [x + w * k, -1.4], [x, -1.4 + 4.2 * k]]; pen.form(r(1), m, { depth: 1, outline: 1 }); pen.form(r(0.66), g, { depth: 0.9, outline: 0.7 }); pen.line([[x - w * 0.3, -3], [x + w * 0.2, -3.8]], 0.8, { color: '#fff6e2', taper: [0.3, 0.3] }); }
}
export function paintTrinket(c: Costume): void {
  const item = c.wears('trinket');
  if (!item || !c.wears('hat')) return;
  const pen = c.pen('hat', 'trinket');
  const { ctx } = pen;
  ctx.save();
  const wide = item.shape === 'goggles';
  ctx.translate(wide ? 2.6 : -4.6, wide ? -30 : -30.6);
  ctx.scale(0.82, 0.82);
  TRINKETS[item.shape]?.(pen, item.colors, Costume.variant(item));
  ctx.restore();
}
