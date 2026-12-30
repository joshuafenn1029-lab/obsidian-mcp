// Glasses, what is between the teeth, and masks. They sit on the map of the face, so they move with it.
import type { P, Pen } from '../art/pen';
import { INK, tone } from '../art/color';
import type { FaceShape } from '../rig/skeleton';
import type { CosmeticItem } from '../types/appearance';
import { crease, ink, stud } from './brush';
import { Costume } from './costume';
import { goggles } from './hats';
import { mapHead } from './head';
import { printed } from './trims';

type FacePainter = (c: Costume, face: FaceShape, item: CosmeticItem) => void;
/** Glasses around (0,0) between the eyes; the near glass is on the left. */
export const GLASSES: Record<string, (pen: Pen, frame: string, glass: string) => void> = {
  round: (pen, f, g) => specs(pen, f, g, 1, 3.7), spectacles: (pen, f, g) => specs(pen, f, g, 0.3, 3.1),
  patch: (pen, f) => { const t = tone(f, 0.3); pen.line([[-16, -5], [-6, -4.4], [5, -5.6]], 1.4, { color: t.line, taper: [1, 0.8] }); pen.form([[-8.4, -4.4], [-4, -5], [-0.6, -3.4], [-1.2, 1.4], [-4.4, 3.8], [-7.8, 1.2]], t, { depth: 1.4, outline: 1.1 }); pen.stitch([[-7.4, -3.2], [-4, -3.8], [-1.8, -2.6], [-2.2, 0.8], [-4.4, 2.6], [-6.8, 0.6]], t.light, 0.8, 0.8, 0.35); },
  monocle: (pen, f, g) => { lens(pen, f, g, -4, 0, 3.8, 3.8, 0.3); pen.line([[-6.6, 3], [-9, 8], [-8, 15], [-11, 20]], 0.7, { color: tone(f, 0.7).base, taper: [0.9, 0.8] }); },
  goggles: (pen, f, g) => { pen.ctx.save(); pen.ctx.translate(-2.6, 1); goggles(pen, f, g); pen.ctx.restore(); },
};
function lens(pen: Pen, frame: string, glass: string, x: number, y: number, rx: number, ry: number, alpha: number): void { const s: P[] = [[x - rx, y], [x - rx * 0.7, y - ry * 0.75], [x, y - ry], [x + rx * 0.7, y - ry * 0.75], [x + rx, y], [x + rx * 0.7, y + ry * 0.75], [x, y + ry], [x - rx * 0.7, y + ry * 0.75]]; pen.fill(s, glass, alpha); pen.contour(s, 1.15, { color: tone(frame, 0.5).deep }); pen.contour(s, 0.5, { color: tone(frame, 0.7).light }); pen.line([[x - rx * 0.4, y - ry * 0.1], [x + rx * 0.1, y - ry * 0.65]], alpha > 0.8 ? 0.9 : 0.6, { color: '#fff6e2', alpha: 0.8, taper: [0.3, 0.2] }); }
function specs(pen: Pen, frame: string, glass: string, alpha: number, r: number): void { const m = tone(frame, 0.6); pen.line([[-7.4, -0.8], [-14, -1.6]], 0.9, { color: m.deep, taper: [1, 0.9] }); lens(pen, frame, glass, 3.4, -0.1, r * 0.56, r * 0.94, alpha); lens(pen, frame, glass, -3.8, 0, r, r, alpha); pen.line([[-0.4, -0.6], [0.6, -1.2], [1.6, -0.8]], 0.8, { color: m.deep, taper: [1, 1] }); }
export const EYEWEAR: Record<string, FacePainter> = Object.fromEntries(Object.keys(GLASSES).map((k): [string, FacePainter] => [k, (c, f, i) => { const pen = c.pen(`head.${f}`, 'eyewear'); const m = mapHead(c, f); pen.ctx.save(); pen.ctx.translate(m.eyeN.x + 3.8, -17.4); GLASSES[k]!(pen, i.colors[0]!, i.colors[1]!); pen.ctx.restore(); }]));

/** Drawn along +x from (0,0), where the teeth are. */
export const BITES: Record<string, (pen: Pen, a: string, b: string, variant: string) => void> = {
  cigar: (pen, a, b, v) => { const t = tone(a); const L = 12; pen.form([[-1, -1.3, 1], [L, -1.7, 1], [L, 1.5, 1], [-1, 1.2, 1]], t, { depth: 1, outline: 1 }); if (v === 'legend') pen.form([[3, -1.7, 1], [5.6, -1.8, 1], [5.6, 1.6, 1], [3, 1.5, 1]], tone('#d9ae4e', 0.8), { depth: 0.6, outline: 0.6 }); pen.fill([[L - 0.4, -1.7, 1], [L + 1.8, -1.3], [L + 1.8, 1.2], [L - 0.4, 1.5, 1]], '#a39d92'); pen.fill([[L - 1, -1.5], [L + 0.4, -1.5], [L + 0.4, 1.3], [L - 1, 1.3]], b); smoke(pen, L + 1.4, v === 'legend' ? 1.3 : 0.9); },
  cigarillo: (pen, a, b) => { pen.form([[-1, -0.6, 1], [10, -0.8, 1], [10, 0.7, 1], [-1, 0.6, 1]], tone(a), { depth: 0.5, outline: 0.8 }); pen.fill([[9.4, -0.9], [11, -0.7], [11, 0.6], [9.4, 0.8]], b); smoke(pen, 10.6, 0.7); },
  toothpick: (pen, a) => { pen.line([[-1, 0], [9, -1]], 1.1, { color: INK, taper: [0.8, 0.4] }); pen.line([[-1, 0], [9, -1]], 0.6, { color: a, taper: [0.9, 0.4] }); },
  wheat: (pen, a, b) => { const t = tone(a); pen.line([[-1, 0], [7, -1.6], [15, -0.4]], 1.1, { color: t.line, taper: [0.9, 0.8] }); pen.line([[-1, 0], [7, -1.6], [15, -0.4]], 0.6, { color: t.base, taper: [0.9, 0.8] }); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) pen.form([[11 + k * 1.7, -0.9 + k * 0.3], [12.4 + k * 1.7, -0.9 + s * 1.7 + k * 0.3], [14 + k * 1.7, -0.5 + s * 1.1 + k * 0.3]], s < 0 ? t : tone(b), { depth: 0.3, outline: 0.55 }); },
  pipe: (pen, a, b) => { pen.line([[-1, 0], [5, 0.6], [8, 3]], 2, { color: tone(b).line, taper: [0.8, 1] }); pen.line([[-1, -0.2], [5, 0.4], [8, 2.8]], 1, { color: tone(b).light, taper: [0.8, 1] }); const t = tone(a); const s: P[] = [[7, -4.4, 1], [12.6, -4.6, 1], [12.4, 2], [10, 4], [7.6, 2.4]]; pen.form(s, t, { depth: 1.4, outline: 1.1 }); pen.inside(s, () => { for (let y = -4; y < 4; y += 1.5) for (let x = 7; x < 13; x += 1.5) pen.fill([[x - 0.3, y], [x, y - 0.3], [x + 0.3, y], [x, y + 0.3]], t.line, 0.8); }); smoke(pen, 10, 0.8, -5); },
  match: (pen, a, b) => { pen.line([[-1, 0], [9, -0.6]], 1.4, { color: INK, taper: [0.9, 0.9] }); pen.line([[-1, 0], [9, -0.6]], 0.8, { color: a, taper: [0.9, 0.9] }); pen.form([[8, -1.6], [10.4, -1.7], [10.8, 0], [8.2, 0.5]], tone(b), { depth: 0.4, outline: 0.6 }); },
};
function smoke(pen: Pen, x: number, k: number, y = -1): void { for (const [dx, w, al] of [[0, 1.5, 0.5], [1.4, 0.9, 0.35]] as const) pen.line([[x + dx, y - 1], [x + 2.4 * k + dx, y - 5 * k], [x - 0.6 + dx, y - 9 * k], [x + 2 + dx, y - 14 * k]], w * k, { color: '#efe4cb', alpha: al, taper: [0.4, 0.1] }); }
export const MOUTHS: Record<string, FacePainter> = Object.fromEntries(Object.keys(BITES).map((k): [string, FacePainter] => [k, (c, f, i) => { if (f === 'shout' || f === 'dead') return; const pen = c.pen(`head.${f}`, 'bite'); const m = mapHead(c, f); pen.ctx.save(); pen.ctx.translate(m.mouthM[0] - 0.4, m.mouthM[1] + 0.4); pen.ctx.rotate(k === 'pipe' ? 0.15 : 0.12); pen.ctx.scale(0.86, 0.86); BITES[k]!(pen, i.colors[0]!, i.colors[1] ?? '#e8884a', Costume.variant(i)); pen.ctx.restore(); }]));

/** A kerchief pulled up over the nose. */
export function paintMask(c: Costume, f: FaceShape, item: CosmeticItem): void {
  const pen = c.pen(`head.${f}`, 'mask'); const m = mapHead(c, f); const [cx, cy] = m.chin; const [tx, ty] = m.noseTip;
  const bone = item.shape === 'skull' ? tone(item.colors[0]!, 0.25) : null;
  const t = tone(bone ? item.colors[1]! : item.colors[0]!);
  const s = pen.curve([[-6, -15.6, 1], [2, -13.6], [8.6, -14.4], [tx - 3, ty - 3.4], [tx + 0.8, ty - 0.4], [tx + 0.4, ty + 3], [cx + 5.4, cy - 2], [cx + 4, cy + 7], [cx - 1, cy + 16, 1], [cx - 9, cy + 9], [-4.6, 0], [-7.6, -8]]);
  pen.form(s, t, { depth: 4.4, outline: 0 });
  pen.inside(s, () => { if (!bone) printed(pen, { x: -10, y: -16, w: 34, h: 40 }, item.colors[1]!, Costume.variant(item) === 'paisley'); crease(pen, [[-4, -13], [3, -10.4], [tx - 3, ty + 0.4]], t, 2.2); crease(pen, [[-5, -9], [2, -4], [cx - 1, cy - 1]], t, 2.4); crease(pen, [[-4, -4], [2, 2], [cx - 2, cy + 6]], t, 2.2); crease(pen, [[tx - 1, ty + 3], [cx + 2, cy - 1], [cx, cy + 7]], t, 1.8, -1); });
  ink(pen, s, 1.7, { color: t.line });
  for (const [x, y] of [[-15, -14], [-14, -6]] as const) pen.form([[-6.6, -13.6], [x, y - 2.6], [x - 1.6, y + 2, 1], [-7, -10]], t, { depth: 1.2, outline: 1.1 });
  if (!bone) return;
  // The upper and the lower half of somebody else's face, tied on over the cloth.
  const mask = pen.curve([[1.4, -14.6, 1], [7, -14.8], [11, -15.4], [tx - 2, ty - 3.6], [tx + 1, ty - 0.6], [tx + 0.2, ty + 3.4], [cx + 5, cy - 3], [cx + 3.4, cy + 2.4], [cx - 2.4, cy + 3.6], [cx - 8, cy + 0.6], [-2.4, -4.8], [-1.4, -10]]);
  pen.form(mask, bone, { depth: 3.6, outline: 1.7, rim: 0.9 });
  const [jx, jy] = m.mouthM;
  pen.inside(mask, () => {
    pen.fill([[tx - 4, ty - 0.6], [tx - 1.6, ty - 1.4], [tx - 0.6, ty + 1.2], [tx - 2.6, ty + 2]], INK);
    pen.fill([[2.6, -11.6], [6.6, -11], [8.4, -8.4], [5, -7.4], [2, -8.6]], bone.shade);
    pen.fill([[jx - 7.4, jy - 0.4], [jx - 2, jy - 0.9], [jx + 4, jy - 0.8], [jx + 4, jy + 0.6], [jx - 2, jy + 0.9], [jx - 7, jy + 0.7]], INK);
    for (let k = 0; k < 7; k++) { const x = jx - 6.4 + k * 1.55; pen.form([[x - 0.72, jy - 2.7], [x + 0.72, jy - 2.8], [x + 0.66, jy + 0.1], [x - 0.6, jy + 0.1]], bone, { depth: 0.5, outline: 0.55, rim: 0.4 }); pen.form([[x - 0.62, jy + 0.4], [x + 0.62, jy + 0.4], [x + 0.6, jy + 3], [x - 0.6, jy + 3]], bone, { depth: 0.5, outline: 0.55, rim: 0.3 }); }
    pen.line([[3, -14], [4, -11.4], [3.2, -9], [4.6, -6]], 0.6, { color: bone.line }); pen.line([[cx - 4, cy + 3], [cx - 3, cy], [cx - 4.4, cy - 1.4]], 0.6, { color: bone.line });
  });
  stud(pen, 0.4, -11.4, 0.9, tone('#6b4427'), 0.4);
}
