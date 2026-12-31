/** Where people work: the Railroad, the Ranch, the Mining Camp. */
import { INK, mix, tone } from '../../src/art/color';
import { ellipse, type Pen, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { barrel, beamSkin, crate, house, metal, opening, plain, shakes, stone, trough, wagon, wheel, wood } from '../kit/build';
import { horseArt, tuftArt } from '../kit/drawings';
import { flat, strata } from '../kit/finish';
import { crag, floor, ground, tube } from '../kit/land';
import { sprite } from '../kit/nature';
import { Noise, smooth } from '../kit/noise';
import { Spot, type Finish, type Flat, type Skin, type V3, type World } from '../kit/solid';
import { field, scrub } from './country';
import { hills } from './hills';
import { day, dusk, night, spot } from './light';
import type { Place } from './place';

const noise = new Noise(91);
const post = (w: World, x: number, z: number, h: number, r: number, color: string): void => w.lathe([x, -6, z], [[r * 1.15, 0], [r, h * 0.5], [r * 0.86, h]], beamSkin(color, x), { sides: 9 });
/** Two rails on sleepers from us to `far`. */
function track(w: World, x: number, near: number, far: number, gauge: number): void {
  const layer = w.layer;
  w.layer = 'ground';
  const iron = { ...metal('#8c8a8c', { rust: 0.36 }), lift: 0.05 };
  for (let z = near, i = 0; z < far; z += 66, i++) w.box(new Spot([x + noise.at(i, 3) * 8, 0, z]).turn(noise.at(i, 7) * 0.05), -gauge * 0.86, gauge * 0.86, -4, 9, -15, 15, wood(mix('#6b5342', '#4d3e38', (i * 0.37) % 1), { size: 11, seed: i, gap: 1.2 }), { ink: 0.9 });
  for (const s of [-1, 1]) w.box(new Spot([x + (s * gauge) / 2, 0, near]), -5, 5, 9, 22, -(far - near), 0, iron, { ink: 0.8 });
  w.layer = layer;
}
const cut = (w: World, at: V3, width: number, height: number, art: Flat, over: Partial<Skin> = {}): void => w.card(at, width, height, { ...art, w: width, h: height }, over, { casts: false });

/* ------------------------------------------------------------------------------------------- the Railroad */

const RAIL = { h: 98, d: 900, x: 0 };
const LOCO = 1500;
/** The round face of the engine, with its number. */
const face = (): Flat => flat(200, 200, 3, (pen) => {
  const t = tone('#3b3d43', 0.35);
  pen.form(ellipse(100, 100, 97, 97), t, { depth: 12, core: 5, rim: 3, outline: 3.4 });
  pen.form(ellipse(100, 100, 74, 74), tone('#474a51', 0.35), { depth: 8, core: 3, rim: 2.2, outline: 2.2 });
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; pen.form(ellipse(100 + Math.cos(a) * 85, 100 + Math.sin(a) * 85, 3.4, 3.4), t, { depth: 1.2, outline: 1 }); }
  for (const y of [70, 130]) pen.form([[26, y - 6, 1], [82, y - 5, 1], [82, y + 5, 1], [26, y + 6, 1]], t, { depth: 2, outline: 1.6 });
  pen.form(ellipse(100, 100, 30, 30), tone('#c0963e', 0.5), { depth: 6, core: 2, rim: 1.6, outline: 2.4 });
  pen.fill([[90, 84, 1], [114, 84, 1], [114, 90, 1], [102, 118, 1], [93, 118, 1], [104, 92, 1], [90, 92, 1]], INK);
});
function engine(w: World): void {
  const iron = metal('#3a3c42', { rust: 0.16, tall: true });
  const black = plain('#2b2b30', 'metal');
  const brass = { ...metal('#c2973e', { rust: 0 }), lift: 0.06 };
  const wine = wood('#5a2c2c', { size: 90, gap: 1.2, patch: 0.6, seed: 4 });
  const y = 262;
  const s = new Spot([0, 0, LOCO]);
  // Cab first, the boiler in front of it.
  w.box(s, -146, 146, 120, 430, -760, -560, wine); w.slab(s, [[-168, 424], [168, 424], [104, 462], [-104, 462]], -790, -540, { front: black, edge: black });
  for (const x of [-92, 92]) opening(w, s.move(0, 0, -560), { kind: 'window', at: x, w: 66, h: 86, y: 306, style: { curtain: null, panes: [1, 2], trim: '#8a6a34' } }, '#8a6a34');
  tube(w, [s.at(0, y, -640), s.at(0, y, -420), s.at(0, y, -200), s.at(0, y, 0)], [97], iron, { sides: 22 });
  for (const n of [-420, -200]) tube(w, [s.at(0, y, n - 9), s.at(0, y, n + 9)], [101], brass, { sides: 22 });
  cut(w, [0, y - 99, LOCO - 3], 198, 198, face(), { what: 'metal' });
  // Stack, sand dome, lamp.
  w.lathe(s.at(0, y + 88, -86), [[30, 0], [26, 14], [24, 58], [46, 92], [58, 118], [58, 128], [44, 142]], (i) => (i === 4 ? brass : black), { sides: 16 });
  w.lathe(s.at(0, y + 90, -330), [[44, 0], [42, 34], [30, 52], [10, 60]], brass, { sides: 14 });
  w.box(s, -34, 34, y + 84, y + 92, -34, 24, black); w.box(s, -29, 29, y + 92, y + 150, -30, 18, black); w.slab(s, [[-34, y + 148], [34, y + 148], [0, y + 172]], -34, 22, { front: black, edge: black });
  cut(w, [0, y + 97, LOCO - 20], 50, 50, flat(50, 50, 3, (pen) => { pen.form(ellipse(25, 25, 23, 23), tone('#c2973e', 0.5), { depth: 4, outline: 2 }); pen.fill(ellipse(25, 25, 17, 17), '#fff0be'); pen.fill(ellipse(22, 28, 9, 9), '#ffffff'); }), { what: 'glass', plain: true });
  // Running boards, cylinders, buffer beam, cowcatcher.
  for (const m of [-1, 1]) {
    w.box(s, m > 0 ? 92 : -156, m > 0 ? 156 : -92, 176, 184, -640, 6, beamSkin('#5a2c2c', 3));
    w.box(s, m > 0 ? 96 : -158, m > 0 ? 158 : -96, 74, 140, -150, 10, black); w.box(s, m > 0 ? 104 : -150, m > 0 ? 150 : -104, 82, 132, 10, 15, brass, { ink: 0.8 });
    w.beam(s.at(m * 70, 184, 30), s.at(m * 62, y - 40, -90), 6, 6, brass);
    for (const n of [-260, -440]) wheel(w, new Spot(s.at(m * 128, 8, n), [0, 0, 1], [m, 0, 0]), 70, { color: '#6a2f2c' });
    w.beam(s.at(m * 148, 184, 24), s.at(m * 148, 262, 24), 4, 4, beamSkin('#b59a5c', 1), { ink: 0.7 });
    const f = new Spot(s.at(m * 148, 0, 24));
    w.solid({ ink: 0.8 }, () => w.face([f.at(0, 224, 0), f.at(m * 34, 230, 3), f.at(m * 34, 256, 3), f.at(0, 260, 0)], { color: '#d9ab35', what: 'wood' }));
  }
  w.box(s, -160, 160, 78, 116, 10, 34, wood('#6a2f2c', { size: 40, seed: 2 }));
  for (let i = -7; i <= 7; i++) { const x = (i / 7) * 138; w.beam(s.at(x, 82, 32), s.at(x * 0.86, 12, 150 - Math.abs(i) * 14), 9, 8, beamSkin(i % 2 ? '#7a3430' : '#6a2f2c', i), { ink: 0.8 }); }
  w.beam(s.at(-124, 12, 54), s.at(0, 12, 152), 12, 10, beamSkin('#54262a', 2)); w.beam(s.at(124, 12, 54), s.at(0, 12, 152), 12, 10, beamSkin('#54262a', 2));
}
const POLES = [900, 1500, 2150, 2900, 3700];
export const railroad: Place = {
  id: 'railroad', eye: RAIL, bounds: { x: 1500, y1: 800, z0: -650, z1: 3600 },
  build(w) {
    const gravel: Finish = (u, v, fp, out, p) => { ground({ patch: '#8d8478', much: 0.14, front: '#514858' })(u, v, fp, out, p); const bed = smooth(230, 150, Math.abs(p[0])); if (bed > 0) { out.mix = Math.max(out.mix, bed * 0.8); out.r = 122; out.g = 114; out.b = 112; const c = noise.cells(p[0] * 0.09, p[2] * 0.022); out.v += (((c[2] % 7) / 7 - 0.5) * 0.22 - smooth(0.16, 0.02, c[1] - c[0]) * 0.16) * bed * Math.min(1, 7 / fp); } };
    floor(w, '#b39a78', gravel);
    track(w, 0, -560, 2300, 190);
    w.layer = 'middle';
    engine(w);
    w.layer = 'near';
    // The depot, mustard yellow, with its long platform and deep porch.
    const deck = { top: wood('#94795a', { size: 19, tall: true, seed: 3, length: 500 }), rest: wood('#6d5744', { size: 15, seed: 5 }) };
    w.box(new Spot([-900, 0, -420], [0, 0, 1], [1, 0, 0]), 0, 2700, 0, 46, 0, 420, deck);
    house(w, new Spot([-880, 46, 330], [0, 0, 1], [1, 0, 0]), { len: 1060, depth: 560, wall: 300, ridge: 170, color: '#8a744c', trim: '#6b4a34', finish: { seed: 4, paint: '#b98f3e', worn: 0.36 }, roof: shakes('#5d4a44'), floors: [[{ kind: 'window', at: 130, w: 84, h: 134 }, { kind: 'glass', at: 290, w: 104 }, { kind: 'window', at: 450, w: 84, h: 134 }, { kind: 'window', at: 620, w: 84, h: 134 }, { kind: 'plain', at: 780, w: 104 }, { kind: 'window', at: 930, w: 84, h: 134 }]], porch: { walk: 0, h: 262, out: 250, step: 212, post: '#6b4a34', roof: shakes('#66524a') }, end: [{ kind: 'window', at: 180, y: 96 }, { kind: 'window', at: 380, y: 96 }] });
    crate(w, new Spot([-560, 46, 1080], [1, 0, 0.12], [0.12, 0, -1]), 84, 66, 60); crate(w, new Spot([-556, 112, 1086], [1, 0, 0], [0, 0, -1]), 58, 44, 46, '#8a6a44'); barrel(w, [-548, 46, 620], 88); barrel(w, [-610, 46, 560], 88, '#6f4f36');
    for (const [x, z, h] of [[-530, 830, 40], [-575, 850, 34]]) w.lathe([x, 46, z], [[26, 0], [33, 12], [30, 28], [10, h], [13, h + 8]], plain('#b7a27a'), { sides: 11 });
    // The other side: coal, a tank with a spout, poles with wire.
    crag(w, [820, -20, 560], { color: '#3a363e', finish: ground({ grain: 2 }), what: 'dirt' }, { rx: 230, rz: 300, h: 150, seed: 6, rows: 4, sides: 18, profile: (t) => 1.1 - t * 0.8 });
    for (const z of [330, 830]) for (const a of [0, 1]) w.box(new Spot([590 + a * 6, 0, z]), 0, 12, 0, 104 - a * 18, -190, 190, wood('#66503f', { size: 26, seed: z }));
    w.layer = 'middle';
    const t = new Spot([610, 0, 1720]);
    const leg = beamSkin('#6b5443', 2);
    for (const [a, n] of [[-84, -76], [84, -76], [-84, 76], [84, 76]]) w.beam(t.at(a * 1.16, 0, n * 1.16), t.at(a, 270, n), 17, 17, leg);
    for (const n of [-80, 80]) { w.beam(t.at(-92, 20, n), t.at(86, 250, n), 9, 9, leg, { ink: 0.8 }); w.beam(t.at(92, 20, n), t.at(-86, 250, n), 9, 9, leg, { ink: 0.8 }); }
    w.box(t, -116, 116, 268, 284, -108, 108, wood('#7a604a', { size: 22 }));
    w.lathe(t.at(0, 284, 0), [[108, 0], [108, 30], [111, 31], [111, 41], [107, 42], [106, 118], [109, 119], [109, 129], [105, 130], [104, 178]], (i) => ([1, 2, 3, 5, 6, 7].includes(i) ? metal('#4a4246', { rust: 0.4 }) : wood('#84583f', { size: 15, tall: true, gap: 1.8, length: 900, seed: 4 })), { sides: 18, caps: false });
    w.lathe(t.at(0, 460, 0), [[118, 0], [4, 62]], shakes('#5d4a44'), { sides: 14, caps: false });
    tube(w, [t.at(-104, 320, 0), t.at(-190, 300, 0), t.at(-236, 236, 0)], [12, 12, 11], metal('#55504f', { rust: 0.4 }), { sides: 8 });
    // The semaphore: signal yellow.
    post(w, 330, 1330, 470, 9, '#d8cdb4'); w.warp = (p) => [330 + (p[0] - 330) * 0.94 + (p[1] - 430) * 0.34, p[1] + (p[0] - 330) * 0.34, p[2]];
    w.box(new Spot([330, 0, 1320]), -4, 112, 416, 442, -3, 3, { color: '#e0ac2c', what: 'metal', lift: 0.05 }); w.box(new Spot([330, 0, 1318]), 78, 92, 416, 442, -3, 3, plain('#2b2b30', 'metal'), { ink: 0.6 }); w.warp = null;
    POLES.forEach((z, i) => { w.layer = i < 1 ? 'near' : i < 3 ? 'middle' : 'far'; post(w, 470, z, 560, 9, '#6d5a4a'); for (const y of [500, 540]) w.box(new Spot([470, 0, z]), -52, 52, y, y + 9, -5, 5, beamSkin('#6d5a4a', y)); });
    w.layer = 'far';
    house(w, new Spot([-880, 0, 2600], [0, 0, 1], [1, 0, 0]), { len: 700, depth: 400, wall: 250, ridge: 130, color: '#7a6652', floors: [[{ kind: 'barn', at: 350, w: 220, h: 210 }]] });
    for (let i = 0; i < 3; i++) { const s = new Spot([700, 0, 2450 + i * 470]); w.box(s, -110, 110, 60, 300, -430, 0, wood(['#7a3f34', '#8a7040', '#5c6a60'][i], { size: 20, tall: true, seed: i })); w.box(s, -118, 118, 300, 312, -436, 6, beamSkin('#4d423e', 2)); }
  },
  layers: () => [
    { ...field(RAIL.h, { stones: ['#8f8678', '#a3988a', '#7a7068', '#6b6260'], n: 150, dry: ['#f2dcb4', '#5a4a48'] }), ink: 0.9 },
    { name: 'far', layers: ['far'], depth: 0.2, x0: -520, y0: -300, x1: 520, y1: -50, res: 1.7, ink: 0.8, over: hills([{ base: -96, tall: 84, color: '#8a93a0', lit: '#c5c8c4', kind: 'hill', seed: 6, size: 330, from: -530, to: 530, air: 0.55 }, { base: -95, tall: 40, color: '#8f8a7c', lit: '#cfc2a0', kind: 'hill', seed: 2, size: 220, from: -530, to: 530, air: 0.36 }], -100) },
    { name: 'middle', layers: ['middle'], depth: 0.38, x0: -420, y0: -330, x1: 520, y1: -30, res: 2.2, stuff: true, over: (_c, pen, t) => { for (const y of [512, 552]) for (const dx of [-48, 48]) for (let i = 0; i < 3; i++) { const a = t.put([470 + dx, y, POLES[i]]); const b = t.put([470 + dx, y, POLES[i + 1]]); pen.line([[a.x, a.y], [(a.x + b.x) / 2, (a.y + b.y) / 2 + 9 * a.k], [b.x, b.y]], 0.9 * a.k + 0.3, { color: '#4a4048', alpha: 0.7, taper: [1, 0.8], wobble: 0 }); } } },
    { name: 'near', layers: ['near'], depth: 0.62, x0: -1050, y0: -620, x1: 1050, y1: 96, res: 1.65, stuff: true, over: (_c, pen, t) => scrub(pen, t, 16, 420, 1100, '#8f8250') },
  ],
  looks: {
    day: () => ({ ...day({ eye: RAIL, weather: ['steam', 'dust'], sun: { x: 60, y: -214, r: 30 }, seed: 41, disc: '#fffbe0', glow: '#f7e8bc',
      bands: [[-640, '#738a9c'], [-460, '#94a5ac'], [-330, '#b6bcb6'], [-210, '#d8d2b8'], [-120, '#efdfb4'], [0, '#dcc79c']],
      clouds: [{ y: -370, tall: 160, sx: 360, sy: 86, cover: 0.58, dark: '#7f8e9a', body: '#bcc2be', lit: '#fbf3dc', seed: 7 }, { y: -190, tall: 50, sx: 380, sy: 18, cover: 0.46, dark: '#b0b2a8', body: '#d9d3bc', lit: '#fff8e0', seed: 3, alpha: 0.8 }],
      mood: { sun: { at: [2600, 3600, 0], rake: 1.7, tint: '#ffe9c0', lean: '#ffd28c' }, haze: { color: '#cabfa4', glow: '#f7e6b8', density: 0.00018 } }, data: { dust: 0xf0ebe0 } }), moving: steam(0xf4efe4, false) }),
    dusk: () => ({ ...dusk({ eye: RAIL, weather: ['steam', 'embers'], sun: { x: 0, y: -150, r: 56 }, seed: 43,
      bands: [[-640, '#4a4660'], [-490, '#75566a'], [-370, '#a86c62'], [-260, '#d8915a'], [-160, '#f3bb66'], [-90, '#fcdb98'], [0, '#e6ad74']],
      clouds: [{ y: -400, tall: 150, sx: 400, sy: 80, cover: 0.6, dark: '#544a62', body: '#8a5f64', lit: '#f2a868', seed: 5 }, { y: -210, tall: 56, sx: 400, sy: 18, cover: 0.46, dark: '#a86a5c', body: '#d18a5c', lit: '#ffdc9a', seed: 8 }],
      mood: { haze: { color: '#c28a6a', glow: '#ffd890', density: 0.0002 } }, data: { dust: 0xf0cfa4 } }), moving: steam(0xf6d3ae, true) }),
    night: () => ({ ...night({ eye: RAIL, weather: ['steam', 'rain'], sun: { x: -90, y: -240, r: 34 }, seed: 47,
      bands: [[-640, '#0d1220'], [-460, '#18202f'], [-320, '#273243'], [-200, '#3b4858'], [-100, '#56616c'], [0, '#454f5a']],
      clouds: [{ y: -330, tall: 220, sx: 420, sy: 96, cover: 0.72, dark: '#131a28', body: '#2a3444', lit: '#7f8f9e', seed: 6 }],
      mood: { haze: { color: '#3d4a5a', glow: '#8a98a6', density: 0.00023 }, lamps: [{ at: [0, 375, 1420], reach: 1500, power: 0.8 }, { at: [-640, 290, 700], reach: 800, power: 0.95 }] }, data: { dust: 0xaab6c4 } }), moving: steam(0xaab4c4, true) }),
  },
};
const steam = (color: number, lit: boolean) => () => {
  const at = (x: number, y: number, z: number) => spot(RAIL, x, y, z);
  const [stack, lamp, whistle, valve] = [at(0, 492, 1586), at(0, 383, 1480), at(40, 420, 1900), at(-150, 60, 1500)];
  const smoke = { motion: 'smoke' as const, depth: 0.38, ax: 0.5, ay: 0.5, color };
  return { files: {}, movers: [
    { ...smoke, x: stack.x, y: stack.y, w: 40, h: 40, alpha: 0.5, speed: 1.3, amount: 1.2 },
    { ...smoke, x: valve.x, y: valve.y, w: 34, h: 30, alpha: 0.42, speed: 0.8, amount: 0.7 }, { ...smoke, x: -valve.x, y: valve.y, w: 34, h: 30, alpha: 0.42, speed: 0.7, amount: 0.7 },
    { motion: 'puff' as const, depth: 0.38, x: whistle.x, y: whistle.y, w: 30, h: 90, ax: 0.5, ay: 0.5, color: 0xffffff, alpha: 0.85, on: 'whistle' as const },
    { motion: 'glow' as const, depth: 0.38, x: lamp.x, y: lamp.y, w: lit ? 300 : 150, h: lit ? 300 : 150, ax: 0.5, ay: 0.5, color: 0xffdf9a, alpha: lit ? 0.75 : 0.55, amount: 0.06, on: 'whistle' as const, lamp: true },
  ] };
};

/* ---------------------------------------------------------------------------------------------- the Ranch */

const RANCH = { h: 84, d: 900, x: 0 };
const MILL: V3 = [262, 0, 1640];
const wheat = (color: string): Skin => ({ color, finish: (u, _v, fp, out, p) => { const s = noise.at(u * 0.12, p[1] * 0.02) + noise.at(u * 0.4, p[1] * 0.05) * 0.5; out.v += s * 0.12; out.ink = fp < 4 && s < -0.5 ? 0.3 : 0; }, what: 'dirt' });
export const ranch: Place = {
  id: 'ranch', eye: RANCH, bounds: { x: 1700, y1: 760, z0: -600, z1: 3400 },
  build(w) {
    floor(w, '#c7a464', ground({ patch: '#a89a56', much: 0.2, front: '#6d5a44', ruts: [-90, 80], width: 110 }));
    w.layer = 'near';
    // The barn: madder paint, gambrel roof, standing a little turned to the yard.
    const b = new Spot([-1240, 0, 1000], [0.985, 0, 0.17], [0.17, 0, -0.985]);
    const paint = wood('#6d4a3e', { size: 23, tall: true, seed: 6, paint: '#7c3230', worn: 0.36, length: 420 });
    const roof = shakes('#574a4a', { seed: 4 });
    const g: [number, number][] = [[0, 0], [600, 0], [600, 300], [512, 430], [300, 530], [88, 430], [0, 300]];
    w.slab(b, g, -720, 0, { front: paint, edge: paint });
    const eave: [number, number][] = [[622, 282], [516, 442], [300, 543], [84, 442], [-22, 282]];
    for (let i = 0; i < 4; i++) { const [[a0, y0], [a1, y1]] = [eave[i], eave[i + 1]]; w.solid({}, () => w.face([b.at(a0, y0, 26), b.at(a1, y1, 26), b.at(a1, y1, -740), b.at(a0, y0, -740)], roof, { o: b.at(a0, y0, 26), u: [-b.n[0], 0, -b.n[2]], v: [b.a[0] * 0.6, 0.8, b.a[2] * 0.6] })); w.beam(b.at(a0, y0 - 8, 16), b.at(a1, y1 - 8, 16), 24, 14, beamSkin('#cdbf9f', i)); }
    opening(w, b, { kind: 'barn', at: 300, w: 220, h: 236, color: '#7a3632' }, '#cdbf9f'); opening(w, b, { kind: 'barn', at: 300, w: 92, h: 100, y: 330, color: '#6d2f2e' }, '#cdbf9f');
    for (const a of [90, 510]) opening(w, b, { kind: 'window', at: a, w: 62, h: 70, y: 150, style: { curtain: null } }, '#cdbf9f');
    w.box(b, 290, 310, 494, 508, 0, 90, beamSkin('#6b5443', 2)); w.beam(b.at(300, 500, 78), b.at(300, 440, 78), 3, 3, plain('#8a7a5a'));
    for (const a of [0, 588]) w.box(b, a, a + 12, 0, 300, 0, 6, beamSkin('#cdbf9f', a));
    const fence = (x0: number, z0: number, x1: number, z1: number): void => { const l = Math.hypot(x1 - x0, z1 - z0); const n = Math.max(1, Math.round(l / 150)); for (let i = 0; i <= n; i++) { const t = i / n; const u = (i + 1) / n; post(w, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 112 + noise.at(i, l) * 10, 8, '#8d7a60'); if (i < n) for (const y of [36, 66, 94]) w.beam([x0 + (x1 - x0) * t, y + noise.at(i * 3, y) * 5, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * u, y + noise.at(i * 5, y) * 5, z0 + (z1 - z0) * u], 8, 9, beamSkin('#97846a', i + y), { ink: 0.8 }); } };
    fence(640, 1450, 1100, 1450); fence(640, 420, 640, 1450); fence(1100, 300, 1240, -300);
    trough(w, new Spot([480, 0, 700], [0, 0, 1], [1, 0, 0]), 170, 40); barrel(w, [-560, 0, 760], 92);
    for (const [x, z, r] of [[-660, 640, 40], [-610, 600, 38]]) w.lathe([x, 0, z], [[r, 0], [r * 1.1, 14], [r * 1.08, 32], [r * 0.9, 46]], wheat('#c9a552'), { sides: 14 });
    wheel(w, new Spot([662, -4, 380], [0, 0, 1], [-1, 0, 0]), 54, { lean: 0.12 });
    w.layer = 'middle';
    // The mill's tower; its fan is a thing that moves.
    const s = new Spot(MILL);
    const leg = beamSkin('#93836a', 5);
    const top = 548;
    for (const [a, n] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.beam(s.at(a * 78, 0, n * 78), s.at(a * 15, top, n * 15), 10, 10, leg);
    for (let i = 0; i < 5; i++) { const [y0, y1] = [i * 104 + 10, (i + 1) * 104]; const [r0, r1] = [78 - (63 * y0) / top, 78 - (63 * y1) / top]; for (const n of [-1, 1]) { w.beam(s.at(-r1, y1, n * r1), s.at(r1, y1, n * r1), 7, 7, leg, { ink: 0.7 }); w.beam(s.at(-r0, y0, n * r0), s.at(r1, y1, n * r1), 4, 4, leg, { ink: 0.6 }); w.beam(s.at(r0, y0, n * r0), s.at(-r1, y1, n * r1), 4, 4, leg, { ink: 0.6 }); } }
    w.box(s, -30, 30, top - 34, top - 26, -30, 30, wood('#8d7c62', { size: 12 })); w.beam(s.at(0, top + 12, -40), s.at(0, top + 12, 60), 11, 11, plain('#5b5550', 'metal'));
    w.beam(s.at(10, top + 12, -30), s.at(120, top + 16, -110), 5, 5, leg); w.slab(new Spot(s.at(88, 0, -90)), [[0, top - 10], [74, top - 22], [74, top + 52], [0, top + 40]], -2, 2, { front: { color: '#b9a878', what: 'metal' }, edge: leg });
    w.lathe([430, 0, 1760], [[92, 0], [92, 70], [95, 71], [95, 80], [86, 80]], wood('#7d654c', { size: 14, tall: true, length: 300 }), { sides: 18, caps: false }); w.lathe([430, 0, 1760], [[88, 0], [88, 68]], (i) => (i ? { color: '#6d8a90', what: 'dirt', lift: 0.14 } : plain('#5d4a3a')), { sides: 18, ink: 0 });
    // House on the right, low; smithy on the left with its anvil.
    house(w, new Spot([860, 0, 1980]), { len: 560, depth: 420, wall: 230, ridge: 110, color: '#a08f72', trim: '#d6c7a6', roof: shakes('#6b5a50'), finish: { seed: 8, paint: '#c4b594', worn: 0.4 }, floors: [[{ kind: 'window', at: 100 }, { kind: 'plain', at: 280, h: 204 }, { kind: 'window', at: 460 }]], porch: { h: 206, out: 110, step: 140, walk: 14 }, chimney: 130 });
    const f = new Spot([-560, 0, 1900]);
    for (const [a, n] of [[0, 0], [220, 0], [0, -190], [220, -190]]) post(w, -560 + a, 1900 - n, 206, 9, '#7a6650');
    w.solid({}, () => w.face([f.at(-24, 200, 34), f.at(246, 200, 34), f.at(246, 262, -220), f.at(-24, 262, -220)], roof, { o: f.at(0, 200, 34), u: [1, 0, 0], v: [0, 0.24, 0.97] }));
    w.box(f, 20, 110, 0, 84, -150, -80, stone('#7d6a60', { w: 22, h: 13 })); w.box(f, 34, 96, 84, 262, -150, -110, stone('#7d6a60', { w: 22, h: 13 }));
    w.solid({ ink: 0, casts: false }, () => w.face([f.at(34, 52, -78), f.at(96, 52, -78), f.at(96, 80, -78), f.at(34, 80, -78)], { color: '#ff9a3c', plain: true, what: 'dirt' }, undefined, f.at(60, 60, -200)));
    w.lathe(f.at(172, 0, -20), [[24, 0], [22, 46]], beamSkin('#7a5c40', 1), { sides: 10 }); w.box(f.move(172, 46, -20), -16, 16, 0, 12, -9, 9, plain('#3f3d42', 'metal')); w.slab(f.move(172, 46, -20), [[-14, 12], [18, 12], [26, 30], [-36, 30], [-24, 20]], -10, 10, { front: plain('#4a484e', 'metal'), edge: { ...plain('#6a6870', 'metal'), lift: 0.1 } });
    w.card([-250, 0, 2260], 300, 238, horseArt('#6d4a32', '#2a1e1e', { saddle: false }));
    for (const [x, z, r] of [[560, 2480, 120], [-760, 2560, 130], [120, 2900, 110]]) crag(w, [x, -10, z], wheat('#d1ab54'), { rx: r, h: r * 1.15, seed: x, rows: 5, sides: 18, rough: 0.12, profile: (t) => 1 - t ** 2.2 * 0.86 });
    fence(-900, 2420, -60, 2420); fence(-60, 2420, 240, 3000);
    const rng = new Rng(6); for (let i = 0; i < 30; i++) w.card([rng.sign() * rng.range(300, 1000), -3, rng.range(1500, 2800)], 80, 52, tuftArt('#c9a552', 22, 70, 46, 1 + (i % 4)), {}, { casts: false });
  },
  layers: () => [
    field(RANCH.h, { stones: ['#a08a64', '#b59c72', '#8a7656', '#c4ab80'], n: 90, dry: ['#f7dc98', '#7d6440'], under: (_c, pen, t) => { const rng = new Rng(4); for (let i = 0; i < 70; i++) { const q = t.put([rng.range(-900, 900), 0, rng.range(-300, 1300)]); const s = rng.range(8, 20) * q.k; for (let k = 0; k < 4; k++) pen.line([[q.x, q.y], [q.x + rng.range(-1, 1) * s, q.y + rng.range(-0.16, 0.12) * s]], 1.2 * q.k, { color: rng.pick(['#e8c878', '#a88a48']), alpha: 0.7 }); } } }),
    { name: 'middle', layers: ['middle'], depth: 0.36, x0: -760, y0: -330, x1: 760, y1: -20, res: 1.9, stuff: true, over: hills([{ base: -82, tall: 88, color: '#7f8f86', lit: '#c3c9a4', kind: 'hill', seed: 13, size: 420, from: -770, to: 770, air: 0.5 }, { base: -81, tall: 38, color: '#b0964e', lit: '#eacb7c', kind: 'hill', seed: 5, size: 300, from: -770, to: 770, air: 0.2 }], -90) },
    { name: 'near', layers: ['near'], depth: 0.62, x0: -1050, y0: -620, x1: 1050, y1: 90, res: 1.7, stuff: true, over: (_c, pen, t) => scrub(pen, t, 28, 640, 1000, '#b3954c') },
  ],
  looks: {
    day: () => ({ ...day({ eye: RANCH, weather: ['leaves', 'dust'], sun: { x: -40, y: -270, r: 28 }, seed: 52,
      bands: [[-640, '#4d8bb0'], [-460, '#74a8c0'], [-320, '#a0c6cc'], [-200, '#cfe0d0'], [-110, '#f2ebc6'], [0, '#e8d49a']],
      clouds: [{ y: -350, tall: 170, sx: 260, sy: 96, cover: 0.56, dark: '#93aebc', body: '#d6e2df', lit: '#fffdf2', seed: 12 }, { y: -160, tall: 44, sx: 300, sy: 18, cover: 0.42, dark: '#c0d2cc', body: '#eaeedd', lit: '#fffdf2', seed: 4, alpha: 0.8 }],
      mood: { sun: { at: [600, 5200, -500], rake: 1.4 }, haze: { color: '#d6d9bc', glow: '#f8f0cc', density: 0.00013 } } }), moving: mill('#ffffff') }),
    dusk: () => ({ ...dusk({ eye: RANCH, weather: ['dust', 'moths'], sun: { x: -30, y: -138, r: 54 }, seed: 56,
      bands: [[-640, '#54597e'], [-490, '#86708a'], [-370, '#bb8880'], [-260, '#e2a572'], [-160, '#f8c878'], [-90, '#ffe3a6'], [0, '#eab878']],
      clouds: [{ y: -390, tall: 170, sx: 330, sy: 90, cover: 0.55, dark: '#6a5f80', body: '#a57a84', lit: '#ffbd82', seed: 9 }, { y: -190, tall: 46, sx: 380, sy: 15, cover: 0.44, dark: '#c08a74', body: '#e6ab74', lit: '#fff0ba', seed: 5 }] }), moving: mill('#e0bca8') }),
  },
};
const mill = (filter: string) => () => {
  const p = spot(RANCH, MILL[0], 560, MILL[2] - 44);
  const a = spot(RANCH, -388, 78, 1880);
  const f = spot(RANCH, -495, 66, 1980);
  const fan = sprite(260, 260, 1, (pen) => { const t = tone('#a89a7c'); for (let i = 0; i < 18; i++) { const r = (i / 18) * 6.283; const at = (d: number, s: number): P => [130 + Math.cos(r) * d - Math.sin(r) * s, 130 + Math.sin(r) * d + Math.cos(r) * s, 1]; pen.form([at(44, -6), at(122, -17), at(125, 9), at(44, 5)], i % 5 === 3 ? tone('#8c7d64') : t, { depth: 3, outline: 2, rim: 1 }); } pen.line(Array.from({ length: 40 }, (_, i): P => [130 + Math.cos((i / 39) * 6.283) * 84, 130 + Math.sin((i / 39) * 6.283) * 84]), 3, { color: '#4f4640', taper: [1, 1] }); pen.form(ellipse(130, 130, 14, 14), tone('#5b5550'), { depth: 4, outline: 2.4 }); }, { filter });
  return { files: { 'fan.webp': fan }, movers: [
    { motion: 'spin' as const, file: 'fan.webp', depth: 0.36, x: p.x, y: p.y, w: 250 * p.k, h: 250 * p.k, ax: 0.5, ay: 0.5, speed: 1.1 },
    { motion: 'glow' as const, depth: 0.36, x: f.x, y: f.y, w: 90, h: 80, ax: 0.5, ay: 0.5, color: 0xff8a3a, alpha: 0.55, amount: 0.25 },
    { motion: 'flash' as const, depth: 0.36, x: a.x, y: a.y, w: 150, h: 150, ax: 0.5, ay: 0.5, color: 0xffd08a, alpha: 1, on: 'anvil' as const },
  ] };
};

/* ---------------------------------------------------------------------------------------- the Mining Camp */

const MINE = { h: 108, d: 900, x: 0 };
const HEAD: V3 = [-24, 0, 1860];
const slate = (seed: number): Skin => { const rock = strata({ band: 74, seed, tilt: seed % 2 ? 0.34 : -0.3, crack: 1.6 }); return { color: '#5f6570', finish: (u, v, fp, out, p) => { rock(u, v, fp, out, p); out.v += noise.fbm(u * 0.004, p[1] * 0.012, 3) * 0.16; if (noise.fbm(u * 0.006 + seed, p[1] * 0.004, 3) > 0.26) { out.mix = 0.55; out.r = 150; out.g = 134; out.b = 66; } }, what: 'dirt' }; };
function tent(w: World, s: Spot, len: number, r: number, h: number, seed: number): void {
  const c: Skin = { color: '#b9a884', what: 'wood', thin: 0.22, finish: (u, v, fp, out) => { out.v += noise.at(u * 0.02 + seed, v * 0.02) * 0.09; if (Math.abs((u / 62) % 1) < 0.03 && fp < 3) out.ink = 0.4; } };
  w.slab(s, [[-r, 46], [r, 46], [0, h]], -len, 0, { front: c, edge: c }); w.slab(s, [[-r, 0], [r, 0], [r, 48], [-r, 48]], -len + 3, -3, { front: c, edge: c });
  w.solid({ ink: 0.8, casts: false }, () => w.face([s.at(-r * 0.3, 0, 1.5), s.at(r * 0.3, 0, 1.5), s.at(0, h * 0.82, 1.5)], { color: '#3a2c2c', what: 'wood' }, undefined, s.at(0, 10, -50)));
  for (const [m, n] of [[-1, 0], [1, 0], [-1, -len], [1, -len]]) w.beam(s.at(m * r, 48, n), s.at(m * r * 1.7, 0, n + (n ? -30 : 30)), 2, 2, plain('#8a7a5a'), { ink: 0.7, casts: false });
}
export const mine: Place = {
  id: 'mine', eye: MINE, bounds: { x: 2100, y1: 1000, z0: -600, z1: 4300 },
  build(w) {
    floor(w, '#8d8274', ground({ patch: '#a89a58', much: 0.04, front: '#3f3540', ruts: [-250, 250], width: 70, grain: 1.2 }));
    track(w, -10, -560, 1800, 126);
    w.layer = 'far';
    crag(w, [-1500, -20, 3300], slate(3), { rx: 900, rz: 620, h: 1250, seed: 5, rows: 8, sides: 21, profile: (t) => 1.1 - t * 0.55, rough: 0.34 });
    crag(w, [1550, -20, 3200], slate(6), { rx: 820, rz: 620, h: 1050, seed: 9, rows: 8, sides: 21, profile: (t) => 1.12 - t * 0.6, rough: 0.34 });
    w.layer = 'middle';
    // The headframe: four raked legs, a back stay, and a wheel over the shaft.
    const s = new Spot(HEAD);
    const t = beamSkin('#7d6650', 6);
    const top = 610;
    for (const [a, n] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) w.beam(s.at(a * 128, 0, n * 96), s.at(a * 48, top, n * 40), 21, 21, t);
    for (const m of [-1, 1]) w.beam(s.at(m * 60, top - 20, -40), s.at(m * 150, 0, -420), 19, 19, t);
    for (const y of [120, 262, 396, 512]) { const r = 128 - (80 * y) / top; const q = 96 - (56 * y) / top; for (const n of [-1, 1]) { w.beam(s.at(-r - 8, y, n * q), s.at(r + 8, y, n * q), 12, 13, t, { ink: 0.9 }); const y1 = y - 132; const r1 = 128 - (80 * y1) / top; if (y > 120) { w.beam(s.at(-r1, y1, n * q), s.at(r, y, n * q), 8, 8, t, { ink: 0.7 }); w.beam(s.at(r1, y1, n * q), s.at(-r, y, n * q), 8, 8, t, { ink: 0.7 }); } } }
    w.box(s, -92, 92, top, top + 14, -66, 66, wood('#84694f', { size: 18 })); for (const a of [-40, 40]) w.box(s, a - 5, a + 5, top + 14, top + 70, -10, 10, t);
    w.slab(s, [[-112, top + 118], [112, top + 118], [0, top + 172]], -80, 80, { front: wood('#6b5644', { size: 14 }), edge: shakes('#5b4a42') }); for (const a of [-88, 88]) w.box(s, a - 5, a + 5, top + 14, top + 120, 52, 62, t);
    w.box(s, -86, 86, -4, 16, -60, 60, wood('#6b5644', { size: 16, tall: true })); w.box(s, -56, 56, 16, 17, -40, 40, { color: '#120d12', what: 'dirt' }, { ink: 0 });
    // Engine house with the whistle, on its right.
    house(w, new Spot([150, 0, 2040]), { len: 300, depth: 360, wall: 190, ridge: 90, color: '#7a6552', roof: metal('#6b6460', { rib: 14, rust: 0.55, tall: true }), floors: [[{ kind: 'window', at: 80, y: 62, h: 84 }, { kind: 'plain', at: 210, w: 80, h: 170 }]] });
    w.lathe([250, 250, 2160], [[13, 0], [13, 150], [18, 152], [18, 160]], metal('#5a4a46', { rust: 0.6 }), { sides: 10 }); w.lathe([330, 230, 2100], [[6, 0], [6, 66], [11, 70], [11, 84]], metal('#b98a3c', { rust: 0 }), { sides: 8 });
    tent(w, new Spot([-480, 0, 1960], [0.96, 0, 0.28], [0.28, 0, -0.96]), 250, 96, 172, 1); tent(w, new Spot([-690, 0, 1640], [0.98, 0, 0.18], [0.18, 0, -0.98]), 270, 100, 180, 2); tent(w, new Spot([-330, 0, 2500], [0.97, 0, 0.2], [0.2, 0, -0.97]), 240, 92, 168, 3);
    crag(w, [540, -20, 2300], { color: '#8a8052', finish: ground({ grain: 2 }), what: 'dirt' }, { rx: 240, rz: 200, h: 190, seed: 12, rows: 4, sides: 18, profile: (q) => 1.1 - q * 0.86, rough: 0.14 });
    w.layer = 'near';
    // The furnace: brick, iron bands, fire.
    const f = new Spot([800, 0, 1250], [0.96, 0, -0.28], [-0.28, 0, -0.96]);
    const brick = stone('#7b4c3c', { w: 24, h: 11, gap: 1.5, rough: 0.6 });
    w.box(f, -130, 130, 0, 210, -230, 0, brick); w.slab(f, [[-130, 210], [130, 210], [62, 300], [-62, 300]], -190, -40, { front: brick, edge: brick });
    w.lathe(f.at(0, 290, -115), [[58, 0], [50, 160], [44, 330], [54, 336], [54, 356]], brick, { sides: 14, caps: false });
    for (const y of [116, 176]) w.box(f, -136, 136, y, y + 12, -236, 6, metal('#3f3a3e', { rust: 0.5 }), { ink: 0.8 });
    const fire = (color: string, r: number, n: number): void => w.solid({ ink: n < 3 ? 1 : 0, casts: false }, () => w.face([f.at(-52 * r, 10, n), f.at(52 * r, 10, n), f.at(52 * r, 10 + 52 * r, n), f.at(30 * r, 10 + 82 * r, n), f.at(0, 10 + 92 * r, n), f.at(-30 * r, 10 + 82 * r, n), f.at(-52 * r, 10 + 52 * r, n)], { color, plain: true, what: 'metal' }, undefined, f.at(0, 40, -60)));
    fire('#ff9c38', 1, 2); fire('#ffe08a', 0.62, 4);
    const shed = new Spot([-1080, 0, 460], [0, 0, 1], [1, 0, 0]);
    house(w, shed, { len: 620, depth: 420, wall: 300, ridge: 100, color: '#6f5c4c', roof: metal('#6a5f5a', { rib: 16, rust: 0.6 }), finish: { seed: 7, patch: 1.5 }, floors: [[{ kind: 'window', at: 130 }, { kind: 'plain', at: 320 }, { kind: 'window', at: 500, style: { state: 'boarded', curtain: null } }]], porch: { h: 252, out: 160, step: 200, walk: 0, roof: metal('#6a5f5a', { rib: 16, rust: 0.6 }) } });
    for (let i = 0; i < 9; i++) w.beam([-700 + (i % 4) * 20, 12 + Math.floor(i / 4) * 21, 940], [-660 + (i % 4) * 20, 12 + Math.floor(i / 4) * 21, 1270], 19, 19, beamSkin('#8a6f54', i));
    barrel(w, [610, 0, 860], 92); barrel(w, [676, 0, 800], 92, '#6f4f36'); crate(w, new Spot([560, 0, 980], [1, 0, -0.1], [-0.1, 0, -1]), 78, 60, 56);
    const cart = new Spot([690, 0, 420], [0.9, 0, 0.42], [0.42, 0, -0.9]);
    w.slab(cart, [[-62, 34], [62, 34], [78, 108], [-78, 108]], -52, 52, { front: metal('#5a5554', { rust: 0.7 }), edge: metal('#5a5554', { rust: 0.7 }) }); crag(w, [690, 96, 420], { color: '#8a8052', finish: ground({ grain: 2 }), what: 'dirt' }, { rx: 62, rz: 46, h: 34, seed: 3, rows: 2, sides: 12 });
    for (const a of [-40, 40]) wheel(w, new Spot(cart.at(a, 0, 54), cart.a, cart.n), 19);
    for (const [x, z] of [[-560, 1180], [560, 640]]) { post(w, x, z, 250, 8, '#7d6650'); w.beam([x, 236, z], [x + (x < 0 ? 44 : -44), 240, z], 7, 7, t); }
    wagon(w, new Spot([-690, 0, 60], [0, 0, 1], [1, 0, 0]));
  },
  layers: () => [
    { ...field(MINE.h, { stones: ['#6d7078', '#82828a', '#9a8f58', '#5b5a62'], n: 230, big: 3, dry: ['#dcc8a0', '#40363c'] }), ink: 0.9 },
    { name: 'far', layers: ['far'], depth: 0.22, x0: -760, y0: -460, x1: 760, y1: -60, res: 1.6, ink: 0.9, stuff: true, over: hills([{ base: -106, tall: 150, color: '#7a7480', lit: '#c0a890', kind: 'peak', seed: 5, size: 220, from: -770, to: 770, air: 0.55, hatch: 0.2 }], -130) },
    { name: 'middle', layers: ['middle'], depth: 0.38, x0: -560, y0: -400, x1: 560, y1: -30, res: 2, stuff: true },
    { name: 'near', layers: ['near'], depth: 0.62, x0: -1050, y0: -620, x1: 1050, y1: 96, res: 1.65, stuff: true, over: (_c, pen, t) => scrub(pen, t, 14, 520, 900, '#7d7448') },
  ],
  looks: {
    dusk: () => ({ ...dusk({ eye: MINE, weather: ['dust', 'embers'], sun: { x: 8, y: -140, r: 50 }, seed: 61, glow: '#ffd27a',
      bands: [[-640, '#3c3b4c'], [-500, '#5f5258'], [-380, '#8a6a56'], [-270, '#bd9050'], [-170, '#e6b85c'], [-100, '#fadf96'], [0, '#d9a860']],
      clouds: [{ y: -400, tall: 160, sx: 380, sy: 80, cover: 0.6, dark: '#45414e', body: '#74605a', lit: '#e0a85c', seed: 4 }, { y: -210, tall: 50, sx: 380, sy: 18, cover: 0.46, dark: '#94754e', body: '#c49a56', lit: '#ffe9a4', seed: 7 }],
      mood: { sun: { tint: '#ffcf86', lean: '#f0a548' }, ambient: '#a8a0ae', shade: '#473a50', deep: '#1f182a', haze: { color: '#b08a5c', glow: '#ffdc8c', density: 0.0002 }, lamps: FIRE }, data: { dust: 0xe8c98c } }), moving: works('#d8bc9c', 0x8a7a70, 0.8) }),
    day: () => ({ ...day({ eye: MINE, weather: ['dust'], sun: { x: 20, y: -262, r: 26 }, seed: 63,
      bands: [[-640, '#7c95a0'], [-460, '#9cafae'], [-320, '#bcc6b6'], [-200, '#dcd9b6'], [-110, '#eee2b0'], [0, '#d9c38c']],
      clouds: [{ y: -350, tall: 150, sx: 360, sy: 76, cover: 0.52, dark: '#94a2a0', body: '#cdd0bc', lit: '#fdf8de', seed: 8 }],
      mood: { sun: { at: [-900, 5200, 0], rake: 1.5 }, haze: { color: '#cbc4a0', glow: '#f3e8bc', density: 0.00015 }, lamps: FIRE } }), moving: works('#ffffff', 0x9a9088, 0.45) }),
    night: () => ({ ...night({ eye: MINE, weather: ['embers', 'smoke'], sun: { x: 12, y: -196, r: 36 }, seed: 67,
      bands: [[-640, '#0c0f1e'], [-460, '#161b30'], [-320, '#262c44'], [-200, '#3c425a'], [-100, '#5a5c6c'], [0, '#454a5c']],
      clouds: [{ y: -320, tall: 130, sx: 400, sy: 50, cover: 0.52, dark: '#12162a', body: '#2b3048', lit: '#9aa4bc', seed: 5 }],
      mood: { haze: { color: '#3f4358', glow: '#8d94a8', density: 0.0002 }, lamps: [{ at: FIRE[0].at, power: 1.4, reach: 950 }, { at: [-516, 226, 1150], reach: 760, power: 1 }, { at: [516, 226, 610], reach: 700, power: 0.9 }] }, data: { dust: 0xa89c98 } }), moving: works('#8a8cac', 0x5a5668, 1, true) }),
  },
};
const FIRE = [{ at: [768, 52, 1180] as V3, reach: 760, power: 0.95 }];
const works = (filter: string, smoke: number, heat: number, lamps = false) => () => {
  const at = (x: number, y: number, z: number) => spot(MINE, x, y, z);
  const [wheelAt, fire, chimney, whistle, pipe] = [at(HEAD[0], 662, HEAD[2] - 14), at(790, 50, 1246), at(832, 650, 1360), at(330, 314, 2100), at(250, 414, 2160)];
  const sheave = sprite(130, 130, 1.4, (pen, ctx) => { const t = tone('#5a5558', 0.2); for (let i = 0; i < 6; i++) { const a = (i / 6) * 3.1416; const l: P[] = [[65 - Math.cos(a) * 52, 65 - Math.sin(a) * 52], [65 + Math.cos(a) * 52, 65 + Math.sin(a) * 52]]; pen.line(l, 6, { taper: [1, 1] }); pen.line(l, 3, { color: t.base, taper: [1, 1] }); } for (const [w, c, r] of [[13, t.line, 54], [8, t.base, 54], [2, t.rim, 56.5]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(65, 65, r, 0, 7); ctx.stroke(); } pen.form(ellipse(65, 65, 11, 11), t, { depth: 3, outline: 2 }); }, { filter });
  return { files: { 'sheave.webp': sheave }, movers: [
    { motion: 'spin' as const, file: 'sheave.webp', depth: 0.38, x: wheelAt.x, y: wheelAt.y, w: 118 * wheelAt.k, h: 118 * wheelAt.k, ax: 0.5, ay: 0.5, speed: 0.7 },
    { motion: 'smoke' as const, depth: 0.62, x: chimney.x, y: chimney.y, w: 64, h: 60, ax: 0.5, ay: 0.5, color: smoke, alpha: 0.6, speed: 1.1, amount: 1.4 },
    { motion: 'smoke' as const, depth: 0.38, x: pipe.x, y: pipe.y, w: 26, h: 26, ax: 0.5, ay: 0.5, color: smoke, alpha: 0.45, speed: 0.8, amount: 0.8 },
    { motion: 'puff' as const, depth: 0.38, x: whistle.x, y: whistle.y, w: 26, h: 80, ax: 0.5, ay: 0.5, color: 0xffffff, alpha: 0.85, on: 'steam' as const },
    { motion: 'glow' as const, depth: 0.62, x: fire.x, y: fire.y, w: 260 * heat + 60, h: 220 * heat + 50, ax: 0.5, ay: 0.5, color: 0xff7a26, alpha: 0.7 * heat, amount: 0.22 },
    ...(lamps ? [at(-516, 226, 1150), at(516, 226, 610)].map((l) => ({ motion: 'glow' as const, depth: 0.62, x: l.x, y: l.y, w: 230, h: 230, ax: 0.5, ay: 0.5, color: 0xffa648, alpha: 0.75, amount: 0.14, lamp: true })) : []),
  ] };
};
