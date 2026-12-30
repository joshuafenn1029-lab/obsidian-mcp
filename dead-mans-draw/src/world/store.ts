/** Pictures of places, counted: whoever is on stage holds one reference, and the last one out leaves the light on for a few seconds. */
import { Texture } from 'pixi.js';
import { ENVIRONMENTS } from '../content/world';
import type { EnvironmentId, TimeOfDay } from '../types/common';
import type { PlaceData } from './format';

export interface Loaded { key: string; data: PlaceData | null; textures: Map<string, Texture> }
interface Shelf { refs: number; timer: ReturnType<typeof setTimeout> | null; ready: Promise<Loaded>; loaded: Loaded | null; gone: boolean }
const GRACE = 6000;
const MOST = 2;
const shelves = new Map<string, Shelf>();
const urlOf = (path: string): string => new URL(`${import.meta.env.BASE_URL}art/env/${path}`, document.baseURI).href;

async function picture(url: string): Promise<Texture | null> {
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return Texture.from(img, true);
  } catch { return null; }
}
async function describe(dir: string): Promise<PlaceData | null> {
  try { const r = await fetch(urlOf(`${dir}/place.json`)); return r.ok ? ((await r.json()) as PlaceData) : null; } catch { return null; }
}
function free(key: string): void {
  const s = shelves.get(key);
  if (!s) return;
  if (s.timer) clearTimeout(s.timer);
  shelves.delete(key);
  s.gone = true;
  if (s.loaded) for (const t of s.loaded.textures.values()) t.destroy(true);
}

export async function borrow(id: EnvironmentId, time: TimeOfDay, progress?: (done: number) => void): Promise<Loaded> {
  const key = `${id}-${time}`;
  let s = shelves.get(key);
  if (!s) {
    // Make room before anything new is loaded: places nobody stands in go first.
    for (const [k, other] of [...shelves]) if (shelves.size >= MOST && other.refs === 0) free(k);
    const shelf: Shelf = { refs: 0, timer: null, loaded: null, gone: false, ready: Promise.resolve(null as never) };
    shelf.ready = (async () => {
      const first = ENVIRONMENTS[id].times[0] as TimeOfDay;
      let dir = key;
      let data = await describe(dir);
      // An hour that has not been painted borrows the light of the first one.
      if (!data && time !== first) { dir = `${id}-${first}`; data = await describe(dir); }
      const textures = new Map<string, Texture>();
      const files = data ? [...new Set([...data.pictures.map((p) => p.file), ...data.frame.map((f) => f.file), ...data.movers.flatMap((m) => (m.file ? [m.file] : []))])] : [];
      let done = 0;
      await Promise.all(files.map(async (f) => { const t = await picture(urlOf(`${dir}/${f}`)); if (t) { if (shelf.gone) t.destroy(true); else textures.set(f, t); } progress?.(++done / files.length); }));
      shelf.loaded = { key, data, textures };
      return shelf.loaded;
    })();
    shelves.set(key, shelf);
    s = shelf;
  }
  s.refs++;
  if (s.timer) { clearTimeout(s.timer); s.timer = null; }
  const loaded = await s.ready;
  progress?.(1);
  return loaded;
}
export function giveBack(key: string): void {
  const s = shelves.get(key);
  if (!s || s.refs === 0) return;
  if (--s.refs === 0) s.timer = setTimeout(() => free(key), GRACE);
}
/** For tests and the lab: what is in memory, and who holds it. */
export const inMemory = (): Record<string, number> => Object.fromEntries([...shelves].map(([k, s]) => [k, s.refs]));
