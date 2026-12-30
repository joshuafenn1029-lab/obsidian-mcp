/**
 * Paints the interface's own materials and small things with the game's pen. Open the page to look at them;
 * `node lab/ui.bake.mjs` writes them to src/ui/assets as WebP. Units are CSS pixels at 1 rem = 16.
 */
import { BLOOD, INK, mix, rgba, tone, type Tone } from '../src/art/color';
import { curve, ellipse, moved, Pen, sheet, type Curve, type P } from '../src/art/pen';
import { cast, cut, grain, nail, screw, star, thread, tinStar } from '../src/ui/art/craft';

export interface Piece { w: number; h: number; scale?: number; seed?: number; paint(pen: Pen): void }
const BONE = '#f4ead2';

/* ------------------------------------------------------------- plates to press */

const plateShape = (x: number, y: number, w: number, h: number, bite: number): P[] => [
  [x + bite, y, 1], [x + w - bite, y, 1], [x + w - bite * 0.86, y + bite * 0.6], [x + w - bite * 0.4, y + bite * 0.92], [x + w, y + bite, 1],
  [x + w, y + h - bite, 1], [x + w - bite * 0.4, y + h - bite * 0.92], [x + w - bite * 0.86, y + h - bite * 0.6], [x + w - bite, y + h, 1],
  [x + bite, y + h, 1], [x + bite * 0.86, y + h - bite * 0.6], [x + bite * 0.4, y + h - bite * 0.92], [x, y + h - bite, 1],
  [x, y + bite, 1], [x + bite * 0.4, y + bite * 0.92], [x + bite * 0.86, y + bite * 0.6],
];
/** Engraved plate, 9-slice: 26 left and right, 18 top and bottom. Only level strokes in the middle, so it may be stretched. */
function plate(base: string, down: boolean, gloss: number): Piece {
  return { w: 168, h: 56, scale: 3, seed: 11, paint(pen) {
    const t = tone(base, gloss);
    const shape = curve(plateShape(5, 4, 158, 46, 6.5));
    if (!down) cast(pen, shape);
    pen.fill(shape, down ? t.shade : t.base);
    pen.inside(shape, () => {
      if (!down) {
        pen.fill([[0, 0, 1], [168, 0, 1], [168, 15, 1], [0, 17, 1]], t.light, 0.85);
        pen.fill([[0, 6.4, 1], [168, 6, 1], [168, 8.4, 1], [0, 9, 1]], t.rim, 0.95);
        pen.fill([[0, 38, 1], [168, 36.6, 1], [168, 56, 1], [0, 56, 1]], t.shade, 0.9);
        pen.fill([[0, 46.6, 1], [168, 46, 1], [168, 56, 1], [0, 56, 1]], t.deep, 0.85);
      } else {
        pen.fill([[0, 0, 1], [168, 0, 1], [168, 11, 1], [0, 13, 1]], t.deep, 0.8);
        pen.fill([[0, 43, 1], [168, 42, 1], [168, 45, 1], [0, 46, 1]], t.light, 0.6);
      }
      // Scratches live at the ends, where stretching never reaches.
      for (const x0 of [6, 142]) for (let i = 0; i < 7; i++) { const x = x0 + pen.rng.range(0, 20); const y = pen.rng.range(9, 44); pen.line([[x, y], [x + pen.rng.range(-6, 6), y + pen.rng.range(-4, 4)]], 0.45, { color: pen.rng.chance(0.5) ? t.rim : t.deep, alpha: 0.6 }); }
      pen.grain({ x: 5, y: 4, w: 24, h: 46 }, 26, t.deep, 0.5, 0.9); pen.grain({ x: 139, y: 4, w: 24, h: 46 }, 26, t.deep, 0.5, 0.9);
    });
    const inner = curve(plateShape(9.4, 8.4, 149.2, 37.2, 5.4));
    pen.contour(moved(inner, 0.5, 0.8), 0.8, { color: t.rim, alpha: down ? 0.35 : 0.8 });
    pen.contour(inner, 0.95, { color: t.line, alpha: 0.75 });
    pen.contour(shape, 1.9, { color: t.line });
    screw(pen, 16.6, 27, 3.1, t, 0.5); screw(pen, 151.4, 27, 3.1, t, 2.2);
  } };
}
/** A round button: the head of a big brass rivet. */
function boss(base: string, down: boolean, gloss = 0.6): Piece {
  return { w: 56, h: 56, scale: 3, seed: 5, paint(pen) {
    const t = tone(base, gloss);
    const disc = ellipse(28, 27, 22.5, 22.5, 0, 60);
    if (!down) cast(pen, disc, -2, 3);
    pen.form(disc, down ? { ...t, base: t.shade, shade: t.deep } : t, { depth: down ? 2 : 4.4, outline: 1.9, rim: 1.1 });
    pen.inside(disc, () => { if (!down) { pen.fill(curve([[14, 14], [24, 8], [38, 9], [44, 15], [36, 13.4], [24, 13], [17, 18]]), t.rim, 0.7); } pen.grain({ x: 6, y: 6, w: 44, h: 44 }, 60, t.deep, 0.4, 0.9); });
    pen.contour(ellipse(28, 27, 17.6, 17.6, 0, 50), 1, { color: t.line, alpha: 0.8 });
    pen.contour(ellipse(28.4, 27.7, 17.6, 17.6, 0, 50), 0.6, { color: t.rim, alpha: 0.7 });
  } };
}

/* --------------------------------------------------------------------- boards */

/** A board with one pointed end. 9-slice: 46 at the point, 26 at the blunt end. */
function sign(point: 'left' | 'right' | 'none', seed: number, base = '#74502f'): Piece {
  return { w: 240, h: 60, scale: 3, seed, paint(pen) {
    const t = tone(base);
    const [l, r, top, bot] = [6, 234, 5, 53];
    const mid = (top + bot) / 2;
    const pts: [number, number][] = point === 'right' ? [[l + 2, top + 1], [r - 26, top], [r, mid], [r - 25, bot], [l, bot - 1], [l + 4, mid + 5], [l - 1, mid - 3]]
      : point === 'left' ? [[l + 26, top], [r - 2, top + 1], [r + 1, mid - 4], [r - 4, mid + 4], [r, bot - 1], [l + 25, bot], [l, mid]]
        : [[l + 1, top + 1], [r - 1, top], [r + 1, mid - 6], [r - 2, mid + 3], [r, bot], [l + 1, bot - 1], [l - 1, mid + 6], [l + 3, mid - 4]];
    const shape = curve(cut(pts, seed, 1.1));
    cast(pen, shape, -3, 4, 0.5);
    pen.fill(shape, t.base);
    pen.inside(shape, () => {
      pen.fill([[0, 0, 1], [240, 0, 1], [240, 8.6, 1], [0, 9.6, 1]], t.light, 0.7);
      pen.fill([[0, 45.4, 1], [240, 44, 1], [240, 60, 1], [0, 60, 1]], t.shade, 0.95);
      pen.fill([[0, 50, 1], [240, 49, 1], [240, 60, 1], [0, 60, 1]], t.deep, 0.9);
    });
    grain(pen, shape, [l, top, r - l, bot - top], t, 9, [[point === 'left' ? 214 : 24, 40, 2.6]]);
    pen.inside(shape, () => {
      const end = point === 'left' ? r : l;
      const d = point === 'left' ? -1 : 1;
      pen.line([[end, mid + 9], [end + d * 9, mid + 8], [end + d * 19, mid + 10]], 1.5, { color: t.line, taper: [1, 0.05] });
      if (point !== 'none') { const tip = point === 'left' ? l : r; pen.line([[tip - d * 0, mid - 1], [tip + (point === 'left' ? 8 : -8), mid - 3], [tip + (point === 'left' ? 17 : -17), mid - 2]], 1.3, { color: t.line, taper: [1, 0.05] }); }
    });
    pen.contour(shape, 2.2, { color: t.line });
    if (point !== 'left') { nail(pen, 16, 15); nail(pen, 15, 42); } else { nail(pen, 224, 15); nail(pen, 225, 42); }
    if (point === 'none') { nail(pen, 224, 15); nail(pen, 225, 42); }
  } };
}


/* ---------------------------------------------------------------- small things */

const GOLD = tone('#cf9f43', 0.6);
const STEEL = tone('#8b8e92', 0.6);
const LEAD = tone('#6d6b72', 0.4);
const HIDE = tone('#6b4126', 0.2);
const CREAM = tone('#e8d8b2');

/** The printer's fist. Points left: that way out. */
const hand: Piece = { w: 54, h: 34, scale: 4, seed: 3, paint(pen) {
  const skin = tone('#efe0bd');
  const cuff = curve([[38, 6, 1], [50, 4, 1], [51, 30, 1], [38, 27.6, 1]]);
  pen.form(cuff, tone('#7b2f28'), { depth: 2.4, outline: 1.2 });
  pen.line([[41.4, 6], [42, 28]], 0.8, { color: '#e8d8b2' });
  for (const y of [11, 17, 23]) pen.form(ellipse(46.4, y, 1.2, 1.2), GOLD, { depth: 0.5, outline: 0.5, rim: 0 });
  pen.form([[24, 9], [30, 7], [38, 7.6, 1], [38, 26.4, 1], [31, 27.6], [23, 26.4], [21, 18]], skin, { depth: 2.6, outline: 1.3 });
  for (const [x, y, w] of [[21, 25, 5], [19.4, 21.4, 6], [18.4, 17.4, 6.6]] as const) pen.form(curve([[x + w, y - 2.1], [x, y - 2.2], [x - 2.2, y], [x, y + 2.2], [x + w, y + 2.1]]), skin, { depth: 1.2, outline: 1, rim: 0 });
  pen.form([[27, 9.4, 1], [16, 9], [6, 9.6], [2.6, 11.6], [6, 13.8], [16, 14.8], [27, 15.4, 1]], skin, { depth: 1.7, outline: 1.3 });
  pen.fill([[25, 9.4, 1], [31, 8.6, 1], [31, 16, 1], [25, 15.6, 1]], skin.base);
  pen.form([[36, 10], [30, 5.4], [22, 4], [18.6, 5.4], [20.4, 8], [27, 9.6], [31, 13]], skin, { depth: 1.2, outline: 1.1 });
  pen.fill([[30, 8, 1], [36, 9, 1], [35, 14, 1], [30, 12.4, 1]], skin.base);
  pen.line([[3.8, 10.6], [6.4, 10.4]], 0.7); pen.line([[12.6, 9.6], [12.2, 11.4]], 0.6); pen.line([[33, 18], [30, 21]], 0.8, { alpha: 0.7 });
  pen.inside([[24, 9], [30, 7], [38, 7.6, 1], [38, 26.4, 1], [31, 27.6], [23, 26.4], [21, 18]], () => { pen.hatch({ x: 24, y: 19, w: 14, h: 9 }, { angle: 0.7, gap: 1.7, w: 0.5, alpha: 0.55 }); });
} };

const coin: Piece = { w: 30, h: 30, scale: 4, seed: 2, paint(pen) {
  const disc = ellipse(15.5, 14.5, 11.6, 11.6, 0, 48);
  cast(pen, disc, -1.4, 2, 0.5);
  pen.form(disc, GOLD, { depth: 2.4, outline: 1.3, rim: 0.9 });
  pen.contour(ellipse(15.5, 14.5, 9, 9, 0, 40), 0.7, { color: GOLD.line, alpha: 0.8 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; pen.line([[15.5 + Math.cos(a) * 9.6, 14.5 + Math.sin(a) * 9.6], [15.5 + Math.cos(a) * 11.2, 14.5 + Math.sin(a) * 11.2]], 0.45, { color: GOLD.line, alpha: 0.55 }); }
  pen.fill(curve(star(15.5, 15, 6.6, 0.45)), GOLD.line, 0.9);
  pen.fill(curve(star(16.1, 14.4, 6.2, 0.45)), GOLD.light);
  pen.fill([[9, 8], [13, 4.8], [18, 4.6], [13, 7], [10, 11]], GOLD.rim, 0.85);
} };

const purse: Piece = { w: 66, h: 70, scale: 3, seed: 6, paint(pen) {
  const t = tone('#7a4a2b', 0.2);
  const bag = curve([[22, 24], [16, 34], [8, 48], [11, 61], [24, 66], [42, 66], [55, 61], [58, 48], [50, 34], [44, 24]]);
  cast(pen, bag, -3, 3.4, 0.5);
  for (const [x, y] of [[26, 15], [36, 12.6], [42, 17]] as const) pen.form(ellipse(x, y, 6, 6), GOLD, { depth: 1.8, outline: 1.1 });
  pen.form([[17, 14], [23, 20], [27, 15], [33, 20.6], [39, 15], [43, 20], [49, 14], [46, 25], [20, 25]], t, { depth: 2, outline: 1.5 });
  pen.form(bag, t, { depth: 5.4, outline: 2 });
  pen.fold([[26, 28], [22, 40], [23, 50]], t, 1.1); pen.fold([[36, 28], [39, 38], [37, 47]], t, 1, -1); pen.fold([[44, 30], [48, 40], [48, 50]], t, 1.1, -1);
  pen.inside(bag, () => { pen.hatch({ x: 8, y: 48, w: 30, h: 20 }, { angle: 0.8, gap: 2.2, w: 0.55, alpha: 0.5 }); pen.grain({ x: 8, y: 24, w: 50, h: 44 }, 60, t.deep, 0.4); });
  pen.line([[18, 25.4], [26, 27.6], [40, 27.6], [48, 25]], 2.6, { color: '#c9a36a', taper: [0.8, 0.8] }); pen.line([[18, 26.8], [26, 29], [40, 29], [48, 26.4]], 0.7);
  pen.line([[40, 27.6], [45, 33], [43, 39]], 1.7, { color: '#c9a36a', taper: [0.9, 0.6] }); pen.line([[41, 27.6], [49, 31], [51, 37]], 1.7, { color: '#c9a36a', taper: [0.9, 0.6] });
} };

/** A live round, nose up. */
const cartridge: Piece = { w: 14, h: 38, scale: 4, seed: 4, paint(pen) {
  pen.form([[3, 14, 1], [3.1, 8], [5, 3.4], [7.2, 2], [9.4, 3.4], [11.2, 8], [11.2, 14, 1]], LEAD, { depth: 1.8, outline: 1.1, rim: 0.7 });
  pen.form([[2.7, 13.6, 1], [11.5, 13.6, 1], [11.8, 32.6, 1], [2.4, 32.6, 1]], GOLD, { depth: 2.2, outline: 1.1, rim: 0.7 });
  pen.fill([[8.4, 14.4, 1], [9.5, 14.4, 1], [9.7, 32, 1], [8.5, 32, 1]], GOLD.rim, 0.95);
  pen.form([[1.6, 32.4, 1], [12.6, 32.4, 1], [12.6, 35.4, 1], [1.6, 35.4, 1]], GOLD, { depth: 1, outline: 1, rim: 0.5 });
  pen.line([[2.8, 16.2], [11.4, 16.2]], 0.6, { color: GOLD.line, alpha: 0.7 });
} };
/** What is left in the loop once it has been fired. */
const spent: Piece = { w: 14, h: 38, scale: 4, seed: 4, paint(pen) {
  pen.fill(ellipse(7.1, 13.4, 4, 1.6), INK, 0.75);
  pen.line([[3.2, 13.4], [7.1, 11.9], [11, 13.4]], 0.9, { color: HIDE.light, alpha: 0.6 });
} };
/** Strip of cartridge belt; the loops go on top. 3-slice: 12 at either end. */
const belt: Piece = { w: 96, h: 26, scale: 4, seed: 9, paint(pen) {
  const strap = curve(cut([[3, 4], [93, 3.4], [93.4, 20.4], [3.4, 21]], 9, 0.4, 20));
  cast(pen, strap, -1.6, 2.6, 0.5);
  pen.form(strap, HIDE, { depth: 3, outline: 1.6, rim: 0.8 });
  thread(pen, curve([[6, 6.4], [90, 5.8]], false), '#d9b988', 3, 2, 0.9); thread(pen, curve([[6, 17.8], [90, 17.4]], false), '#d9b988', 3, 2, 0.9);
} };
const loop: Piece = { w: 18, h: 16, scale: 4, seed: 9, paint(pen) {
  const t = tone('#7d4d2d', 0.2);
  pen.form([[2, 3, 1], [9, 1.6], [16, 3, 1], [16.4, 12.4, 1], [9, 13.6], [1.6, 12.4, 1]], t, { depth: 2, outline: 1.2, rim: 0.9 });
  pen.line([[3.6, 4.6], [3.4, 11.6]], 0.6, { alpha: 0.6 }); pen.line([[14.6, 4.6], [14.9, 11.6]], 0.6, { alpha: 0.6 });
} };

const lock: Piece = { w: 30, h: 36, scale: 4, seed: 7, paint(pen) {
  const t = tone('#66605c', 0.4);
  pen.line([[8.4, 18], [8.2, 10], [11, 5.4], [15, 4], [19, 5.4], [21.8, 10], [21.6, 18]], 5.2, { color: INK, taper: [1, 1], wobble: 0 });
  pen.line([[8.4, 18], [8.2, 10], [11, 5.4], [15, 4], [19, 5.4], [21.8, 10], [21.6, 18]], 3, { color: STEEL.base, taper: [1, 1], wobble: 0 });
  pen.line([[9.6, 10], [12, 6.6], [15, 5.2]], 0.9, { color: STEEL.rim });
  const body = curve([[4, 16.4, 1], [26, 16.4, 1], [27, 24], [24, 31], [15, 34], [6, 31], [3, 24]]);
  pen.form(body, t, { depth: 3.2, outline: 1.6, rim: 1 });
  pen.fill(ellipse(15, 23.4, 2.4, 2.4), INK); pen.fill([[13.8, 24, 1], [16.2, 24, 1], [17, 29.4, 1], [13, 29.4, 1]], INK);
} };

/* What holds a thing to the wall says what it is worth: tack, copper, silver, gold, engraved gold, red wax. */
const tack: Piece = { w: 24, h: 24, scale: 4, seed: 1, paint(pen) { const d = ellipse(12.4, 11.6, 4.6, 4.6); cast(pen, d, -1.4, 1.9); pen.form(d, tone('#6f6a66', 0.5), { depth: 1.6, outline: 1, rim: 0.7 }); } };
const stud: Piece = { w: 24, h: 24, scale: 4, seed: 1, paint(pen) { const t = tone('#b06a3f', 0.5); const d = ellipse(12.6, 11.4, 6.4, 6.4); cast(pen, d, -1.4, 2); pen.form(d, t, { depth: 2, outline: 1.1, rim: 0.8 }); pen.form(ellipse(12.8, 11.2, 3.1, 3.1), t, { depth: 1, outline: 0.7, rim: 0.7 }); } };
const concho = (color: string, petals: number, inner: 'dot' | 'star'): Piece => ({ w: 24, h: 24, scale: 4, seed: 1, paint(pen) {
  const t = tone(color, 0.8);
  const shape = curve(Array.from({ length: petals * 2 }, (_, i): P => { const a = (i / (petals * 2)) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 7.4 : 9.4; return [12.4 + Math.cos(a) * r, 11.6 + Math.sin(a) * r]; }));
  cast(pen, shape, -1.5, 2.1);
  pen.form(shape, t, { depth: 2.2, outline: 1.1, rim: 0.9 });
  for (let i = 0; i < petals; i++) { const a = (i / petals) * Math.PI * 2 - Math.PI / 2 + Math.PI / petals; pen.line([[12.4 + Math.cos(a) * 4.4, 11.6 + Math.sin(a) * 4.4], [12.4 + Math.cos(a) * 7.4, 11.6 + Math.sin(a) * 7.4]], 0.7, { color: t.line, alpha: 0.75 }); }
  if (inner === 'dot') pen.form(ellipse(12.6, 11.4, 3.4, 3.4), t, { depth: 1.2, outline: 0.7, rim: 0.8 });
  else { pen.fill(curve(star(12, 12, 5.2, 0.45)), t.line); pen.fill(curve(star(12.5, 11.4, 4.8, 0.45)), t.rim); }
} });
const crown: Piece = { w: 24, h: 24, scale: 4, seed: 1, paint(pen) {
  const t = tone('#dcae4b', 0.9);
  const rays = curve(Array.from({ length: 24 }, (_, i): P => { const a = (i / 24) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 7.6 : 10.8; return [12.4 + Math.cos(a) * r, 11.6 + Math.sin(a) * r, 1]; }));
  cast(pen, rays, -1.5, 2.1);
  pen.form(rays, t, { depth: 2, outline: 1, rim: 0.8 });
  pen.form(ellipse(12.4, 11.6, 6, 6), tone('#231a1c', 0.3), { depth: 1.2, outline: 0.7, rim: 0.4 });
  tinStar(pen, 12.4, 12, 5, t, 0.6);
} };
const WAX = tone('#8f1512', 0.5);
function wax(emblem: (pen: Pen, x: number, y: number, r: number) => void, r = 20, size = 52): Piece {
  return { w: size, h: size, scale: 4, seed: 12, paint(pen) {
    const [x, y] = [size / 2 + 0.6, size / 2 - 0.8];
    const blob = curve(Array.from({ length: 13 }, (_, i): P => { const a = (i / 13) * Math.PI * 2; const k = r * pen.rng.range(0.98, 1.17); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }));
    cast(pen, blob, -r * 0.1, r * 0.14, 0.5);
    pen.form(blob, WAX, { depth: r * 0.2, outline: r * 0.075, rim: r * 0.06 });
    pen.form(ellipse(x, y, r * 0.78, r * 0.78, 0, 44), { ...WAX, base: WAX.shade, shade: WAX.base, deep: WAX.light }, { depth: r * 0.1, core: r * 0.03, outline: 0.8, rim: 0 });
    emblem(pen, x, y, r * 0.55);
    pen.fill([[x - r * 0.2, y - r * 0.98], [x + r * 0.4, y - r * 0.94], [x + r * 0.76, y - r * 0.6], [x + r * 0.34, y - r * 0.82]], WAX.rim, 0.75);
  } };
}
const raised = (pen: Pen, shape: Curve): void => { pen.fill(moved(shape, -1, 1.3), WAX.line, 0.85); pen.fill(shape, WAX.light); pen.inside(shape, () => { pen.crescent(shape, WAX.base, 1.1, -1.4); }); };
/** Skull, front on: dome, cheeks, teeth. */
const skull = (x: number, y: number, r: number): { bone: P[]; holes: P[][] } => ({
  bone: [[x, y - r], [x + r * 0.62, y - r * 0.82], [x + r * 0.9, y - r * 0.2], [x + r * 0.72, y + r * 0.26], [x + r * 0.42, y + r * 0.42, 1], [x + r * 0.4, y + r * 0.92, 1], [x - r * 0.4, y + r * 0.92, 1], [x - r * 0.42, y + r * 0.42, 1], [x - r * 0.72, y + r * 0.26], [x - r * 0.9, y - r * 0.2], [x - r * 0.62, y - r * 0.82]],
  holes: [
    [[x - r * 0.62, y - r * 0.18], [x - r * 0.36, y - r * 0.34], [x - r * 0.12, y - r * 0.12], [x - r * 0.24, y + r * 0.16], [x - r * 0.54, y + r * 0.12]], [[x + r * 0.62, y - r * 0.18], [x + r * 0.36, y - r * 0.34], [x + r * 0.12, y - r * 0.12], [x + r * 0.24, y + r * 0.16], [x + r * 0.54, y + r * 0.12]],
    [[x, y + r * 0.12, 1], [x + r * 0.12, y + r * 0.4, 1], [x - r * 0.12, y + r * 0.4, 1]],
    ...[-0.2, 0, 0.2].map((d): P[] => [[x + r * (d - 0.02), y + r * 0.58, 1], [x + r * (d + 0.02), y + r * 0.58, 1], [x + r * (d + 0.02), y + r * 0.94, 1], [x + r * (d - 0.02), y + r * 0.94, 1]]),
  ],
});
const sealSkull = wax((pen, x, y, r) => { const s = skull(x, y, r); raised(pen, curve(s.bone)); for (const h of s.holes) pen.fill(h, WAX.line); });
const sealStar = wax((pen, x, y, r) => raised(pen, curve(star(x, y + 0.6, r * 1.1, 0.44))));
const sealTick = wax((pen, x, y, r) => raised(pen, curve([[x - r * 0.9, y + r * 0.06, 1], [x - r * 0.5, y - r * 0.24, 1], [x - r * 0.16, y + r * 0.24, 1], [x + r * 0.62, y - r * 0.8, 1], [x + r * 0.96, y - r * 0.5, 1], [x - r * 0.1, y + r * 0.86, 1]])));
const markBoss = wax((pen, x, y, r) => { const s = skull(x, y, r * 1.1); raised(pen, curve(s.bone)); for (const h of s.holes.slice(0, 2)) pen.fill(h, WAX.line); }, 9.4, 24);

/* --------------------------------------------------------------- tags and slips */

/** Luggage label with a reinforced hole. 3-slice: 34 left, 14 right. */
const tag = (base: string, seed: number): Piece => ({ w: 150, h: 44, scale: 3, seed, paint(pen) {
  const t = tone(base);
  const shape = curve(cut([[16, 4], [144, 4.4], [144.6, 37], [16, 37.4], [6, 28], [6, 13]], seed, 0.5, 30));
  cast(pen, shape, -2, 3, 0.5);
  pen.form(shape, t, { depth: 2.2, outline: 1.3, rim: 1 });
  pen.inside(shape, () => { pen.grain({ x: 5, y: 4, w: 30, h: 34 }, 26, t.deep, 0.5); pen.grain({ x: 134, y: 4, w: 12, h: 34 }, 12, t.deep, 0.5); });
  pen.form(ellipse(18, 20.6, 5.4, 5.4), tone('#9b5a35'), { depth: 1, outline: 0.8, rim: 0.4 });
  pen.fill(ellipse(18, 20.6, 2.4, 2.4), INK);
  pen.line([[18, 20], [9, 15], [2, 15.6], [0, 12]], 1.3, { color: '#c9b183', taper: [0.9, 0.6] }); pen.line([[18, 21.4], [10, 23], [3, 20], [0, 22]], 1.3, { color: '#a88f62', taper: [0.9, 0.6] });
} });
/** Price ticket: a bite out of either end. 3-slice: 16 and 16. */
const ticket: Piece = { w: 110, h: 36, scale: 3, seed: 4, paint(pen) {
  const t = CREAM;
  const shape = curve([[6, 4, 1], [104, 4, 1], [104, 11, 1], [99.6, 13.6], [98.4, 17], [99.6, 20.6], [104, 23, 1], [104, 30, 1], [6, 30, 1], [6, 23, 1], [10.4, 20.6], [11.6, 17], [10.4, 13.6], [6, 11, 1]]);
  cast(pen, shape, -1.8, 2.6, 0.5);
  pen.form(shape, t, { depth: 1.6, outline: 1.2, rim: 0.6 });
  pen.line([[14, 7.4], [96, 7.4]], 0.6, { color: '#7b2f28', taper: [1, 1], wobble: 0 }); pen.line([[14, 26.6], [96, 26.6]], 0.6, { color: '#7b2f28', taper: [1, 1], wobble: 0 });
} };
/** A strip pasted over something you may not read yet. 3-slice: 20 and 20. */
const strip: Piece = { w: 150, h: 32, scale: 3, seed: 8, paint(pen) {
  const t = tone('#cdb786');
  const shape = curve([[4, 5, 1], [30, 4], [120, 4.4], [146, 3.6, 1], [143.6, 9, 1], [147, 14, 1], [144, 19, 1], [146, 26, 1], [120, 26.6], [30, 26], [5, 27, 1], [7, 21, 1], [3.4, 16, 1], [6, 10, 1]]);
  cast(pen, shape, -1.4, 2, 0.45);
  pen.form(shape, t, { depth: 1.4, outline: 1.1, rim: 0.6 });
  pen.inside(shape, () => { pen.grain({ x: 4, y: 4, w: 20, h: 24 }, 24, t.deep, 0.5); pen.grain({ x: 126, y: 4, w: 20, h: 24 }, 24, t.deep, 0.5); });
} };
/** A square hole in the furniture, 9-slice of 14. The middle stays clear. */
const cubby = (lit: boolean): Piece => ({ w: 76, h: 76, scale: 3, seed: 5, paint(pen) {
  const { ctx } = pen;
  const outer = curve(cut([[3, 3], [73, 2.6], [73.4, 73], [2.6, 73.4]], 5, 0.5, 24));
  const inner = curve(cut([[8, 8], [68, 7.6], [68.4, 68], [7.6, 68.4]], 7, 0.4, 24));
  const t = lit ? tone('#c08f3c', 0.5) : tone('#6d4a2d');
  pen.form(outer, t, { depth: 1.6, outline: 1.6, rim: 0.9 });
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; pen.fill(inner, '#000'); ctx.restore();
  // The light comes over the top right edge, so the hole is dark there.
  pen.inside(inner, () => { pen.crescent(inner, INK, -3.4, 4.6, 0.55); pen.crescent(inner, INK, -1.4, 2, 0.5); pen.crescent(inner, t.light, 0.9, -1.1, 0.35); });
  pen.contour(inner, 1.2, { color: INK, light: { x: -0.6, y: 0.8 } });
} });

/* -------------------------------------------------------------------- lantern */

const lantern: Piece = { w: 58, h: 104, scale: 3, seed: 3, paint(pen) {
  const iron = tone('#4a4340', 0.4);
  pen.line([[29, 4], [18, 10], [14, 24], [15, 36]], 2.1, { taper: [0.8, 0.8] }); pen.line([[29, 4], [40, 10], [44, 24], [43, 36]], 2.1, { taper: [0.8, 0.8] });
  pen.line([[29, 0], [31.6, 3], [29, 6], [26.4, 3]], 1.6);
  const glass = curve([[18, 42], [15, 56], [17, 72], [23, 80], [35, 80], [41, 72], [43, 56], [40, 42]]);
  pen.fill(glass, '#f2b655');
  pen.inside(glass, () => {
    pen.fill(ellipse(29, 66, 12, 15), '#ffd98a', 0.9);
    pen.fill([[29, 48, 1], [33.6, 60], [32.4, 69], [29, 72], [25.6, 69], [24.6, 61]], '#fff3cf');
    pen.fill([[29, 58, 1], [31, 65], [29, 70], [27, 65]], '#ffb347');
    pen.fill([[36, 45], [40, 54], [39, 70], [37, 58]], '#fff6dc', 0.7);
    pen.crescent(glass, '#a8541f', 3, -3, 0.55);
  });
  pen.contour(glass, 1.4);
  for (const x of [18.4, 39.6]) pen.line([[x, 38], [x + (x < 29 ? -3.4 : 3.4), 58], [x, 82]], 1.7, { taper: [0.9, 0.9] });
  pen.line([[14.4, 60], [29, 62], [43.6, 60]], 1.1, { alpha: 0.85, taper: [0.9, 0.9] });
  pen.form([[20, 32, 1], [22, 24, 1], [36, 24, 1], [38, 32, 1], [43, 41, 1], [15, 41, 1]], iron, { depth: 2.6, outline: 1.6 });
  pen.form([[24, 24, 1], [25, 18, 1], [33, 18, 1], [34, 24, 1]], iron, { depth: 1.8, outline: 1.3 });
  pen.form([[17, 79, 1], [41, 79, 1], [45, 87, 1], [46, 97, 1], [12, 97, 1], [13, 87, 1]], iron, { depth: 3, outline: 1.7 });
  pen.form(ellipse(45.6, 90, 2.6, 2.6), GOLD, { depth: 1, outline: 0.8 });
} };
/** Two links of chain, to be repeated downwards. */
const chain: Piece = { w: 12, h: 26, scale: 4, seed: 3, paint(pen) {
  const t = tone('#5b5552', 0.5);
  const ring = (y: number) => { pen.contour(ellipse(6, y, 3.6, 5.6, 0, 26), 3.4, { color: INK, light: { x: 0, y: 0 } }); pen.contour(ellipse(6, y, 3.6, 5.6, 0, 26), 1.7, { color: t.light, light: { x: 0, y: 0 } }); };
  ring(6.6);
  pen.line([[6, 9.6], [6, 22.4]], 3.6, { color: INK, taper: [1, 1], wobble: 0 }); pen.line([[6.3, 10], [6.3, 22]], 1.5, { color: t.light, taper: [1, 1], wobble: 0 });
} };

/* ---------------------------------------------------------------- the range */

const target: Piece = { w: 104, h: 104, scale: 3, seed: 14, paint(pen) {
  const wood = tone('#8a6238');
  const disc = ellipse(52.6, 51, 46, 46, 0, 90);
  cast(pen, disc, -3, 4);
  pen.form(disc, wood, { depth: 5, outline: 2.1 });
  pen.inside(disc, () => { for (const x of [21, 37, 53, 69, 85]) pen.line([[x, 2], [x + pen.rng.range(-1, 1), 50], [x, 102]], 1.1, { alpha: 0.55, taper: [1, 1] }); });
  const band = (r: number, color: string) => { const c = ellipse(52.6, 51, r, r, 0, 80); pen.fill(c, color); pen.inside(c, () => { pen.crescent(c, '#241527', 2.6, -3.2, 0.22); pen.hatch({ x: 52 - r, y: 51 - r, w: r * 2, h: r * 2 }, { angle: 1.52, gap: 5, w: 0.7, color: wood.deep, alpha: 0.35 }); }); pen.contour(c, 1, { color: '#3a2618', alpha: 0.8 }); };
  band(39, '#ead9b4'); band(31, '#5d3a2a'); band(23, '#ead9b4'); band(15, '#5d3a2a'); band(7, '#ead9b4');
} };
const hole: Piece = { w: 24, h: 24, scale: 4, seed: 31, paint(pen) {
  const jag = (r: number, k: number) => curve(Array.from({ length: 13 }, (_, i): P => { const a = (i / 13) * Math.PI * 2; const q = r * pen.rng.range(1 - k, 1 + k); return [12 + Math.cos(a) * q, 12 + Math.sin(a) * q, 1]; }));
  pen.fill(jag(6.6, 0.24), '#d8b98a', 0.95); pen.fill(jag(5.4, 0.16), '#6b4327'); pen.fill(jag(4, 0.1), INK);
  for (const a of [0.4, 1.7, 2.9, 4.2, 5.5]) pen.line([[12 + Math.cos(a) * 5, 12 + Math.sin(a) * 5], [12 + Math.cos(a + 0.12) * pen.rng.range(8, 11), 12 + Math.sin(a + 0.12) * pen.rng.range(8, 11)]], 0.9, { taper: [1, 0.05] });
} };

/* ----------------------------------------------------------- odds and ends */

const dice: Piece = { w: 44, h: 36, scale: 4, seed: 3, paint(pen) {
  const t = tone('#efe4cb');
  const cube = (x: number, y: number, r: number, turn: number, pips: [number, number][]) => {
    const at = (px: number, py: number): [number, number] => [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)];
    const face = curve([[...at(-r, -r)], [...at(0, -r * 1.06)], [...at(r, -r)], [...at(r * 1.06, 0)], [...at(r, r)], [...at(0, r * 1.06)], [...at(-r, r)], [...at(-r * 1.06, 0)]] as P[]);
    cast(pen, face, -1.8, 2.4); pen.form(face, t, { depth: 2.6, outline: 1.4 });
    for (const [a, b] of pips) pen.fill(ellipse(...at(a * r * 0.5, b * r * 0.5), 1.7, 1.7), INK);
  };
  cube(14, 20, 9, -0.25, [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]]); cube(32, 15, 8.4, 0.35, [[-1, -1], [1, 1]]);
} };
const mirror: Piece = { w: 40, h: 48, scale: 4, seed: 3, paint(pen) {
  pen.form([[18, 30, 1], [23, 30, 1], [23.4, 44], [20.5, 46.4], [17.6, 44]], tone('#6b4126'), { depth: 1.6, outline: 1.3 });
  pen.form(ellipse(20.5, 17.4, 13.6, 14.8, 0, 40), GOLD, { depth: 3, outline: 1.6 });
  const glass = ellipse(20.5, 17.4, 9.8, 11, 0, 36);
  pen.form(glass, tone('#9fb0ab'), { depth: 2, outline: 1 });
  pen.inside(glass, () => { pen.fill([[18, 4, 1], [23, 4, 1], [15, 32, 1], [10, 32, 1]], '#e9efe4', 0.75); pen.fill([[26, 4, 1], [28, 4, 1], [20, 32, 1], [18, 32, 1]], '#e9efe4', 0.6); });
} };
const peg: Piece = { w: 46, h: 40, scale: 4, seed: 3, paint(pen) {
  pen.line([[23, 12], [27, 9.4], [25.4, 4.6], [21, 5.4], [20.6, 8]], 2, { taper: [0.9, 0.7] });
  pen.form([[23, 11], [27, 13.4], [42, 25], [42, 29.6], [37, 30], [23, 21], [9, 30], [4, 29.6], [4, 25], [19, 13.4]], tone('#8a5a34'), { depth: 2.4, outline: 1.5 });
} };
const bell: Piece = { w: 64, h: 64, scale: 4, seed: 3, paint(pen) {
  const t = tone('#a9782f', 0.5);
  pen.form([[27, 4, 1], [37, 4, 1], [37, 12, 1], [27, 12, 1]], tone('#4a3324'), { depth: 1.6, outline: 1.3 });
  pen.form(ellipse(32, 54, 5, 5), t, { depth: 1.8, outline: 1.3 });
  const b = curve([[32, 9], [43, 13], [47, 26], [49, 40], [57, 50, 1], [7, 50, 1], [15, 40], [17, 26], [21, 13]]);
  pen.form(b, t, { depth: 5, outline: 2 });
  pen.inside(b, () => { pen.line([[14, 41], [32, 44], [50, 41]], 1); pen.line([[17, 24], [32, 26.6], [47, 24]], 0.8); pen.fill([[36, 13], [41, 18], [43, 34], [39, 26]], t.rim, 0.75); pen.hatch({ x: 8, y: 26, w: 24, h: 24 }, { angle: 1.1, gap: 2.4, w: 0.6, alpha: 0.5 }); });
} };
/** Trail dust, for whatever lands on the paper. */
const puff: Piece = { w: 160, h: 60, scale: 2, seed: 19, paint(pen) {
  const t = tone('#d6bd8c');
  for (const [x, y, r] of [[22, 40, 12], [138, 41, 12], [44, 34, 15], [116, 33, 16], [68, 40, 14], [92, 41, 14]] as const) {
    const c = curve(Array.from({ length: 9 }, (_, i): P => { const a = (i / 9) * Math.PI * 2; const k = r * pen.rng.range(0.82, 1.18); return [x + Math.cos(a) * k * 1.25, y + Math.sin(a) * k * 0.86]; }));
    pen.fill(c, t.base, 0.85); pen.inside(c, () => { pen.crescent(c, t.shade, 3, -4, 0.35); });
  }
} };

/** The post at the crossroads, with the grain running up. */
const post: Piece = { w: 48, h: 464, scale: 2, seed: 41, paint(pen) {
  const t = tone('#5b3f2a');
  const shape = curve(cut([[14, 10], [24, 4], [35, 11], [37, 230], [39, 460], [9, 460], [11, 230]], 41, 1.2, 40));
  cast(pen, shape, -4, 3, 0.45);
  pen.form(shape, t, { depth: 7, outline: 2.4, rim: 1.6 });
  pen.inside(shape, () => {
    for (let i = 0; i < 7; i++) { const x = 13 + i * 3.6; pen.line(Array.from({ length: 9 }, (_, k): P => [x + pen.rng.range(-1.2, 1.2), k * 60]), pen.rng.range(0.6, 1.4), { color: pen.rng.chance(0.3) ? t.light : t.deep, alpha: 0.55, taper: [0.5, 0.4] }); }
    for (const [x, y, len] of [[22, 40, 60], [30, 190, 74], [18, 330, 66]] as const) pen.line([[x, y], [x + 1.4, y + len / 2], [x - 0.6, y + len]], 1.9, { taper: [0.1, 0.05] });
    pen.hatch({ x: 8, y: 380, w: 34, h: 90 }, { angle: 0.4, gap: 3, w: 0.8, alpha: 0.5 });
  });
} };

/** The clerk's hand, from above, on a stamp whose plate is 190 x 66 around (115, 73). */
const stampHand: Piece = { w: 560, h: 440, scale: 2, seed: 8, paint(pen) {
  const wood = tone('#8a5a34', 0.3);
  const skin = tone('#c98f66');
  const linen = tone('#d9cfb8');
  const block = curve(cut([[20, 40], [210, 40], [210, 106], [20, 106]], 8, 0.8, 40));
  cast(pen, block, -7, 10, 0.45);
  pen.form(block, wood, { depth: 7, outline: 3, rim: 2 });
  grain(pen, block, [20, 40, 190, 66], wood, 7);
  pen.contour(curve([[29, 48, 1], [201, 48, 1], [201, 98, 1], [29, 98, 1]]), 1.4, { color: wood.line, alpha: 0.6 });
  pen.fill([[20, 100, 1], [210, 100, 1], [210, 106, 1], [20, 106, 1]], '#8f1512');
  // Sleeve, cuff guard, wrist.
  const sleeve = curve([[182, 120], [214, 98], [380, 190], [570, 310, 1], [570, 450, 1], [440, 450, 1], [290, 290], [196, 190], [166, 150]]);
  pen.form(sleeve, linen, { depth: 12, outline: 3, rim: 2 });
  pen.inside(sleeve, () => { for (let i = 0; i < 8; i++) pen.line([[174 + i * 7, 160 - i * 9], [330 + i * 12, 306 - i * 17], [500 + i * 14, 470 - i * 24]], 2.2, { color: '#7d8b9a', alpha: 0.75, taper: [1, 1] }); });
  pen.fold([[238, 124], [226, 150], [204, 176]], linen, 2.2); pen.fold([[290, 156], [274, 188], [250, 214]], linen, 2.4);
  pen.form([[172, 112, 1], [198, 90, 1], [226, 108, 1], [186, 168, 1], [160, 146, 1]], tone('#2f2a2e'), { depth: 6, outline: 2.8, rim: 1.4 });
  // The fist around the knob.
  const palm = curve([[92, 44], [124, 32], [158, 44], [182, 78], [192, 108], [170, 140], [138, 138], [100, 124], [80, 92]]);
  cast(pen, palm, -5, 8, 0.4);
  pen.form(palm, skin, { depth: 9, outline: 2.8, rim: 2 });
  for (const [x, y, r, len] of [[88, 58, 14, 34], [83, 77, 14.6, 40], [84, 97, 14, 38], [93, 115, 12, 30]] as const) {
    pen.form([[x + len, y - r * 0.72], [x + 8, y - r * 0.86], [x - r * 0.7, y - r * 0.3], [x - r * 0.6, y + r * 0.5], [x + 8, y + r * 0.72], [x + len, y + r * 0.6]], skin, { depth: 4.4, outline: 2.3, rim: 1.4 });
    pen.line([[x + 15, y - r * 0.6], [x + 17.6, y], [x + 15, y + r * 0.44]], 1.3, { alpha: 0.7 });
  }
  pen.form([[150, 122], [128, 134], [106, 141], [96, 134], [104, 124], [128, 114], [146, 104]], skin, { depth: 4, outline: 2.3, rim: 1.4 });
  pen.fill([[122, 60, 1], [160, 62, 1], [164, 112, 1], [126, 106, 1]], skin.base);
  pen.line([[126, 50], [142, 56], [154, 70]], 1.6, { alpha: 0.7 }); pen.line([[128, 72], [142, 78], [150, 90]], 1.4, { alpha: 0.6 });
  pen.inside(palm, () => { pen.hatch({ x: 96, y: 96, w: 80, h: 48 }, { angle: 0.8, gap: 4.4, w: 1, alpha: 0.4 }); });
} };


/* ------------------------------------------------- what lies around in a siege */

const thing = (paint: (pen: Pen) => void): Piece => ({ w: 72, h: 72, scale: 3, seed: 6, paint });
const glassTone = tone('#6d4a22', 0.5);
const bottle = thing((pen) => {
  const b = curve([[30, 6, 1], [42, 6, 1], [42, 22], [50, 32], [51, 64, 1], [21, 64, 1], [22, 32], [30, 22]]);
  cast(pen, b, -3, 4); pen.form(b, glassTone, { depth: 5, outline: 2 });
  pen.inside(b, () => { pen.fill([[20, 44, 1], [52, 41, 1], [52, 66, 1], [20, 66, 1]], '#b9772c', 0.9); pen.fill([[45, 28], [48, 36], [48, 58], [45, 50]], '#fff3d6', 0.6); });
  pen.form([[24, 36, 1], [49, 35, 1], [49, 53, 1], [24, 54, 1]], CREAM, { depth: 1.6, outline: 1.1 }); pen.line([[28, 41], [45, 40]], 1.4); pen.line([[30, 46], [43, 45.4]], 0.9); pen.line([[30, 50], [40, 49.6]], 0.9);
  pen.form([[31, 2, 1], [41, 2, 1], [41, 9, 1], [31, 9, 1]], tone('#a5763f'), { depth: 1.4, outline: 1.3 });
});
const bandage = thing((pen) => {
  const roll = curve([[14, 22], [36, 14], [56, 24], [58, 46], [38, 57], [15, 47]]);
  cast(pen, roll, -3, 4); pen.form(roll, tone('#e6dcc4'), { depth: 6, outline: 2 });
  pen.line([[38, 57], [36, 36], [14, 26]], 1.4); pen.line([[57, 28], [36, 36]], 1.4);
  pen.form([[42, 54, 1], [60, 46, 1], [67, 58], [64, 66, 1], [47, 62, 1]], tone('#e6dcc4'), { depth: 2.6, outline: 1.6 });
  for (const y of [24, 30, 36]) pen.line([[40, y + 12], [56, y + 5]], 0.7, { alpha: 0.6 });
  pen.fill([[24, 36], [30, 32], [32, 40], [27, 45], [22, 42]], BLOOD, 0.85);
});
const lid = thing((pen) => {
  const t = tone('#4a4744', 0.4);
  const d = ellipse(36, 37, 27, 25, 0, 50);
  cast(pen, d, -3.4, 4.4); pen.form(d, t, { depth: 6, outline: 2.2 }); pen.contour(ellipse(36, 37, 20, 18.4, 0, 44), 1.6, { color: t.line }); pen.contour(ellipse(36, 37, 11, 10, 0, 36), 1.3, { color: t.line });
  pen.form([[30, 32, 1], [42, 32, 1], [42, 38, 1], [30, 38, 1]], t, { depth: 1.6, outline: 1.6 });
  pen.fill(ellipse(48, 48, 3, 2.8), INK); for (const a of [0.2, 1.6, 3, 4.5]) pen.line([[48, 48], [48 + Math.cos(a) * 7, 48 + Math.sin(a) * 7]], 1.2, { taper: [1, 0.05] });
});
const foot = thing((pen) => {
  const fur = tone('#a08662');
  const f = curve([[30, 14], [42, 14], [44, 34], [54, 46], [52, 60], [38, 64], [27, 58], [26, 36]]);
  cast(pen, f, -3, 4); pen.form(f, fur, { depth: 6, outline: 2 });
  pen.inside(f, () => { pen.hatch({ x: 24, y: 24, w: 32, h: 42 }, { angle: 1.3, gap: 3.2, w: 0.9, alpha: 0.5, length: 0.3 }); });
  for (const x of [35, 42]) pen.line([[x, 62], [x + 1.4, 55]], 1.3);
  pen.form([[27, 8, 1], [45, 8, 1], [45, 18, 1], [27, 18, 1]], GOLD, { depth: 2.4, outline: 1.7 }); pen.contour(ellipse(36, 5, 4.4, 4, 0, 24), 2, { color: GOLD.line, light: { x: 0, y: 0 } });
});
const cup = thing((pen) => {
  const t = tone('#3f5670', 0.3);
  const c = curve([[14, 26, 1], [50, 26, 1], [48, 58], [40, 63], [24, 63], [16, 58]]);
  pen.contour(ellipse(53, 42, 8.6, 9.6, 0, 30), 6.5, { color: INK, light: { x: 0, y: 0 } }); pen.contour(ellipse(53, 42, 8.6, 9.6, 0, 30), 3.4, { color: t.base, light: { x: 0, y: 0 } });
  cast(pen, c, -3, 4); pen.form(c, t, { depth: 6, outline: 2 }); pen.form(ellipse(32, 26, 18, 5, 0, 34), tone('#2a1a14'), { depth: 1.6, outline: 1.7, rim: 0 });
  pen.grain({ x: 16, y: 32, w: 32, h: 28 }, 40, '#e6dcc4', 0.8, 1.2);
  for (const x of [26, 36]) pen.line([[x, 18], [x + 4, 12], [x - 2, 7], [x + 2, 1]], 1.8, { color: '#f4ead2', alpha: 0.8 });
});
const oil = thing((pen) => {
  const t = tone('#8a6a34', 0.5);
  const c = curve([[18, 34, 1], [50, 34, 1], [54, 62, 1], [14, 62, 1]]);
  cast(pen, c, -3, 4); pen.form(c, t, { depth: 5, outline: 2 }); pen.form([[22, 34], [28, 24], [40, 24], [46, 34, 1], [22, 34, 1]], t, { depth: 3, outline: 1.8 });
  pen.line([[36, 24], [44, 12], [62, 7]], 5, { taper: [1, 0.6], wobble: 0 }); pen.line([[36.6, 23], [44.6, 12.6], [61, 8]], 2, { color: t.light, taper: [1, 0.6], wobble: 0 });
  pen.fill([[65, 14], [67.6, 20], [65, 23], [62.4, 20]], '#4a2f14'); pen.line([[22, 44], [46, 44]], 1.1); pen.line([[21, 54], [48, 54]], 1.1);
});
const chalk = thing((pen) => {
  const stick = (x: number, y: number, turn: number) => { const at = (a: number, b: number): P => [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn), 1]; const s = curve([at(-20, -5), at(20, -5), at(20, 5), at(-20, 5)]); cast(pen, s, -3, 4); pen.form(s, tone('#efe8d8'), { depth: 3, outline: 1.8 }); };
  stick(38, 26, 0.35); stick(32, 46, -0.3); pen.grain({ x: 8, y: 54, w: 56, h: 12 }, 70, '#efe8d8', 0.9, 1.5);
});
const splint = thing((pen) => {
  for (const [x, t] of [[24, -0.05], [44, 0.05]] as const) { const s = curve(cut([[x - 5, 6], [x + 5, 5], [x + 5 + t * 40, 66], [x - 5 + t * 40, 67]], x, 0.8, 18)); cast(pen, s, -3, 3); pen.form(s, tone('#a5763f'), { depth: 3, outline: 1.8 }); }
  for (const y of [18, 34, 52]) { pen.line([[14, y], [34, y + 3], [55, y - 1]], 5.4, { taper: [0.9, 0.9] }); pen.line([[14.6, y - 0.4], [34, y + 2.4], [54, y - 1.6]], 3, { color: '#d9c9a5', taper: [0.9, 0.9] }); }
});
const crutch = thing((pen) => {
  const t = tone('#8a5a34');
  for (const d of [-1, 1]) { pen.line([[36 + d * 13, 13], [36 + d * 10, 34], [36 + d * 1.6, 58]], 6, { taper: [1, 0.9], wobble: 0 }); pen.line([[36 + d * 13, 13], [36 + d * 10, 34], [36 + d * 1.6, 58]], 3, { color: t.base, taper: [1, 0.9], wobble: 0 }); }
  pen.form([[33, 56, 1], [39, 56, 1], [38, 70, 1], [34, 70, 1]], t, { depth: 1.6, outline: 1.5 }); pen.form([[26, 34, 1], [46, 34, 1], [46, 39, 1], [26, 39, 1]], t, { depth: 1.6, outline: 1.5 });
  pen.form([[18, 6], [36, 9], [54, 6], [56, 13], [36, 17], [16, 13]], tone('#7b2f28'), { depth: 2.6, outline: 1.9 });
});
const key = thing((pen) => {
  const t = tone('#a9782f', 0.5);
  pen.contour(ellipse(20, 36, 11, 11, 0, 40), 9, { color: INK, light: { x: 0, y: 0 } }); pen.contour(ellipse(20, 36, 11, 11, 0, 40), 5, { color: t.base, light: { x: 0, y: 0 } });
  pen.form([[31, 33, 1], [64, 33, 1], [64, 39, 1], [60, 39, 1], [60, 50, 1], [55, 50, 1], [55, 44, 1], [51, 44, 1], [51, 50, 1], [46, 50, 1], [46, 39, 1], [31, 39, 1]], t, { depth: 2, outline: 1.8 });
});
const milestone = thing((pen) => {
  const s = curve([[18, 66, 1], [17, 26], [24, 11], [36, 7], [48, 11], [55, 26], [55, 66, 1]]);
  cast(pen, s, -3.4, 3); pen.form(s, tone('#a39d92'), { depth: 6, outline: 2.1 }); pen.inside(s, () => { pen.grain({ x: 16, y: 8, w: 40, h: 58 }, 90, INK, 0.4, 1.1); });
  for (const [x, y] of [[28, 30], [36, 30], [44, 30], [32, 46], [40, 46]] as const) { pen.line([[x - 4, y - 7], [x + 4, y + 7]], 2, { taper: [1, 1] }); pen.line([[x + 4, y - 7], [x - 4, y + 7]], 1.4, { taper: [1, 1] }); }
  pen.line([[8, 66], [36, 67.4], [66, 65.6]], 2.2);
});

export const PIECES: Record<string, Piece> = {
  brass: plate('#c08f3c', false, 0.5), 'brass-down': plate('#c08f3c', true, 0.5),
  iron: plate('#55504e', false, 0.2), 'iron-down': plate('#55504e', true, 0.2),
  rivet: boss('#c08f3c', false), 'rivet-down': boss('#c08f3c', true), 'rivet-iron': boss('#4b4645', false, 0.2), 'rivet-iron-down': boss('#4b4645', true, 0.2),
  'sign-right': sign('right', 3), 'sign-left': sign('left', 8), board: sign('none', 21),
  hand, coin, purse, cartridge, spent, belt, loop, lock,
  'mark-common': tack, 'mark-uncommon': stud, 'mark-rare': concho('#a9b0b3', 8, 'dot'), 'mark-epic': concho('#cf9f43', 6, 'star'), 'mark-legendary': crown, 'mark-boss': markBoss,
  'seal-skull': sealSkull, 'seal-star': sealStar, 'seal-tick': sealTick,
  tag: tag('#d8c08d', 3), 'tag-on': tag('#e9cd8a', 3), ticket, strip, cubby: cubby(false), 'cubby-on': cubby(true),
  lantern, chain, target, hole, dice, mirror, peg, bell, puff, post, 'stamp-hand': stampHand,
  bottle, bandage, lid, foot, cup, oil, chalk, splint, crutch, key, milestone, 'medal-1': { ...stud, scale: 10 }, 'medal-2': { ...concho('#a9b0b3', 8, 'dot'), scale: 10 }, 'medal-3': { ...concho('#cf9f43', 6, 'star'), scale: 10 },
};
void rgba; void mix; void BLOOD; void BONE;

function render(p: Piece): HTMLCanvasElement {
  const s = sheet(p.w, p.h, p.scale ?? 3);
  p.paint(new Pen(s.ctx, p.seed ?? 1));
  return s.canvas;
}
declare global { interface Window { __bake(name: string): Promise<string>; __names: string[]; __ready: boolean } }
window.__names = Object.keys(PIECES);
window.__bake = async (name) => {
  const blob = await new Promise<Blob>((r) => render(PIECES[name]!).toBlob((b) => r(b!), 'image/webp', 0.9));
  return btoa(Array.from(new Uint8Array(await blob.arrayBuffer()), (b) => String.fromCharCode(b)).join(''));
};
const only = new URLSearchParams(location.search).get('only')?.split(',');
const zoom = Number(new URLSearchParams(location.search).get('zoom') ?? 1.6);
if (!new URLSearchParams(location.search).has('silent')) for (const [name, p] of Object.entries(PIECES)) {
  if (only && !only.some((o) => name.startsWith(o))) continue;
  const f = document.createElement('figure');
  const c = render(p);
  c.style.width = `${p.w * zoom}px`;
  f.append(c, name);
  document.getElementById('c')!.append(f);
}
window.__ready = true;
