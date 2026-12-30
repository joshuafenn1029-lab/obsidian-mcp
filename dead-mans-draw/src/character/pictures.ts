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
  for (let j = 0; j < g.rows - 1; j++) {
    const a = j * g.cols * 2; const b = a + (g.cols - 1) * 2; const d = a + g.cols * 2;
    const y0 = g.rest[a + 1]!; const y1 = g.rest[d + 1]!;
    const e = d + (g.cols - 1) * 2;
    // Averaged over the strip's two edges, so a bend opens no gaps on its outside.
    const mx = (pos[b]! - pos[a]! + pos[e]! - pos[d]!) / 2 / box.w; const my = (pos[b + 1]! - pos[a + 1]! + pos[e + 1]! - pos[d + 1]!) / 2 / box.w;
    const nx = ((pos[d]! + pos[e]!) / 2 - (pos[a]! + pos[b]!) / 2) / (y1 - y0); const ny = ((pos[d + 1]! + pos[e + 1]!) / 2 - (pos[a + 1]! + pos[b + 1]!) / 2) / (y1 - y0);
    const cx = (pos[a]! + pos[b]!) / 2; const cy = (pos[a + 1]! + pos[b + 1]!) / 2;
    ctx.save();
    ctx.transform(mx, my, nx, ny, cx - mx * (box.w / 2) , cy - my * (box.w / 2));
    if (clip) { ctx.beginPath(); const at = (x: number): number => clip.back + ((clip.front - clip.back) * (x + 20)) / 44 - y0; ctx.moveTo(0, at(box.x)); ctx.lineTo(box.w, at(box.x + box.w)); ctx.lineTo(box.w, box.h); ctx.lineTo(0, box.h); ctx.clip(); }
    const lap = g.rows > 2 ? 0.55 : 0;
    const sy = (y0 - box.y) * scale; const sh = Math.min(canvas.height - sy, (y1 - y0 + lap) * scale);
    if (sh > 0) ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, box.w, sh / scale);
    ctx.restore();
  }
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
    // Units shown, and the point of the figure in the middle of the picture.
    const tall = Boolean(who.items.hat && /stovepipe|undertaker|tengallon|reckoning/.test(who.items.hat));
    const wide = Boolean(who.items.hat && /sombrero|hangman|preacher/.test(who.items.hat));
    const frame = crop === 'full' ? { x: 1, y: -128 - (tall ? 8 : 0), w: 120, h: tall ? 292 : 270 } : { x: wide ? 5 : 4, y: -211 - (tall ? 9 : 0), w: wide ? 96 : 76, h: tall ? 104 : 86 };
    const k = Math.min((w * 2) / frame.w, (h * 2) / frame.h);
    const c = await dress(who, null, Math.min(10, Math.max(2.5, k)), [face]);
    const out = document.createElement('canvas');
    out.width = Math.round(w * 2); out.height = Math.round(h * 2);
    const ctx = out.getContext('2d', { willReadFrequently: style === 'print' })!;
    ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(flip ? -k : k, 0, 0, k, w - (flip ? -1 : 1) * frame.x * k, h - frame.y * k);
    drawFigure(ctx, c, face);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    c.destroy();
    if (style === 'silhouette') { ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = '#1a1216'; ctx.fillRect(0, 0, out.width, out.height); }
    if (style === 'print') engrave(ctx, out.width, out.height, crop === 'bust');
    return out;
  });
}
/** One item on its own, centred, transparent around it. */
export async function itemPicture(id: string, size: number): Promise<HTMLCanvasElement> { return cached(`${id}@${size}`, 260, () => drawItem(id, size)); }
