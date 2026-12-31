/** Where everything that ships as a picture is painted. tools/bake-art.mjs opens this page and asks for things by name. */
import type { TimeOfDay } from '../src/types/common';
import { bake, type Place } from './places/place';

export interface Picture { path: string; canvas: HTMLCanvasElement; type?: 'image/webp' | 'image/png'; quality?: number }
export interface Text { path: string; text: string }
export type Output = Picture | Text;
export type Painter = (args: string[]) => Promise<Output[]> | Output[];

const place = (load: () => Promise<Place>): (() => Promise<Painter>) => async () => {
  const p = await load();
  const times = Object.keys(p.looks) as TimeOfDay[];
  return async (args) => {
    const wanted = args.filter((a) => a !== 'preview') as TimeOfDay[];
    const out: Output[] = [];
    for (const time of wanted.length ? wanted : times) out.push(...await bake(p, time, args.includes('preview')));
    return out;
  };
};
/** Places take their hours as arguments, all of them if there are none; `preview` adds one picture of everything together. */
const painters: Record<string, () => Promise<Painter>> = {
  ui: async () => (await import('./ui/surfaces')).surfaces,
  cover: async () => (await import('./ui/cover')).cover,
  map: async () => { await import('@fontsource/sancreek'); await document.fonts.load('34px Sancreek', 'N'); return (await import('./ui/map')).map; },
  town: place(async () => (await import('./places/town')).town),
  badlands: place(async () => (await import('./places/country')).badlands),
  wilderness: place(async () => (await import('./places/country')).wilderness),
  boothill: place(async () => (await import('./places/country')).boothill),
  saloon: place(async () => (await import('./places/saloon')).saloon),
  railroad: place(async () => (await import('./places/works')).railroad),
  ranch: place(async () => (await import('./places/works')).ranch),
  mine: place(async () => (await import('./places/works')).mine),
  ghosttown: place(async () => (await import('./places/ghosttown')).ghosttown),
};

async function encode(p: Picture): Promise<string> {
  const blob = await new Promise<Blob | null>((done) => p.canvas.toBlob(done, p.type ?? 'image/webp', p.quality ?? 0.82));
  if (!blob) throw new Error(`could not encode ${p.path}`);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const shop = window as unknown as { __ready: boolean; __paint(name: string, args: string[]): Promise<{ path: string; base64?: string; text?: string; w?: number; h?: number }[]>; __names: string[] };
shop.__names = Object.keys(painters);
shop.__paint = async (name, args) => {
  const load = painters[name];
  if (!load) throw new Error(`nothing called ${name}; there is ${Object.keys(painters).join(', ')}`);
  const out = await (await load())(args);
  return Promise.all(out.map(async (o) => ('text' in o ? { path: o.path, text: o.text } : { path: o.path, base64: await encode(o), w: o.canvas.width, h: o.canvas.height })));
};
shop.__ready = true;
