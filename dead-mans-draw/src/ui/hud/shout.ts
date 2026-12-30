/** The most exciting word in the game, in the letters of the title: slapped on with too much red. Two prints of it, swapped while it stands, so the ink trembles. */
import { BLOOD_BRIGHT, INK } from '../../art/color';
import { moved, Pen, sheet, type Curve } from '../../art/pen';
import { bend, setWord } from '../art/lettering';

export const SHOUT = { w: 400, h: 196 };
function print(seed: number, scale: number): HTMLCanvasElement {
  const s = sheet(SHOUT.w, SHOUT.h, scale);
  const pen = new Pen(s.ctx, seed);
  const { ctx, rng } = pen;
  const { letters, w } = setWord('DRAW!', 9);
  // Uphill, swollen in the middle, leaning into it.
  const k = 322 / w;
  const shaped = bend(letters, (p) => { const u = p.x / w; const y = (p.y - 50) * (1.16 + 0.3 * Math.sin(u * Math.PI)); return { x: 40 + p.x * k - y * 0.13, y: 100 + y * 0.98 - (u - 0.5) * 24 }; }, 6);
  const swash = (dx: number, dy: number, color: string, alpha: number, wide: number) => pen.dry([[6 + dx, 126 + dy], [110 + dx, 104 + dy], [250 + dx, 94 + dy], [396 + dx, 70 + dy]], wide, color, alpha, Math.round(wide * 1.1));
  swash(-6, 9, INK, 0.9, 118); swash(0, 0, '#f4ead2', 1, 112); swash(4, 3, '#f4ead2', 1, 92);
  for (const l of shaped) {
    const solid: Curve[] = l.solid.map((pts) => ({ pts, closed: true }));
    ctx.fillStyle = ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    for (const c of solid) { for (const d of [8, 5, 2]) { pen.trace(moved(c, -d * 0.9, d)); ctx.lineWidth = 7; ctx.stroke(); ctx.fill(); } pen.trace(c); ctx.lineWidth = 7; ctx.stroke(); }
    for (const c of solid) pen.fill(c, BLOOD_BRIGHT);
    for (const c of solid) pen.inside(c, () => { pen.crescent(c, '#7d0f0d', 5, -6.4); pen.crescent(c, '#f0654a', -1.8, 2.4, 0.9); const y = rng.range(40, 150); pen.dry([[c.pts[0]!.x - 30, y + 8], [c.pts[0]!.x + 90, y - 8]], 26, '#8f120f', 0.5, 10); });
    for (const pts of l.holes) pen.fill({ pts, closed: true }, INK);
  }
  for (const [x, y, r, a] of [[374, 40, 5, -0.5], [28, 150, 4.4, 2.7], [212, 26, 3.4, -1.4], [330, 168, 4, 0.9], [96, 34, 3, -2.2]] as const) pen.spatter(x, y, r, a, BLOOD_BRIGHT);
  return s.canvas;
}
let prints: HTMLCanvasElement[] | null = null;
/** Painted before the first duel, not during it. */
export const shoutPrints = (scale: number): HTMLCanvasElement[] => (prints ??= [print(3, scale), print(8, scale)]);
