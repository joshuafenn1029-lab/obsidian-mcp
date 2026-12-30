// Trousers. The seat is part of the trunk, the legs hang under it: the thigh turns in the hip without a gap.
import type { Curve, P, Pen } from '../art/pen';
import { mix, SHADOW, tone, type Tone } from '../art/color';
import { crease, fingers, grime, ink, stain, stud } from './brush';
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
  work: (c, item) => { const worn = Costume.variant(item) === 'brown'; paintTrousers(c, item.colors, { thigh: 1.5, knee: 1.4, hem: 3.2, wear: worn ? 1 : 0.6, seam: 'plain', ...(worn ? { patch: '#7f6a4d', torn: true } : {}) }); },
  stripe: (c, item) => paintTrousers(c, item.colors, { thigh: 1, knee: 0.9, hem: 2.2, wear: 0.15, pressed: true, pattern: (pen, part) => { const { ctx } = pen; ctx.save(); ctx.fillStyle = item.colors[1]!; ctx.globalAlpha *= 0.55; for (let x = -40; x < 44; x += 3.1) { if (part === 'seat') ctx.fillRect(x, -14, 0.6, 32); else ctx.fillRect(x * 0.8, -12, 0.6, 128); } ctx.restore(); } }),
};
