/** The three hours of the frontier, so that all places share one sun and one moon. Places change what makes them different. */
import type { PlaceData } from '../../src/world/format';
import type { WeatherId } from '../../src/types/common';
import type { Mood } from '../kit/render';
import type { Cloud, Sky } from '../kit/sky';
import { seen, type Eye } from '../kit/solid';
import type { Look } from './place';

export interface Hour {
  eye: Eye; weather: WeatherId[];
  /** Where the sun or moon stands in the picture. */
  sun: { x: number; y: number; r?: number };
  bands: [number, string][]; clouds?: Cloud[]; seed?: number;
  mood?: Partial<Omit<Mood, 'sun' | 'haze'>> & { sun?: Partial<NonNullable<Mood['sun']>>; haze?: Partial<Mood['haze']> };
  sky?: Partial<Sky>; glow?: string; disc?: string;
  data?: Partial<Look['data']>;
}
/** A point far away that is seen at x, y. */
const beyond = (eye: Eye, x: number, y: number, z: number): [number, number, number] => { const k = (eye.d + z) / eye.d; return [eye.x + (x - eye.x) * k, eye.h + (-y - eye.h) * k, z]; };
const make = (o: Hour, base: { sun: NonNullable<Mood['sun']>; mood: Omit<Mood, 'sun'>; disc: string; glow: string; r: number; reach: number; strength?: number; moon?: boolean; stars?: number; data: Look['data'] }): Pick<Look, 'mood' | 'sky' | 'data'> => {
  const m = o.mood ?? {};
  return {
    mood: { ...base.mood, ...m, sun: { ...base.sun, ...m.sun }, haze: { ...base.mood.haze, at: { x: o.sun.x, y: -o.eye.h - 24 }, ...m.haze } },
    sky: { x0: -1070, y0: -640, w: 2140, h: 640, res: 1.25, seed: o.seed ?? 5, bands: o.bands, clouds: o.clouds, stars: base.stars, light: { at: { x: o.sun.x, y: o.sun.y }, r: o.sun.r ?? base.r, color: o.disc ?? base.disc, glow: o.glow ?? base.glow, reach: base.reach, strength: base.strength, moon: base.moon }, ...o.sky },
    data: { ...base.data, sun: { ...(base.data.sun as NonNullable<PlaceData['sun']>), x: o.sun.x, y: o.sun.y }, weather: o.weather, ...o.data },
  };
};
export const day = (o: Hour) => make(o, {
  sun: { at: [o.sun.x * 4, 5600, 1100], tint: '#fff1d6', lean: '#ffe0a0', hot: '#fff7e0', power: 1, rake: 1.9 },
  mood: { ambient: '#b9b2c6', shade: '#63506e', deep: '#2f2038', fill: 0.075, haze: { color: '#c9cfc6', glow: '#f6ecca', at: { x: 0, y: 0 }, reach: 380, density: 0.00015, from: 1300, height: 700, most: 0.84 }, windows: 0, rim: '#fff3d0' },
  disc: '#fffdf0', glow: '#fff4cf', r: 34, reach: 380, strength: 0.8,
  data: { sun: { x: 0, y: 0, depth: 0.05, color: 0xfff0c0, strength: 0.42 }, dust: 0xf0e0bc, light: { tint: 0xffffff, rim: 0xfff0c8, rimStrength: 0.55, shadow: 0x3a2438, shadowAlpha: 0.42 }, dark: 0x1a1420, wind: 0.4, weather: [] },
});
export const dusk = (o: Hour) => make(o, {
  sun: { at: beyond(o.eye, o.sun.x, o.sun.y, 16000), tint: '#ffc284', lean: '#ff9650', hot: '#ffe7ae', power: 1, rake: 4.4 },
  mood: { ambient: '#c0a0b0', shade: '#573252', deep: '#2a1631', fill: 0.045, haze: { color: '#cd8f66', glow: '#ffe0a0', at: { x: 0, y: 0 }, reach: 400, density: 0.00022, from: 1300, height: 440, most: 0.86 }, windows: 0.8, windowTint: '#ffb14d', rim: '#ffe3a4' },
  disc: '#fff4cc', glow: '#ffe39a', r: 52, reach: 450,
  data: { sun: { x: 0, y: 0, depth: 0.05, color: 0xffdf9a, strength: 0.75 }, dust: 0xf2c98a, light: { tint: 0xfff0dc, rim: 0xffd98c, rimStrength: 0.8, shadow: 0x3a1c2c, shadowAlpha: 0.42 }, dark: 0x1a0f22, wind: 0.4, weather: [] },
});
export const night = (o: Hour) => make(o, {
  sun: { at: beyond(o.eye, o.sun.x, Math.min(o.sun.y, -o.eye.h - 170), 9000), tint: '#a9c2e6', lean: '#a8c8ec', hot: '#e6f1ff', power: 0.8, rake: 3.4 },
  mood: { ambient: '#6e7aa8', shade: '#2a2f5c', deep: '#10112a', fill: 0.05, haze: { color: '#3d4c78', glow: '#93a9cc', at: { x: 0, y: 0 }, reach: 360, density: 0.0002, from: 1200, height: 420, most: 0.82 }, windows: 1, windowTint: '#ffb454', lampTint: '#ffa64a', rim: '#dcebff' },
  disc: '#f3f3e6', glow: '#b3c5e2', r: 44, reach: 360, strength: 0.75, moon: true, stars: 420,
  data: { sun: { x: 0, y: 0, depth: 0.05, color: 0xb9cff0, strength: 0.5 }, dust: 0x9fb2d6, light: { tint: 0xc3cdea, rim: 0xd6e6ff, rimStrength: 0.9, shadow: 0x0c0c22, shadowAlpha: 0.5 }, dark: 0x04040c, wind: 0.3, weather: [] },
});
/** Where a point of the world is seen, for things that move. */
export const spot = (eye: Eye, x: number, y: number, z: number) => seen(eye, [x, y, z]);
