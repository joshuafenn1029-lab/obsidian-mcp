/**
 * Wanted posters. Everybody gets the printer he can afford: common ones one ink on cheap paper, rare ones a border and an oval,
 * legends and bosses the whole shop. Painted once per size, then only moved. Units are CSS pixels at 1 rem = 16.
 */
import { INK } from '../../art/color';
import { curve, ellipse, Pen, sheet } from '../../art/pen';
import { hashSeed } from '../../core/rng';
import { portrait } from '../../character/pictures';
import { territoryById } from '../../content/world';
import type { Appearance } from '../../types/appearance';
import type { PosterView } from '../../types/systems';
import { cast, torn } from '../art/craft';
import { flourish, frame, line, rays, rule, stampPicture, STAMP, stars, type, wear, wrap } from '../art/print';
import { texture, textures } from '../art/textures';
import { born, cap, known } from '../words';

export type Cut = 'plain' | 'fine' | 'grand' | 'boss';
export const cutOf = (v: Pick<PosterView, 'kind' | 'rarity'>): Cut => (v.kind === 'boss' ? 'boss' : v.kind === 'legendary' ? 'grand' : v.rarity === 'common' || v.rarity === 'uncommon' ? 'plain' : 'fine');
/** Width to height, for every cut. */
export const SHAPE = 1.36;
export interface OwnPoster { own: true; name: string; appearance: Appearance; reward: number; title: string }
export interface PosterOptions { w: number; scale: number; /** Leave the stamp off: it is about to be put on. */ bare?: boolean }

const money = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`;
/** Second ink of the better posters. Never red: red is for stamps. */
const SECOND: Partial<Record<PosterView['rarity'], string>> = { rare: '#2f4a5c', epic: '#5c4215', legendary: '#7a5410', boss: '#1a1216' };

function paper(pen: Pen, w: number, h: number, seed: number, tint: string, much: number, rough: number): void {
  const { ctx } = pen;
  const shape = curve(torn(6, 5, w - 12, h - 13, seed, rough), true, 0.4);
  cast(pen, shape, -2.4, 3.6, 0.5);
  pen.fill(shape, '#ecd8a9');
  const img = texture('parchment');
  if (img) { const p = (ctx as CanvasRenderingContext2D).createPattern(img, 'repeat'); if (p) { const k = 260 / img.naturalWidth; p.setTransform(new DOMMatrix([k, 0, 0, k, pen.rng.range(0, 260), pen.rng.range(0, 260)])); pen.trace(shape); ctx.fillStyle = p; ctx.fill(); } }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; pen.fill(shape, tint, much); ctx.restore();
  pen.inside(shape, () => {
    const y = h * pen.rng.range(0.46, 0.54);
    pen.line([[6, y], [w - 6, y + 1]], 1.1, { color: '#8d6a40', alpha: 0.34, taper: [1, 1], wobble: 0.4 }); pen.line([[6, y + 1], [w - 6, y + 2]], 0.8, { color: '#fff6dc', alpha: 0.6, taper: [1, 1], wobble: 0.4 });
    pen.crescent(shape, '#7d5a34', w * 0.03, -w * 0.04, 0.3); pen.crescent(shape, '#6b4526', 1.6, -2.1, 0.45); pen.crescent(shape, '#fffaea', -0.9, 1.1, 0.7);
    for (const [x, yy, dx, dy] of [[6, 5, 1, 1], [w - 6, 5, -1, 1], [6, h - 8, 1, -1], [w - 6, h - 8, -1, -1]] as const) for (let i = 0; i < 34; i++) pen.fill(ellipse(x + dx * pen.rng.next() * pen.rng.range(0, w * 0.2), yy + dy * pen.rng.next() * pen.rng.range(0, w * 0.2), pen.rng.range(0.4, 1.7), pen.rng.range(0.4, 1.6), 0, 8), '#6b4526', 0.15);
  });
  pen.contour(shape, 1.1, { color: '#3a2618', alpha: 0.9 });
}

type Who = { appearance: Appearance | null; silhouette: boolean };
async function face(pen: Pen, who: Who, x: number, y: number, w: number, h: number, scale: number): Promise<void> {
  if (!who.appearance) return;
  const c = await portrait(who.appearance, { w: Math.round((w * scale) / 2), h: Math.round((h * scale) / 2), crop: 'bust', style: who.silhouette ? 'silhouette' : 'print' });
  pen.ctx.drawImage(c, x, y, w, h);
}
/** Whoever stands in for a stranger: a hat, a coat and nothing else. */
const NOBODY: Appearance = { body: 'male', build: 'average', skin: 3, face: 3, hairColor: 0, items: { hat: 'hat.cattleman-black', hair: 'hair.short-plain', shirt: 'shirt.work-blue', coat: 'coat.duster-black', pants: 'pants.work-grey', boots: 'boots.riding-black', belt: 'belt.plain-leather' } };

function oval(pen: Pen, x: number, y: number, w: number, h: number, ink: string): void {
  const [cx, cy] = [x + w / 2, y + h / 2];
  const o = ellipse(cx, cy, w / 2, h / 2, 0, 60);
  pen.inside(o, () => { pen.hatch({ x, y, w, h }, { angle: 0, gap: 2.5, w: 0.6, color: ink, alpha: 0.42, loose: 0.1, length: 1 }); });
  pen.contour(o, 2.2, { color: ink, light: { x: 0, y: 0 } });
  pen.contour(ellipse(cx, cy, w / 2 + 3.4, h / 2 + 3.4, 0, 60), 0.8, { color: ink, light: { x: 0, y: 0 } });
}

export async function paintPoster(v: PosterView | OwnPoster, o: PosterOptions): Promise<HTMLCanvasElement> {
  await type();
  const own = 'own' in v;
  const cut: Cut = own ? 'grand' : cutOf(v);
  const seed = hashSeed(own ? 'own' : v.id);
  // Every cut is laid out at its natural width and scaled to the size asked for.
  const w = cut === 'plain' || cut === 'fine' ? 124 : 214;
  const h = w * SHAPE;
  const k = (o.w / w) * o.scale;
  const base = sheet(w, h, k);
  const pen = new Pen(base.ctx, seed);
  paper(pen, w, h, seed, own ? '#e0b878' : cut === 'boss' ? '#c9a26a' : cut === 'grand' ? '#e6bf7d' : cut === 'fine' ? '#dcb98a' : '#c8ab7c', cut === 'plain' ? 0.75 : 0.6, cut === 'plain' ? 1.7 : 1.3);

  const layer = sheet(w, h, k);
  const ink = new Pen(layer.ctx, seed + 1);
  const p = own ? null : v.profile;
  const unknown = !own && !p;
  const who: Who = own ? { appearance: v.appearance, silhouette: false } : { appearance: p?.appearance ?? NOBODY, silhouette: !p };
  const name = own ? v.name : p ? known(p) : 'Nobody knows';
  const reward = own ? v.reward : v.bounty;
  const c = w / 2;

  if (cut === 'plain') {
    line(ink, 'WANTED', c, 30, { size: 25, face: 'Sancreek', fit: 98, tall: 1.12 });
    rule(ink, 13, 34, 98, 1.3);
    frame(ink, 26, 40, 72, 67, 1.2);
    await face(ink, who, 27, 41, 70, 65, k);
    line(ink, name.toUpperCase(), c, 119.4, { size: 11.4, max: 100 });
    if (p) line(ink, born(p), c, 128, { size: 7, max: 96, alpha: 0.9 });
    line(ink, unknown ? 'REWARD ?' : `REWARD ${money(reward)}`, c, 144, { size: 14.5, face: 'Arbutus Slab', max: 100 });
    if (!own) stars(ink, c, 153.4, v.stars, 3.5);
  } else if (cut === 'fine') {
    const second = SECOND[own ? 'epic' : v.rarity] ?? INK;
    frame(ink, 11, 10, 102, h - 23, 1.7, INK, 5); frame(ink, 14.4, 13.4, 95.2, h - 29.8, 0.6, second, 4);
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) flourish(ink, sx > 0 ? 17 : w - 17, sy > 0 ? 16 : h - 19, 11, sx, sy, second);
    line(ink, 'WANTED', c, 36, { size: 24, face: 'Sancreek', fit: 78, tall: 1.08 });
    oval(ink, 30, 41, 64, 64, second);
    ink.ctx.save(); ink.trace(ellipse(62, 73, 31.4, 31.4, 0, 50)); ink.ctx.clip(); await face(ink, who, 27, 39, 70, 68, k); ink.ctx.restore();
    line(ink, name, c, 118.6, { size: 14, face: 'Sancreek', max: 86, color: second });
    if (p) line(ink, born(p), c, 126.2, { size: 6.8, max: 84 });
    line(ink, unknown ? 'REWARD ?' : money(reward), c, 140.6, { size: 15, max: 80 });
    if (!own) stars(ink, c, 146.8, v.stars, 2.9, second);
  } else {
    const second = own ? '#5c4215' : (SECOND[v.rarity] ?? INK);
    const boss = cut === 'boss';
    frame(ink, 13, 12, w - 26, h - 27, 3.2, INK, boss ? 0 : 11); frame(ink, 19, 18, w - 38, h - 39, 0.9, second, boss ? 0 : 9);
    if (boss) { ink.fill([[19, 18, 1], [w - 19, 18, 1], [w - 19, 64, 1], [19, 64, 1]], INK); line(ink, 'WANTED', c, 57, { size: 44, face: 'Sancreek', fit: 158, tall: 1.05, color: '#ead6a6' }); } else {
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) flourish(ink, sx > 0 ? 25 : w - 25, sy > 0 ? 24 : h - 27, 19, sx, sy, second);
      line(ink, 'WANTED', c, 56, { size: 41, face: 'Sancreek', fit: own ? 132 : 128, tall: 1.05 });
      line(ink, own ? 'dead or alive, but be careful' : 'believed to exist', c, 67, { size: 8, color: second });
    }
    const top = boss ? 69 : 72;
    const ph = boss ? 107 : 103;
    const box = curve([[25, top, 1], [w - 25, top, 1], [w - 25, top + ph, 1], [25, top + ph, 1]]);
    ink.inside(box, () => { rays(ink, c, top + ph * 0.7, w, boss ? 26 : 34, second, boss ? 0.28 : 0.34); });
    ink.ctx.save(); ink.trace(box); ink.ctx.clip(); await face(ink, who, c - 68, top - 6, 136, ph + 12, k); ink.ctx.restore();
    frame(ink, 25, top, w - 50, ph, 1.7);
    const y = top + ph;
    if (unknown) {
      wrap(ink, v.hint ?? 'Somebody saw him. Nobody will say.', 15, 'La Belle Aurore', 150).slice(0, 4).forEach((t, i) => line(ink, t, c, y + 21 + i * 16, { size: 15.5, face: 'La Belle Aurore' }));
    } else {
      line(ink, name, c, y + 27, { size: 27, face: 'Sancreek', max: 158 });
      line(ink, own ? v.title : (p && p.kind !== 'boss' && born(p)) || cap(p?.crime ?? ''), c, y + 39, { size: 9.4, max: 156 });
      rule(ink, 34, y + 45, w - 68, 1.4, second);
      line(ink, 'REWARD', c, y + 60, { size: 9.6 });
      line(ink, money(reward), c, y + 83, { size: 25, max: 150, color: boss ? INK : second });
      if (!own) stars(ink, c, y + 91, v.stars, 4.2);
    }
  }
  wear(ink, w, h, cut === 'plain' ? 1 : 0.55);
  base.ctx.save();
  base.ctx.globalCompositeOperation = 'multiply';
  base.ctx.globalAlpha = unknown ? 0.7 : 0.94;
  base.ctx.setTransform(1, 0, 0, 1, 0, 0);
  base.ctx.drawImage(layer.canvas, 0, 0);
  base.ctx.restore();
  if (!own && v.stamp && !o.bare) {
    const s = stampPicture(v.stamp, Math.min(4, k * 1.2), 1 + (seed % 5));
    const sw = w * 0.86;
    base.ctx.save();
    base.ctx.globalCompositeOperation = 'multiply';
    base.ctx.translate(...stampSpot(seed, w, h));
    base.ctx.rotate(stampTurn(seed));
    base.ctx.drawImage(s, -sw / 2, (-sw * STAMP.h) / STAMP.w / 2, sw, (sw * STAMP.h) / STAMP.w);
    base.ctx.restore();
  }
  return base.canvas;
}
/** Where the clerk's hand comes down on this particular poster, and how straight. */
export const stampSpot = (seed: number, w: number, h: number): [number, number] => [w * (0.5 + ((seed % 7) - 3) * 0.008), h * (0.6 + ((seed % 5) - 2) * 0.012)];
export const stampTurn = (seed: number): number => (seed % 2 ? -1 : -0.6) * (0.16 + (seed % 9) * 0.012);
export const seedOf = (id: string): number => hashSeed(id);

const cache = new Map<string, Promise<HTMLCanvasElement>>();
/** Posters already printed, by everything that shows on them. */
export function poster(v: PosterView | OwnPoster, o: PosterOptions): Promise<HTMLCanvasElement> {
  const id = 'own' in v ? `own/${v.name}/${v.reward}/${v.title}/${JSON.stringify(v.appearance)}` : `${v.id}/${v.profile ? 1 : 0}/${v.bounty}/${o.bare ? '' : (v.stamp ?? '')}`;
  const key = `${id}@${Math.round(o.w)}x${o.scale.toFixed(2)}/${textures.get().arrived > 2 ? 1 : 0}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = queue(() => paintPoster(v, o));
    cache.set(key, hit);
    if (cache.size > 90) cache.delete(cache.keys().next().value as string);
  }
  return hit;
}
/** One after another with a breath between, so the wall keeps scrolling while the press runs. */
let last: Promise<unknown> = Promise.resolve();
function queue<T>(job: () => Promise<T>): Promise<T> {
  const next = last.then(() => new Promise<void>((r) => setTimeout(r, 0))).then(job);
  last = next.catch(() => {});
  return next;
}
export const territoryName = (v: PosterView): string => territoryById(v.territory).name;
