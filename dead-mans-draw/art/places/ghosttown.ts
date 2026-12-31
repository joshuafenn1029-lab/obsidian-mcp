/** The Ghost Town: a street that gave up, a water tower that is about to, and one shop with a light on. */
import { mix } from '../../src/art/color';
import { barrel, beamSkin, crate, house, metal, shakes, wheel, wood, type House } from '../kit/build';
import { hash } from '../kit/finish';
import { floor, ground, tube } from '../kit/land';
import { blurred, sprite } from '../kit/nature';
import { Spot, type V3, type World } from '../kit/solid';
import { field, scrub, skull } from './country';
import { hills } from './hills';
import { dusk, night, spot } from './light';
import type { Place } from './place';
import { lot } from './town';
import { tone } from '../../src/art/color';

const EYE = { h: 100, d: 900, x: 0 };
const TOWER: V3 = [205, 0, 1900];
const SHUTTER: V3 = [-744, 0, 0];
const grey = { size: 22, patch: 1.7, grain: 1.5, gap: 2.4 };
/** Leans over, more the higher it gets. */
const leaning = (w: World, x: number, z: number, by: number, fn: () => void): void => { w.warp = (p) => [p[0] + (p[1] * p[1] * x) / by, p[1] - (p[1] * hash(Math.round(p[2] / 90), 3) * 0.02), p[2] + (p[1] * z)]; fn(); w.warp = null; };
const dead = { state: 'boarded' as const, curtain: null };
const gone = { state: 'broken' as const, curtain: null };

function tower(w: World): void {
  const s = new Spot(TOWER);
  const post = beamSkin('#7d7a76', 4);
  const lean = (p: V3): V3 => [p[0] + (p[1] * 0.13), p[1] - Math.max(0, p[0] - TOWER[0]) * 0.16, p[2]];
  w.warp = lean;
  const top = 430;
  for (const [a, n] of [[-112, -100], [112, -100], [-112, 100]]) w.beam(s.at(a * 1.25, -6, n * 1.25), s.at(a, top, n), 17, 17, post);
  // The fourth leg has let go.
  w.beam(s.at(112, top, 100), s.at(122, 250, 116), 17, 17, post); w.beam(s.at(190, -6, 190), s.at(150, 118, 160), 17, 17, post);
  for (const y of [150, 300]) for (const n of [-1, 1]) w.beam(s.at(-130 + y * 0.05, y, n * 112), s.at(130 - y * 0.05, y - 6, n * 112), 10, 11, post, { ink: 0.8 });
  w.beam(s.at(-130, 30, -122), s.at(116, 290, -106), 8, 8, post, { ink: 0.8 }); w.beam(s.at(126, 30, -122), s.at(-116, 290, -106), 8, 8, post, { ink: 0.8 });
  w.beam(s.at(-140, 160, -112), s.at(-112, 420, 100), 8, 8, post, { ink: 0.8 });
  w.box(s, -160, 160, top, top + 16, -150, 150, wood('#8a8580', { size: 24, seed: 2 }));
  const stave = wood('#8d857c', { size: 20, tall: true, gap: 2.4, seed: 7, length: 600, patch: 1.8 });
  const hoop = metal('#5a4a44', { rust: 0.6 });
  const rings: [number, number][] = [[142, 16], [142, 44], [147, 45], [147, 57], [142, 58], [141, 128], [146, 129], [146, 141], [140, 142], [138, 206]];
  w.lathe(s.at(0, top, 0), rings, (i) => (i === 1 || i === 2 || i === 3 || i === 5 || i === 6 || i === 7 ? hoop : stave), { sides: 18, caps: false });
  w.lathe(s.at(0, top + 204, 0), [[160, 0], [92, 40], [3, 88]], shakes('#6e6a6c', { missing: 0.2, seed: 3 }), { sides: 12, caps: false });
  // Boards missing from the tank.
  w.solid({ ink: 0.8, casts: false }, () => w.face([s.at(-46, top + 60, -138), s.at(-6, top + 60, -146), s.at(-10, top + 200, -146), s.at(-52, top + 204, -136)], { color: '#141222', plain: false, lift: -0.3 }, undefined, s.at(0, top + 100, 0)));
  tube(w, [s.at(-120, top + 30, -90), s.at(-200, top - 4, -110), s.at(-232, top - 90, -118)], [13, 12, 11], metal('#6b5c56', { rust: 0.6 }), { sides: 8 });
  w.warp = null;
  for (let i = 0; i < 9; i++) { const a = i * 1.3; w.beam([TOWER[0] + 130 + Math.cos(a) * 60, 5, TOWER[2] - 190 + Math.sin(a) * 70], [TOWER[0] + 130 + Math.cos(a) * 60 + Math.cos(a * 2.2) * 90, 9, TOWER[2] - 190 + Math.sin(a) * 70 + Math.sin(a * 2.2) * 80], 16, 4, post, { ink: 0.8 }); }
}

export const ghosttown: Place = {
  id: 'ghosttown', eye: EYE, bounds: { x: 1500, y1: 900, z0: -700, z1: 4200 },
  build(w) {
    floor(w, '#9a9a94', ground({ patch: '#7f8478', much: 0.12, cracks: 0.7, front: '#3c4454', ruts: [-250, -110], width: 90 }));
    const h = (o: Partial<House> & Pick<House, 'len' | 'wall'>): House => ({ depth: 620, color: '#8c867c', trim: '#a39c8e', finish: { ...grey, seed: o.len }, roof: shakes('#6b6864', { missing: 0.22 }), ...o });
    w.layer = 'near';
    leaning(w, 1, 0.02, 9000, () => house(w, lot(-1, -420, 780), h({ len: 780, wall: 420, front: 600, top: 'flat', floors: [[{ kind: 'window', at: 120, style: dead }, { kind: 'window', at: 270, style: gone }, { kind: 'open', at: 420 }, { kind: 'window', at: 640, style: dead }]], porch: { h: 262, sag: 40, roof: shakes('#6d6963', { missing: 0.24 }) } })));
    leaning(w, 1, 0.05, 7200, () => house(w, lot(-1, 460, 820), h({ len: 820, wall: 600, front: 770, top: 'step', color: '#857f78', finish: { ...grey, seed: 8, paint: '#6f7f7c', worn: 0.72 }, floor: 306, floors: [[{ kind: 'window', at: 110, w: 88, h: 130, style: gone }, { kind: 'window', at: 260, w: 88, h: 130, style: dead }, { kind: 'open', at: 410, w: 120 }, { kind: 'window', at: 580, w: 88, h: 130, style: gone }, { kind: 'window', at: 710, w: 88, h: 130, style: dead }], [{ kind: 'window', at: 130, style: gone }, { kind: 'window', at: 410, style: gone }, { kind: 'window', at: 690, style: dead }]], end: [{ kind: 'window', at: 200, y: 400, style: gone }], porch: { h: 268, gallery: true, post: '#8a847a', step: 164 }, sign: { text: 'GR ND H T L', w: 480, h: 104, y: 640, ink: '#cfc8b4' } })));
    // The shop that stayed open.
    house(w, lot(1, 420, 640), h({ len: 640, wall: 430, front: 610, top: 'gable', color: '#4e4850', trim: '#8c8494', finish: { size: 22, seed: 5 }, floors: [[{ kind: 'window', at: 140, w: 116, h: 150, y: 84, style: { curtain: '#5a4a66', panes: [2, 2] } }, { kind: 'glass', at: 320, w: 108, color: '#3a3038' }, { kind: 'window', at: 500, w: 116, h: 150, y: 84, style: { curtain: '#5a4a66', panes: [2, 2] } }]], porch: { h: 268, post: '#5c5460', roof: shakes('#4d4852') }, sign: { text: 'UNDERTAKER', w: 470, h: 74, y: 410, ink: '#d8cfb4' } }), 'end');
    leaning(w, -1, 0.02, 9000, () => house(w, lot(1, -460, 840), h({ len: 840, wall: 380, front: 540, top: 'flat', floors: [[{ kind: 'window', at: 130, style: gone }, { kind: 'plain', at: 400 }, { kind: 'window', at: 650, style: dead }]], porch: { h: 256, sag: 54, roof: shakes('#6d6963', { missing: 0.3 }) } }), 'end'));
    // Stock, leaning against the wall.
    for (const [z, l] of [[1090, 0.2], [1150, 0.26]]) { const s = new Spot([742, 0, z], [0, 0, -1], [-1, 0, 0]); w.warp = (p) => [p[0] + (p[1] - 100) * l * 0.35, p[1], p[2]]; w.slab(s, [[-22, 0], [22, 0], [34, 132], [16, 182], [-16, 182], [-34, 132]], 8, 34, { front: wood('#7d6a58', { size: 11, tall: true, seed: z }), edge: beamSkin('#6a5a4c', 3) }); w.warp = null; }
    crate(w, new Spot([-560, 0, 1290], [1, 0, 0.2], [0.2, 0, -1]), 74, 62, 60, '#8a8274'); barrel(w, [-640, 0, 1330], 90, '#7d766c');
    wheel(w, new Spot([590, -6, 300], [0.94, 0, 0.34], [0.34, 0, -0.94]), 56, { color: '#837a6c', lean: 0.26 });
    w.layer = 'middle';
    leaning(w, 1, 0.03, 5200, () => house(w, lot(-1, 1560, 480), h({ len: 480, wall: 262, front: 350, top: 'flat', ridge: 50, floors: [[{ kind: 'window', at: 110, style: dead }, { kind: 'open', at: 250 }, { kind: 'window', at: 390, style: gone }]], porch: { h: 226, out: 116, sag: 46, roof: shakes('#75716a', { missing: 0.3 }) } })));
    // One that came down: posts, one wall, a roof lying on its floor.
    const L = new Spot([-740, 0, 2180], [0, 0, 1], [1, 0, 0]);
    w.beam(L.at(0, 0, 0), L.at(-14, 230, 30), 14, 14, beamSkin('#85817a', 2)); w.beam(L.at(330, 0, 0), L.at(350, 190, 30), 14, 14, beamSkin('#85817a', 3));
    w.solid({}, () => w.face([L.at(-40, 20, 130), L.at(380, 6, 130), L.at(380, 128, -160), L.at(-40, 176, -160)], shakes('#77736d', { missing: 0.3 }), { o: L.at(0, 20, 130), u: L.a, v: [-0.9, 0.42, 0] }));
    for (let i = 0; i < 10; i++) { const a = i * 1.7; w.beam(L.at(150 + Math.cos(a) * 150, 8 + (i % 3) * 8, 80 + Math.sin(a) * 60), L.at(150 + Math.cos(a) * 150 + Math.cos(a * 3) * 130, 26 + (i % 4) * 16, 80 + Math.sin(a) * 60 + Math.sin(a * 3) * 50), 18, 4, beamSkin('#8b867d', i), { ink: 0.8 }); }
    tower(w);
    leaning(w, -1, 0.02, 6000, () => house(w, lot(1, 1500, 460), h({ len: 460, wall: 256, front: 338, top: 'arch', ridge: 40, floors: [[{ kind: 'window', at: 100, style: gone }, { kind: 'plain', at: 230 }, { kind: 'window', at: 360, style: dead }]], porch: { h: 220, out: 110, sag: 30, roof: shakes('#75716a', { missing: 0.2 }) } }), 'end'));
    w.layer = 'far';
    for (const [side, z, len, wall, front, top] of [[-1, 2760, 560, 300, 400, 'gable'], [-1, 3420, 600, 250, 340, 'flat'], [1, 2620, 620, 290, 392, 'flat'], [1, 3320, 640, 250, 330, 'step']] as const) leaning(w, -side, 0.02, 7000, () => house(w, lot(side, z, len), h({ len, wall, front, top, floors: [[{ kind: 'window', at: 120, style: gone }, { kind: 'open', at: len / 2 }, { kind: 'window', at: len - 120, style: dead }]], porch: { h: 220, out: 110, sag: 30 } }), side > 0 ? 'end' : 'start'));
    for (let i = 0; i < 9; i++) w.beam([-520 + i * 130, -4, 4000], [-516 + i * 130 + Math.sin(i * 4) * 12, 92, 4000], 10, 10, beamSkin('#85817a', i));
  },
  layers: () => [
    field(EYE.h, { stones: ['#8f958f', '#7a807e', '#a5aaa2', '#646a6e'], dry: ['#d6e0d8', '#3c4658'], under: (_c, pen, t) => { const q = t.put([330, 0, 420]); skull(pen, q.x, q.y, 26 * q.k); } }),
    { name: 'far', layers: ['far'], depth: 0.22, x0: -460, y0: -300, x1: 460, y1: -50, res: 1.8, ink: 0.9, over: hills([{ base: -98, tall: 64, color: '#5a7282', lit: '#a5bcc0', kind: 'mesa', seed: 9, size: 240, from: -470, to: 470, air: 0.5 }], -110) },
    { name: 'middle', layers: ['middle'], depth: 0.38, x0: -560, y0: -330, x1: 560, y1: -30, res: 1.9, stuff: true, over: (_c, pen, t) => scrub(pen, t, 20, 470, 2300, '#8a8f78') },
    { name: 'near', layers: ['near'], depth: 0.62, x0: -1050, y0: -620, x1: 1050, y1: 96, res: 1.7, stuff: true, over: (_c, pen, t) => scrub(pen, t, 34, 560, 1200, '#868b72') },
  ],
  looks: {
    night: () => ({ ...night({ eye: EYE, weather: ['fog', 'crows'], sun: { x: -46, y: -208, r: 54 }, seed: 24, disc: '#f1f0dc', glow: '#a6cfcb',
      bands: [[-640, '#06141f'], [-470, '#0d2634'], [-340, '#173b48'], [-230, '#2a5660'], [-140, '#4e7d80'], [-70, '#7ba09c'], [0, '#4e7d80']],
      clouds: [{ y: -350, tall: 120, sx: 400, sy: 46, cover: 0.5, dark: '#0c2230', body: '#1f4450', lit: '#9cc4c0', seed: 4, alpha: 0.9 }, { y: -170, tall: 36, sx: 360, sy: 13, cover: 0.42, dark: '#28505a', body: '#4d7a7e', lit: '#cfe2d8', seed: 9, alpha: 0.75 }],
      mood: { sun: { tint: '#b4d8d4', lean: '#a9d6d0', hot: '#eefaf0' }, ambient: '#6b8c9a', shade: '#1f3f50', deep: '#0a1a26', haze: { color: '#365e68', glow: '#8fb9b4', density: 0.00021 }, lamps: [{ at: [600, 210, 740], reach: 760, power: 0.95 }] },
      data: { dust: 0x9fc4c0, light: { tint: 0xc2d8d8, rim: 0xe2f6ec, rimStrength: 0.9, shadow: 0x07121a, shadowAlpha: 0.5 } } }), moving: loose('#8fb0b4', '#365e68', true) }),
    dusk: () => ({ ...dusk({ eye: EYE, weather: ['dust', 'tumbleweed'], sun: { x: -46, y: -164, r: 50 }, seed: 26, disc: '#fff1d2', glow: '#f6d3a0',
      bands: [[-640, '#4a5a70'], [-480, '#6f7484'], [-350, '#9c8c8a'], [-240, '#c9a68a'], [-150, '#ebc696'], [-80, '#f8e0b4'], [0, '#e0bb92']],
      clouds: [{ y: -390, tall: 130, sx: 420, sy: 62, cover: 0.55, dark: '#596274', body: '#8c8488', lit: '#f0c69a', seed: 3 }, { y: -210, tall: 46, sx: 400, sy: 16, cover: 0.45, dark: '#a58a84', body: '#cfa88c', lit: '#fff0c8', seed: 7 }],
      mood: { sun: { tint: '#ffd6a4', lean: '#f5b078' }, ambient: '#aeb0bc', shade: '#4c4664', deep: '#26203a', haze: { color: '#b89a86', glow: '#fbdfb0' } }, data: { dust: 0xe8d0aa } }), moving: loose('#d8c8b4', '#b89a86', false) }),
  },
};
/** The loose shutter, and the lantern outside the only open door. */
const loose = (filter: string, haze: string, lit: boolean) => () => {
  const s = spot(EYE, SHUTTER[0] + 40, 0, 1720);
  const l = spot(EYE, 600, 214, 740);
  const board = sprite(60, 120, 1.6, (pen) => { const t = tone('#7f8a86'); pen.form([[2, 2, 1], [58, 2, 1], [58, 118, 1], [2, 118, 1]], t, { depth: 4, outline: 2.4 }); for (let i = 0; i < 9; i++) pen.line([[9, 14 + i * 11.4], [51, 13 + i * 11.4]], 2.6, { color: t.deep, taper: [1, 1] }); pen.line([[30, 4], [30, 116]], 1.4, { alpha: 0.5 }); }, { filter, haze, amount: 0.12 });
  const lamp = sprite(40, 70, 2, (pen) => { const t = tone('#4a4248', 0.2); pen.line([[20, 0], [20, 14]], 2, { taper: [1, 1] }); pen.form([[12, 14, 1], [28, 14, 1], [32, 24, 1], [8, 24, 1]], t, { depth: 2, outline: 1.6 }); pen.form([[10, 24, 1], [30, 24, 1], [28, 56, 1], [12, 56, 1]], tone(lit ? '#ffcf74' : '#b9a27c'), { depth: 2, outline: 1.6 }); if (lit) pen.fill([[20, 32], [24, 44], [20, 52], [16, 44]], '#fff6d2'); pen.form([[8, 56, 1], [32, 56, 1], [30, 64, 1], [10, 64, 1]], t, { depth: 2, outline: 1.6 }); });
  return { files: { 'shutter.webp': board, 'lantern.webp': lamp, 'beam.webp': blurred(sprite(260, 170, 0.8, (pen) => { const c = mix('#0b1418', haze, 0.1); pen.fill([[0, 0, 1], [240, 0, 1], [232, 16, 1], [80, 52, 1], [40, 170, 1], [12, 170, 1], [20, 70, 1], [0, 74, 1]], c); }), 5) },
    movers: [
      { motion: 'slam' as const, file: 'shutter.webp', depth: 0.38, x: s.x, y: s.y - 210 * s.k, w: 62 * s.k, h: 128 * s.k, ax: 0, ay: 0, on: 'shutter' as const },
      { motion: 'hang' as const, file: 'lantern.webp', depth: 0.62, x: l.x, y: l.y - 28 * l.k, w: 40 * l.k, h: 70 * l.k, ax: 0.5, ay: 0, amount: 0.08, speed: 1.1 },
      ...(lit ? [{ motion: 'glow' as const, depth: 0.62, x: l.x, y: l.y + 6, w: 330, h: 330, ax: 0.5, ay: 0.5, color: 0xffa648, alpha: 0.55, amount: 0.16, lamp: true }] : []),
    ],
    frame: [{ file: 'beam.webp', side: -1 as const, x: -60, y: -16, w: 260, h: 170 }] };
};
