// Trousers. The seat is part of the trunk, the legs hang under it: the thigh turns in the hip without a gap.
import type { Curve, P, Pen } from '../art/pen';
import { mix, SHADOW, tone, type Tone } from '../art/color';
import { crease, fingers, fringe, fur, grime, ink, stain, stud } from './brush';
import { hull } from './body';
import { Costume, type Painter } from './costume';

export interface TrouserCut {
  /** Room at the thigh and at the knee. */
  thigh: number; knee: number;
  /** Room at the hem of trousers worn over the boot. */
  hem: number;
  wear: number;
  sheen?: number;
  /** Over the whole cloth, inside a clip. `side` of the leg, or the seat. */
  pattern?: (pen: Pen, part: 'seat' | 'leg') => void;
  /** Line down the outside of the leg: a seam, a cavalry stripe, a row of rivets. */
  seam?: 'plain' | 'double' | 'stripe' | 'rivets';
  patch?: string;
  torn?: boolean;
  /** Pressed crease down the front. */
  pressed?: boolean;
}

export const HEM = 98;

export function legShape(c: Costume, cut: Pick<TrouserCut, 'thigh' | 'knee' | 'hem'>): P[] {
  const { leg } = c.body;
  if (c.hang.tucked) {
    // Slack cloth spilling over the top of the boot.
    const e = (y: number): number => (y < 30 ? cut.thigh : y < 50 ? cut.knee : y < 60 ? cut.knee + 1 : y < 66 ? cut.knee + 2.1 : 0.4);
    return hull(leg, [-9, 0, 12, 26, 38, 47, 54, 61, 66.5, 71], e);
  }
  const e = (y: number): number => (y < 30 ? cut.thigh : y < 56 ? cut.knee : y < 80 ? cut.knee * 0.7 + 0.4 + cut.hem * 0.2 : cut.hem);
  return hull(leg, [-9, 0, 12, 26, 38, 47, 56, 66, 76, 86, HEM - 5, HEM], e, [], [[2.4, HEM + 2.2], [-3.4, HEM + 1.6]]);
}

function leg(c: Costume, side: 'N' | 'F', base: Tone, trim: Tone, metal: Tone, cut: TrouserCut): void {
  const pen = c.pen(`leg${side}`, 'pants');
  const { leg: b } = c.body;
  const near = side === 'N';
  const t = near ? base : { ...base, base: mix(base.base, SHADOW, 0.1) };
  const shape: Curve = pen.curve(legShape(c, cut));
  const tucked = c.hang.tucked;
  const end = tucked ? 71 : HEM + 2;
  pen.fill(shape, t.base);
  if (cut.pattern) pen.inside(shape, () => cut.pattern!(pen, 'leg'));
  pen.inside(shape, () => {
    const edge = ([[0.34, -14], [0.33, 4], [0.3, 20], [0.28, 36], [0.34, 48], [0.32, 60], [0.36, 74], [0.36, 90], [0.4, 104]] as const).map(([u, y]): [number, number] => b.at(u, y)).filter(([, y]) => y <= end + 4);
    const tips = [{ at: 9, reach: near ? 9 : 7, drop: 7, w: 3 }, { at: 25, reach: 5.4, drop: 5, w: 2.4 }, { at: 41, reach: 8.6, drop: 0.6, w: 2.2 }, { at: 47.5, reach: 10, drop: -2.4, w: 2.1 }, { at: 54.5, reach: 7.6, drop: -4, w: 2.2 }, { at: 63, reach: 6.8, drop: 1.4, w: 2 }, { at: 78, reach: 5.4, drop: 3, w: 2.2 }, { at: 88, reach: 8, drop: -1.8, w: 2 }, { at: 94.4, reach: 7, drop: -2.4, w: 1.8 }];
    pen.fill(fingers(edge, tips.filter((f) => f.at < (tucked ? 60 : 96)), -30), t.shade);
    pen.fill([[-30, -14, 1], b.at(0.12, -14), b.at(0.13, 10), b.at(0.1, 30), b.at(0.15, 48), b.at(0.1, 62), b.at(0.16, 80), b.at(0.14, 104), [-30, 104, 1]], t.deep, 0.75);
    if (!near) pen.fill([[-30, -14, 1], b.at(0.62, -14), b.at(0.56, 10), b.at(0.46, 26), [-30, 34, 1]], t.shade, 0.9);
    // Folds that pull from the crotch and the hip, and the ones a knee makes.
    crease(pen, [b.at(0.98, 6), b.at(0.8, 12), b.at(0.62, 21)], t, 2.4, 1, { line: 0.8, lit: 0.9 });
    crease(pen, [b.at(1, 14), b.at(0.88, 21), b.at(0.8, 30)], t, 1.9, 1, { line: 0.7 });
    crease(pen, [b.at(1.02, 43), b.at(0.82, 45.4), b.at(0.6, 44.6)], t, 2.2, -1, { line: 0.8, lit: 0.9 });
    crease(pen, [b.at(1.02, 55), b.at(0.84, 54), b.at(0.62, 56)], t, 2.1, 1, { line: 0.75 });
    crease(pen, [b.at(0.94, 49), b.at(0.8, 50.2), b.at(0.72, 49.4)], t, 1.3, 1, { line: 0.5 });
    if (tucked) {
      for (const [u, h] of [[0.36, 7], [0.52, 9], [0.7, 8], [0.86, 6]] as const) crease(pen, [b.at(u, 69), b.at(u + 0.03, 69 - h * 0.6), b.at(u - 0.02, 69 - h)], t, 1.9, 1, { line: 0.65, peak: 0.25 });
    } else {
      crease(pen, [b.at(1.05, 70), b.at(0.84, 72.6), b.at(0.66, 71.6)], t, 1.6, 1, { line: 0.6 });
      crease(pen, [b.at(1.05, 86), b.at(0.8, 89), b.at(0.54, 88)], t, 2, -1, { line: 0.75, lit: 0.8 });
      crease(pen, [b.at(1.05, 92), b.at(0.84, 94), b.at(0.66, 93)], t, 1.6, -1, { line: 0.6 });
    }
    // The outside seam, on the side turned to us.
    const line = [-6, 12, 30, 47, 64, 82, 100].filter((y) => y < end).map((y): P => b.at(near ? 0.3 : 0.2, y));
    if (near || cut.seam === 'stripe') {
      if (cut.seam === 'stripe') { pen.line(line, 3.1, { color: trim.base, taper: [1, 1], wobble: 0 }); pen.line(line.map(([x, y]): P => [x - 1.5, y]), 0.55, { color: t.line, taper: [1, 1] }); pen.line(line.map(([x, y]): P => [x + 1.6, y]), 0.5, { color: t.line, taper: [1, 1] }); pen.line(line.map(([x, y]): P => [x - 0.8, y]), 1.2, { color: trim.shade, taper: [1, 1], alpha: 0.8 }); }
      else {
        pen.line(line, 0.6, { color: t.line, alpha: 0.8, taper: [0.8, 0.6] });
        if (cut.seam === 'double' || cut.seam === 'rivets') { pen.stitch(line.map(([x, y]): P => [x + 1, y]), trim.base, 1.1, 0.9, 0.4); pen.stitch(line.map(([x, y]): P => [x + 1.9, y]), trim.base, 1.1, 0.9, 0.4); }
      }
      if (cut.seam === 'rivets') for (const y of [3, 9]) stud(pen, b.at(0.36, y)[0], y, 0.8, metal, 0.3);
    }
    if (cut.pressed) { const press = [10, 28, 44, 60, 78, 96].filter((y) => y < end).map((y): P => b.at(0.72, y)); pen.line(press, 0.7, { color: t.line, alpha: 0.6 }); pen.line(press.map(([x, y]): P => [x + 0.9, y]), 0.7, { color: t.light, alpha: 0.7 }); }
    pen.crescent(shape, t.rim, -0.9, 0.5, 0.6);
    if (cut.wear > 0.3) {
      // Knees go first: rubbed pale, then dirty.
      stain(pen, b.at(0.78, 48)[0], 48, 5.6, mix(t.light, '#d8bd8e', 0.4), 0.16 * cut.wear);
      stain(pen, b.at(0.4, 70)[0], 72, 5, '#3a2a1c', 0.14 * cut.wear);
      pen.dry([b.at(0.7, 40), b.at(0.78, 48), b.at(0.72, 57)], 6, t.light, 0.24 * cut.wear, 7);
    }
  });
  if (cut.patch && near) {
    const p = tone(cut.patch);
    const patch = pen.curve([[b.at(0.42, 0)[0] - 0.6, 41.4, 1], [b.at(0.94, 0)[0] - 1.4, 40, 1], [b.at(0.96, 0)[0] - 1.6, 53.4, 1], [b.at(0.44, 0)[0] + 0.4, 55, 1]]);
    pen.inside(shape, () => { pen.form(patch, p, { depth: 1.8, core: 0.6, rim: 0.4, outline: 0.9 }); pen.inside(patch, () => { crease(pen, [b.at(0.96, 47), b.at(0.76, 48.6), b.at(0.6, 47.4)], p, 1.6, -1, { line: 0.6 }); pen.hatch({ x: b.at(0.4, 0)[0], y: 40, w: 12, h: 16 }, { angle: 0.1, gap: 1.5, w: 0.35, color: p.line, alpha: 0.35 }); }); for (let i = 0; i < 13; i++) { const k = i / 13; const q = patch.pts[Math.floor(k * patch.pts.length)]!; const o = patch.pts[(Math.floor(k * patch.pts.length) + 1) % patch.pts.length]!; const l = Math.hypot(o.x - q.x, o.y - q.y) || 1; const nx = (o.y - q.y) / l; const ny = -(o.x - q.x) / l; pen.line([[q.x - nx * 1.2, q.y - ny * 1.2], [q.x + nx * 1.3, q.y + ny * 1.3]], 0.62, { color: '#d9c9a5', taper: [0.8, 0.8] }); } });
  }
  if (cut.torn && !near) {
    const hole: P[] = [[b.at(0.5, 46)[0], 46, 1], [b.at(0.74, 45)[0], 44.4], [b.at(0.92, 46)[0], 46.6, 1], [b.at(0.8, 50)[0], 50.6], [b.at(0.62, 50)[0], 51, 1]];
    pen.fill(hole, c.skin.shade);
    pen.inside(hole, () => pen.fill([[-10, 40, 1], [20, 40, 1], [20, 46.4], [0, 47.6], [-10, 47, 1]], c.skin.deep));
    ink(pen, hole, 1, { color: t.line });
    for (let i = 0; i < 7; i++) { const u = 0.5 + i * 0.065; pen.line([b.at(u, 45.4), b.at(u + 0.02, 48.6 + (i % 3))], 0.36, { color: t.light, alpha: 0.9 }); }
  }
  grime(pen, shape, { x: -18, y: 46, w: 36, h: end - 46 }, '#a98a5c', 40 + 110 * cut.wear);
  if (!tucked) {
    pen.stitch([b.at(-0.02, HEM - 3.4), b.at(0.5, HEM - 1.4), b.at(1.02, HEM - 3.6)], trim.shade, 1, 0.9, 0.36);
    if (cut.wear > 0.5) for (let i = 0; i < 9; i++) { const u = i / 8; const [x, y] = b.at(u * 1.1 - 0.05, HEM + 1.4 - Math.abs(u - 0.5) * 3); pen.line([[x, y], [x + pen.rng.range(-0.7, 0.7), y + pen.rng.range(0.8, 2.4)]], 0.42, { color: t.base }); }
  }
  ink(pen, shape, 1.95, { color: t.line, keep: (_, y) => (y < -7 ? 0 : tucked && y > 70 ? 0 : 1) });
}

/** The part of the trousers that belongs to the trunk: waistband to crotch. */
export function seatShape(c: Costume, ease = 1.1): P[] {
  const b = c.body.trunk;
  return [[b.back(-11, 0.2), -11, 1], [b.at(0.5, -11)[0], -10.2], [b.front(-11, 0.2), -11, 1], [b.front(-4, ease * 0.7), -4], [b.front(3, ease), 3], [b.front(7, ease), 7, 1], [b.at(0.8, 11)[0], 11], [3.4, 15.4], [-1.4, 14.6], [b.at(0.2, 11)[0], 11.6], [b.back(9, ease), 9, 1], [b.back(3, ease), 3], [b.back(-4, ease * 0.7), -4]];
}
function seat(c: Costume, t: Tone, trim: Tone, metal: Tone, cut: TrouserCut): void {
  const pen = c.pen('trunk', 'pants');
  const b = c.body.trunk;
  const shape = pen.curve(seatShape(c, cut.thigh * 0.8));
  const [mx] = b.middle(-6);
  pen.fill(shape, t.base);
  if (cut.pattern) pen.inside(shape, () => cut.pattern!(pen, 'seat'));
  pen.inside(shape, () => {
    const edge = ([[0.36, -14], [0.34, -4], [0.34, 6], [0.36, 18]] as const).map(([u, y]): [number, number] => b.at(u, y));
    pen.fill(fingers(edge, [{ at: 0, reach: 7, drop: 3.6, w: 2.4 }, { at: 8, reach: 9, drop: 2.4, w: 2.4 }], -40), t.shade);
    pen.fill([[-40, -14, 1], b.at(0.14, -14), b.at(0.15, 0), b.at(0.14, 18), [-40, 18, 1]], t.deep, 0.75);
    // The fly, and the folds that run to the crotch from both hips.
    pen.line([[mx + 0.6, -10], [mx + 0.4, -2], [mx - 1, 6], [3, 14]], 0.85, { color: t.line, taper: [0.8, 0.3] });
    pen.line([[mx + 3.2, -10], [mx + 3, -2], [mx + 0.4, 5]], 0.5, { color: t.line, alpha: 0.6 });
    crease(pen, [b.at(0.3, 6), [-2, 10.6], [2.6, 14.4]], t, 2.2, -1, { line: 0.8, lit: 0.8 });
    crease(pen, [b.at(0.97, 1.6), b.at(0.84, 7.4), [4.6, 13.6]], t, 2.2, 1, { line: 0.8, lit: 0.8 });
    crease(pen, [b.at(0.98, -4), b.at(0.88, 0.6), b.at(0.76, 4)], t, 1.5, 1, { line: 0.6 });
    // Pocket.
    pen.line([b.at(0.42, -9), b.at(0.36, -3), b.at(0.27, 0.6)], 0.75, { color: t.line, taper: [0.8, 0.4] });
    pen.stitch([b.at(0.44, -8), b.at(0.38, -1.8), b.at(0.28, 2)], trim.base, 1, 0.9, 0.36);
    if (cut.seam === 'rivets') { stud(pen, b.at(0.43, -8.6)[0], -8.2, 0.8, metal, 0.3); stud(pen, b.at(0.29, 1)[0], 0.8, 0.8, metal, 0.3); }
    // The belt throws a line of shadow.
    pen.fill([[-40, -14, 1], [40, -14, 1], b.at(1.05, -1.6), b.at(0.68, 0.2), b.at(0.3, -0.6), [-40, -2, 1]], t.shade, 0.85);
    pen.crescent(shape, t.rim, -0.8, 0.4, 0.5);
  });
  ink(pen, shape, 1.95, { color: t.line, keep: (x, y) => (y > 8 || y < -10 || (y > 6 && x > -12 && x < 14) ? 0 : 1) });
}

export function paintTrousers(c: Costume, colors: string[], cut: TrouserCut): void {
  const t = tone(colors[0]!, cut.sheen ?? 0);
  const trim = tone(colors[1] ?? colors[0]!);
  const metal = tone(colors[2] ?? '#8a8070', 0.4);
  leg(c, 'F', t, trim, metal, cut);
  leg(c, 'N', t, trim, metal, cut);
  seat(c, t, trim, metal, cut);
}

export const TROUSERS: Record<string, Painter> = {
  straps: (c, item) => {
    paintTrousers(c, [item.colors[0]!, item.colors[1]!, item.colors[2]!], { thigh: 1.4, knee: 1.1, hem: 2.4, wear: 0.8, seam: 'double' });
    const t = tone(item.colors[1]!, 0.35); const m = tone(item.colors[2]!, 0.8);
    for (const side of ['F', 'N'] as const) { const pen = c.pen(`leg${side}`, 'straps'); const b = c.body.leg; for (const [y, tilt] of side === 'N' ? [[17, 3], [25, 2.4], [38, -1.6]] as const : [[20, 2.6], [36, -1.4]] as const) { const p: P[] = [[b.back(y) - 1.9, y + tilt, 1], [0, y + 1.2], [b.front(y) + 1.9, y - tilt * 0.4, 1], [b.front(y) + 1.9, y + 4 - tilt * 0.4, 1], [0, y + 5.4], [b.back(y) - 1.9, y + 4.2 + tilt, 1]]; pen.fill(p.map(([x, yy, k]): P => [x, yy + 1.6, k ?? 0]), '#1d1018', 0.4); pen.form(p, t, { depth: 1.4, outline: 1.2 }); const [x] = b.at(0.62, y); pen.form([[x - 2.6, y - 0.8, 1], [x + 2.6, y - 1, 1], [x + 2.6, y + 5.6, 1], [x - 2.6, y + 5.8, 1]], m, { depth: 0.9, outline: 0.9 }); pen.fill([[x - 1.2, y + 0.8], [x + 1.2, y + 0.8], [x + 1.2, y + 4], [x - 1.2, y + 4]], t.deep); } }
  },
  skirt: (c, item) => {
    const t = tone(item.colors[0]!); const trim = tone(item.colors[1]!); const dark = tone(item.colors[2]!);
    const L = 82; c.hang.coat = Math.max(c.hang.coat, L);
    // Dark stockings on the leg that shows.
    for (const side of ['F', 'N'] as const) leg(c, side, dark, dark, dark, { thigh: 0.2, knee: 0, hem: 0, wear: 0 });
    const b = c.body.trunk; const [x0, x1] = [b.back(0) - 1.4, b.front(0) + 1.4];
    const ruffle = (pen: Pen, line: P[], h: number, col: Tone): void => { const e = pen.curve(line, false); pen.form([...e.pts.filter((_, i) => i % 3 === 0).map((p): P => [p.x, p.y]), ...e.pts.filter((_, i) => i % 3 === 0).reverse().map((p, i): P => [p.x, p.y + h + (i % 2 ? 1.8 : -0.8)])], col, { depth: 1.6, outline: 1.3 }); e.pts.forEach((p, i) => { if (i % 5 === 2) pen.line([[p.x, p.y + 0.6], [p.x + 0.6, p.y + h * 0.8]], 0.7, { color: col.line, taper: [0.8, 0.2] }); }); };
    const back = c.pen('skirtB', 'skirt');
    const bs = back.curve([[x0, -8, 1], [x1, -8, 1], [x1 + 8, 26], [x1 + 16, L - 4, 1], [0, L + 2], [x0 - 20, L, 1], [x0 - 9, 28]]);
    back.fill(bs, t.shade); back.inside(bs, () => { for (const x of [-24, -10, 4, 18, 30]) crease(back, [[x * 0.5, 0], [x * 0.9, 40], [x * 1.2, L]], { ...t, base: t.shade, shade: t.deep }, 4, 1, { line: 0.9, peak: 0.7 }); }); ink(back, bs, 2, { color: t.line }); ruffle(back, [[x0 - 19, L - 8], [0, L - 6], [x1 + 14, L - 11]], 8, { ...trim, base: trim.shade });
    // The front falls to the shin on the near side and is pinned up over the far thigh.
    const pen = c.pen('skirtN', 'skirt');
    const pin: [number, number] = [x1 + 1, 17];
    const s = pen.curve([[x0, -7, 1], [x1, -7, 1], [x1 + 2.6, 6], [pin[0] + 1, pin[1], 1], [12, 30], [5, 52], [2, L - 12, 1], [-14, L - 2], [x0 - 18, L, 1], [x0 - 9, 34], [x0 - 2, 6]]);
    pen.fill(s, t.base);
    pen.inside(s, () => {
      pen.fill([[-70, -20, 1], [-9, -20, 1], [-14, 20], [-20, 50], [-22, L + 6, 1], [-70, L + 6, 1]], t.shade); pen.fill([[-70, -20, 1], [-16, -20, 1], [-22, 20], [-31, 50], [-34, L + 6, 1], [-70, L + 6, 1]], t.deep, 0.75);
      // Everything is pulled towards the pin.
      for (const [x, y, w] of [[-10, 0, 2.6], [-13, 14, 3.2], [-10, 30, 3.6], [-2, 46, 3]] as const) crease(pen, [pin, [(pin[0] + x) / 2 - 1, (pin[1] + y) / 2 + 7], [x, y + 14]], t, w, 1, { line: 0.85, lit: 0.9 });
      for (const [a, z, w] of [[-14, -26, 4], [-6, -13, 3.6]] as const) crease(pen, [[a, 20], [(a + z) / 2, 52], [z, L]], t, w, 1, { line: 0.9, peak: 0.7, lit: 0.9 });
    });
    grime(pen, s, { x: -50, y: 40, w: 60, h: 46 }, '#a98a5c', 110);
    ink(pen, s, 2, { color: t.line, keep: (_x, y) => (y < -5 ? 0 : 1) });
    ruffle(pen, [[x0 - 17, L - 7], [-14, L - 9], [2, L - 19], [5, 48], [12, 28], [pin[0], pin[1] + 0.6]], 7.4, trim);
    stud(pen, pin[0] - 0.6, pin[1] - 1, 2, tone('#c39a4a', 0.8), 0.6);
    seat(c, t, trim, trim, { thigh: 1.6, knee: 0, hem: 0, wear: 0 });
  },
  work: (c, item) => { const worn = Costume.variant(item) === 'brown'; paintTrousers(c, item.colors, { thigh: 1.5, knee: 1.4, hem: 3.2, wear: worn ? 1 : 0.6, seam: 'plain', ...(worn ? { patch: '#7f6a4d', torn: true } : {}) }); },
  denim: (c, item) => paintTrousers(c, item.colors, { thigh: 0.9, knee: 1, hem: 2.4, wear: 0.7, seam: 'rivets' }),
  canvas: (c, item) => paintTrousers(c, item.colors, { thigh: 2, knee: 1.8, hem: 3.4, wear: 0.6, seam: 'double' }),
  cavalry: (c, item) => paintTrousers(c, item.colors, { thigh: 1.8, knee: 1, hem: 2.2, wear: 0.35, seam: 'stripe' }),
  black: (c, item) => paintTrousers(c, item.colors, { thigh: 0.8, knee: 0.7, hem: 2, wear: 0, seam: 'stripe', pressed: true, sheen: 0.35 }),
  buckskin: (c, item) => {
    paintTrousers(c, item.colors, { thigh: 1.3, knee: 1.1, hem: 2.4, wear: 0.4, seam: 'plain' });
    const t = tone(item.colors[1]!);
    for (const side of ['F', 'N'] as const) { const b = c.body.leg; fringe(c.pen(`leg${side}`, 'fringe'), [b.at(0.1, 6), b.at(0.02, 24), b.at(0.04, 44), b.at(0, 62), b.at(0.02, 80), b.at(0, 95)], 9, t, { gap: 1.6, dx: -2.4 }); }
  },
  chaps: (c, item) => {
    const wool = Costume.variant(item) === 'woolly';
    paintTrousers(c, [item.colors[0]!, item.colors[0]!, item.colors[2]!], { thigh: 0.8, knee: 0.8, hem: 1.8, wear: 0.4 });
    const t = tone(item.colors[1]!, wool ? 0 : 0.25);
    const metal = tone(item.colors[2]!, 0.7);
    for (const side of ['F', 'N'] as const) {
      const pen = c.pen(`leg${side}`, 'chaps'); const b = c.body.leg;
      const far = side === 'F' ? { ...t, base: mix(t.base, SHADOW, 0.1) } : t;
      const e = (y: number): number => (wool ? 2.4 : 1.8) + Math.max(0, (y - 40) / 60) * (wool ? 6 : 8);
      const s = pen.curve([[b.back(2) - 2, 3, 1], [b.at(0.5, 2)[0], 6], [b.at(0.86, 9)[0], 12, 1], ...[24, 40, 58, 76].map((y): P => [b.front(y) - 0.6 + e(y) * 0.6, y]), [b.front(97) + e(97) * 0.8, 98, 1], [0, 102], [b.back(97) - e(97), 99, 1], ...[76, 58, 40, 24].map((y): P => [b.back(y) - e(y) * 0.8, y])]);
      pen.form(s, far, { depth: 4.6, outline: 1.9 });
      if (wool) { for (let y = 98; y > 6; y -= 5.6) fur(pen, [[b.back(y) - e(y) * 0.8, y], [0, y + 1.4], [b.front(y) + e(y) * 0.4, y]], 6.6, far, { gap: 2.3, w: 3.4, side: -1, lean: 0.2, droop: 5, outline: 0.5 }); continue; }
      pen.inside(s, () => { crease(pen, [b.at(0.96, 40), b.at(0.7, 46), b.at(0.4, 45)], far, 2.4, -1, { line: 0.8, lit: 0.9 }); crease(pen, [b.at(0.6, 58), b.at(0.62, 78), b.at(0.7, 98)], far, 2.8, 1, { line: 0.8, peak: 0.6, lit: 0.8 }); crease(pen, [b.at(0.86, 12), b.at(0.7, 24), b.at(0.6, 34)], far, 2, 1, { line: 0.7 }); pen.stitch([b.at(0.04, 8), b.at(0, 40), b.at(-0.2, 70), b.at(-0.44, 96)], far.light, 1.2, 1, 0.5); });
      fringe(pen, [b.at(-0.06, 14), b.at(-0.1, 40), b.at(-0.28, 66), b.at(-0.5, 92)], 6, far, { gap: 1.8, dx: -2 });
      for (const y of [22, 44, 66, 86]) { const [x] = b.at(0.14 - y * 0.004, y); stud(pen, x, y, 1.8, metal, 0.5); pen.line([[x, y], [x - 1.4, y + 5]], 0.7, { color: far.line }); pen.line([[x, y], [x + 1, y + 5.4]], 0.7, { color: far.line }); }
    }
  },
  riding: (c, item) => {
    // Each leg is a skirt of its own, wide enough to ride in.
    const t = tone(item.colors[0]!); const trim = tone(item.colors[1]!);
    for (const side of ['F', 'N'] as const) {
      const pen = c.pen(`leg${side}`, 'riding'); const b = c.body.leg;
      const far = side === 'F' ? { ...t, base: mix(t.base, SHADOW, 0.12) } : t;
      const e = (y: number): number => 1.6 + Math.max(0, y / 84) * 9;
      const s = pen.curve([...[-9, 4, 20, 38, 56, 70].map((y, i): P => [b.front(y) + e(y) * 0.75, y, i === 0 ? 1 : 0]), [b.front(82) + 9, 82, 1], [6, 86], [0, 84.6], [-6, 87], [b.back(82) - 11, 84, 1], ...[70, 56, 38, 20, 4, -9].map((y): P => [b.back(y) - e(y), y])]);
      pen.fill(s, far.base);
      pen.inside(s, () => {
        pen.fill([[-40, -14, 1], b.at(0.3, -14), b.at(0.3, 20), [-7, 50], [-10, 90, 1], [-40, 90, 1]], far.shade); pen.fill([[-40, -14, 1], b.at(0.08, -14), b.at(0.02, 20), [-13, 50], [-17, 90, 1], [-40, 90, 1]], far.deep, 0.75);
        for (const [x0, x1, w] of [[-5, -8, 3.4], [1, 0.6, 3], [6, 9, 3], [-9, -15, 2.6], [9, 15, 2]] as const) crease(pen, [[x0, 6], [(x0 + x1) / 2, 44], [x1, 85]], far, w, 1, { line: 0.8, peak: 0.7, lit: 0.8 });
        pen.stitch([[b.back(82) - 10, 80.4], [0, 81], [b.front(82) + 8, 78.6]], trim.light, 1.2, 1, 0.5); pen.crescent(s, far.rim, -0.9, 0.4, 0.55);
      });
      grime(pen, s, { x: -22, y: 40, w: 46, h: 46 }, '#a98a5c', 90);
      ink(pen, s, 1.95, { color: far.line, keep: (_, y) => (y < -7 ? 0 : 1) });
    }
    seat(c, t, trim, tone(item.colors[2]!, 0.4), { thigh: 1.8, knee: 0, hem: 0, wear: 0 });
  },
  stripe: (c, item) => paintTrousers(c, item.colors, { thigh: 1, knee: 0.9, hem: 2.2, wear: 0.15, pressed: true, pattern: (pen, part) => { const { ctx } = pen; ctx.save(); ctx.fillStyle = item.colors[1]!; ctx.globalAlpha *= 0.55; for (let x = -40; x < 44; x += 3.1) { if (part === 'seat') ctx.fillRect(x, -14, 0.6, 32); else ctx.fillRect(x * 0.8, -12, 0.6, 128); } ctx.restore(); } }),
};
