// CONTRACT: pictures of people and things for posters, menus and the inventory. Plain canvases, no Pixi.
// Placeholder drawings until the character artist replaces the insides. Results are cached: ask as often as you like.
import type { Appearance } from '../types/appearance';
import { itemById } from '../content/items';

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
/** Paints in idle time and resolves when the picture is finished. */
export async function portrait(who: Appearance, o: PortraitOptions): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = o.w * 2; c.height = o.h * 2;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.scale(o.w / 60, o.w / 60);
  x.fillStyle = o.style === 'silhouette' ? '#1a1216' : (itemById(who.items.coat ?? who.items.shirt ?? '')?.colors[0] ?? '#777');
  x.fillRect(22, 78, 76, 60);
  x.fillStyle = o.style === 'silhouette' ? '#1a1216' : '#c98f66';
  x.beginPath(); x.ellipse(60, 56, 19, 24, 0, 0, 7); x.fill();
  x.fillStyle = o.style === 'silhouette' ? '#1a1216' : (itemById(who.items.hat ?? '')?.colors[0] ?? '#0000');
  x.fillRect(24, 34, 72, 7); x.fillRect(42, 14, 36, 22);
  return c;
}
/** One item on its own, centred, transparent around it. */
export async function itemPicture(id: string, size: number): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.fillStyle = itemById(id)?.colors[0] ?? '#999';
  x.fillRect(size * 0.4, size * 0.5, size * 1.2, size);
  return c;
}
