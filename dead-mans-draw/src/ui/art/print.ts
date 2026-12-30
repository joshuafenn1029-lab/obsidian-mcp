/** A printer's shop: worn type, rules, ornaments and rubber stamps. Everything lands on an ink layer first, which is then worn and pressed into the paper. */
import { BLOOD, INK } from '../../art/color';
import { curve, ellipse, Pen, sheet, type P } from '../../art/pen';
import { star } from './craft';

export type Face = 'Sancreek' | 'Arbutus Slab' | 'La Belle Aurore';
let fonts: Promise<unknown> | null = null;
/** Type has to be in the case before anything is set. */
export const type = (): Promise<unknown> => (fonts ??= Promise.all(['Sancreek', 'Arbutus Slab', 'La Belle Aurore'].map((f) => document.fonts.load(`40px "${f}"`, 'WANTED $1').catch(() => []))));

export interface SetOptions { size: number; face?: Face; color?: string; alpha?: number; align?: CanvasTextAlign; /** Shrinks the size until the line is no wider. */ max?: number; /** Stretches or squeezes the line to exactly this width, like wood type set to the measure. */ fit?: number; tall?: number }
/** One line of type, standing on `y`. Returns the size it was set in. */
export function line(pen: Pen, text: string, x: number, y: number, o: SetOptions): number {
  const { ctx } = pen;
  let size = o.size;
  ctx.save();
  ctx.fillStyle = o.color ?? INK;
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'alphabetic';
  const font = (s: number) => { ctx.font = `${s}px "${o.face ?? 'Arbutus Slab'}", Georgia, serif`; };
  font(size);
  let w = ctx.measureText(text).width;
  if (o.max && w > o.max) { size *= o.max / w; font(size); w = o.max; }
  const kx = o.fit ? Math.min(1.5, Math.max(0.62, o.fit / w)) : 1;
  ctx.translate(x, y);
  ctx.scale(kx, o.tall ?? 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
  return size;
}
/** Breaks text into lines no wider than `max`. */
export function wrap(pen: Pen, text: string, size: number, face: Face, max: number): string[] {
  const { ctx } = pen;
  ctx.save();
  ctx.font = `${size}px "${face}", Georgia, serif`;
  const lines: string[] = [];
  let now = '';
  for (const word of text.split(' ')) { const next = now ? `${now} ${word}` : word; if (ctx.measureText(next).width > max && now) { lines.push(now); now = word; } else now = next; }
  if (now) lines.push(now);
  ctx.restore();
  return lines;
}
/** Thick rule, thin rule. */
export function rule(pen: Pen, x: number, y: number, w: number, thick = 1.6, color = INK): void {
  pen.fill([[x, y, 1], [x + w, y, 1], [x + w, y + thick, 1], [x, y + thick, 1]], color);
  pen.fill([[x, y + thick * 1.9, 1], [x + w, y + thick * 1.9, 1], [x + w, y + thick * 2.3, 1], [x, y + thick * 2.3, 1]], color);
}
export function frame(pen: Pen, x: number, y: number, w: number, h: number, t: number, color = INK, bite = 0): void {
  const { ctx } = pen;
  const path = (i: number) => { const [l, u, r, d] = [x + i, y + i, x + w - i, y + h - i]; const b = Math.max(0, bite - i * 0.4); ctx.moveTo(l + b, u); ctx.lineTo(r - b, u); if (b) ctx.arc(r, u, b, Math.PI, Math.PI / 2, true); ctx.lineTo(r, d - b); if (b) ctx.arc(r, d, b, -Math.PI / 2, Math.PI, true); ctx.lineTo(l + b, d); if (b) ctx.arc(l, d, b, 0, -Math.PI / 2, true); ctx.lineTo(l, u + b); if (b) ctx.arc(l, u, b, Math.PI / 2, 0, true); ctx.closePath(); };
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); path(0); path(t); ctx.fill('evenodd'); ctx.restore();
}
export const stars = (pen: Pen, x: number, y: number, n: number, r: number, color = INK, of = 5): void => {
  for (let i = 0; i < of; i++) {
    const s = curve(star(x + (i - (of - 1) / 2) * r * 2.35, y, r, 0.44));
    if (i < n) pen.fill(s, color); else pen.contour(s, r * 0.16, { color, alpha: 0.75, light: { x: 0, y: 0 } });
  }
};
/** Scroll of two curls that sits in a corner, mirrored by the signs. */
export function flourish(pen: Pen, x: number, y: number, r: number, sx: 1 | -1, sy: 1 | -1, color = INK): void {
  const at = (pts: P[]): P[] => pts.map(([a, b]) => [x + a * r * sx, y + b * r * sy]);
  pen.line(at([[0, 1], [0.04, 0.5], [0.3, 0.16], [0.62, 0.2], [0.7, 0.44], [0.5, 0.56], [0.38, 0.42]]), r * 0.13, { color, taper: [0.2, 0.9], wobble: 0 });
  pen.line(at([[1, 0], [0.5, 0.04], [0.16, 0.3], [0.2, 0.62], [0.44, 0.7]]), r * 0.1, { color, taper: [0.2, 0.7], wobble: 0 });
  pen.fill(ellipse(x + r * 0.42 * sx, y + r * 0.44 * sy, r * 0.09, r * 0.09), color);
}
/** Light and dark wedges behind somebody important. */
export function rays(pen: Pen, x: number, y: number, r: number, n: number, color = INK, alpha = 1): void {
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const b = a + Math.PI / n; pen.fill([[x, y, 1], [x + Math.cos(a) * r, y + Math.sin(a) * r, 1], [x + Math.cos(b) * r, y + Math.sin(b) * r, 1]], color, alpha); }
}
/** Ink that did not take everywhere. `much` 0-1. */
export function wear(pen: Pen, w: number, h: number, much = 0.5): void {
  const { ctx, rng } = pen;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  pen.grain({ x: 0, y: 0, w, h }, Math.round(w * h * 0.016 * much), '#000', 0.95, 0.62);
  for (let i = 0; i < 5 * much; i++) { const [x, y] = [rng.range(0, w), rng.range(0, h)]; pen.fill(ellipse(x, y, rng.range(6, w * 0.16), rng.range(4, h * 0.07), rng.range(0, 3), 14), '#000', rng.range(0.05, 0.16)); }
  for (let i = 0; i < 4 * much; i++) { const y = rng.range(0, h); pen.line([[0, y], [w, y + rng.range(-5, 5)]], 0.5, { color: '#000', alpha: 0.35, taper: [0.3, 0.3] }); }
  ctx.restore();
}

const stamps = new Map<string, HTMLCanvasElement>();
/** Box of a stamp in units. */
export const STAMP = { w: 190, h: 66 };
/** Red ink off a rubber plate: too much at the edges, too little in the middle, never twice the same. */
export function stampPicture(text: string, scale: number, seed = 7): HTMLCanvasElement {
  const key = `${text}/${scale.toFixed(2)}/${seed}`;
  const hit = stamps.get(key);
  if (hit) return hit;
  const { w, h } = STAMP;
  const s = sheet(w, h, scale);
  const pen = new Pen(s.ctx, seed);
  frame(pen, 4, 4, w - 8, h - 8, 4.4, BLOOD, 7);
  frame(pen, 11, 11, w - 22, h - 22, 1.5, BLOOD, 4);
  line(pen, text, w / 2, h / 2 + 14.6, { size: 42, face: 'Sancreek', color: BLOOD, fit: w - 36 });
  const { ctx, rng } = pen;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 9; i++) pen.fill(ellipse(rng.range(0, w), rng.range(0, h), rng.range(8, 36), rng.range(5, 15), rng.range(-0.4, 0.4), 16), '#000', rng.range(0.08, 0.3));
  pen.grain({ x: 0, y: 0, w, h }, 420, '#000', 1, 1);
  pen.dry([[rng.range(0, w * 0.4), 0], [rng.range(w * 0.3, w), h]], 16, '#000', 0.4, 9);
  ctx.restore();
  stamps.set(key, s.canvas);
  return s.canvas;
}
