/** Where there is no town: the Badlands, the High Pines, Boot Hill. */
import { INK, mix, tone } from '../../src/art/color';
import { curve, ellipse, type Pen, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { beamSkin, stone, wood } from '../kit/build';
import { cactusArt, tuftArt } from '../kit/drawings';
import { strata } from '../kit/finish';
import { bark, crag, floor, ground, pineArt, tree, tube } from '../kit/land';
import { blurred, pebble, range, scatter, sprite, type Range } from '../kit/nature';
import type { SliceTools } from '../kit/render';
import { Spot, type Skin, type V3, type World } from '../kit/solid';
import { day, dusk, night, spot } from './light';
import type { Layer, Place } from './place';
import { bell } from './town';

/** The floor with stones on it; every open place has one. */
export const field = (h: number, o: { stones: string[]; n?: number; big?: number; dry?: [string, string]; under?: Layer['under']; x?: number }): Layer => ({
  name: 'ground', layers: ['ground'], depth: 1, floor: true, x0: -1050, y0: -h - 6, x1: 1050, y1: 172, res: 1.9, quality: 0.78, ink: 0,
  under: (ctx, pen, t) => {
    const rng = new Rng(h);
    const [light, dark] = o.dry ?? ['#f4cf92', '#7a5240'];
    for (let i = 0; i < 80; i++) { const q = t.put([rng.range(-900, 900), 0, rng.range(-420, 900)]); const l = rng.range(40, 170) * q.k; pen.dry([[q.x - l, q.y + rng.range(-1, 1)], [q.x, q.y], [q.x + l, q.y + rng.range(-1, 1)]], rng.range(3, 11) * q.k ** 1.5, rng.chance(0.55) ? mix(light, t.hazeColor(q.x, q.y), 0.3) : dark, rng.range(0.08, 0.24)); }
    o.under?.(ctx, pen, t);
    scatter(rng, o.n ?? 140, { x: o.x ?? 1500, z0: -560, z1: 2600 }, (p) => pebble(pen, t, p, rng.range(1.3, 4.6) * (rng.chance(0.08) ? o.big ?? 2.4 : 1), rng.pick(o.stones)));
  },
});
/** Hills behind whatever stands in a layer. */
export const hills = (list: (Omit<Range, 'color' | 'lit'> & { color: string; lit: string; air: number })[], at: number, sunX = 0): Layer['over'] => (ctx, pen, t) => {
  ctx.globalCompositeOperation = 'destination-over';
  // The nearest range is painted first, because everything goes underneath.
  for (const r of [...list].reverse()) { const c = (a: number, x: string): string => mix(x, t.hazeColor(210, at), a); range(pen, { ...r, color: c(r.air, r.color), lit: c(r.air * (r.kind === 'peak' ? 0.35 : 0.8), r.lit) }, sunX); }
  ctx.globalCompositeOperation = 'source-over';
};
const wide = (name: string, h: number, depth: number, res: number, over?: Partial<Layer>): Layer => ({ name, layers: [name], depth, x0: -1050, y0: -620, x1: 1050, y1: name === 'near' ? 90 : -h + 40, res, stuff: true, ...over });
const tufts = (world: World, rng: Rng, n: number, color: string, area: { x0: number; x1: number; z0: number; z1: number }, size = 1): void => { for (let i = 0; i < n; i++) { const z = rng.range(area.z0, area.z1); const s = rng.range(0.7, 1.5) * size; world.card([rng.sign() * rng.range(area.x0, area.x1), -3, z], 70 * s, 46 * s, tuftArt(color, 22, 70, 46, 1 + (i % 4)), {}, { casts: z > 0 }); } };

/* ------------------------------------------------------------------------------------------- the Badlands */

const BAD = { h: 78, d: 900, x: 0 };
const red = (color: string, seed: number, band = 46): Skin => ({ color, finish: strata({ band, seed, tilt: 0.03 }), what: 'dirt' });
const mesa = (t: number): number => (t < 0.42 ? 1.36 - t * 0.7 : t < 0.5 ? 1.0 : 0.92 - (t - 0.5) * 0.1);
export const badlands: Place = {
  id: 'badlands', eye: BAD, bounds: { x: 2300, y1: 1100, z0: -600, z1: 5600 },
  build(w) {
    floor(w, '#cf9468', ground({ cracks: 1, patch: '#e2b98a', much: 0.12, front: '#7c4a40', grain: 0.8 }));
    w.layer = 'far';
    // The arch: a trigger guard, trigger and all.
    const rock = red('#c4694a', 4, 52);
    tube(w, [[-392, -30, 3200], [-418, 150, 3200], [-404, 360, 3205], [-330, 570, 3210], [-190, 740, 3210], [10, 806, 3205], [200, 752, 3200], [338, 590, 3200], [396, 370, 3205], [404, 160, 3200], [376, -30, 3200]], [186, 142, 112, 96, 88, 92, 98, 104, 118, 146, 200], rock, { sides: 11, rough: 0.3, seed: 3, make: { ink: 1.2 } });
    tube(w, [[44, 770, 3200], [22, 640, 3190], [-26, 520, 3185], [-42, 430, 3185], [-10, 362, 3190]], [78, 52, 38, 27, 12], rock, { sides: 8, rough: 0.24, seed: 8 });
    crag(w, [-1560, 0, 4300], red('#bd6a4e', 6, 60), { rx: 620, rz: 460, h: 900, seed: 5, profile: mesa, rows: 7 });
    crag(w, [1500, 0, 3900], red('#c26f50', 9, 60), { rx: 430, rz: 380, h: 1000, seed: 8, profile: mesa, rows: 7 });
    crag(w, [2050, 0, 4800], red('#b96a54', 3, 60), { rx: 520, rz: 380, h: 760, seed: 2, profile: mesa, rows: 7 });
    crag(w, [-700, 0, 5000], red('#b96a54', 3, 60), { rx: 250, rz: 260, h: 520, seed: 12, profile: mesa, rows: 6 });
    w.layer = 'near';
    crag(w, [-1090, -20, 860], red('#a4503c', 2, 54), { rx: 420, rz: 560, h: 1050, seed: 21, rows: 9, sides: 19, profile: (t) => 1.12 - t * 0.34, rough: 0.34 });
    crag(w, [-790, -20, 1240], red('#c0664a', 5, 40), { rx: 190, rz: 210, h: 260, seed: 24, rows: 4 });
    crag(w, [1130, -20, 760], red('#d1683c', 7, 54), { rx: 400, rz: 520, h: 900, seed: 31, rows: 9, sides: 19, profile: (t) => 1.2 - Math.floor(t * 4) * 0.13, rough: 0.3 });
    crag(w, [836, -20, 1330], red('#c0664a', 8, 36), { rx: 150, rz: 170, h: 180, seed: 34, rows: 4 });
    crag(w, [668, -14, 1010], red('#a9573f', 8, 36), { rx: 64, rz: 60, h: 70, seed: 36, rows: 3 });
    w.layer = 'middle';
    for (const [x, z, r, h, s] of [[-620, 1900, 120, 100, 1], [-500, 1960, 60, 52, 2], [540, 2250, 150, 130, 3], [690, 2200, 80, 66, 4], [330, 2600, 70, 44, 5]]) crag(w, [x, -10, z], red('#bb664b', s, 34), { rx: r, h, seed: s + 40, rows: 3 });
    w.card([-392, 0, 1880], 164, 318, cactusArt('#6d7f4a', 1)); w.card([640, 0, 1900], 130, 252, cactusArt('#62743f', 2)); w.card([-905, 0, 2300], 150, 290, cactusArt('#6d7f4a', 2));
    const perch = tree(w, [168, 0, 1500], bark('#8b6a55', 3), { h: 190, r: 13, seed: 7, lean: 0.16, twigs: 2, arms: [{ y: 120, dx: -0.9, dy: 0.5, len: 120 }, { y: 150, dx: 0.8, dy: 0.7, len: 80 }] });
    void perch;
    tufts(w, new Rng(5), 26, '#a98a50', { x0: 260, x1: 900, z0: 1300, z1: 2700 }, 1.1);
  },
  layers: () => [
    field(BAD.h, { stones: ['#b9775a', '#a5644c', '#c98d6a', '#8f5a4a'], n: 190, big: 3, dry: ['#f6cfa0', '#8a4a3c'], under: (_ctx, pen, t) => { const q = t.put([-250, 0, 330]); skull(pen, q.x, q.y, 34 * q.k); } }),
    { name: 'far', layers: ['far'], depth: 0.2, x0: -760, y0: -330, x1: 760, y1: -56, res: 1.8, stuff: true, over: hills([{ base: -76, tall: 96, color: '#a87078', lit: '#d9a08a', kind: 'mesa', seed: 7, size: 300, from: -770, to: 770, air: 0.62 }, { base: -75, tall: 46, color: '#b06a5c', lit: '#dc9a78', kind: 'mesa', seed: 3, size: 210, from: -770, to: 770, air: 0.36 }], -90) },
    { name: 'middle', layers: ['middle'], depth: 0.36, x0: -600, y0: -300, x1: 600, y1: -14, res: 1.9, stuff: true },
    wide('near', BAD.h, 0.62, 1.65, { over: (_c, pen, t) => scrub(pen, t, 18, 700, 1300, '#a98a50') }),
  ],
  looks: {
    day: () => ({ ...day({ eye: BAD, weather: ['dust', 'tumbleweed'], sun: { x: 30, y: -300, r: 30 }, seed: 8,
      bands: [[-640, '#236f97'], [-460, '#3a8bab'], [-330, '#62abba'], [-220, '#9bccc4'], [-140, '#d8e2c6'], [-70, '#f6e3bc'], [0, '#f2d2a2']],
      clouds: [{ y: -400, tall: 110, sx: 520, sy: 34, cover: 0.46, dark: '#8fb0b4', body: '#d8e2d4', lit: '#fffaf0', seed: 3 }, { y: -190, tall: 44, sx: 340, sy: 14, cover: 0.38, dark: '#b9cfc4', body: '#e9e8d2', lit: '#fffaf0', seed: 6, alpha: 0.8 }],
      mood: { sun: { at: [-4600, 4300, 100], rake: 1.7, lean: '#ffb060', hot: '#ffdca6' }, ambient: '#b296ac', shade: '#5c3252', deep: '#2c1430', fill: 0.02, haze: { color: '#e3b594', glow: '#f8e2bc', density: 0.00013, height: 900 } } }), moving: () => crowOn(BAD, 0xffffff) }),
    dusk: () => ({ ...dusk({ eye: BAD, weather: ['dust', 'crows'], sun: { x: -4, y: -150, r: 50 }, seed: 12,
      bands: [[-640, '#3d3a66'], [-500, '#6d4a72'], [-380, '#a95f6c'], [-270, '#d97f60'], [-170, '#f3a964'], [-100, '#ffd48e'], [0, '#f7bf80']],
      clouds: [{ y: -430, tall: 130, sx: 460, sy: 60, cover: 0.52, dark: '#4f3c68', body: '#8a5270', lit: '#f59a72', seed: 5 }, { y: -240, tall: 60, sx: 420, sy: 20, cover: 0.45, dark: '#a5586a', body: '#cf7462', lit: '#ffd090', seed: 7 }],
      mood: { haze: { color: '#cb7a66', glow: '#ffd394', density: 0.00017 } } }), moving: () => crowOn(BAD, 0xffd0a0) }),
    night: () => ({ ...night({ eye: BAD, weather: ['dust'], sun: { x: 6, y: -168, r: 40 }, seed: 21,
      bands: [[-640, '#0b1230'], [-460, '#16224a'], [-320, '#243763'], [-200, '#3c547c'], [-110, '#6b7f9c'], [-60, '#8b98ac'], [0, '#6b7f9c']],
      clouds: [{ y: -330, tall: 70, sx: 420, sy: 22, cover: 0.4, dark: '#1c2850', body: '#34466f', lit: '#a9bfdc', seed: 4, alpha: 0.8 }],
      mood: { haze: { color: '#4a5880', glow: '#9fb0cc', density: 0.00015 } } }), moving: () => crowOn(BAD, 0x8a94c0) }),
  },
};
const crowOn = (eye: typeof BAD, color: number) => { const p = spot(eye, 196, 196, 1500); return { files: {}, movers: [{ motion: 'bird' as const, depth: 0.36, x: p.x, y: p.y, w: 40, h: 35, ax: 0.5, ay: 0.92, speed: 1, on: 'crow' as const, color }] }; };

/** What a steer leaves behind. */
export function skull(pen: Pen, x: number, y: number, s: number): void {
  const t = tone('#e6d8bc');
  const at = (pts: P[]): P[] => pts.map(([a, b, c]): P => [x + a * s, y + b * s, c]);
  pen.fill(at([[-1.1, 0.02], [1.2, 0], [1, 0.22], [-0.9, 0.24]]), INK, 0.35);
  for (const m of [-1, 1]) pen.form(at([[m * 0.3, -0.72], [m * 0.7, -0.78], [m * 1.12, -1.0], [m * 1.3, -1.4, 1], [m * 1.28, -0.96], [m * 0.92, -0.62], [m * 0.36, -0.54]]), t, { depth: s * 0.07, outline: 1.3 });
  pen.form(at([[-0.36, -0.74], [0, -0.82], [0.36, -0.74], [0.42, -0.5], [0.26, -0.28], [0.2, 0.02], [0, 0.1], [-0.2, 0.02], [-0.26, -0.28], [-0.42, -0.5]]), t, { depth: s * 0.12, core: s * 0.05, outline: 1.6 });
  for (const m of [-1, 1]) pen.fill(ellipse(x + m * s * 0.24, y - s * 0.5, s * 0.1, s * 0.085), INK);
  pen.fill(at([[-0.1, -0.08], [0, -0.2], [0.1, -0.08], [0, 0.02]]), INK, 0.8);
}
/** Dry brush growing along the foot of things, drawn straight into the picture. */
export function scrub(pen: Pen, t: SliceTools, n: number, x: number, z: number, color: string): void {
  const rng = new Rng(n + x);
  for (let i = 0; i < n; i++) {
    const p: V3 = [rng.sign() * rng.range(x * 0.8, x * 1.4), 0, rng.range(z * 0.2, z)];
    const q = t.put(p);
    const s = rng.range(26, 60) * q.k;
    const c = tone(mix(color, t.hazeColor(q.x, q.y), t.haze(q.x, q.y, p[2])));
    for (let k = 0; k < 13; k++) { const a = rng.normal(0, 0.6); pen.line([[q.x + a * 4, q.y], [q.x + a * s * 0.45, q.y - s * 0.55], [q.x + a * s, q.y - s * rng.range(0.6, 1)]], rng.range(0.8, 1.7) * Math.sqrt(q.k), { color: rng.pick([c.base, c.shade, c.deep]), taper: [1, 0.05] }); }
  }
}

/* ------------------------------------------------------------------------------------------ the High Pines */

const PINE = { h: 92, d: 900, x: 0 };
const TREE: V3 = [-210, 0, 1320];
const ROPE = { x: 118, y: 486 };
const rope = (light: string) => sprite(44, 150, 1.6, (pen) => {
  const t = tone(light);
  for (const [a, b, w] of [[0, 78, 5]] as const) { pen.line([[22, a], [22, b]], w + 2, { taper: [1, 1] }); pen.line([[22, a], [22, b]], w, { color: t.base, taper: [1, 1], wobble: 0 }); for (let y = a; y < b; y += 5) pen.line([[19.8, y + 3], [24.2, y]], 1.1, { color: t.deep }); }
  pen.line(curve([[22, 94], [10, 108], [7, 128], [22, 143], [37, 128], [34, 108], [22, 94]], true), 7.4, { taper: [1, 1] });
  pen.line(curve([[22, 94], [10, 108], [7, 128], [22, 143], [37, 128], [34, 108], [22, 94]], true), 4.8, { color: t.base, taper: [1, 1], wobble: 0 });
  pen.form([[16, 64, 1], [28, 64, 1], [29, 98, 1], [15, 98, 1]], t, { depth: 3, outline: 1.4 });
  for (let y = 69; y < 98; y += 5) pen.line([[15, y + 1.5], [29, y - 1]], 1.3);
});
const noose = (filter: string, haze: string) => () => {
  const p = spot(PINE, ROPE.x, ROPE.y, TREE[2]);
  const art = rope('#b8a27a');
  const file = sprite(44, 150, 1.6, (_p, ctx) => ctx.drawImage(art, 0, 0, 44, 150), { filter, haze, amount: 0.12 });
  return { files: { 'rope.webp': file, 'bough.webp': bough(filter) }, movers: [
    { motion: 'hang' as const, file: 'rope.webp', depth: 0.42, x: p.x, y: p.y, w: 44 * 0.62, h: 150 * 0.62, ax: 0.5, ay: 0, amount: 0.09, speed: 0.8 },
    { motion: 'flash' as const, depth: 0.05, x: 60, y: -300, w: 2400, h: 1500, ax: 0.5, ay: 0.5, on: 'thunder' as const, color: 0xdfe8ff, alpha: 0.85 },
  ], frame: [{ file: 'bough.webp', side: 1 as const, x: -70, y: -20, w: 300, h: 170 }] };
};
const bough = (filter: string): HTMLCanvasElement => blurred(sprite(300, 170, 0.8, (pen) => { const c = mix('#16221f', filter, 0.12); for (let i = 0; i < 90; i++) { const t = pen.rng.next(); const x = 290 - t * 200; const y = 16 + t * 70; pen.line([[x, y], [x - pen.rng.range(10, 40), y + pen.rng.range(6, 60)]], pen.rng.range(3, 7), { color: c }); } }), 5);
export const wilderness: Place = {
  id: 'wilderness', eye: PINE, bounds: { x: 1900, y1: 1000, z0: -600, z1: 4600 },
  build(w) {
    floor(w, '#d3dae2', ground({ patch: '#a9b8d0', much: 0.17, size: 0.9, front: '#5b6484', grain: 0.8, stage: 0.03 }));
    const rng = new Rng(4);
    const stand = (n: number, z0: number, z1: number, gap: number, color: string, tall: number, far = 1500): void => { const list = Array.from({ length: n }, (_, i) => ({ z: z1 - ((i + rng.next()) / n) * (z1 - z0), s: i % 2 ? 1 : -1 })); for (const { z, s } of list) { const h = tall * rng.range(0.72, 1.22); w.card([s * (gap + rng.next() ** 1.2 * (far - gap)), -8, z], h * 0.48, h, pineArt(rng.pick([color, mix(color, '#24343a', 0.3)]), rng.int(1, 5), 0.42), { what: 'wood' }, { casts: true }); } };
    w.layer = 'far';
    stand(62, 2700, 4500, 330, '#4b6e68', 620, 1900);
    w.layer = 'middle';
    stand(26, 1600, 2600, 470, '#3f655b', 640, 1350);
    const wood_ = bark('#6a564c', 5);
    tree(w, TREE, wood_, { h: 760, r: 58, seed: 14, lean: -0.05, twigs: 5, arms: [{ y: 470, dx: 1, dy: 0.05, len: 520 }, { y: 430, dx: -0.9, dy: 0.5, len: 300 }, { y: 620, dx: 0.7, dy: 0.8, len: 260 }, { y: 660, dx: -0.6, dy: 0.9, len: 240 }] });
    for (const [x, z, r] of [[-430, 1500, 60], [330, 1700, 90], [430, 1640, 50]]) crag(w, [x, -10, z], { ...stone('#8f98a2', { w: 200, h: 90, gap: 0 }), what: 'dirt' }, { rx: r, h: r * 0.8, seed: x, rows: 3 });
    w.layer = 'near';
    for (const [x, z, h, s] of [[-650, 1180, 760, 1], [-820, 760, 820, 2], [-1010, 380, 860, 3], [700, 1240, 700, 4], [860, 820, 860, 5], [1080, 420, 900, 1], [-1240, 900, 900, 2], [1250, 1100, 900, 3]]) w.card([x, -10, z], h * 0.48, h, pineArt('#33554c', s, 0.4), { what: 'wood' });
    for (const [x, z, r] of [[-560, 700, 70], [640, 560, 90], [-900, 260, 120]]) crag(w, [x, -14, z], stone('#8c95a0', { w: 200, h: 90, gap: 0 }), { rx: r, h: r * 0.7, seed: z, rows: 3 });
    tree(w, [-590, -10, 640], bark('#8f8a88', 4), { h: 470, r: 40, seed: 31, lean: -0.16, twigs: 2, arms: [{ y: 330, dx: 0.8, dy: 0.7, len: 150 }, { y: 400, dx: -0.7, dy: 0.8, len: 170 }] });
    // A felled trunk to sit on.
    tube(w, [[560, 22, 860], [660, 26, 830], [780, 28, 800], [900, 30, 760]], [26, 27, 28, 29], bark('#5f4c42', 8), { sides: 10 });
  },
  layers: () => [
    field(PINE.h, { stones: ['#a9b2bd', '#8f98a4', '#6d6259', '#c3cad2'], n: 90, dry: ['#ffffff', '#8492a8'], under: (_c, pen, t) => tracks(pen, t) }),
    { name: 'far', layers: ['far'], depth: 0.2, x0: -760, y0: -450, x1: 760, y1: -66, res: 1.7, ink: 0.7, over: hills([{ base: -90, tall: 345, color: '#76899c', lit: '#fbfbf6', kind: 'peak', seed: 3, size: 400, from: -770, to: 770, air: 0.42, gap: 0.16, hatch: 0.3 }, { base: -89, tall: 150, color: '#5f7887', lit: '#e4ebee', kind: 'peak', seed: 8, size: 170, from: -770, to: 770, air: 0.42 }], -120) },
    { name: 'middle', layers: ['middle'], depth: 0.42, x0: -700, y0: -430, x1: 700, y1: -20, res: 1.8, stuff: true },
    wide('near', PINE.h, 0.64, 1.6),
  ],
  looks: {
    day: () => ({ ...day({ eye: PINE, weather: ['leaves', 'rays'], sun: { x: 40, y: -230, r: 26 }, seed: 14,
      bands: [[-640, '#5d86a4'], [-440, '#83a8bd'], [-300, '#a9c6d0'], [-190, '#d2e0e0'], [-90, '#eef0e6'], [0, '#e2e8e4']],
      clouds: [{ y: -330, tall: 120, sx: 330, sy: 70, cover: 0.5, dark: '#8fa6b8', body: '#cfdbe0', lit: '#ffffff', seed: 6 }],
      mood: { sun: { at: [300, 5200, 200], tint: '#fff4e2', rake: 1.35 }, ambient: '#a9b8cc', shade: '#48587c', deep: '#1f2a48', haze: { color: '#b9cbd2', glow: '#f1f2e6', density: 0.00027, height: 210 } } }), moving: noose('#dfe4ea', '#b9cbd2') }),
    dusk: () => ({ ...dusk({ eye: PINE, weather: ['snow'], sun: { x: 36, y: -138, r: 34 }, seed: 17, disc: '#fff0e0', glow: '#ffc9b8',
      bands: [[-640, '#46557e'], [-470, '#6f6f98'], [-340, '#a1849f'], [-230, '#d09a9e'], [-140, '#f0b9a4'], [-80, '#ffd9bd'], [0, '#eab6a8']],
      clouds: [{ y: -360, tall: 140, sx: 400, sy: 70, cover: 0.55, dark: '#59608a', body: '#8d7a9c', lit: '#f7b7a8', seed: 8 }, { y: -190, tall: 40, sx: 360, sy: 15, cover: 0.44, dark: '#a98296', body: '#d79c9c', lit: '#ffe0c8', seed: 3 }],
      mood: { sun: { tint: '#ffd3c2', lean: '#ffa99a', hot: '#ffe6d8', rake: 3.6 }, ambient: '#a3a6cc', shade: '#4a4478', deep: '#231f42', haze: { color: '#b08fa8', glow: '#ffd6c0', density: 0.00022, height: 700 } }, data: { dust: 0xf0dce0, light: { tint: 0xf4e6ee, rim: 0xffcdb8, rimStrength: 0.8, shadow: 0x2c2444, shadowAlpha: 0.4 } } }), moving: noose('#c8b4c4', '#b08fa8') }),
    night: () => ({ ...night({ eye: PINE, weather: ['snow', 'fog'], sun: { x: 74, y: -206, r: 42 }, seed: 19,
      bands: [[-640, '#0a1430'], [-460, '#13244a'], [-320, '#203a62'], [-200, '#3a5a7e'], [-100, '#6883a0'], [0, '#5d7896']],
      clouds: [{ y: -300, tall: 90, sx: 380, sy: 34, cover: 0.46, dark: '#152547', body: '#2f4a70', lit: '#b9cfe6', seed: 5, alpha: 0.85 }],
      mood: { ambient: '#7285b4', haze: { color: '#41587f', glow: '#a3b9d4', density: 0.00026, height: 600 } } }), moving: noose('#8a98c4', '#41587f') }),
  },
};
/** Somebody has walked here, and turned round. */
function tracks(pen: Pen, t: SliceTools): void { for (let i = 0; i < 26; i++) { const z = 1500 - i * 62; const q = t.put([(i % 2 ? 14 : -14) - 40 + Math.sin(i * 0.4) * 40, 0, z]); pen.fill(ellipse(q.x, q.y, 8 * q.k, 3.4 * q.k), '#5d6a88', 0.6); pen.line([[q.x - 7 * q.k, q.y + 3 * q.k], [q.x, q.y + 4 * q.k], [q.x + 7 * q.k, q.y + 3 * q.k]], 1.2 * q.k, { color: '#ffffff', alpha: 0.8 }); } }

/* ----------------------------------------------------------------------------------------------- Boot Hill */

const HILL = { h: 64, d: 900, x: 0 };
const TOLL: V3 = [-300, 0, 1480];
function marker(w: World, at: V3, kind: number, h: number, lean: number, seed: number): void {
  const s = new Spot(at).turn((seed % 7) * 0.07 - 0.2);
  w.warp = (p) => [p[0] + (p[1] - at[1]) * lean, p[1], p[2] + (p[1] - at[1]) * lean * 0.4];
  const old = beamSkin(mix('#8d8290', '#5f5563', (seed % 5) / 5), seed);
  if (kind === 0) { w.box(s, -6, 6, -6, h, -4, 4, old); w.box(s, -h * 0.27, h * 0.27, h * 0.62, h * 0.62 + 11, -5, 5, old); }
  if (kind === 1) w.slab(s, [[-h * 0.24, -6], [h * 0.24, -6], [h * 0.24, h * 0.62], [h * 0.17, h * 0.78], [0, h * 0.86], [-h * 0.17, h * 0.78], [-h * 0.24, h * 0.62]], -7, 7, { front: stone('#9b93a0', { w: 300, h: 200, gap: 0 }), edge: stone('#847c8c', { w: 300, h: 200, gap: 0 }) });
  if (kind === 2) w.slab(s, [[-h * 0.17, -6], [h * 0.17, -6], [h * 0.19, h * 0.7], [0, h * 0.82], [-h * 0.19, h * 0.7]], -3, 3, { front: wood('#8a7c80', { size: 13, tall: true, seed }), edge: old });
  w.warp = null;
  crag(w, [at[0] + 6, -5, at[2] - 56], { color: '#675a68', finish: ground({ grain: 1.2 }), what: 'dirt' }, { rx: 26, rz: 58, h: 15, seed, rows: 2, sides: 10, make: { ink: 0.4 } });
}
export const boothill: Place = {
  id: 'boothill', eye: HILL, bounds: { x: 1700, y1: 900, z0: -600, z1: 3300 },
  build(w) {
    floor(w, '#7d6f78', ground({ patch: '#67605a', much: 0.16, front: '#382c40', ruts: [-420], width: 180 }));
    w.layer = 'middle';
    tree(w, [250, -6, 1180], bark('#5a4c56', 9), { h: 560, r: 50, seed: 23, lean: -0.1, twigs: 6, arms: [{ y: 300, dx: -1, dy: 0.42, len: 440 }, { y: 350, dx: 0.9, dy: 0.5, len: 400 }, { y: 420, dx: -0.6, dy: 0.9, len: 300 }, { y: 460, dx: 0.5, dy: 0.95, len: 300 }, { y: 500, dx: -0.1, dy: 1, len: 220 }] });
    const rng = new Rng(9);
    const graves: V3[] = [];
    for (let i = 0; i < 400 && graves.length < 34; i++) { const p: V3 = [rng.range(-1500, 1500), 0, rng.range(1350, 2900)]; if (Math.abs(p[0] - 250) < 130 && p[2] < 1500) continue; if (Math.abs(p[0] - TOLL[0]) < 110 && Math.abs(p[2] - TOLL[2]) < 260) continue; if (graves.every((g) => Math.hypot(g[0] - p[0], (g[2] - p[2]) * 0.6) > 170)) graves.push(p); }
    graves.sort((a, b) => b[2] - a[2]).forEach((p, i) => marker(w, p, i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : 2, rng.range(92, 136), rng.normal(0, 0.13), i + 1));
    // A bell on two posts, for the ones with somebody to pay for it.
    const s = new Spot(TOLL);
    const post = beamSkin('#6b5c66', 3);
    w.box(s, -58, -46, -4, 210, -6, 6, post); w.box(s, 46, 58, -4, 210, -6, 6, post); w.box(s, -74, 74, 204, 218, -8, 8, post);
    w.beam(s.at(-52, 150, 0), s.at(-14, 206, 0), 7, 7, post); w.beam(s.at(52, 150, 0), s.at(14, 206, 0), 7, 7, post);
    for (let i = -11; i <= 11; i++) { if ((i * 7) % 5 === 1) continue; const x = i * 120; w.warp = (p) => [p[0] + p[1] * Math.sin(i * 5) * 0.12, p[1], p[2]]; w.box(new Spot([x, 0, 3000]), -7, 7, -4, 104, -5, 5, post); w.warp = null; w.beam([x, 78, 3000], [x + 122, 72 + Math.sin(i) * 8, 3000], 7, 9, post, { ink: 0.6 }); }
    w.layer = 'near';
    for (const [x, z, k, h, l] of [[-640, 720, 1, 150, 0.1], [-860, 420, 0, 170, -0.14], [-560, 1120, 0, 132, -0.08], [690, 860, 0, 160, 0.12], [930, 520, 1, 158, -0.06], [1010, 1000, 2, 140, 0.1], [-1080, 900, 2, 150, 0.16], [560, 1160, 2, 124, -0.1]]) marker(w, [x, 0, z], k, h, l, Math.abs(x) % 13);
    // The open one, right between them.
    crag(w, [-168, -6, 640], { color: '#75616a', finish: ground({ grain: 1.6 }), what: 'dirt' }, { rx: 74, rz: 120, h: 46, seed: 4, rows: 3, sides: 14, profile: (t) => 1.1 - t * 0.75 });
    w.beam([-158, 20, 640], [-134, 196, 660], 6, 6, beamSkin('#c0a684', 2)); w.beam([-150, 196, 660], [-118, 199, 660], 7, 7, beamSkin('#c0a684', 2));
    tufts(w, new Rng(3), 30, '#7a7064', { x0: 380, x1: 1200, z0: 250, z1: 1250 }, 1.1);
  },
  layers: () => [
    field(HILL.h, { stones: ['#8a7e8a', '#75697a', '#9a8f98', '#5f5464'], n: 110, dry: ['#cfc3cc', '#40304a'], under: (_c, pen, t) => {
      // The hole itself, dug towards the church that is not there.
      const c = ([[-66, 640], [66, 640], [66, 170], [-66, 170]] as const).map(([x, z]) => t.put([x, 0, z]));
      const low = ([[-66, 640], [66, 640]] as const).map(([x, z]) => t.put([x, -46, z]));
      const o: P[] = c.map((q): P => [q.x, q.y, 1]);
      pen.fill(o.map(([x, y]): P => [x * 1.05, y + (y < c[0].y + 3 ? -1.4 : 1.6), 1]), '#2c2030', 0.8);
      pen.inside(curve(o), () => { pen.fill(o, '#120c16'); pen.fill([[c[0].x, c[0].y, 1], [c[1].x, c[1].y, 1], [low[1].x, low[1].y, 1], [low[0].x, low[0].y, 1]], '#4a3a48'); for (let i = 0; i < 9; i++) { const x = c[0].x + ((c[1].x - c[0].x) * i) / 8; pen.line([[x, c[0].y], [x + 1, low[0].y]], 1, { color: '#241828', alpha: 0.7 }); } });
      pen.contour(curve(o), 2);
      pen.line([[c[3].x, c[3].y + 0.6], [c[2].x, c[2].y + 0.6]], 1.4, { color: '#b9aab6', alpha: 0.7 });
    } }),
    { name: 'middle', layers: ['middle'], depth: 0.4, x0: -900, y0: -430, x1: 900, y1: -14, res: 1.8, stuff: true, over: (ctx, pen, t) => {
      hills([{ base: -62, tall: 74, color: '#4b3f5e', lit: '#9c8cae', kind: 'hill', seed: 4, size: 330, from: -910, to: 910, air: 0.5 }, { base: -61, tall: 34, color: '#3c3350', lit: '#8a7ca0', kind: 'hill', seed: 9, size: 240, from: -910, to: 910, air: 0.25 }], -80)?.(ctx, pen, t);
      const rng = new Rng(2); for (let i = 0; i < 11; i++) { const x = -190 + rng.range(-46, 46); const y = -68 + rng.range(-3, 3); pen.fill(ellipse(x, y, 1.1, 1.1), '#ffcf7a'); pen.fill(ellipse(x, y, 3.2, 2.6), '#ffb454', 0.25); }
    } },
    wide('near', HILL.h, 0.68, 1.65, { over: (_c, pen, t) => scrub(pen, t, 24, 640, 1000, '#7d7266') }),
  ],
  looks: {
    night: () => ({ ...night({ eye: HILL, weather: ['fog', 'crows'], sun: { x: -14, y: -176, r: 84 }, seed: 31, disc: '#efe9d8', glow: '#b7a8c4',
      bands: [[-640, '#120d24'], [-470, '#221a3c'], [-340, '#352a52'], [-230, '#4f3f68'], [-130, '#77627f'], [-60, '#9a8294'], [0, '#77627f']],
      clouds: [{ y: -300, tall: 110, sx: 420, sy: 40, cover: 0.48, dark: '#1f1836', body: '#3d3158', lit: '#b9a9c0', seed: 3 }, { y: -128, tall: 34, sx: 380, sy: 13, cover: 0.46, dark: '#4d3f62', body: '#75637f', lit: '#d9cbd0', seed: 8, alpha: 0.8 }],
      mood: { sun: { tint: '#c6bfe0', lean: '#c8bce0', hot: '#fbf4e6' }, ambient: '#81759c', shade: '#352a56', deep: '#150f28', haze: { color: '#5a4b70', glow: '#ab9ab4', density: 0.0002 } }, data: { dust: 0xb9aac6, light: { tint: 0xd2c8e4, rim: 0xf3ead8, rimStrength: 0.9, shadow: 0x100a1e, shadowAlpha: 0.5 } } }), moving: tolling('#a89ac0') }),
    dusk: () => ({ ...dusk({ eye: HILL, weather: ['embers', 'crows'], sun: { x: -14, y: -122, r: 66 }, seed: 33, disc: '#ffeacb', glow: '#f7b08c',
      bands: [[-640, '#2e2340'], [-480, '#4c3352'], [-350, '#7c4a5e'], [-240, '#ab6460'], [-150, '#d98a68'], [-80, '#f3b98a'], [0, '#d98a68']],
      clouds: [{ y: -390, tall: 140, sx: 440, sy: 66, cover: 0.58, dark: '#352745', body: '#623f58', lit: '#d9826a', seed: 4 }, { y: -190, tall: 50, sx: 420, sy: 17, cover: 0.48, dark: '#80495a', body: '#b56a62', lit: '#ffc795', seed: 6 }],
      mood: { sun: { tint: '#ffbf9a', lean: '#f58a68', hot: '#ffe2c0' }, ambient: '#a890ac', shade: '#4a2f54', deep: '#22142e', haze: { color: '#a5706e', glow: '#f7c096' } }, data: { dust: 0xe6b7a0 } }), moving: tolling('#d6a89a') }),
  },
};
const tolling = (filter: string) => () => { const p = spot(HILL, TOLL[0], 204, TOLL[2]); return { files: { 'bell.webp': sprite(72, 78, 1.1, bell('#6a5a50', '#ffe6b0'), { filter }) }, movers: [{ motion: 'hang' as const, file: 'bell.webp', depth: 0.4, x: p.x, y: p.y, w: 23, h: 25, ax: 0.5, ay: 0.04, amount: 0.05, speed: 0.9, on: 'toll' as const }] }; };
