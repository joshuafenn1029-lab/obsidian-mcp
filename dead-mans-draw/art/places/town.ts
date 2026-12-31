/** Main Street: one street, false fronts on both sides, and at the end of it the church with the sun behind its bell. */
import { mix, tone } from '../../src/art/color';
import { ellipse, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { barrel, beamSkin, crate, house, plain, rail, shakes, stone, trough, wagon, wood, opening } from '../kit/build';
import { horseArt, signArt, tuftArt } from '../kit/drawings';
import { blurred, pebble, scatter, sprite } from '../kit/nature';
import { Noise, smooth } from '../kit/noise';
import { seen, Spot, type Finish, type V3, type World } from '../kit/solid';
import { hills } from './hills';
import { day, night } from './light';
import type { Layer, Place } from './place';

const EYE = { h: 104, d: 900, x: 0 };
const WALL = 760;
const CHURCH = 3900;
const noise = new Noise(55);
/** A lot on one side of the street, `z` to `z + len`. */
export const lot = (side: -1 | 1, z: number, len: number): Spot => (side < 0 ? new Spot([-WALL, 0, z], [0, 0, 1], [1, 0, 0]) : new Spot([WALL, 0, z + len], [0, 0, -1], [-1, 0, 0]));

/** Trodden dirt with wheel ruts that run to the church. `v` along Z is squeezed by the low eye, so patches are long. */
export const dirt = (ruts: number[], width = 60): Finish => (_u, _v, fp, out, p) => {
  const [x, , z] = p;
  const broad = noise.fbm(x * 0.0045, z * 0.0011, 4);
  out.v += Math.round(broad * 5) * 0.032 + broad * 0.03;
  for (const r of ruts) {
    const c = r + noise.at(z * 0.0011 + r, 3.3) * width + noise.at(z * 0.006, r) * 5;
    const d = x - c;
    const deep = 0.5 + 0.5 * noise.at(z * 0.004, r + 9);
    if (Math.abs(d) < 26) {
      out.v -= smooth(15, 3, Math.abs(d)) * 0.17 * deep;
      out.v += smooth(9, 3, Math.abs(Math.abs(d) - 18)) * 0.08 * deep;
      if (Math.abs(d) < 10) out.ink = Math.max(out.ink, smooth(3.4, 0.6, Math.abs(d + 9 * Math.sign(-r))) * 0.4 * deep * Math.min(1, 2 / fp));
    }
  }
  const beaten = noise.at(x * 0.021, z * 0.0042) * 0.6 + noise.at(x * 0.06, z * 0.013) * 0.4;
  out.v += (beaten > 0.2 ? 0.045 : beaten < -0.26 ? -0.055 : 0) * (0.35 + 0.65 * smooth(-420, 60, z));
  if (fp < 6) { const grit = noise.at(x * 0.17, z * 0.03); if (grit > 0.42) out.v += 0.06; if (grit < -0.46) out.v -= 0.08; }
  // The stage is lightest where they stand and gets darker towards us.
  out.v += Math.exp(-(((z - 60) / 330) ** 2)) * 0.06 - smooth(-40, -420, z) * 0.16;
  out.mix = smooth(20, -400, z) * 0.72; out.r = 92; out.g = 60; out.b = 54;
};

function church(w: World, s: Spot): void {
  const white = wood('#a89681', { size: 19, lap: true, seed: 12, patch: 0.8 });
  const trim = beamSkin('#8f7d69', 2);
  const roof = shakes('#5a4a48');
  const make = { casts: false };
  w.slab(s, [[-300, 0], [300, 0], [300, 262], [-300, 262]], -900, -60, { front: white, edge: white }, make);
  w.slab(s, [[-300, 262], [300, 262], [0, 470]], -900, -60, { front: white, edge: roof }, make);
  for (const m of [-1, 1]) w.beam(s.at(m * 322, 246, -52), s.at(0, 480, -52), 24, 13, trim, make);
  w.box(s, -118, 118, 0, 486, -150, 66, white, make);
  for (const a of [-118, 104]) w.box(s, a, a + 14, 0, 486, 66, 71, trim, { ...make, ink: 0.7 });
  w.box(s, -134, 134, 486, 502, -166, 82, trim, make);
  for (const a of [-108, 84]) for (const n of [-138, 34]) w.box(s, a, a + 24, 502, 692, n, n + 24, white, make);
  for (const n of [-126, 46]) for (const [a, b] of [[-84, -46], [84, 46]]) w.beam(s.at(a, 646, n), s.at(b, 690, n), 9, 12, trim, make);
  w.box(s, -84, 84, 512, 520, 48, 54, trim, make); w.box(s, -84, 84, 540, 546, 48, 54, trim, make);
  w.box(s, -138, 138, 692, 712, -170, 86, trim, make);
  const tip = s.at(0, 988, -42);
  const c: V3[] = [s.at(-128, 712, 76), s.at(128, 712, 76), s.at(128, 712, -160), s.at(-128, 712, -160)];
  w.solid(make, () => c.forEach((p, i) => w.face([p, c[(i + 1) % 4], tip], roof, undefined, s.at(0, 760, -42))));
  w.box(s, -5, 5, 980, 1078, -47, -37, trim, make); w.box(s, -26, 26, 1034, 1044, -47, -37, trim, make);
  opening(w, s, { kind: 'arch', at: 0, w: 122, h: 210, y: 26, color: '#5d3b2c' }, '#a8957a', 66, false);
  opening(w, s, { kind: 'window', at: 0, w: 64, h: 92, y: 330, style: { round: true, curtain: null } }, '#a8957a', 66, false);
  for (const a of [-210, 210]) opening(w, s, { kind: 'window', at: a, w: 62, h: 130, y: 96, style: { round: true, curtain: null, panes: [2, 3] } }, '#a8957a', -60, false);
  for (let i = 0; i < 3; i++) w.box(s, -100 + i * 6, 100 - i * 6, 0, 9 * (i + 1), 66, 120 - i * 18, stone('#9a8876'), make);
}

function build(w: World): void {
  const win = (at: number, o: Partial<Parameters<typeof opening>[2]> = {}) => ({ kind: 'window' as const, at, ...o });
  w.layer = 'ground';
  const E = 14000;
  w.solid({ ink: 0, casts: false }, () => w.face([[-E, 0, -700], [E, 0, -700], [E, 0, 30000], [-E, 0, 30000]], { color: '#bd8f5c', finish: dirt([-330, -205, 120, 262]), what: 'dirt' }, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }, [0, -50, 0]));

  /* ---- near, left: the feed store, then the saloon ---- */
  w.layer = 'near';
  house(w, lot(-1, -480, 940), { len: 940, depth: 700, wall: 400, front: 590, top: 'flat', color: '#74563c', trim: '#93785a', finish: { seed: 2 }, floors: [[win(120), win(260), { kind: 'barn', at: 470, w: 190, h: 246 }, win(690), win(830)]], porch: { h: 272, roof: shakes('#665141', { seed: 3 }) }, sign: { text: 'FEED & SEED', w: 560, h: 96, y: 440, ink: '#d9c49a' } });
  const saloon = lot(-1, 520, 950);
  house(w, saloon, { len: 950, depth: 760, wall: 640, front: 850, top: 'step', color: '#6f4b38', trim: '#a08560', finish: { seed: 5, paint: '#7a5a48', worn: 0.55 }, floor: 318,
    floors: [[win(110, { w: 92, h: 134, style: { curtain: '#a8875c', panes: [2, 3] } }), win(260, { w: 92, h: 134, style: { curtain: '#a8875c', panes: [2, 3] } }), { kind: 'swing', at: 475, w: 128, h: 226 }, win(690, { w: 92, h: 134, style: { panes: [2, 3] } }), win(840, { w: 92, h: 134, style: { panes: [2, 3] } })], [win(110), win(290), { kind: 'glass', at: 475 }, win(660), win(840)]],
    end: [win(230, { y: 100 }), win(520, { y: 410 }), win(230, { y: 410 })],
    porch: { h: 276, gallery: true, post: '#7a5d42', step: 158, deck: '#8a6d4c' }, sign: { text: 'SALOON', w: 470, h: 118, y: 706, ink: '#ecd9ae' } });
  const L = new Spot([-WALL, 0, 0], [0, 0, 1], [1, 0, 0]);
  barrel(w, [-690, 22, 1395], 92); barrel(w, [-655, 22, 1448], 86, '#6f4f36'); barrel(w, [-596, 0, 470], 96);
  rail(w, L, 640, 900, 214); trough(w, L.move(960), 180, 190);
  crate(w, L.move(300, 22, 60)); crate(w, L.move(312, 82, 66), 54, 44, 44); crate(w, L.move(-120, 22, 60), 84, 70, 60);
  for (const [z, y] of [[180, 22], [214, 22], [196, 52]]) w.lathe([-664, y, z], [[24, 0], [32, 10], [32, 24], [20, 36]], plain('#b59d70'), { squash: 1, sides: 10 });

  /* ---- near, right: the hotel, then the bank ---- */
  const hotel = lot(1, -480, 900);
  house(w, hotel, { len: 900, depth: 760, wall: 660, front: 820, top: 'flat', color: '#6a5948', trim: '#a8946f', finish: { seed: 9, paint: '#5f6f68', worn: 0.45 }, floor: 318,
    floors: [[win(110), win(250), { kind: 'glass', at: 450, w: 110 }, win(650), win(790)], [win(110), win(280), win(450), win(620), win(790)]], porch: { h: 276, gallery: true, post: '#8a7252', step: 150 }, sign: { text: 'HOTEL', w: 380, h: 104, y: 690, ink: '#e2cfa4' } }, 'end');
  const bank = lot(1, 500, 560);
  house(w, bank, { len: 560, depth: 640, wall: 500, front: 640, top: 'arch', color: '#8b6a56', trim: '#a8937a', skin: stone('#8c6653', { w: 27, h: 12, gap: 1.5, rough: 0.5 }), floors: [[win(120, { w: 100, h: 170, style: { round: true, panes: [2, 3] } }), { kind: 'glass', at: 280, w: 112, h: 240 }, win(440, { w: 100, h: 170, style: { round: true, panes: [2, 3] } })]], sign: { text: 'BANK', w: 250, h: 84, y: 442, ink: '#e8d9b4' }, porch: { h: 330, walk: 22, hung: true, out: 60, roof: null } }, 'end');
  const Rr = new Spot([WALL, 0, 0], [0, 0, 1], [-1, 0, 0]);
  barrel(w, [612, 0, 455], 94); barrel(w, [676, 0, 1105], 90, '#735138'); barrel(w, [640, 0, 1150], 84); crate(w, Rr.move(1110, 0, 20), 80, 74, 60);
  rail(w, Rr, 20, 330, 214);

  /* ---- middle: low roofs, so that heads have the sky behind them ---- */
  w.layer = 'middle';
  house(w, lot(-1, 1640, 470), { len: 470, depth: 520, wall: 262, front: 344, top: 'flat', color: '#7c6249', trim: '#9b8463', ridge: 50, finish: { seed: 14 }, floors: [[win(90), { kind: 'glass', at: 230 }, win(370)]], porch: { h: 236, out: 120, roof: shakes('#75604c', { seed: 6 }), step: 155 }, sign: { text: 'BARBER', w: 230, h: 58, y: 280, ink: '#d8c59c' } });
  const lotL = new Spot([-WALL, 0, 0], [0, 0, 1], [1, 0, 0]);
  for (let i = 0; i < 4; i++) w.box(lotL, 2150 + i * 100, 2158 + i * 100, 0, 96, 46, 56, beamSkin('#6d553f', i));
  for (const y of [38, 80]) w.box(lotL, 2150, 2460, y, y + 9, 48, 54, beamSkin('#6d553f', y));
  house(w, lot(-1, 2500, 560), { len: 560, depth: 560, wall: 300, front: 398, top: 'arch', color: '#6f5a48', trim: '#a08a68', ridge: 60, finish: { seed: 21, paint: '#8a8268', worn: 0.6 }, floors: [[win(100), { kind: 'plain', at: 280 }, win(460)]], porch: { h: 244, out: 120, roof: shakes('#6b5948', { seed: 8 }) }, sign: { text: 'ASSAY', w: 240, h: 60, y: 290, ink: '#d8c59c' } });
  wagon(w, new Spot([-540, 0, 2050], [0.35, 0, 0.94], [0.94, 0, -0.35]));

  house(w, lot(1, 1220, 640), { len: 640, depth: 560, wall: 286, front: 376, top: 'flat', color: '#7a5f49', trim: '#a18a68', ridge: 56, finish: { seed: 31, paint: '#8f7a58', worn: 0.5 }, floors: [[win(90), win(200), { kind: 'glass', at: 320, w: 104 }, win(440), win(550)]], porch: { h: 244, out: 126, roof: shakes('#6f5a49', { seed: 12 }), step: 158 }, sign: { text: 'GENERAL STORE', w: 420, h: 62, y: 296, ink: '#e0cda2' } }, 'end');
  house(w, lot(1, 1930, 430), { len: 430, depth: 480, wall: 252, front: 318, top: 'gable', color: '#8a7460', trim: '#a38f72', ridge: 30, skin: stone('#94785e', { w: 46, h: 21, gap: 2 }), floors: [[win(90, { style: { curtain: null, panes: [3, 3] } }), { kind: 'plain', at: 215, color: '#59402f' }, win(340, { style: { curtain: null, panes: [3, 3] } })]], porch: { h: 230, out: 110, roof: shakes('#75604d', { seed: 15 }), step: 140 }, sign: { text: 'SHERIFF', w: 200, h: 46, y: 256, ink: '#e6d6ae' } }, 'end');
  const hr = new Spot([560, 0, 2440], [0, 0, 1], [-1, 0, 0]);
  rail(w, hr, 0, 340, 0);
  w.card([404, 0, 2470], 320, 254, horseArt('#4c3024', '#1f1719'));
  w.card([330, 0, 2790], 312, 248, horseArt('#7d5b3c', '#2c2020', { sock: true }));

  /* ---- far: the end of the street ---- */
  w.layer = 'far';
  house(w, lot(-1, 3120, 620), { len: 620, depth: 560, wall: 330, front: 446, top: 'gable', color: '#6f5b4a', trim: '#a08a68', finish: { seed: 41 }, floors: [[win(110), { kind: 'plain', at: 310 }, win(510)]], porch: { h: 244, out: 120, roof: shakes('#6b5948') } });
  house(w, lot(-1, 3840, 700), { len: 700, depth: 500, wall: 280, front: 376, top: 'flat', color: '#7a6652', trim: '#a08a68', finish: { seed: 43 }, floors: [[win(150), { kind: 'plain', at: 350 }, win(550)]], porch: { h: 240, out: 120 } });
  house(w, lot(1, 2960, 560), { len: 560, depth: 560, wall: 360, front: 470, top: 'flat', color: '#6a5546', trim: '#a08a68', finish: { seed: 47 }, floors: [[win(110), { kind: 'plain', at: 280 }, win(450)]], porch: { h: 244, out: 120, roof: shakes('#6b5948') } }, 'end');
  house(w, lot(1, 3600, 800), { len: 800, depth: 560, wall: 280, front: 0, ridge: 150, color: '#745f4c', trim: '#a08a68', finish: { seed: 49 }, floors: [[win(150), { kind: 'barn', at: 400, w: 190, h: 220 }, win(650)]] }, 'end');
  church(w, new Spot([12, 0, CHURCH], [1, 0, 0], [0, 0, -1]));
  for (const [x, z, t] of [[-250, 3700, 240], [258, 3780, 190], [-214, 3790, 120], [212, 3690, 110]]) { w.box(new Spot([x, 0, z]), -5, 5, 0, 92, -5, 5, beamSkin('#7a6652', t)); }
  for (const s of [-1, 1]) for (const y of [36, 72]) w.beam([s * 160, y, 3740], [s * 420, y, 3740], 8, 8, beamSkin('#7a6652', y), { casts: false });
}

const layers = (): Layer[] => [
  { name: 'ground', layers: ['ground'], depth: 1, floor: true, x0: -1050, y0: -EYE.h - 6, x1: 1050, y1: 172, res: 1.9, quality: 0.78, ink: 0,
    under: (ctx, pen, t) => {
      const rng = new Rng(8);
      // Dry strokes across the street where boots and wheels have dragged the dust.
      for (let i = 0; i < 90; i++) { const z = rng.range(-420, 900); const q = t.put([rng.range(-900, 900), 0, z]); const l = rng.range(40, 170) * q.k; pen.dry([[q.x - l, q.y + rng.range(-1, 1)], [q.x, q.y], [q.x + l, q.y + rng.range(-1, 1)]], rng.range(3, 11) * q.k ** 1.5, rng.chance(0.55) ? mix('#f4cf92', t.hazeColor(q.x, q.y), 0.3) : '#7a5240', rng.range(0.08, 0.26)); }
      scatter(rng, 150, { x: 1500, z0: -560, z1: 2600 }, (p) => pebble(pen, t, p, rng.range(1.2, 4.2) * (rng.chance(0.06) ? 2.2 : 1), rng.pick(['#b08a62', '#a07a58', '#bd9a70', '#8f7058'])));
      // Hoof prints wander up the street.
      for (let i = 0; i < 46; i++) { const z = rng.range(-400, 1100); const q = t.put([rng.range(-420, 420), 0, z]); const s = 8 * q.k; pen.line([[q.x - s, q.y + s * 0.1], [q.x - s * 0.5, q.y - s * 0.32], [q.x + s * 0.5, q.y - s * 0.32], [q.x + s, q.y + s * 0.1]], 1.7 * q.k, { color: '#7a4e36', alpha: 0.3 }); }
      void ctx;
    } },
  { name: 'far', layers: ['far'], depth: 0.2, x0: -420, y0: -292, x1: 420, y1: -40, res: 1.9, ink: 0.9, quality: 0.8,
    over: (ctx, pen, t) => {
      hills([{ base: -100, tall: 72, color: '#9a6a66', lit: '#d9a070', kind: 'mesa', seed: 2, size: 230, from: -430, to: 430, air: 0.74 }, { base: -100, tall: 44, color: '#8a5a50', lit: '#c98a60', kind: 'mesa', seed: 5, size: 170, from: -430, to: 430, air: 0.58 }], -110, -6)?.(ctx, pen, t);
    } },
  { name: 'middle', layers: ['middle'], depth: 0.34, x0: -560, y0: -300, x1: 560, y1: -30, res: 2, stuff: true, over: grass(1500, 2900) },
  { name: 'near', layers: ['near'], depth: 0.62, x0: -1050, y0: -620, x1: 1050, y1: 96, res: 1.75, stuff: true, over: grass(-300, 1480) },
];
/** Weeds that grow where nobody walks: along the walls and posts. */
export function grass(z0: number, z1: number, colors = ['#8a7240', '#6d5f3a', '#9a8048'], wall = WALL): Layer['over'] {
  return (ctx, pen, t) => {
    const rng = new Rng(z1);
    for (let i = 0; i < 26; i++) {
      const side = rng.sign();
      const p: V3 = [side * (wall - rng.range(155, 235)), 0, rng.range(z0, z1)];
      const q = t.put(p);
      const f = t.haze(q.x, q.y, p[2]);
      const s = rng.range(26, 54) * q.k;
      const c = tone(mix(rng.pick(colors), t.hazeColor(q.x, q.y), f));
      for (let k = 0; k < 11; k++) { const a = rng.normal(0, 0.55); pen.line([[q.x + a * 3, q.y], [q.x + a * s * 0.4, q.y - s * 0.6], [q.x + a * s, q.y - s * rng.range(0.7, 1)]], rng.range(0.8, 1.7) * Math.sqrt(q.k), { color: rng.pick([c.base, c.shade, c.deep]), taper: [1, 0.05] }); }
    }
    void ctx;
  };
}

/** The bell, hung in its yoke. */
export const bell = (dark: string, lit: string) => (pen: import('../../src/art/pen').Pen): void => {
  const t = tone(dark, 0.3);
  pen.form([[14, 2, 1], [58, 2, 1], [56, 12, 1], [16, 12, 1]], t, { depth: 2, outline: 1.6 });
  const body: P[] = [[28, 12, 1], [44, 12, 1], [50, 20], [53, 42], [58, 56], [67, 66, 1], [5, 66, 1], [14, 56], [19, 42], [22, 20]];
  pen.form(body, t, { depth: 7, core: 3, rim: 2.4, outline: 2.2 });
  pen.line([[16, 58], [36, 60], [56, 58]], 1.6, { color: t.line });
  pen.line([[46, 18], [49, 42], [54, 56]], 2.6, { color: lit, alpha: 0.9 });
  pen.form(ellipse(36, 70, 5.6, 5.6), t, { depth: 2, outline: 1.4 });
};
export const plaque = (text: string, w: number, h: number, ground: string, ink: string) => (pen: import('../../src/art/pen').Pen, ctx: CanvasRenderingContext2D): void => {
  for (const x of [0.16, 0.84]) pen.line([[w * x, 0], [w * x, 15]], 2.6, { taper: [1, 1] });
  const art = signArt(text, w, h - 14, { ground, ink, worn: 0.25 });
  const l = art.levels[0];
  const page = document.createElement('canvas');
  page.width = l.w; page.height = l.h;
  (page.getContext('2d') as CanvasRenderingContext2D).putImageData(new ImageData(l.data as unknown as ImageDataArray, l.w, l.h), 0, 0);
  ctx.drawImage(page, 0, 14, w, h - 14);
};
/** The corner of a porch we are standing under, out of focus. */
export const eaves = (flip: boolean, color: string): HTMLCanvasElement => blurred(sprite(300, 190, 0.8, (pen, ctx) => {
  if (flip) { ctx.translate(300, 0); ctx.scale(-1, 1); }
  pen.fill([[0, 0, 1], [262, 0, 1], [214, 14, 1], [66, 46, 1], [58, 150, 1], [44, 176], [30, 150, 1], [30, 60, 1], [0, 66, 1]], color);
  pen.fill([[66, 44, 1], [122, 32, 1], [66, 92, 1]], color);
  pen.line([[150, 20], [150, 62]], 3, { color, taper: [1, 1] });
  pen.fill([[138, 62], [162, 62], [166, 92], [134, 92]], color);
}), 5);

const EYES = EYE;
const at = (p: V3): { x: number; y: number; k: number } => seen(EYES, p);
/** Two porches burn: the saloon's on the left, the sheriff's on the right. */
const PORCH: { at: V3; reach: number; power: number }[] = [{ at: [-672, 236, 800], reach: 1150, power: 1.15 }, { at: [-672, 236, 1330], reach: 900, power: 1 }, { at: [676, 196, 2150], reach: 1000, power: 1.2 }];
const lantern = (pen: import('../../src/art/pen').Pen): void => { const t = tone('#3c3438', 0.2); pen.line([[20, 0], [20, 14]], 2, { taper: [1, 1] }); pen.form([[12, 14, 1], [28, 14, 1], [32, 24, 1], [8, 24, 1]], t, { depth: 2, outline: 1.6 }); pen.form([[10, 24, 1], [30, 24, 1], [28, 56, 1], [12, 56, 1]], tone('#ffcf74'), { depth: 2, outline: 1.6 }); pen.fill([[20, 32], [24, 44], [20, 52], [16, 44]], '#fff6d2'); pen.form([[8, 56, 1], [32, 56, 1], [30, 64, 1], [10, 64, 1]], t, { depth: 2, outline: 1.6 }); };
export const town: Place = {
  id: 'town', eye: EYE, bounds: { x: 1500, y1: 1000, z0: -700, z1: 4700 }, build, layers,
  looks: {
    day: () => {
      const b = at([12, 690, CHURCH + 42]);
      const s = at([-640, 262, 690]);
      return {
        ...day({ eye: EYE, weather: ['dust', 'tumbleweed'], sun: { x: -8, y: -206, r: 34 }, seed: 73,
          bands: [[-640, '#2f7a9c'], [-470, '#4f97b0'], [-340, '#79b1ba'], [-230, '#a9ccbf'], [-140, '#dcdfbd'], [-70, '#f3dfae'], [0, '#e2c186']],
          clouds: [{ y: -390, tall: 140, sx: 380, sy: 70, cover: 0.52, dark: '#8fadb4', body: '#d3dfd4', lit: '#fffaea', seed: 5 }, { y: -196, tall: 44, sx: 340, sy: 15, cover: 0.4, dark: '#c2cdb8', body: '#ebe6cc', lit: '#fffaea', seed: 9, alpha: 0.8 }],
          sky: { light: { at: { x: -8, y: -206 }, r: 34, color: '#fffdf0', glow: '#fff0c4', reach: 270, strength: 0.6 } },
          mood: { sun: { at: [0, 4300, 1250], rake: 2.3, power: 0.86, tint: '#ffe6bc' }, ambient: '#a998aa', shade: '#54385a', deep: '#241630', fill: 0.02, haze: { color: '#cdb68c', glow: '#f4e4b4', density: 0.00011, reach: 260 } } }),
        moving: () => ({
          files: { 'bell.webp': sprite(72, 78, 1.1, bell('#6a5140', '#ffe9b8'), { haze: '#dcc9a2', amount: 0.14 }), 'sign.webp': sprite(150, 66, 1.4, plaque('ROOMS', 150, 66, '#7a553a', '#ecd7a8')), 'eaves.webp': eaves(false, '#22161a') },
          movers: [
            { motion: 'hang' as const, file: 'bell.webp', depth: 0.2, x: b.x, y: b.y + 1, w: 20, h: 21.7, ax: 0.5, ay: 0.05, amount: 0.02, speed: 1, on: 'bell' as const },
            { motion: 'hang' as const, file: 'sign.webp', depth: 0.62, x: s.x, y: s.y, w: 150 * s.k, h: 66 * s.k, ax: 0.5, ay: 0, amount: 0.07, speed: 1.3 },
          ],
          frame: [{ file: 'eaves.webp', side: -1 as const, x: -96, y: -14, w: 300, h: 190 }],
        }),
      };
    },
    night: () => {
      const b = at([12, 690, CHURCH + 42]);
      const s = at([-640, 262, 690]);
      return {
        ...night({ eye: EYE, weather: ['dust', 'moths'], sun: { x: -8, y: -196, r: 104 }, seed: 71, disc: '#f5efda', glow: '#9db4d6',
          bands: [[-640, '#070b1c'], [-480, '#0d1530'], [-360, '#152348'], [-250, '#233760'], [-160, '#3d5480'], [-90, '#6078a0'], [0, '#435a84']],
          clouds: [{ y: -196, ring: 168, tall: 60, sx: 190, sy: 40, cover: 0.62, dark: '#141d3c', body: '#33456e', lit: '#d5dcea', seed: 6 }, { y: -400, tall: 130, sx: 420, sy: 52, cover: 0.46, dark: '#0b1228', body: '#1f2e54', lit: '#8ea6cc', seed: 3 }, { y: -140, tall: 34, sx: 360, sy: 12, cover: 0.44, dark: '#25355c', body: '#4a5f8a', lit: '#c4d0e4', seed: 9, alpha: 0.8 }],
          mood: { ambient: '#5a689c', shade: '#1d2450', deep: '#0a0c22', fill: 0.02, sun: { power: 0.6, rake: 2.6 }, haze: { color: '#33446e', glow: '#8ba1c6', density: 0.00019 }, lamps: PORCH, home: (p) => (p[0] < 0 && p[2] > 500 && p[2] < 1500 ? 1 : p[0] > 0 && p[2] > 1900 && p[2] < 2400 ? 1 : Math.abs(p[0]) < 320 && p[2] > 3000 ? 0.5 : 0.04) } }),
        moving: () => ({
          files: { 'bell.webp': sprite(72, 78, 1.1, bell('#3a3440', '#e6ecf6'), { haze: '#33446e', amount: 0.12 }), 'sign.webp': sprite(150, 66, 1.4, plaque('ROOMS', 150, 66, '#6b4a34', '#ecd7a8'), { filter: '#c9946c' }), 'lantern.webp': sprite(40, 70, 1.6, lantern), 'eaves.webp': eaves(false, '#070814') },
          movers: [
            { motion: 'hang' as const, file: 'bell.webp', depth: 0.2, x: b.x, y: b.y + 1, w: 20, h: 21.7, ax: 0.5, ay: 0.05, amount: 0.02, speed: 1, on: 'bell' as const },
            { motion: 'hang' as const, file: 'sign.webp', depth: 0.62, x: s.x, y: s.y, w: 150 * s.k, h: 66 * s.k, ax: 0.5, ay: 0, amount: 0.07, speed: 1.3 },
            ...PORCH.flatMap((l) => { const p = at(l.at); const depth = l.at[2] < 1500 ? 0.62 : 0.34; return [
              { motion: 'hang' as const, file: 'lantern.webp', depth, x: p.x, y: p.y - 34 * p.k, w: 44 * p.k, h: 77 * p.k, ax: 0.5, ay: 0, amount: 0.06, speed: 1.1 },
              { motion: 'glow' as const, depth, x: p.x, y: p.y, w: 560 * p.k + 60, h: 560 * p.k + 60, ax: 0.5, ay: 0.5, color: 0xff9a3c, alpha: 0.62, amount: 0.12, lamp: true }]; }),
          ],
          frame: [{ file: 'eaves.webp', side: -1 as const, x: -96, y: -14, w: 300, h: 190 }],
        }),
      };
    },
    dusk: () => {
      const b = at([12, 690, CHURCH + 42]);
      const s = at([-640, 262, 690]);
      return {
        mood: {
          sun: { at: [-113, 1756, 16000], tint: '#ffc684', lean: '#ff9c50', hot: '#ffe9b0', power: 1, rake: 4.6 },
          ambient: '#c2a3ae', shade: '#5a3350', deep: '#2b1730', fill: 0.05,
          haze: { color: '#d39561', glow: '#ffe3a0', at: { x: -6, y: -128 }, reach: 400, density: 0.00023, from: 1350, height: 420, most: 0.86 },
          windows: 0.8, windowTint: '#ffb14d', rim: '#ffe3a4',
        },
        sky: {
          x0: -1070, y0: -640, w: 2140, h: 640, res: 1.25, seed: 11,
          bands: [[-640, '#6e4458'], [-500, '#96555a'], [-390, '#c0714e'], [-290, '#dd924c'], [-200, '#efb35c'], [-130, '#fad68a'], [-70, '#fde3a6'], [0, '#f3cc90']],
          light: { at: { x: -6, y: -190 }, r: 60, color: '#fff4cc', glow: '#ffe79f', reach: 470 },
          clouds: [
            { y: -470, tall: 150, sx: 430, sy: 74, cover: 0.55, dark: '#7a4a5c', body: '#a9645a', lit: '#f5b069', seed: 2 },
            { y: -290, tall: 78, sx: 380, sy: 36, cover: 0.52, dark: '#9c5c5c', body: '#c97f55', lit: '#ffd88c', seed: 4 },
            { y: -176, tall: 40, sx: 330, sy: 13, cover: 0.42, dark: '#cf8a58', body: '#e5a45c', lit: '#fff0b6', seed: 9, alpha: 0.85 },
          ],
        },
        data: {
          sun: { x: -6, y: -190, depth: 0.05, color: 0xffdf9a, strength: 0.75 }, dust: 0xf2c98a, dark: 0x1a0f22, wind: 0.4, weather: ['dust', 'tumbleweed', 'rays'],
          light: { tint: 0xfff0dc, rim: 0xffd98c, rimStrength: 0.8, shadow: 0x3a1c2c, shadowAlpha: 0.42 },
        },
        moving: () => ({
          files: {
            'bell.webp': sprite(72, 78, 1.1, bell('#5a4238', '#ffdf9a'), { haze: '#e9b26c', amount: 0.25 }),
            'sign.webp': sprite(150, 66, 1.4, plaque('ROOMS', 150, 66, '#6b4a34', '#ecd7a8'), { filter: '#c9a49c', haze: '#c78658', amount: 0.08 }),
            'eaves.webp': eaves(false, '#1c1018'),
          },
          movers: [
            { motion: 'hang', file: 'bell.webp', depth: 0.2, x: b.x, y: b.y + 1, w: 20, h: 21.7, ax: 0.5, ay: 0.05, amount: 0.02, speed: 1, on: 'bell' },
            { motion: 'hang', file: 'sign.webp', depth: 0.62, x: s.x, y: s.y, w: 150 * s.k, h: 66 * s.k, ax: 0.5, ay: 0, amount: 0.07, speed: 1.3 },
          ],
          frame: [{ file: 'eaves.webp', side: -1, x: -96, y: -14, w: 300, h: 190 }],
        }),
      };
    },
  },
};
