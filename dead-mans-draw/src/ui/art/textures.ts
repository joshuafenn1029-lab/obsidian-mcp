/** The painted materials of the art department (public/art/ui). Everything works without them; when one arrives, whatever is on screen is painted again. */
import { createStore } from '../../core/store';

export type TextureName = 'wood' | 'wood-dark' | 'parchment' | 'leather' | 'brass' | 'felt' | 'board' | 'paper' | 'paper-old' | 'nail' | 'pin' | 'map' | 'title';
const MATERIALS: TextureName[] = ['wood', 'wood-dark', 'parchment', 'leather', 'felt', 'nail', 'pin'];

export const artUrl = (file: string): string => new URL(`${import.meta.env.BASE_URL}art/ui/${file}`, document.baseURI).href;
const images = new Map<TextureName, HTMLImageElement>();
const waiting = new Map<TextureName, Promise<HTMLImageElement | null>>();
/** Counts up with every arrival. */
export const textures = createStore<{ arrived: number }>({ arrived: 0 });

export const texture = (name: TextureName): HTMLImageElement | null => images.get(name) ?? null;
export function loadTexture(name: TextureName): Promise<HTMLImageElement | null> {
  let p = waiting.get(name);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { images.set(name, img); textures.set((s) => ({ arrived: s.arrived + 1 })); resolve(img); };
      // Missing or blocked: the flat colour underneath stays, and the next visit tries again.
      img.onerror = () => { waiting.delete(name); resolve(null); };
      img.src = artUrl(`${name}.webp`);
    });
    waiting.set(name, p);
  }
  return p;
}
export const loadMaterials = (): Promise<unknown> => Promise.all(MATERIALS.map(loadTexture));

/** Our own sprites, baked by lab/ui.bake.mjs. Their addresses carry a hash after a build. */
const files = import.meta.glob('../assets/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const byName = new Map(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -5), url]));
export const sprite = (name: string): string => byName.get(name) ?? '';
/** Fetches and decodes every sprite, so no button appears without its plate. `progress` hears 0-1. */
export async function loadSprites(progress?: (part: number) => void): Promise<void> {
  const all = [...byName.values()];
  let done = 0;
  await Promise.all(all.map(async (url) => {
    const img = new Image();
    img.src = url;
    kept.push(img);
    await img.decode().catch(() => {});
    progress?.(++done / all.length);
  }));
}
/** Keeps the decoded pictures alive for the whole visit. */
const kept: HTMLImageElement[] = [];
