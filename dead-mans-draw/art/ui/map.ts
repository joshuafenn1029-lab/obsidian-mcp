/**
 * The frontier, drawn by somebody who has ridden it. Ink and thin washes on a nearly white ground, because the interface
 * lays it over its own old paper. Every little drawing stands above its point, so the pin and the name have room below.
 */
import { INK, mix, tone } from '../../src/art/color';
import { curve, ellipse, Pen, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import type { TerritoryId } from '../../src/types/common';
import { Noise, smooth } from '../kit/noise';
import { pixels } from '../kit/pixels';
import type { Output } from '../studio';

const [W, H] = [2000, 900];
const AT: Record<TerritoryId, [number, number]> = {
  dustwater: [0.1, 0.76], 'broken-bit': [0.2, 0.43], 'cinder-gorge': [0.305, 0.8], 'crooked-ace': [0.41, 0.42], 'perdition-line': [0.52, 0.78],
  'black-vein': [0.625, 0.44], 'hangmans-timber': [0.73, 0.81], 'hollow-creek': [0.825, 0.45], 'last-mile': [0.915, 0.78],
};
const wash = (pen: Pen, pts: P[], color: string, a = 0.4): void => { pen.fill(pts, color, a); };
const box = (x: number, y: number, w: number, h: number, lean = 0): P[] => [[x, y, 1], [x + w, y, 1], [x + w + lean, y - h, 1], [x + lean, y - h, 1]];

function shack(pen: Pen, x: number, y: number, w: number, h: number, color: string, o: { top?: 'flat' | 'gable' | 'step'; lean?: number; dark?: boolean } = {}): void {
  const { top = 'flat', lean = 0 } = o;
  const t = tone(color);
  const front: P[] = top === 'gable' ? [[x, y, 1], [x + w, y, 1], [x + w + lean, y - h * 0.68, 1], [x + w / 2 + lean, y - h, 1], [x + lean, y - h * 0.68, 1]] : top === 'step' ? [[x, y, 1], [x + w, y, 1], [x + w + lean, y - h * 0.8, 1], [x + w * 0.8 + lean, y - h * 0.8, 1], [x + w * 0.8 + lean, y - h, 1], [x + w * 0.2 + lean, y - h, 1], [x + w * 0.2 + lean, y - h * 0.8, 1], [x + lean, y - h * 0.8, 1]] : box(x, y, w, h, lean);
  pen.form([[x + w, y, 1], [x + w + w * 0.34, y - 5, 1], [x + w * 1.34 + lean, y - h * 0.62, 1], [x + w + lean, y - h * 0.66, 1]], tone(mix(color, INK, 0.25)), { depth: 0, rim: 0, outline: 2 });
  pen.form(front, t, { depth: 4, core: 0, rim: 0, outline: 2.6 });
  for (let i = 1; i < 5; i++) pen.line([[x + 2 + (lean * i) / 5, y - (h * 0.66 * i) / 5], [x + w - 2 + (lean * i) / 5, y - (h * 0.66 * i) / 5]], 0.9, { color: t.line, alpha: 0.5 });
  pen.fill(box(x + w * 0.38, y, w * 0.24, h * 0.36, lean * 0.3), INK, 0.85);
  for (const k of [0.12, 0.7]) pen.fill(box(x + w * k + lean * 0.4, y - h * 0.32, w * 0.17, h * 0.17), INK, 0.8);
}
function pine(pen: Pen, x: number, y: number, s: number): void {
  const t = tone('#7f9a83');
  pen.line([[x, y], [x, y - s * 0.3]], 3);
  for (let i = 2; i >= 0; i--) { const w = s * (0.14 + i * 0.09); const b = y - s * 0.16 - (2 - i) * s * 0.25; pen.form([[x, b - s * 0.38, 1], [x + w, b, 1], [x + w * 0.4, b - 3], [x, b + 2], [x - w * 0.4, b - 3], [x - w, b, 1]], t, { depth: 4, core: 0, rim: 0, outline: 2 }); }
}
function peak(pen: Pen, x: number, y: number, w: number, h: number, color = '#b9b3ac'): void {
  const r = pen.rng;
  const top: P = [x + r.range(-0.06, 0.06) * w, y - h, 1];
  const left: P[] = [[x - w / 2, y, 1], [x - w * 0.3, y - h * 0.4, 1], [x - w * 0.2, y - h * 0.5, 1], [x - w * 0.08, y - h * 0.84, 1]];
  const right: P[] = [[x + w * 0.1, y - h * 0.78, 1], [x + w * 0.22, y - h * 0.46, 1], [x + w * 0.34, y - h * 0.34, 1], [x + w / 2, y, 1]];
  pen.fill([...left, top, ...right], '#fbf5e6');
  pen.fill([top, ...right, [x + w * 0.06, y, 1], [x - w * 0.02, y - h * 0.4, 1], [x + w * 0.05, y - h * 0.62, 1]], color);
  pen.line([...left, top], 2.4); pen.line([top, ...right], 3.6);
  pen.line([top, [x + w * 0.05, y - h * 0.62], [x - w * 0.02, y - h * 0.4], [x + w * 0.05, y - h * 0.1]], 1.8);
  for (let i = 0; i < 9; i++) { const k = i / 9; const sx = x + w * (0.05 + k * 0.36); const sy = y - h * (0.84 - k * 0.8); pen.line([[sx, sy], [sx - w * 0.05, sy + h * 0.2]], 1.2, { alpha: 0.7 }); }
}
function cross(pen: Pen, x: number, y: number, s: number, lean: number): void { pen.line([[x, y], [x + lean, y - s]], 4, { taper: [1, 0.9] }); pen.line([[x - s * 0.28 + lean * 0.7, y - s * 0.7], [x + s * 0.3 + lean * 0.7, y - s * 0.68]], 3.4, { taper: [0.9, 0.9] }); }
function snag(pen: Pen, x: number, y: number, s: number, side: 1 | -1): void {
  pen.line([[x - 5, y], [x, y - s * 0.4], [x + side * 4, y - s * 0.72]], 9, { taper: [1, 0.4] });
  for (const [a, b, c, w] of [[0.42, 0.5, 0.52, 5], [0.55, -0.42, 0.86, 4.4], [0.68, 0.26, 1.02, 4], [0.72, -0.12, 1.04, 3.4]]) { pen.line([[x + side * 2, y - s * a], [x + side * s * b * 0.6, y - s * (a + c) * 0.52], [x + side * s * b, y - s * c]], w, { taper: [1, 0.1] }); pen.line([[x + side * s * b * 0.6, y - s * (a + c) * 0.52], [x + side * s * (b * 0.7 + 0.08), y - s * (c + 0.12)]], 2, { taper: [1, 0] }); }
}
const DRAW: Record<TerritoryId, (pen: Pen, x: number, y: number) => void> = {
  dustwater(pen, x, y) {
    shack(pen, x - 118, y, 50, 74, '#c9a67e', { top: 'step' }); shack(pen, x + 48, y + 2, 48, 66, '#bf9a78');
    pen.form([[x - 34, y, 1], [x + 30, y, 1], [x + 30, y - 40, 1], [x - 2, y - 66, 1], [x - 34, y - 40, 1]], tone('#dfd0b0'), { depth: 5, core: 0, rim: 0, outline: 2.6 });
    pen.form(box(x - 14, y, 24, 88), tone('#dfd0b0'), { depth: 4, core: 0, rim: 0, outline: 2.6 }); pen.form([[x - 18, y - 88, 1], [x + 14, y - 88, 1], [x - 2, y - 134, 1]], tone('#8f6f62'), { depth: 4, core: 0, rim: 0, outline: 2.6 });
    cross(pen, x - 2, y - 132, 20, 0); pen.fill(ellipse(x - 2, y - 74, 6, 8), INK); pen.fill(box(x - 9, y, 14, 26), INK, 0.85);
  },
  'broken-bit'(pen, x, y) {
    pen.form([[x - 96, y, 1], [x - 14, y, 1], [x - 14, y - 44, 1], [x - 26, y - 66, 1], [x - 55, y - 82, 1], [x - 84, y - 66, 1], [x - 96, y - 44, 1]], tone('#b67a68'), { depth: 6, core: 0, rim: 0, outline: 2.8 });
    pen.form(box(x - 72, y, 34, 40), tone('#d9c6a4'), { depth: 0, rim: 0, outline: 2 }); pen.line([[x - 72, y], [x - 38, y - 40]], 2); pen.line([[x - 38, y], [x - 72, y - 40]], 2);
    for (const s of [-1, 1]) pen.line([[x + 48 + s * 17, y], [x + 48 + s * 4, y - 92]], 2.8, { taper: [1, 0.8] });
    for (const k of [0.25, 0.5, 0.75]) pen.line([[x + 48 - 17 + 13 * k, y - 92 * k], [x + 48 + 17 - 13 * k, y - 92 * k]], 1.8);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; pen.form([[x + 48 + Math.cos(a) * 9, y - 98 + Math.sin(a) * 9, 1], [x + 48 + Math.cos(a - 0.16) * 32, y - 98 + Math.sin(a - 0.16) * 32, 1], [x + 48 + Math.cos(a + 0.16) * 32, y - 98 + Math.sin(a + 0.16) * 32, 1]], tone('#d7c8a8'), { depth: 0, rim: 0, outline: 1.6 }); }
    for (let i = 0; i < 6; i++) pen.line([[x - 128 + i * 52, y + 14], [x - 128 + i * 52, y - 9]], 2.8); for (const d of [-4, 5]) pen.line([[x - 134, y + d], [x + 4, y + d + 2], [x + 140, y + d]], 1.8);
  },
  'cinder-gorge'(pen, x, y) {
    const t = tone('#cf8d6c');
    pen.form([[x - 150, y, 1], [x - 140, y - 62, 1], [x - 98, y - 66, 1], [x - 84, y, 1]], t, { depth: 9, core: 0, rim: 0, outline: 2.8 }); pen.form([[x + 80, y, 1], [x + 92, y - 82, 1], [x + 138, y - 78, 1], [x + 156, y, 1]], t, { depth: 9, core: 0, rim: 0, outline: 2.8 });
    pen.form([[x - 62, y, 1], [x - 60, y - 50], [x - 38, y - 92], [x, y - 108], [x + 40, y - 92], [x + 58, y - 50], [x + 60, y, 1], [x + 32, y, 1], [x + 32, y - 44], [x + 20, y - 70], [x + 6, y - 78], [x + 4, y - 54], [x - 4, y - 46, 1], [x - 6, y - 76], [x - 22, y - 68], [x - 32, y - 44], [x - 32, y, 1]], t, { depth: 7, core: 0, rim: 0, outline: 3 });
    for (const k of [18, 36, 54]) { pen.line([[x - 143 + k * 0.1, y - k], [x - 92, y - k + 2]], 1.3); pen.line([[x + 86 + k * 0.1, y - k - 6], [x + 148 - k * 0.16, y - k - 4]], 1.3); }
  },
  'crooked-ace'(pen, x, y) {
    shack(pen, x - 112, y, 46, 66, '#b9a07c', { top: 'gable' }); shack(pen, x - 54, y + 2, 56, 86, '#c08f74', { top: 'step' });
    // A river boat, still under steam.
    pen.form([[x + 26, y + 4], [x + 40, y + 16], [x + 128, y + 16], [x + 146, y, 1], [x + 30, y, 1]], tone('#e2d5b6'), { depth: 5, core: 0, rim: 0, outline: 2.8 }); pen.form(box(x + 44, y, 80, 22), tone('#e2d5b6'), { depth: 0, rim: 0, outline: 2.2 }); pen.form(box(x + 56, y - 22, 54, 16), tone('#e2d5b6'), { depth: 0, rim: 0, outline: 2 });
    for (const c of [74, 94]) { pen.form(box(x + c, y - 38, 8, 30), tone('#5d5250'), { depth: 2, core: 0, rim: 0, outline: 2 }); pen.line([[x + c + 4, y - 70], [x + c + 16, y - 84], [x + c + 10, y - 98], [x + c + 30, y - 108]], 3, { alpha: 0.6 }); }
    pen.form(ellipse(x + 34, y - 2, 15, 15), tone('#b67a68'), { depth: 0, rim: 0, outline: 2.4 }); for (let i = 0; i < 4; i++) { const a = i * 0.785; pen.line([[x + 34 - Math.cos(a) * 14, y - 2 - Math.sin(a) * 14], [x + 34 + Math.cos(a) * 14, y - 2 + Math.sin(a) * 14]], 1.6); }
    for (let i = 0; i < 5; i++) pen.line([[x + 52 + i * 15, y - 5], [x + 59 + i * 15, y - 5], [x + 59 + i * 15, y - 14]], 1.6);
  },
  'perdition-line'(pen, x, y) {
    const t = tone('#7c7a7c');
    for (const [c, r] of [[-52, 14], [-20, 14], [12, 14], [44, 9], [66, 9]]) { pen.form(ellipse(x + c, y - r, r, r), tone('#c9bda2'), { depth: 0, rim: 0, outline: 3 }); pen.fill(ellipse(x + c, y - r, 3, 3), INK); }
    pen.form(box(x - 36, y - 26, 110, 32), t, { depth: 7, core: 0, rim: 0, outline: 2.8 }); pen.form(box(x - 84, y - 20, 50, 64), tone('#a87262'), { depth: 6, core: 0, rim: 0, outline: 2.8 }); pen.form(box(x - 92, y - 84, 66, 7), t, { depth: 0, rim: 0, outline: 2.4 }); pen.fill(box(x - 72, y - 52, 24, 20), '#f4e2b4'); pen.contour(curve(box(x - 72, y - 52, 24, 20)), 2);
    pen.form([[x + 50, y - 58, 1], [x + 62, y - 58, 1], [x + 70, y - 94, 1], [x + 42, y - 94, 1]], t, { depth: 4, core: 0, rim: 0, outline: 2.8 }); pen.form([[x - 4, y - 58, 1], [x + 22, y - 58, 1], [x + 16, y - 74], [x + 2, y - 74]], tone('#cda45a'), { depth: 3, core: 0, rim: 0, outline: 2.2 });
    pen.form([[x + 74, y - 22, 1], [x + 104, y - 2, 1], [x + 74, y - 2, 1]], tone('#a87262'), { depth: 0, rim: 0, outline: 2.4 });
    pen.line([[x + 56, y - 98], [x + 34, y - 118], [x + 6, y - 116], [x - 24, y - 134], [x - 60, y - 130]], 8, { alpha: 0.35, taper: [0.5, 0.1] }); pen.line([[x + 54, y - 96], [x + 30, y - 108], [x + 2, y - 108], [x - 28, y - 122]], 2.6, { alpha: 0.8 });
  },
  'black-vein'(pen, x, y) {
    peak(pen, x - 74, y, 150, 128, '#a9a6a6'); peak(pen, x + 92, y, 130, 104, '#a9a6a6');
    pen.fill([[x - 96, y, 1], [x - 94, y - 26], [x - 78, y - 36], [x - 62, y - 26], [x - 60, y, 1]], INK, 0.9);
    for (const s of [-1, 1]) pen.line([[x + 14 + s * 26, y], [x + 14 + s * 8, y - 100]], 4.4, { taper: [1, 0.9] });
    for (const k of [0.28, 0.56, 0.82]) pen.line([[x + 14 - 26 + 18 * k, y - 100 * k], [x + 14 + 26 - 18 * k, y - 100 * k]], 2.8); pen.line([[x - 7, y - 28], [x + 30, y - 56]], 2); pen.line([[x + 35, y - 28], [x - 2, y - 56]], 2);
    pen.form(ellipse(x + 14, y - 106, 15, 15), tone('#d9cba8'), { depth: 0, rim: 0, outline: 3.4 }); pen.line([[x + 14, y - 121], [x + 14, y - 91]], 2); pen.line([[x - 1, y - 106], [x + 29, y - 106]], 2); pen.line([[x + 26, y - 100], [x + 64, y]], 3);
  },
  'hangmans-timber'(pen, x, y) {
    for (const [c, s] of [[-128, 84], [-96, 104], [104, 100], [138, 80], [-62, 72], [74, 74]]) pine(pen, x + c, y, s);
    snag(pen, x - 4, y, 128, 1); pen.line([[x + 44, y - 64], [x + 44, y - 40]], 2.6, { taper: [1, 1] }); pen.line(curve([[x + 44, y - 41], [x + 37, y - 32], [x + 44, y - 23], [x + 51, y - 32], [x + 44, y - 41]], true), 2.8, { taper: [1, 1] });
  },
  'hollow-creek'(pen, x, y) {
    shack(pen, x - 118, y, 48, 66, '#bdb8aa', { lean: 10 }); shack(pen, x - 50, y + 2, 54, 78, '#b0aea4', { top: 'gable', lean: -9 });
    for (const [a, b] of [[36, 48], [84, 80], [60, 64]]) pen.line([[x + a, y], [x + b + 8, y - 66]], 3.4, { taper: [1, 0.9] }); pen.line([[x + 40, y - 30], [x + 88, y - 34]], 2.4);
    pen.form([[x + 48, y - 64, 1], [x + 100, y - 72, 1], [x + 106, y - 116, 1], [x + 54, y - 108, 1]], tone('#b5a78e'), { depth: 7, core: 0, rim: 0, outline: 3 }); pen.form([[x + 48, y - 106, 1], [x + 112, y - 118, 1], [x + 78, y - 140, 1]], tone('#8c857c'), { depth: 4, core: 0, rim: 0, outline: 2.8 });
  },
  'last-mile'(pen, x, y) {
    pen.fill([[x - 140, y], [x - 90, y - 26], [x - 20, y - 46], [x + 50, y - 40], [x + 110, y - 18], [x + 140, y]], '#cfc3bb'); pen.line([[x - 140, y], [x - 90, y - 26], [x - 20, y - 46], [x + 50, y - 40], [x + 110, y - 18], [x + 140, y]], 3.4);
    for (let i = 0; i < 12; i++) pen.line([[x - 100 + i * 18, y - 14 - 16 * Math.sin(i / 3.6)], [x - 108 + i * 18, y - 4]], 1.2, { alpha: 0.6 });
    snag(pen, x + 18, y - 42, 112, -1); for (const [c, d, s, l] of [[-92, -24, 30, -3], [-62, -34, 34, 3], [-30, -42, 28, -2], [62, -36, 32, 4], [92, -26, 28, -3]]) cross(pen, x + c, y + d, s, l);
  },
};

export function map(): Output[] {
  const noise = new Noise(71);
  const page = pixels(W, H, (x, y, out) => {
    const edge = Math.min(x, W - x, y, H - y);
    const old = (noise.fbm(x * 0.004, y * 0.004, 5) + 0.2) * smooth(0, 150, edge);
    const v = 1 - Math.max(0, old) * 0.13 - (noise.at(x * 0.4, y * 0.4) + 1) * 0.008;
    out[0] = 255 * Math.min(1, v + 0.02); out[1] = 251 * v; out[2] = 240 * v * v;
  });
  const { canvas, ctx } = page;
  const pen = new Pen(ctx, 12);
  const rng = new Rng(12);
  const at = (id: TerritoryId): [number, number] => [AT[id][0] * W, AT[id][1] * H];
  // Desert in the west, timber in the east.
  for (const [x, y, rx, ry, c, a] of [[430, 760, 420, 170, '#e2a878', 0.3], [250, 330, 330, 170, '#dcc680', 0.26], [1450, 740, 330, 170, '#9db598', 0.32], [1290, 250, 420, 200, '#b9b4b4', 0.3], [1760, 640, 300, 200, '#b8adb4', 0.28]] as const) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `${c}ff`); g.addColorStop(0.6, `${c}aa`); g.addColorStop(1, `${c}00`); ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(rx, ry); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }
  // The river comes down from the snow, past the boat landing, and leaves by the south.
  const river: P[] = [[1140, 128], [1080, 176], [1000, 190], [960, 250], [1000, 330], [980, 400], [900, 424], [862, 500], [880, 590], [820, 660], [770, 740], [790, 820], [742, 905]];
  pen.line(river, 34, { color: '#a9c2c0', alpha: 0.85, taper: [0.14, 1], wobble: 0.3 });
  for (const s of [-1, 1]) pen.line(river.map(([x, y], i): P => [x + s * (4 + i * 1.15), y + s * 2]), 2.4, { taper: [0.4, 1] });
  for (let i = 2; i < 12; i++) { const [x, y] = river[i]; pen.line([[x - 6, y + 6], [x + 1, y + 13], [x + 7, y + 8]], 1.4, { alpha: 0.7 }); }
  // Mountains along the north, small ones first.
  const ridge: [number, number, number, number][] = [[1010, 118, 120, 80], [1420, 122, 130, 92], [1560, 118, 120, 76], [1100, 150, 160, 118], [1500, 160, 150, 104], [1210, 170, 180, 140], [1360, 168, 170, 128]];
  for (const [x, y, w, h] of ridge) peak(pen, x, y, w, h);
  for (const [x, y, w, h] of [[78, 250, 110, 60], [52, 330, 90, 46], [620, 156, 120, 56], [716, 142, 100, 44], [1900, 380, 100, 54]]) { pen.line([[x - w / 2, y], [x - w * 0.2, y - h * 0.8], [x, y - h], [x + w * 0.26, y - h * 0.6], [x + w / 2, y]], 2.8); for (let i = 0; i < 5; i++) pen.line([[x + i * w * 0.08, y - h * (0.9 - i * 0.14)], [x + i * w * 0.08 - 5, y - h * (0.56 - i * 0.1)]], 1.2, { alpha: 0.7 }); }
  // The gorge.
  const crack: P[] = [[330, 560], [420, 574], [470, 610], [560, 604], [640, 640], [700, 632]];
  wash(pen, [...crack, ...[...crack].reverse().map(([x, y]): P => [x + 4, y + 22])], '#a9583c', 0.5); pen.line(crack, 3.6); pen.line(crack.map(([x, y]): P => [x + 5, y + 22]), 2.4); for (let i = 0; i < 34; i++) { const k = rng.int(0, 4); const t = rng.next(); const [a, b] = [crack[k], crack[k + 1]]; const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; pen.line([[x, y], [x + 3, y + rng.range(8, 20)]], 1.4, { alpha: 0.75 }); }
  // The railway, from the south-west corner to the end of the line.
  const rails: P[] = [[560, 905], [690, 872], [820, 858], [960, 800], [1040, 716], [1130, 694], [1220, 640], [1290, 556], [1400, 508], [1500, 500], [1580, 506]];
  const line = curve(rails, false);
  pen.line(line, 2.8, { taper: [1, 1], wobble: 0 });
  for (let i = 4; i < line.pts.length - 2; i += 7) { const [a, b] = [line.pts[i - 2], line.pts[i + 2]]; const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; const [nx, ny] = [(b.y - a.y) / l, -(b.x - a.x) / l]; pen.line([[line.pts[i].x - nx * 7, line.pts[i].y - ny * 7], [line.pts[i].x + nx * 7, line.pts[i].y + ny * 7]], 2.2, { taper: [1, 1] }); }
  // Trees, brush and nothing much.
  const clear = (x: number, y: number): boolean => Object.values(AT).every(([a, b]) => Math.abs(x - a * W) > 190 || y > b * H + 100 || y < b * H - 200);
  const woods = Array.from({ length: 260 }, () => [rng.range(1220, 1800), rng.range(560, 880)] as const).filter(([x, y]) => clear(x, y) && Math.hypot((x - 1460) / 330, (y - 720) / 170) < 1).sort((a, b) => a[1] - b[1]);
  for (const [x, y] of woods) pine(pen, x, y, rng.range(40, 62));
  for (let i = 0; i < 90; i++) { const x = rng.range(50, 1950); const y = rng.range(230, 870); if (!clear(x, y) || Math.abs(x - 900) < 140) continue; if (rng.chance(0.5)) for (let k = -1; k <= 1; k++) pen.line([[x + k * 3, y], [x + k * 7, y - 9]], 1.4, { alpha: 0.7 }); else pen.fill(ellipse(x, y, 1.7, 1.4), INK, 0.6); }
  const [cx, cy] = [330, 690];
  for (const [dx, dy, s] of [[-40, -20, 1], [410, -140, 0.8]]) { const [x, y] = [cx + dx, cy + dy]; pen.line([[x, y], [x, y - 40 * s]], 7 * s, { taper: [1, 0.8] }); pen.line([[x, y - 16 * s], [x - 13 * s, y - 18 * s], [x - 13 * s, y - 32 * s]], 5 * s, { taper: [1, 0.8] }); pen.line([[x, y - 22 * s], [x + 12 * s, y - 24 * s], [x + 12 * s, y - 36 * s]], 5 * s, { taper: [1, 0.8] }); }
  for (const id of Object.keys(DRAW) as TerritoryId[]) { const [x, y] = at(id); DRAW[id](pen, x, y - 62); }
  // Compass.
  const [kx, ky] = [1868, 142];
  for (const r of [66, 60]) pen.contour(ellipse(kx, ky, r, r, 0, 60), 2.2);
  for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.283; pen.line([[kx + Math.cos(a) * 60, ky + Math.sin(a) * 60], [kx + Math.cos(a) * (i % 4 ? 55 : 49), ky + Math.sin(a) * (i % 4 ? 55 : 49)]], 1.6, { taper: [1, 1] }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 - 1.5708; const l = i % 2 ? 34 : 84; const p = (r: number, t: number): P => [kx + Math.cos(t) * r, ky + Math.sin(t) * r, 1]; const w = i % 2 ? 7 : 12; pen.form([p(l, a), p(w, a + 0.785), [kx, ky, 1]], tone('#8c6f5a'), { depth: 0, rim: 0, outline: 1.6 }); pen.form([p(l, a), p(w, a - 0.785), [kx, ky, 1]], tone('#fbf3e0'), { depth: 0, rim: 0, outline: 1.6 }); }
  ctx.fillStyle = INK; ctx.font = '34px Sancreek, serif'; ctx.textAlign = 'center'; ctx.fillText('N', kx, ky - 90);
  return [{ path: 'art/ui/map.webp', canvas, quality: 0.84 }, { path: 'art/ui/map.json', text: JSON.stringify(AT) }];
}
