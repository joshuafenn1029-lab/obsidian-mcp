// CONTRACT: pictures of people and things for posters, menus and the inventory. Plain canvases, no Pixi.
// The same paintings as on the stage, laid out on paper. Results are cached: ask as often as you like, dozens at once.
import type { Appearance } from '../types/appearance';
import type { FaceShape } from '../rig/skeleton';
import { Animator, idleIntent } from '../rig/animator';
import type { Costume, RegionId } from './costume';
import { dress } from './dress';
import { Figure, type Part } from './figure';
import { drawItem } from './things';
import { engrave } from './engrave';

export interface PortraitOptions {
  /** CSS pixels; the canvas is made twice that for sharpness. */
  w: number; h: number;
  /** 'bust' for posters, 'full' for the whole figure. */
  crop?: 'bust' | 'full';
  /** 'print': one dark ink on transparent paper, like a wanted poster. 'silhouette': somebody nobody has seen yet. */
  style?: 'color' | 'print' | 'silhouette';
  face?: 'calm' | 'narrow' | 'smirk' | 'dead';
  /** Look left instead of right. */
  flip?: boolean;
}

/** One painter at a time: a wall of forty posters fills up one by one and the menu stays smooth. */
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T>(work: () => Promise<T>): Promise<T> => { const mine = queue.then(work, work); queue = mine.catch(() => undefined); return mine; };
const kept = new Map<string, Promise<HTMLCanvasElement>>();
/** The oldest go first. A canvas somebody still shows stays alive on its own. */
function cached(key: string, limit: number, make: () => Promise<HTMLCanvasElement>): Promise<HTMLCanvasElement> {
  const known = kept.get(key);
  if (known) { kept.delete(key); kept.set(key, known); return known.then(copy); }
  const made = inTurn(make);
  kept.set(key, made);
  made.catch(() => kept.delete(key));
  while (kept.size > limit) kept.delete(kept.keys().next().value as string);
  return made.then(copy);
}
/** Everybody gets a canvas of his own: one element cannot hang in two places. */
function copy(from: HTMLCanvasElement): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d')!.drawImage(from, 0, 0); return c; }

/** Draws a bent region strip by strip; every strip is a straight cut of the painting. */
function lay(ctx: CanvasRenderingContext2D, c: Costume, part: Part, clip?: { back: number; front: number }): void {
  const sheet = c.sheets.get(part.id);
  if (!sheet) return;
  const { grid: g, pos } = part;
  const { box, scale, canvas } = sheet;
  const edge = (row: number, k: number): number[] => { const i = row * g.cols * 2; const e = i + (g.cols - 1) * 2; const n = Math.min(g.rows - 1, row + 1) * g.cols * 2; const m = n + (g.cols - 1) * 2; return [0, 1].flatMap((o) => [pos[i + o]! + (pos[n + o]! - pos[i + o]!) * k, pos[e + o]! + (pos[m + o]! - pos[e + o]!) * k]); };
  for (let j = 0; j < g.rows - 1; j++) {
    const top = edge(j, 0); const low = edge(j + 1, 0);
    const y0 = g.rest[j * g.cols * 2 + 1]!; const y1 = g.rest[(j + 1) * g.cols * 2 + 1]!;
    // Where the cloth bends the strips fan out, so they have to be much thinner there.
    const turn = Math.abs(Math.atan2(top[3]! - top[2]!, top[1]! - top[0]!) - Math.atan2(low[3]! - low[2]!, low[1]! - low[0]!));
    const cuts = Math.min(12, 1 + Math.floor(turn * 45 + 0.9));
    for (let q = 0; q < cuts; q++) {
      const [ax, bx, ay, by] = edge(j, q / cuts) as [number, number, number, number];
      const [dx, ex, dy, ey] = edge(j, (q + 1) / cuts) as [number, number, number, number];
      const from = y0 + ((y1 - y0) * q) / cuts; const tall = (y1 - y0) / cuts;
      const mx = (bx - ax) / box.w; const my = (by - ay) / box.w;
      const nx = ((dx + ex) / 2 - (ax + bx) / 2) / tall; const ny = ((dy + ey) / 2 - (ay + by) / 2) / tall;
      ctx.save();
      ctx.transform(mx, my, nx, ny, ax, ay);
      if (clip) { ctx.beginPath(); const at = (x: number): number => clip.back + ((clip.front - clip.back) * (x + 20)) / 44 - from; ctx.moveTo(0, at(box.x)); ctx.lineTo(box.w, at(box.x + box.w)); ctx.lineTo(box.w, box.h); ctx.lineTo(0, box.h); ctx.clip(); }
      const sy = (from - box.y) * scale; const sh = Math.min(canvas.height - sy, (tall + (g.rows > 2 ? 0.55 : 0)) * scale);
      if (sh > 0) ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, box.w, sh / scale);
      ctx.restore();
    }
  }
}

/** How far the hat reaches, head space. */
function extent(c: Costume): { x0: number; x1: number; y0: number } {
  const { canvas, ctx, box, scale } = c.sheets.get('hat')!;
  const { width, height } = canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  let [x0, x1, y0] = [width, 0, height];
  for (let y = 0; y < height; y += 3) for (let x = 0; x < width; x += 3) if (data[(y * width + x) * 4 + 3]! > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
  return { x0: box.x + x0 / scale, x1: box.x + x1 / scale, y0: box.y + y0 / scale };
}

/** A person standing at ease with his feet at (0,0) of `ctx`. */
export function drawFigure(ctx: CanvasRenderingContext2D, c: Costume, face: FaceShape, only?: (id: RegionId) => boolean): void {
  const f = new Figure(c.body, c.hang, (id) => c.has(id));
  const a = new Animator(c.body.spec, 3);
  for (let i = 0; i < 40; i++) a.update(1 / 60, idleIntent());
  const pose = { ...a.pose, face };
  f.settle(a.solved, pose, 0.12);
  for (const p of f.parts) if (p.on && (!only || only(p.id))) lay(ctx, c, p, p.id.startsWith('head.') && f.hatOn ? c.hang.hatLine : undefined);
}

/** Paints in idle time and resolves when the picture is finished. */
export async function portrait(who: Appearance, o: PortraitOptions): Promise<HTMLCanvasElement> {
  const { w, h, crop = 'bust', style = 'color', face = 'calm', flip = false } = o;
  return cached(JSON.stringify([who, w, h, crop, style, face, flip]), 80, async () => {
    // Units shown, and the point of the figure in the middle of the picture. A tall or wide hat needs more room.
    const frame = crop === 'full' ? { x: 1, y: -127, w: 118, h: 268 } : { x: 4, y: -211, w: 76, h: 86 };
    const c = await dress(who, null, Math.min(10, Math.max(2.5, Math.min((w * 2) / frame.w, (h * 2) / frame.h))), [face]);
    const brim = c.has('hat') ? extent(c) : null;
    if (brim) {
      const [left, right, top] = [Math.min(frame.x - frame.w / 2, brim.x0 + 1), Math.max(frame.x + frame.w / 2, brim.x1 + 8), Math.min(frame.y - frame.h / 2, -198 + brim.y0)];
      const bottom = frame.y + frame.h / 2;
      Object.assign(frame, { x: (left + right) / 2, w: right - left, y: (top + bottom) / 2, h: bottom - top });
    }
    const k = Math.min((w * 2) / frame.w, (h * 2) / frame.h);
    const out = document.createElement('canvas');
    out.width = Math.round(w * 2); out.height = Math.round(h * 2);
    const ctx = out.getContext('2d', { willReadFrequently: style === 'print' })!;
    ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(flip ? -k : k, 0, 0, k, w - (flip ? -1 : 1) * frame.x * k, h - frame.y * k);
    drawFigure(ctx, c, face);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    c.destroy();
    if (style === 'silhouette') { ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = '#1a1216'; ctx.fillRect(0, 0, out.width, out.height); ctx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 3; i++) ctx.drawImage(out, 0, 0); }
    if (style === 'print') engrave(ctx, out.width, out.height, crop === 'bust');
    return out;
  });
}
/** One item on its own, centred, transparent around it. */
export async function itemPicture(id: string, size: number): Promise<HTMLCanvasElement> { return cached(`${id}@${size}`, 260, () => drawItem(id, size)); }
