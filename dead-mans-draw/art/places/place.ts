/** How a place becomes a folder of pictures: build it once, light it for each hour, cut away what is empty, write down what moves. */
import '@fontsource/sancreek';
import '@fontsource/arbutus-slab';
import type { TimeOfDay } from '../../src/types/common';
import type { PlaceData, PlacePicture } from '../../src/world/format';
import { Easel, type Mood, type Slice } from '../kit/render';
import { blank } from '../kit/pixels';
import { sky, type Sky } from '../kit/sky';
import { World, type Eye } from '../kit/solid';
import type { Output } from '../studio';

export interface Layer extends Slice { depth: number; floor?: boolean; quality?: number; /** Coarse map of what a bullet finds. */ stuff?: boolean }
export interface Moving { files: Record<string, HTMLCanvasElement>; movers: PlaceData['movers']; frame?: PlaceData['frame'] }
export interface Look { mood: Mood; sky: Sky; data: Pick<PlaceData, 'sun' | 'dust' | 'light' | 'dark' | 'wind' | 'weather'>; moving(): Moving; layers?: (layers: Layer[]) => Layer[] }
export interface Place {
  id: string; eye: Eye;
  bounds: { x: number; y0?: number; y1: number; z0: number; z1: number };
  build(world: World): void;
  layers(time: TimeOfDay): Layer[];
  looks: Partial<Record<TimeOfDay, () => Look>>;
}

const easels = new Map<string, Easel>();
/** Cuts off what is transparent, and leaves out a wide empty middle. */
function trim(canvas: HTMLCanvasElement): { canvas: HTMLCanvasElement; x: number; y: number }[] {
  const { width: w, height: h } = canvas;
  const { data } = (canvas.getContext('2d') as CanvasRenderingContext2D).getImageData(0, 0, w, h);
  const cols = new Uint8Array(w);
  let y0 = h;
  let y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 6) { cols[x] = 1; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const runs: [number, number][] = [];
  for (let x = 0; x < w; x++) { if (!cols[x]) continue; const last = runs[runs.length - 1]; if (last && x - last[1] < w * 0.12) last[1] = x; else runs.push([x, x]); }
  return runs.map(([a, b]) => {
    const x = Math.max(0, a - 2);
    const y = Math.max(0, y0 - 2);
    const part = blank(Math.min(w, b + 3) - x, Math.min(h, y1 + 3) - y);
    part.ctx.drawImage(canvas, -x, -y);
    return { canvas: part.canvas, x, y };
  });
}

export async function bake(place: Place, time: TimeOfDay, preview = false): Promise<Output[]> {
  await Promise.all(['40px Sancreek', '20px "Arbutus Slab"'].map((f) => document.fonts.load(f, 'ABC')));
  const make = place.looks[time];
  if (!make) throw new Error(`${place.id} has no ${time}`);
  const look = make();
  const world = new World(place.eye);
  let easel = easels.get(place.id);
  if (!easel) { place.build(world); easel = new Easel(world, place.bounds); easels.set(place.id, easel); console.log(`${place.id}: ${world.solids.length} solids, ${world.polys.length} faces`); }
  const dir = `art/env/${place.id}-${time}`;
  const out: Output[] = [];
  const pictures: PlacePicture[] = [];
  const stuff: PlaceData['stuff'] = [];
  const began = performance.now();
  const above = sky(look.sky);
  out.push({ path: `${dir}/sky.webp`, canvas: above.canvas, quality: 0.8 });
  pictures.push({ file: 'sky.webp', depth: 0.05, x: look.sky.x0, y: look.sky.y0, w: look.sky.w, h: look.sky.h });
  const base = place.layers(time);
  const layers = look.layers ? look.layers(base) : base;
  const whole: { canvas: HTMLCanvasElement; layer: Layer }[] = [];
  for (const layer of layers) {
    const canvas = easel.paint(layer, look.mood);
    whole.push({ canvas, layer });
    const parts = layer.floor ? [{ canvas, x: 0, y: 0 }] : trim(canvas);
    parts.forEach((p, i) => {
      const file = `${layer.name}${parts.length > 1 ? `-${i + 1}` : ''}.webp`;
      out.push({ path: `${dir}/${file}`, canvas: p.canvas, quality: layer.quality ?? 0.8 });
      const r = layer.res;
      pictures.push({ file, depth: layer.depth, x: layer.x0 + p.x / r, y: layer.y0 + p.y / r, w: p.canvas.width / r, h: p.canvas.height / r, ...(layer.floor ? { floor: true } : {}) });
    });
    if (layer.stuff) stuff.push({ depth: layer.depth, ...easel.stuff(layer, 20) });
    console.log(`  ${layer.name} ${canvas.width}x${canvas.height}, ${((performance.now() - began) / 1000).toFixed(1)} s`);
  }
  const moving = look.moving();
  for (const [file, canvas] of Object.entries(moving.files)) out.push({ path: `${dir}/${file}`, canvas, quality: 0.88 });
  const round = (v: number): number => Math.round(v * 100) / 100;
  const data: PlaceData = { horizon: -place.eye.h, pictures: pictures.map((p) => ({ ...p, x: round(p.x), y: round(p.y), w: round(p.w), h: round(p.h) })), frame: moving.frame ?? [], movers: moving.movers, ...look.data, stuff };
  out.push({ path: `${dir}/place.json`, text: JSON.stringify(data) });
  if (preview) {
    const res = 2;
    const page = blank(2100, 1240);
    page.ctx.setTransform(res, 0, 0, res, 1050, 980);
    page.ctx.drawImage(above.canvas, look.sky.x0, look.sky.y0, look.sky.w, look.sky.h);
    for (const { canvas, layer } of whole) page.ctx.drawImage(canvas, layer.x0, layer.y0, canvas.width / layer.res, canvas.height / layer.res);
    for (const m of moving.movers) if (m.file && moving.files[m.file]) page.ctx.drawImage(moving.files[m.file], m.x - m.w * m.ax, m.y - m.h * m.ay, m.w, m.h);
    out.push({ path: `${dir}/preview.png`, canvas: page.canvas, type: 'image/png' });
  }
  return out;
}
