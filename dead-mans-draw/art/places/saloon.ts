/** The Saloon, seen from its swing doors: the long bar, and the mirror somebody has already shot at. */
import { INK, tone } from '../../src/art/color';
import { curve, ellipse, rect, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { beamSkin, metal, opening, plain, wood } from '../kit/build';
import { boards, flat } from '../kit/finish';
import { floor, tube } from '../kit/land';
import { blurred, sprite } from '../kit/nature';
import { smooth } from '../kit/noise';
import type { Lamp, Mood } from '../kit/render';
import { Spot, type Finish, type Flat, type Skin, type V3, type World } from '../kit/solid';
import { spot } from './light';
import type { Look, Place } from './place';

const EYE = { h: 128, d: 900, x: 0 };
const [SIDE, BACK, TOP] = [780, 1300, 470];
const HOLES = [[250, 420], [760, 930]] as const;
const mahogany = '#5f2f22';

/** The mirror gives back the lamps and the room behind us, broken by one bullet. */
const mirror = (): Flat => flat(400, 214, 2.4, (pen, ctx) => {
  pen.fill(rect(0, 0, 400, 214), '#5b6a62');
  pen.fill([[0, 0, 1], [400, 0, 1], [400, 92, 1], [0, 120, 1]], '#71806f');
  pen.fill([[0, 150, 1], [400, 138, 1], [400, 214, 1], [0, 214, 1]], '#46392f');
  for (const x of [64, 330]) { const g = ctx.createRadialGradient(x, 56, 2, x, 56, 60); g.addColorStop(0, '#ffe6a4'); g.addColorStop(0.3, 'rgba(255,190,96,0.7)'); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - 70, 0, 140, 130); }
  for (const [a, b, w] of [[20, 120, 26], [70, 190, 12], [230, 340, 20]] as const) pen.fill([[a, 214, 1], [b, 0, 1], [b + w, 0, 1], [a + w, 214, 1]], '#dfe6d0', 0.12);
  const [cx, cy] = [262, 88];
  const rng = new Rng(3);
  const spokes = Array.from({ length: 15 }, (_, i) => (i / 15) * 6.283 + rng.range(-0.16, 0.16));
  for (const a of spokes) { const l = rng.range(60, 220); const m = rng.range(-9, 9); const pts: P[] = [[cx + Math.cos(a) * 5, cy + Math.sin(a) * 5], [cx + Math.cos(a) * l * 0.5 - Math.sin(a) * m, cy + Math.sin(a) * l * 0.5 + Math.cos(a) * m], [cx + Math.cos(a) * l, cy + Math.sin(a) * l]]; pen.line(pts, 1.7, { color: '#1d1a20', taper: [1, 0.05] }); pen.line(pts.map(([x, y]): P => [x + 1.2, y - 1]), 0.9, { color: '#f0f4e4', alpha: 0.75, taper: [1, 0.05] }); }
  for (const r of [22, 46, 74]) for (let i = 0; i < 15; i++) if (rng.chance(0.72)) { const [a, b] = [spokes[i], spokes[(i + 1) % 15]]; const q = r * rng.range(0.85, 1.2); pen.line([[cx + Math.cos(a) * q, cy + Math.sin(a) * q], [cx + Math.cos(b) * q, cy + Math.sin(b) * q]], 1.2, { color: '#f0f4e4', alpha: 0.6 }); }
  pen.fill(ellipse(cx, cy, 6.5, 6), '#100d12');
}, undefined, 3);
/** Bottles on shelves, `n` in a row. */
const bottles = (w: number, h: number, seed: number): Flat => flat(w, h, 2.4, (pen) => {
  const rng = new Rng(seed);
  let x = 5;
  while (x < w - 16) {
    const b = rng.range(12, 19); const t = h * rng.range(0.62, 0.95); const c = tone(rng.pick(['#3f6a4e', '#2f5743', '#8a5a26', '#a8742e', '#5a3420', '#7f8f7a', '#c79a48', '#46606a']), 0.4);
    const y = h - t;
    pen.form([[x, h, 1], [x, y + t * 0.42], [x + b * 0.32, y + t * 0.28], [x + b * 0.34, y, 1], [x + b * 0.66, y, 1], [x + b * 0.68, y + t * 0.28], [x + b, y + t * 0.42], [x + b, h, 1]], c, { depth: 3, core: 1, rim: 1, outline: 1.4 });
    pen.line([[x + b * 0.74, y + t * 0.48], [x + b * 0.74, h - 6]], 1.8, { color: '#fff1c8', alpha: 0.8 });
    if (rng.chance(0.7)) pen.form([[x + 1, h - t * 0.36, 1], [x + b - 1, h - t * 0.36, 1], [x + b - 1, h - t * 0.12, 1], [x + 1, h - t * 0.12, 1]], tone('#dcc89a'), { depth: 1, outline: 0.8 });
    x += b + rng.range(1, 6);
  }
}, undefined, seed);
/** He has stopped polishing. */
const barman = (): Flat => flat(150, 250, 2.4, (pen) => {
  const [skin, shirt, vest, apron, hair] = [tone('#c08a64'), tone('#d9cdb2'), tone('#4a3a40'), tone('#cbbd9e'), tone('#3a2822')];
  pen.form([[28, 250, 1], [30, 150], [36, 112], [56, 98], [94, 98], [114, 112], [120, 150], [122, 250, 1]], shirt, { depth: 8, outline: 2.2 });
  pen.form([[46, 104, 1], [64, 100, 1], [74, 146], [86, 100, 1], [104, 104, 1], [110, 250, 1], [40, 250, 1]], vest, { depth: 6, outline: 1.8 });
  pen.form([[44, 178, 1], [106, 178, 1], [112, 250, 1], [38, 250, 1]], apron, { depth: 6, outline: 1.8 });
  pen.form([[65, 80, 1], [85, 80, 1], [88, 104], [75, 112], [62, 104]], skin, { depth: 4, outline: 1.4 });
  pen.form([[55, 40], [75, 28], [95, 40], [97, 62], [88, 84], [75, 92], [62, 84], [53, 62]], skin, { depth: 7, core: 2.6, outline: 2 });
  pen.form([[53, 52], [54, 34], [68, 22], [86, 23], [97, 36], [97, 52], [92, 42], [76, 36], [60, 41]], hair, { depth: 3, outline: 1.4 });
  pen.form([[58, 74], [66, 68], [75, 71], [84, 68], [92, 74], [96, 71], [90, 82], [75, 78], [60, 82], [54, 71]], hair, { depth: 2, outline: 1.2 });
  for (const m of [-1, 1]) { pen.fill(ellipse(75 + m * 10, 56, 2.2, 1.8), INK); pen.line([[75 + m * 16, 51 - m], [75 + m * 5, 50]], 1.8); }
  pen.line([[75, 56], [73, 66], [77, 67]], 1.1);
  pen.form([[69, 104, 1], [81, 111, 1], [81, 104, 1], [69, 111, 1]], hair, { depth: 1, outline: 1.1 });
  // One hand in the glass, the other still holding the cloth.
  pen.form([[34, 116], [22, 146], [28, 176], [58, 172], [62, 162], [40, 156], [44, 128]], shirt, { depth: 5, outline: 1.8 }); pen.form([[116, 116], [128, 146], [122, 176], [94, 170], [90, 160], [110, 156], [106, 128]], shirt, { depth: 5, outline: 1.8 });
  pen.form([[62, 138, 1], [80, 138, 1], [78, 166, 1], [64, 166, 1]], tone('#c6d0c4', 0.4), { depth: 3, outline: 1.4 });
  pen.form(ellipse(62, 164, 8, 7), skin, { depth: 2, outline: 1.3 }); pen.form(ellipse(90, 162, 8, 7), skin, { depth: 2, outline: 1.3 });
  pen.form([[80, 154], [96, 152], [100, 172], [92, 194], [84, 180]], tone('#e6dcc4'), { depth: 3, outline: 1.3 });
}, undefined, 8);
const paperOnWall: Finish = (u, v, fp, out) => {
  // Bottle-green paper with a stripe and a small faded figure.
  const s = u / 46 - Math.floor(u / 46);
  out.v += s < 0.5 ? 0.03 : -0.025;
  const [a, b] = [(s - 0.25) * 46, (v / 46 - Math.floor(v / 46) - 0.5) * 46];
  if (fp < 6 && Math.abs(a) + Math.abs(b) * 0.7 < 7) out.v += 0.07;
  out.v -= smooth(330, 430, v) * 0.07;
};
const wall: Skin = { color: '#3f5a49', finish: paperOnWall, what: 'wood' };

function table(w: World, at: V3, cards: boolean): void {
  const t = wood('#7a4a30', { size: 15, seed: at[0] });
  w.lathe(at, [[40, 0], [34, 7], [9, 14], [8, 76]], beamSkin('#4e2c22', 2), { sides: 10 });
  w.lathe([at[0], at[1] + 76, at[2]], [[76, 0], [76, 8]], (i) => (i === 1 ? t : beamSkin('#4e2c22', 3)), { sides: 20 });
  w.lathe([at[0] + 18, at[1] + 84, at[2] + 8], [[8, 0], [8, 22], [3, 30], [3, 40]], plain('#6d4a22', 'glass'), { sides: 8 });
  w.lathe([at[0] - 14, at[1] + 84, at[2] - 20], [[5, 0], [6, 13]], plain('#b9a27a', 'glass'), { sides: 8 });
  if (cards) for (const [x, z, r] of [[-34, -26, 0.4], [-22, -38, 0.9], [30, -34, -0.3]]) { const c = [Math.cos(r) * 8, Math.sin(r) * 8]; w.solid({ ink: 0.7, casts: false }, () => w.face([[at[0] + x - c[0], 85.6, at[2] + z - c[1]], [at[0] + x + c[0], 85.6, at[2] + z + c[1]], [at[0] + x + c[0] - c[1] * 1.4, 85.6, at[2] + z + c[1] + c[0] * 1.4], [at[0] + x - c[0] - c[1] * 1.4, 85.6, at[2] + z - c[1] + c[0] * 1.4]], plain('#e9ddc0'), undefined, [at[0], 0, at[2]])); }
}
function chair(w: World, at: V3, r: number, fallen = false): void {
  const s = new Spot(at).turn(r);
  const k = beamSkin('#6b3f2b', 5);
  if (fallen) w.warp = (p) => [at[0] + (p[1] - at[1]), at[1] + 24 - (p[0] - at[0]), p[2]];
  for (const [a, n] of [[-21, -20], [21, -20], [-21, 20], [21, 20]]) w.box(s, a - 3, a + 3, 0, n < 0 ? 112 : 50, n - 3, n + 3, k, { ink: 0.8 });
  w.box(s, -25, 25, 48, 55, -24, 24, wood('#7f4d33', { size: 12 }));
  for (const y of [74, 96]) w.box(s, -21, 21, y, y + 12, -22, -18, k, { ink: 0.8 });
  w.warp = null;
}
/** Two on the back bar, one wheel under the ceiling, two on the walls: five pools of light and the dark between them. */
const lampAt: V3[] = [[-372, 292, 1210], [372, 292, 1210], [0, 330, 860], [-748, 262, 560], [748, 262, 150]];
function lampGlass(w: World, at: V3): void { w.lathe([at[0], at[1] - 26, at[2]], [[5, 0], [15, 8], [15, 16], [6, 22]], metal('#b98a3c', { rust: 0 }), { sides: 10 }); w.lathe([at[0], at[1], at[2]], [[8, 0], [13, 12], [9, 26], [6, 40]], { color: '#ffd98a', plain: true, what: 'glass' }, { sides: 10, casts: false }); }

export const saloon: Place = {
  id: 'saloon', eye: EYE, bounds: { x: 1150, y1: 640, z0: -600, z1: 1400 },
  build(w) {
    floor(w, '#7d5338', (u, v, fp, out, p) => { boards({ size: 34, tall: true, gap: 2.4, length: 620, seed: 3, patch: 1.2 })(u, v, fp / 2.2, out, p); out.v -= smooth(-40, -420, p[2]) * 0.2; out.v += Math.exp(-((p[0] / 260) ** 2)) * 0.05; }, 'wood');
    w.layer = 'far';
    const b = new Spot([0, 0, BACK]);
    w.box(b, -1150, 1150, 0, 640, -20, 0, wall, { ink: 0 });
    w.box(b, -1150, 1150, 0, 132, 0, 8, wood('#4d2b21', { size: 26, tall: true, seed: 4 })); w.box(b, -1150, 1150, 132, 142, 0, 14, beamSkin('#6b3a2a', 2));
    w.box(b, -1150, 1150, TOP - 34, TOP, 0, 16, beamSkin('#5a3226', 2));
    // Back bar.
    const m = beamSkin(mahogany, 3);
    w.box(b, -440, 440, 0, 126, 8, 58, wood(mahogany, { size: 30, tall: true, seed: 8 })); w.box(b, -452, 452, 126, 136, 8, 66, m);
    for (const a of [-436, -218, 196, 414]) { w.box(b, a, a + 22, 136, 366, 8, 34, m); w.box(b, a - 5, a + 27, 136, 150, 8, 40, m); w.box(b, a - 5, a + 27, 350, 368, 8, 42, m); }
    w.box(b, -452, 452, 366, 384, 8, 46, m);
    w.slab(b, [[-210, 384], [210, 384], [150, 414], [0, 436], [-150, 414]], 8, 30, { front: wood(mahogany, { size: 60, seed: 5 }), edge: m });
    w.solid({ ink: 0.8, casts: false }, () => w.face([b.at(-196, 140, 14), b.at(196, 140, 14), b.at(196, 350, 14), b.at(-196, 350, 14)], { color: '#5b6a62', art: { ...mirror(), w: 392, h: 210 }, what: 'glass' }, { o: b.at(-196, 140, 14), u: [1, 0, 0], v: [0, 1, 0] }, b.at(0, 200, -50)));
    for (const x of [-414, 218]) for (const [i, y] of [[0, 136], [1, 212], [2, 288]]) { if (i) w.box(b, x, x + 196, y - 8, y, 8, 34, m); const art = bottles(196, 62, x + i * 7 + 500); w.solid({ ink: 0, casts: false }, () => w.face([b.at(x, y, 26), b.at(x + 196, y, 26), b.at(x + 196, y + 62, 26), b.at(x, y + 62, 26)], { color: '#ffffff', art, what: 'glass', lift: 0.06 }, { o: b.at(x, y, 26), u: [1, 0, 0], v: [0, 1, 0] }, undefined, true)); }
    opening(w, b, { kind: 'plain', at: -590, w: 112, h: 244, color: '#5a3224' }, '#6b3a2a', 8); opening(w, b, { kind: 'plain', at: 590, w: 112, h: 244, color: '#5a3224' }, '#6b3a2a', 8);
    w.card([-104, 0, 1208], 150, 250, barman(), { what: 'wood', lift: 0.05 }, { casts: false });
    // The bar itself.
    const f = new Spot([0, 0, 1140]);
    w.box(f, -480, 480, 0, 134, -56, 0, wood('#6b3524', { size: 200, seed: 6 }));
    for (let i = 0; i < 8; i++) { const a = -474 + i * 119; w.box(f, a, a + 9, 0, 134, 0, 7, m); w.box(f, a + 22, a + 100, 30, 110, 0, 5, wood('#7d4430', { size: 100, seed: i })); }
    w.box(f, -480, 480, 0, 16, 0, 9, m); w.box(f, -500, 500, 134, 147, -66, 18, { top: { color: '#a3683f', finish: boards({ size: 28, seed: 4, length: 900 }), what: 'wood', lift: 0.08 }, rest: beamSkin('#8a5030', 4) });
    tube(w, [f.at(-470, 26, 26), f.at(-160, 26, 26), f.at(160, 26, 26), f.at(470, 26, 26)], [5], { ...metal('#c9973f', { rust: 0 }), lift: 0.12 }, { sides: 8 });
    for (const [x, c, h] of [[-300, '#4a6f52', 46], [-276, '#8a5a26', 40], [190, '#a8742e', 44], [330, '#4a6f52', 40]] as const) w.lathe([x, 147, 1160], [[8, 0], [8, h * 0.55], [3, h * 0.75], [3, h]], { ...plain(c, 'glass'), lift: 0.08 }, { sides: 8 });
    for (const x of [-350, 60, 400]) w.lathe([x, 0, 1080], [[17, 0], [22, 9], [15, 20], [22, 27]], metal('#b98a3c', { rust: 0.1 }), { sides: 12 });
    for (const x of [-210, 150]) w.lathe([x, 0, 1060], [[20, 0], [5, 6], [5, 78], [21, 84], [21, 92]], beamSkin('#5f3426', 2), { sides: 12 });
    lampGlass(w, lampAt[0]); lampGlass(w, lampAt[1]);

    w.layer = 'middle';
    table(w, [-500, 0, 700], true); chair(w, [-400, 0, 640], 0.9); chair(w, [-600, 0, 800], -2.2); chair(w, [-440, 0, 880], 0.2, true);
    table(w, [470, 0, 860], false); chair(w, [370, 0, 930], 1.8); chair(w, [540, 0, 740], -0.6);
    // Wagon wheel under the ceiling, with lamps on it.
    w.lathe([0, 344, 860], [[92, 0], [96, 5], [92, 10], [82, 10], [82, 0]], beamSkin('#6a4430', 2), { sides: 26, caps: false });
    for (let i = 0; i < 4; i++) { const a = i * 0.785 + 0.2; w.beam([-Math.cos(a) * 86, 349, 860 - Math.sin(a) * 86], [Math.cos(a) * 86, 349, 860 + Math.sin(a) * 86], 8, 6, beamSkin('#6a4430', 3), { ink: 0.8 }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047; w.lathe([Math.cos(a) * 88, 356, 860 + Math.sin(a) * 88], [[4, 0], [9, 5], [6, 16], [4, 24]], { color: '#ffdf95', plain: true, what: 'glass' }, { sides: 8, casts: false }); }
    for (const [x, z] of [[-70, 800], [70, 800], [0, 930]]) w.beam([x, 356, z], [0, TOP, 860], 2.4, 2.4, plain('#3a2f2e', 'metal'), { ink: 0.6, casts: false });

    w.layer = 'near';
    const L = new Spot([-SIDE, 0, 0], [0, 0, 1], [1, 0, 0]);
    const R = new Spot([SIDE, 0, BACK], [0, 0, -1], [-1, 0, 0]);
    // The left wall has real holes, so that the sun can come in.
    const cuts = [-600, ...HOLES.flat(), BACK];
    for (let i = 0; i < cuts.length; i += 2) w.box(L, cuts[i], cuts[i + 1], 0, TOP, -14, 0, wall, { ink: 0 });
    for (const [a, z] of HOLES) {
      w.box(L, a, z, 0, 118, -14, 0, wall, { ink: 0 }); w.box(L, a, z, 330, TOP, -14, 0, wall, { ink: 0 });
      const t = beamSkin('#7a4a34', 4);
      w.box(L, a - 12, z + 12, 330, 346, 0, 12, t); w.box(L, a - 14, z + 14, 106, 118, 0, 18, t);
      for (const x of [a - 10, z]) w.box(L, x, x + 10, 118, 330, 0, 9, t);
      w.box(L, (a + z) / 2 - 3, (a + z) / 2 + 3, 118, 330, -8, -2, t, { ink: 0.7 });
      for (const y of [186, 256]) w.box(L, a, z, y, y + 5, -8, -2, t, { ink: 0.7 });
      const pane = flat(10, 10, 2, (pen) => pen.fill(rect(0, 0, 10, 10), '#8fa8b8'), (pen) => pen.fill(rect(0, 0, 10, 10), '#ffffff'));
      w.solid({ ink: 0, casts: false }, () => w.face([L.at(a, 110, -13), L.at(z, 110, -13), L.at(z, 340, -13), L.at(a, 340, -13)], { color: '#8fa8b8', art: { ...pane, w: 900, h: 900 }, what: 'glass' }, { o: L.at(a - 300, -300, -13), u: L.a, v: [0, 1, 0] }, L.at(a, 200, -80)));
    }
    w.box(R, 0, BACK + 600, 0, TOP, -14, 0, wall, { ink: 0 });
    for (const [s, a, z] of [[L, -600, BACK], [R, 0, BACK + 600]] as const) { w.box(s, a, z, 0, 104, 0, 7, wood('#4d2b21', { size: 26, tall: true, seed: 9 })); w.box(s, a, z, 104, 114, 0, 13, beamSkin('#6b3a2a', 2)); w.box(s, a, z, TOP - 30, TOP, 0, 14, beamSkin('#5a3226', 2)); }
    w.solid({ ink: 0 }, () => w.face([[-SIDE, TOP, -600], [SIDE, TOP, -600], [SIDE, TOP, BACK + 10], [-SIDE, TOP, BACK + 10]], wood('#4f3024', { size: 28, tall: true, seed: 2, length: 500 }), { o: [0, TOP, 0], u: [1, 0, 0], v: [0, 0, 1] }, [0, 900, 0]));
    for (let z = -300; z < BACK; z += 260) w.box(new Spot([0, 0, z]), -SIDE, SIDE, TOP - 44, TOP, -19, 19, beamSkin('#5a3628', z));
    // Stairs along the right wall, going up towards the back.
    const st = beamSkin('#6b3f2c', 7);
    for (let i = 0; i < 17; i++) { const s = new Spot([0, 0, 300 + i * 40]); w.box(s, 590, SIDE, 0, 20 * (i + 1), -40, 0, { front: wood('#5a3425', { size: 40, seed: i }), top: wood('#83502f', { size: 14, seed: i }), rest: wood('#5e3626', { size: 30, tall: true, seed: 3 }) }, { ink: 0.8 }); w.box(s, 590, 597, 20 * (i + 1), 20 * (i + 1) + 70, -22, -16, st, { ink: 0.6 }); }
    w.beam([593, 92, 270], [593, 92 + 340, 950], 11, 11, st); w.box(new Spot([0, 0, 280]), 582, 604, 0, 116, -11, 11, st);
    // Upright piano.
    const p = L.move(560);
    w.box(p, 0, 190, 0, 150, 7, 64, wood('#3f2620', { size: 200, seed: 3 })); w.box(p, -5, 195, 150, 158, 4, 70, beamSkin('#54332a', 2)); w.box(p, 8, 182, 76, 84, 64, 96, { top: { color: '#e2d6b8', finish: (u, _v, fp, t) => { const k = u / 8 - Math.floor(u / 8); if (k < 0.14 && fp < 3) t.ink = 0.7; if (![2, 6].includes(Math.floor(u / 8) % 7) && k > 0.7) t.ink = 0.9; }, what: 'wood' }, rest: beamSkin('#3f2620', 3) });
    for (const a of [10, 170]) w.box(p, a, a + 10, 0, 78, 84, 94, beamSkin('#3f2620', 3));
    lampGlass(w, lampAt[3]); lampGlass(w, lampAt[4]);
    for (const [x, z] of [[-560, 120], [560, 120]]) w.lathe([x, 0, z], [[24, 0], [24, 12], [15, 20], [13, 230], [13, 400], [24, 424], [24, TOP]], beamSkin('#6b3f2c', x), { sides: 12, caps: false });
  },
  layers: () => [
    { name: 'ground', layers: ['ground'], depth: 1, floor: true, x0: -1050, y0: -EYE.h - 6, x1: 1050, y1: 172, res: 1.9, quality: 0.8, ink: 0, under: (_c, pen, t) => { const rng = new Rng(5); for (let i = 0; i < 60; i++) { const q = t.put([rng.range(-600, 600), 0, rng.range(-300, 900)]); pen.fill(ellipse(q.x, q.y, rng.range(5, 26) * q.k, rng.range(1, 3.4) * q.k), rng.chance(0.6) ? '#3a2018' : '#a87848', rng.range(0.08, 0.2)); } const q = t.put([-90, 0, 260]); pen.fill(curve([[q.x - 30, q.y], [q.x - 6, q.y - 4], [q.x + 34, q.y - 1], [q.x + 12, q.y + 4], [q.x - 18, q.y + 4]]), '#2c1410', 0.5); } },
    { name: 'far', layers: ['far'], depth: 0.42, x0: -520, y0: -400, x1: 520, y1: -30, res: 2.2, stuff: true, ink: 1.1, quality: 0.82 },
    { name: 'near', layers: ['near'], depth: 0.6, x0: -1050, y0: -620, x1: 1050, y1: 120, res: 1.6, stuff: true },
    { name: 'middle', layers: ['middle'], depth: 0.62, x0: -560, y0: -340, x1: 560, y1: 0, res: 1.9, stuff: true },
  ],
  looks: { night: () => room(true), day: () => room(false) },
};
function room(late: boolean): Look {
  const lamps: Lamp[] = [[560, 1.05], [560, 1.05], [900, 0.9], [640, 1.05], [640, 1.05]].map(([reach, power], i) => ({ at: i === 2 ? [0, 338, 860] : [lampAt[i][0], lampAt[i][1] + 18, lampAt[i][2]], reach, power }));
  const mood: Mood = late ? {
    sun: null, ambient: '#8f7074', shade: '#3c2230', deep: '#140a14', fill: 0.015,
    haze: { color: '#5e3a28', glow: '#e8a850', at: { x: 0, y: -210 }, reach: 200, density: 0.0002, from: 1200, height: 500, most: 0.3 },
    lamps, lampTint: '#ffb45e', windows: 0.7, windowTint: '#6f8fc4',
  } : {
    sun: { at: [-5200, 3500, 900], tint: '#fff0cc', lean: '#ffd68c', hot: '#fff8e0', power: 1.15, rake: 2.6 }, ambient: '#a08f94', shade: '#4d3a50', deep: '#1c1424', fill: 0.08,
    haze: { color: '#a08468', glow: '#e0c08c', at: { x: -260, y: -190 }, reach: 300, density: 0.0002, from: 1100, height: 500, most: 0.36 }, windows: 1, windowTint: '#fff2cc',
  };
  const g = spot(EYE, 96, 147, 1128);
  const glows = late ? lamps.map(({ at }, i) => { const p = spot(EYE, at[0], at[1], at[2]); const s = i === 2 ? 1 : 420 * p.k; return { motion: 'glow' as const, depth: i < 2 ? 0.42 : i === 2 ? 0.62 : 0.6, x: p.x, y: p.y, w: i === 2 ? 400 : s, h: i === 2 ? 230 : s, ax: 0.5, ay: 0.5, color: 0xffa94e, alpha: i === 2 ? 0.42 : 0.55, amount: 0.12, lamp: true }; }) : [];
  return {
    mood, sky: { x0: -1070, y0: -640, w: 2140, h: 640, res: 0.12, bands: [[-640, '#1c1214'], [0, '#2a1a18']] },
    data: late ? { sun: null, dust: 0xe0b078, light: { tint: 0xffe6c4, rim: 0xffc878, rimStrength: 0.85, shadow: 0x1c0c12, shadowAlpha: 0.5 }, dark: 0x0a0508, wind: 0.05, weather: ['smoke', 'moths'] }
      : { sun: { x: -330, y: -250, depth: 0.6, color: 0xffe9b8, strength: 0.8 }, dust: 0xf2dcb4, light: { tint: 0xfff2dc, rim: 0xffeec4, rimStrength: 0.65, shadow: 0x24141a, shadowAlpha: 0.45 }, dark: 0x0a0508, wind: 0.05, weather: ['smoke', 'rays'] },
    moving: () => ({ files: { 'post.webp': blurred(sprite(180, 420, 0.7, (pen) => { pen.fill([[0, 0, 1], [180, 0, 1], [150, 26, 1], [70, 40, 1], [54, 80], [50, 420, 1], [0, 420, 1]], '#160c0e'); }), 6) },
      movers: [{ motion: 'fall', depth: 0.42, x: g.x, y: g.y - 4, w: 9, h: 13, ax: 0.5, ay: 1, amount: spot(EYE, 0, 0, 1100).y, on: 'glass' }, ...glows],
      frame: [{ file: 'post.webp', side: -1, x: -130, y: -10, w: 180, h: 420 }] }),
  };
}
