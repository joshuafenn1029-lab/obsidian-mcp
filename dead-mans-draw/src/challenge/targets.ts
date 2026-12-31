/** Things to shoot at, painted once with the pen. Feet, or middles, at the origin, the way src/challenge/gallery.ts measures them. */
import { CanvasSource, Sprite, Texture } from 'pixi.js';
import { BLOOD, INK, mix, tone } from '../art/color';
import { curve, ellipse, Pen, sheet, type P } from '../art/pen';
import { TAU } from '../core/math';
import type { Part } from './gallery';

interface Picture { t: Texture; ax: number; ay: number }
const DETAIL = 3.4;
const shelf = new Map<string, Picture>();
/** `x`, `y`: how far the origin lies from the left and top of the sheet. */
function picture(name: string, w: number, h: number, x: number, y: number, draw: (pen: Pen) => void): Picture {
  let p = shelf.get(name);
  if (!p) {
    const s = sheet(w, h, DETAIL, x, y);
    draw(new Pen(s.ctx, name.length + 3));
    p = { t: new Texture({ source: new CanvasSource({ resource: s.canvas, resolution: DETAIL }) }), ax: x / w, ay: y / h };
    shelf.set(name, p);
  }
  return p;
}
const hang = (p: Picture): Sprite => { const s = new Sprite(p.t); s.anchor.set(p.ax, p.ay); return s; };
const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];

const GLASS = ['#6b4a1e', '#3f6b46', '#7fa3a0'];
const BOTTLE: P[] = [[-6.4, 0, 1], [-6.8, -8], [-6.4, -17], [-2.9, -23], [-2.6, -34, 1], [2.6, -34, 1], [2.9, -23], [6.4, -17], [6.8, -8], [6.4, 0, 1]];
export const bottle = (look: number): Sprite => hang(picture(`bottle${look}`, 26, 48, 13, 43, (pen) => {
  const t = tone(GLASS[look % 3]!, 0.6);
  const c = curve(BOTTLE, true, 0.5, 0.7);
  pen.form(c, t, { depth: 2.6, core: 1.2, outline: 1.5, rim: 0.7 });
  pen.inside(c, () => { pen.line([[3.9, -20], [4.7, -14], [4.6, -3]], 1.5, { color: '#fff4da', alpha: 0.85 }); pen.line([[1.5, -32], [1.6, -25]], 0.9, { color: '#fff4da', alpha: 0.8 }); pen.fill(box(-8, -15, 3.4, -5.4), '#e6d3a4'); pen.line([[-6, -12], [1.8, -12]], 1.1, { wobble: 0 }); pen.line([[-5, -9.4], [0.6, -9.4]], 0.6, { wobble: 0 }); pen.line([[-5, -7.6], [1, -7.6]], 0.6, { wobble: 0 }); });
  pen.form(box(-3.2, -35.6, 3.2, -32.4), tone('#8a5a34'), { depth: 1, outline: 1, rim: 0.4 });
}));
/** What is left standing. */
export const stump = (look: number): Sprite => hang(picture(`stump${look}`, 26, 20, 13, 16, (pen) => { const t = tone(GLASS[look % 3]!, 0.6); pen.form([[-6.4, 0, 1], [-6.8, -7, 1], [-4.2, -4, 1], [-2.6, -9.4, 1], [0.4, -3.6, 1], [3.2, -6.4, 1], [4.6, -11, 1], [6.8, -5, 1], [6.4, 0, 1]], t, { depth: 1.6, outline: 1.3, rim: 0.8 }); }));
export const can = (look: number): Sprite => hang(picture(`can${look}`, 28, 30, 14, 25, (pen) => {
  const tin = tone('#a9aca8', 0.7);
  const c = curve([[-7.6, -0.4, 1], [-7.6, -19.6, 1], [7.6, -19.6, 1], [7.6, -0.4, 1]]);
  pen.form(c, tin, { depth: 2.4, core: 1.2, outline: 1.5, rim: 0.7 });
  pen.inside(c, () => { pen.fill(box(-9, -15.8, 9, -4), ['#8c3a2a', '#2f5d62', '#b98236'][look % 3]!); pen.fill(box(-9, -15.8, -4.6, -4), '#241527', 0.4); pen.fill(ellipse(0.6, -9.9, 3.9, 3.6), '#eadfbe'); pen.line([[-1.4, -9.9], [2.6, -9.9]], 1, { wobble: 0 }); pen.line([[4.8, -19], [4.8, -1]], 1.1, { color: '#fff4da', alpha: 0.85, wobble: 0, taper: [1, 1] }); });
  pen.form(ellipse(0, -19.6, 7.7, 2, 0, 24), tin, { depth: 0.8, outline: 1, rim: 0.3 });
}));
export const card = (look: number): Sprite => hang(picture(`card${look}`, 28, 34, 14, 17, (pen) => {
  pen.form(curve([[-8.6, -11.6, 1], [8.6, -11.6, 1], [8.6, 11.6, 1], [-8.6, 11.6, 1]]), tone('#f1e6c8'), { depth: 1.2, outline: 1.5, rim: 0.4 });
  const c = look % 2 ? INK : BLOOD;
  if (look % 2) { pen.fill([[0, -6.4, 1], [5, 0.6], [2, 3], [0.8, 1.8], [1.8, 6, 1], [-1.8, 6, 1], [-0.8, 1.8], [-2, 3], [-5, 0.6]], c); } else pen.fill([[0, 6.4, 1], [-5.6, -1], [-3.4, -5.2], [0, -2.6, 1], [3.4, -5.2], [5.6, -1]], c);
  for (const s of [-1, 1]) pen.fill(ellipse(s * -6, s * -8.8, 1.1, 1.3), c);
}));
export const cardBack = (): Sprite => hang(picture('cardback', 28, 34, 14, 17, (pen) => { pen.form(curve([[-8.6, -11.6, 1], [8.6, -11.6, 1], [8.6, 11.6, 1], [-8.6, 11.6, 1]]), tone('#8c3a2a'), { depth: 1.2, outline: 1.5, rim: 0.4 }); pen.inside(box(-7, -10, 7, 10), () => { for (const a of [0.8, -0.8]) pen.hatch({ x: -9, y: -12, w: 18, h: 24 }, { angle: a, gap: 2.4, w: 0.7, color: '#eadfbe', alpha: 0.75, length: 1, loose: 0 }); }); }));
export const pan = (): Sprite => hang(picture('pan', 50, 78, 25, 50, (pen) => {
  const iron = tone('#4a484c', 0.5);
  pen.form(curve([[-2.6, -14, 1], [-2.1, -40], [-3.4, -45], [0, -47.6], [3.4, -45], [2.1, -40], [2.6, -14, 1]]), iron, { depth: 1.3, outline: 1.5, rim: 0.5 });
  pen.fill(ellipse(0, -44, 1.3, 1.6), INK);
  pen.form(ellipse(0, 0, 18, 18, 0, 48), iron, { depth: 2.6, core: 1.2, outline: 1.9, rim: 0.9 });
  pen.form(ellipse(0, 0, 14, 14, 0, 40), tone('#3a383d', 0.4), { depth: -2, core: -1, outline: 1, rim: 0 });
  pen.fill(ellipse(0, 0, 6.4, 6.4), '#e6d3a4', 0.9); pen.fill(ellipse(0, 0, 2.8, 2.8), BLOOD);
  pen.line([[6, -9], [10, -4], [10.4, 2]], 1.3, { color: '#d8d8dc', alpha: 0.8 });
}));

/** The wooden outlaw, facing the shooter: his gun is on the left. He has been shot before, by worse. */
export const board = (look: number): Sprite => hang(picture(`board${look}`, 116, 222, 62, 214, (pen) => {
  const cloth = [['#7a3f2c', '#2f2a2e'], ['#3f5a63', '#54402c'], ['#8a6a34', '#3a2a3a']][look % 3] as [string, string];
  const [coat, pants] = cloth.map((c) => tone(c)) as [ReturnType<typeof tone>, ReturnType<typeof tone>];
  const skin = tone('#d2a473'); const black = tone('#2b2428');
  const outline = 2;
  // One piece of plank behind everything, so that he is plainly a board on a stick.
  const edge = curve([[-24, -2, 1], [-22, -46], [-19, -84], [-25, -112], [-53, -118, 1], [-55, -140, 1], [-24, -154], [-17, -164], [-30, -184], [-15, -190], [-13, -206], [0, -209], [14, -206], [15, -190], [31, -184], [17, -164], [25, -152], [28, -120], [21, -88], [23, -46], [26, -2, 1]]);
  pen.form(curve(edge.pts.map((p): P => [p.x + 2.6, p.y + 1.4])), tone('#8a6236'), { depth: 2, outline: 2.2 });
  pen.form(edge, tone('#c19a63'), { depth: 3, outline: 1.8 });
  pen.inside(edge, () => {
    pen.form([[-19, -88, 1], [19, -88, 1], [22, -46], [22, 0, 1], [6, 0, 1], [2, -60, 1], [-4, 0, 1], [-21, 0, 1], [-20, -46]], pants, { depth: 5, outline });
    for (const x of [-22, 5]) pen.form([[x, -14, 1], [x + 17, -14, 1], [x + 18, 2, 1], [x - 1, 2, 1]], black, { depth: 2, outline: 1.6 });
    pen.form([[-21, -152], [0, -158], [22, -151], [25, -120], [20, -84, 1], [-20, -84, 1], [-23, -118]], coat, { depth: 5, outline });
    pen.form([[-7, -156, 1], [8, -156, 1], [3, -90, 1], [-3, -90, 1]], tone('#e2d3ae'), { depth: 2, outline: 1.3 });
    pen.form(box(-20, -92, 20, -84), black, { depth: 1.4, outline: 1.4 }); pen.form(box(-5, -93.4, 5, -82.6), tone('#c39a4a', 0.6), { depth: 1, outline: 1.2 });
    pen.form([[-17, -151, 1], [-46, -137, 1], [-49, -122, 1], [-14, -130, 1]], coat, { depth: 3, outline: 1.8 });
    pen.form(ellipse(-48, -128.5, 6, 6.6), skin, { depth: 1.6, outline: 1.4 });
    pen.form([[-55, -139, 1], [-50, -139, 1], [-47, -126, 1], [-52, -122, 1]], tone('#6d7074', 0.6), { depth: 1, outline: 1.2 });
    pen.form(curve([[-13, -184, 1], [14, -184, 1], [13, -166], [6, -156], [-6, -156], [-12, -166]]), skin, { depth: 3.4, outline: 1.8 });
    pen.form([[-14, -168, 1], [14, -168, 1], [9, -155], [0, -148, 1], [-9, -155]], tone('#9a4a38'), { depth: 2.4, outline: 1.5 });
    for (const x of [-6, 5]) { pen.fill(ellipse(x, -175, 2.6, 1.9), '#f1e6c8'); pen.fill(ellipse(x - 0.8, -175, 1.2, 1.5), INK); }
    pen.line([[-11, -180.4], [-3, -177.6]], 2); pen.line([[10, -180.4], [2, -177.6]], 2);
    pen.form([[-29, -185], [-14, -189], [-12, -206], [0, -203], [13, -206], [15, -189], [30, -185], [14, -181], [-14, -181]], black, { depth: 2.6, outline: 1.8 });
    // Seams of the planks, weather, and holes somebody plugged.
    for (const x of [-32, -10, 12]) pen.line([[x, -212], [x + 0.6, -110], [x, 4]], 0.9, { color: INK, alpha: 0.5, wobble: 0.6 });
    pen.dry([[-26, -40], [0, -60], [26, -52]], 60, '#c19a63', 0.28, 26); pen.grain({ x: -56, y: -210, w: 90, h: 212 }, 260, INK, 0.3, 1);
    for (const [x, y] of [[14, -112], [-15, -60], [18, -30], [4, -196]] as const) pen.fill(ellipse(x, y, 1.8, 1.9), INK, 0.85);
  });
}));
/** Chalk round the part that counts. */
export const chalk = (part: Part): Sprite => { const [w, h] = { head: [44, 42], chest: [52, 50], arm: [56, 36], leg: [64, 92] }[part] as [number, number]; const s = hang(picture(`chalk-${part}`, w + 16, h + 16, w / 2 + 8, h / 2 + 8, (pen) => { const ring = (k: number): P[] => Array.from({ length: 15 }, (_, i): P => { const a = -1.2 + (i / 14) * (TAU + 0.5); return [Math.cos(a) * (w / 2 + k), Math.sin(a) * (h / 2 + k)]; }); pen.line(ring(1), 6.4, { color: INK, alpha: 0.75, taper: [0.4, 0.3] }); pen.line(ring(0), 3.6, { color: '#fff4da', taper: [0.4, 0.2], wobble: 0.35 }); })); return s; };
export const CHALK: Record<Part, [number, number]> = { head: [0, -171], chest: [0, -139], arm: [-35, -133], leg: [0, -44] };
export const hole = (): Sprite => hang(picture('hole', 14, 14, 7, 7, (pen) => { pen.fill([[-4.6, -1], [-1.4, -4.4, 1], [1, -2.6], [4.6, -2, 1], [3, 1.4], [3.4, 4.2, 1], [-0.6, 3], [-4, 3.6, 1]], '#d9b57c'); pen.fill(ellipse(0, 0, 2.5, 2.6), INK); }));

const weathered = (pen: Pen, x0: number, y0: number, x1: number, y1: number, along: boolean): void => {
  const t = tone('#8a6b48');
  const c = curve(box(x0, y0, x1, y1));
  pen.form(c, t, { depth: along ? 2 : 2.6, outline: 1.7 });
  pen.inside(c, () => { const n = Math.ceil(((along ? y1 - y0 : x1 - x0) / 3)); for (let i = 1; i < n; i++) { const k = i * 3 + pen.rng.range(-0.6, 0.6); pen.line(along ? [[x0, y0 + k], [(x0 + x1) / 2, y0 + k + pen.rng.range(-0.8, 0.8)], [x1, y0 + k]] : [[x0 + k, y0], [x0 + k + pen.rng.range(-0.8, 0.8), (y0 + y1) / 2], [x0 + k, y1]], 0.6, { color: t.deep, alpha: 0.65 }); } });
};
/** Rail with its posts: 300 wide, its top at y = 0. */
export const fence = (): Sprite => hang(picture('fence', 312, 104, 156, 6, (pen) => { for (const x of [-128, 0, 128]) weathered(pen, x - 6, 2, x + 6, 93, false); weathered(pen, -148, 46, 148, 56, true); weathered(pen, -150, 0, 150, 10, true); for (const x of [-128, 0, 128]) { pen.fill(ellipse(x, 5, 1.4, 1.4), mix(INK, '#8a6b48', 0.15)); pen.fill(ellipse(x, 51, 1.4, 1.4), INK); } }));
/** The bar the pans hang from: 260 wide, the bar's underside at y = 0. */
export const gallows = (): Sprite => hang(picture('gallows', 276, 244, 138, 12, (pen) => { for (const x of [-122, 122]) weathered(pen, x - 6, -4, x + 6, 224, false); weathered(pen, -132, -10, 132, 0, true); for (const s of [-1, 1]) { pen.line([[s * 116, 26], [s * 92, 0]], 6.4, { color: INK, taper: [1, 1] }); pen.line([[s * 116, 26], [s * 92, 0]], 4, { color: '#8a6b48', taper: [1, 1] }); } }));
/** One post with a top: the drill needs nothing else. */
export const postOnly = (): Sprite => hang(picture('post', 44, 150, 22, 6, (pen) => { weathered(pen, -6, 4, 6, 140, false); weathered(pen, -15, 0, 15, 6, true); }));
