// Coats. The body and sleeves bend with him; below the waist the cloth is a separate sheet that swings (see cloth.ts).
import type { Curve, P, Pen } from '../art/pen';
import { INK, mix, SHADOW, tone, type Tone } from '../art/color';
import { crease, fingers, fringe, fur, grime, ink, stain, stud } from './brush';
import { Costume, type Painter } from './costume';
import { sleeveFolds, sleeveInk, sleeveShape } from './shirts';

export interface CoatCut {
  /** Hem, trunk space: 0 is the hip, 100 the ground. Under 20 it is a jacket without skirts. */
  length: number;
  lapel: 'notch' | 'wide' | 'shawl' | 'point' | 'none';
  cuff: 'plain' | 'turned' | 'braid' | 'fur' | 'fringe';
  gloss?: number;
  /** 0-1. Over 0.7 the hem is in rags. */
  wear: number;
  /** Braid along every edge. */
  edge?: string;
  buttons?: 'row' | 'double' | 'none';
  pockets?: boolean;
  pattern?: (pen: Pen, area: Curve, part: 'trunk' | 'arm' | 'skirt') => void;
  /** How far apart the fronts hang, 0 nearly closed, 1 wide open. */
  open?: number;
  /** Tails instead of a full skirt. */
  tails?: boolean;
  after?: (c: Costume, cloth: Tone, lining: Tone, trim: Tone) => void;
}

const inTrunk = (c: Costume) => { const b = c.body.trunk; return (u: number, y: number, dx = 0): [number, number] => [b.at(u, y)[0] + dx, y]; };

/** The two fronts of an open coat on the trunk. */
function fronts(c: Costume, cut: CoatCut): { near: P[]; far: P[]; edgeN: P[]; edgeF: P[] } {
  const b = c.body.trunk;
  const at = inTrunk(c);
  const [mx] = b.middle(-74);
  const o = cut.open ?? 0.6;
  const end = cut.length < 20 ? cut.length : 4;
  const u = (closed: number, wide: number): number => closed + (wide - closed) * o;
  const edgeN: P[] = [[mx - 6.8, -78], at(u(0.52, 0.45), -63), at(u(0.6, 0.47), -48), at(u(0.62, 0.45), -34), at(u(0.6, 0.36), -18), at(u(0.56, 0.27), -5), at(u(0.52, 0.2), end)];
  const edgeF: P[] = [[mx + 5.4, -78], at(u(0.8, 0.86), -63), at(u(0.72, 0.87), -48), at(u(0.72, 0.88), -34), at(u(0.76, 0.93), -18), at(u(0.8, 0.98), -5), at(u(0.84, 1.02), end)];
  const e = (y: number): number => (y < -56 ? 1.7 : y < -30 ? 2.2 : 2.7);
  const ys = [-77.5, -74.5, -71, -67, -59, -49, -39, -29, -20, -11, -3, end].filter((y, i, all) => i === 0 || y > all[i - 1]!);
  const near: P[] = [[b.back(-84) - 2.6, -85, 1], [edgeN[0]![0], edgeN[0]![1], 1], ...edgeN.slice(1, -1), [edgeN[6]![0], end, 1], ...[...ys].reverse().map((y): P => [b.back(y, e(y)), y, y === end ? 1 : 0])];
  const far: P[] = [[b.front(-82) + 1.8, -82, 1], ...ys.map((y): P => [b.front(y, e(y)), y, y === end ? 1 : 0]), [edgeF[6]![0], end, 1], ...[...edgeF.slice(1, -1)].reverse(), [edgeF[0]![0], edgeF[0]![1], 1]];
  return { near, far, edgeN, edgeF };
}

export function paintCoat(c: Costume, colors: string[], cut: CoatCut): void {
  const t = tone(colors[0]!, cut.gloss ?? 0);
  const lining = tone(colors[1] ?? colors[0]!);
  const trim = tone(colors[2] ?? '#5b3d27', 0.5);
  const pen = c.pen('trunk', 'coat');
  const b = c.body.trunk;
  const at = inTrunk(c);
  const { near, far, edgeN, edgeF } = fronts(c, cut);
  const N = pen.curve(near);
  const F = pen.curve(far);
  const skirted = cut.length >= 20;
  const end = skirted ? 4 : cut.length;
  // What the coat throws on the clothes under it.
  pen.fill([...edgeN.map(([x, y]): P => [x - 1, y]), ...[...edgeN].reverse().map(([x, y]): P => [x + (y > -70 ? 3.6 : 1), y + 1])], '#1d1018', 0.5);
  pen.fill([...edgeF.map(([x, y]): P => [x + 1, y]), ...[...edgeF].reverse().map(([x, y]): P => [x - (y > -70 ? 1.6 : 0.4), y + 1])], '#1d1018', 0.42);
  for (const [shape, isNear] of [[F, false], [N, true]] as const) {
    pen.fill(shape, t.base);
    cut.pattern && pen.inside(shape, () => cut.pattern!(pen, shape, 'trunk'));
    pen.inside(shape, () => {
      if (isNear) {
        const edge = ([[0.02, -90], [0.03, -76], [0.14, -66], [0.31, -56], [0.31, -50], [0.3, -36], [0.29, -22], [0.24, -8], [0.24, 20]] as const).map(([u, y]) => at(u, y));
        pen.fill(fingers(edge, [{ at: -53, reach: 6.4, drop: 6, w: 2.2 }, { at: -44, reach: 5, drop: 4, w: 2.3 }, { at: -27, reach: 5.6, drop: 2, w: 2.2 }, { at: -15, reach: 4, drop: -3, w: 2 }], -48), t.shade);
        pen.fill([[-48, -90, 1], [b.at(-0.1, -80)[0], -90, 1], at(-0.02, -68), at(0.16, -54), at(0.13, -36), at(0.14, -18), at(0.12, 20), [-48, 20, 1]], t.deep, 0.8);
        crease(pen, [at(0.44, -30), at(0.36, -26), at(0.3, -26.6)], t, 1.8, 1, { line: 0.7, lit: 0.6 });
        crease(pen, [at(0.41, -20), at(0.34, -15), at(0.25, -13)], t, 1.8, 1, { line: 0.7 });
      } else {
        crease(pen, [at(1.02, -62), at(0.95, -56), at(0.9, -48)], t, 1.8, 1, { line: 0.7, lit: 0.6 });
        crease(pen, [at(1.06, -34), at(0.98, -28), at(0.94, -20)], t, 1.6, 1, { line: 0.65 });
      }
      pen.crescent(shape, t.rim, -0.8, 0.6, 0.6);
    });
    if (cut.edge) pen.line((isNear ? edgeN : edgeF).map(([x, y]): P => [x + (isNear ? -0.8 : 0.8), y]), 1.4, { color: cut.edge, taper: [0.9, 0.9], wobble: 0 });
    else pen.stitch((isNear ? edgeN : edgeF).map(([x, y]): P => [x + (isNear ? -1.5 : 1.4), y]), t.light, 1, 0.9, 0.36);
    ink(pen, shape, 2, { color: t.line, keep: (x, y) => (y < -80.4 || (skirted && y > end - 1.4) ? 0 : x < b.back(-70) + 2 && y < -66 && y > -75 ? 0.8 : 1) });
  }
  if (cut.pockets) {
    const p: P[] = [at(0.17, -6), at(0.27, -6.6), at(0.26, -2.4), at(0.17, -1.6)].map(([x, y]): P => [x, y, 1]);
    pen.inside(N, () => { pen.form(p, t, { depth: 0.9, outline: 0.9 }); });
  }
  lapels(c, pen, t, lining, cut, edgeN, edgeF);
  if (cut.buttons !== 'none') for (const y of cut.buttons === 'double' ? [-52, -43, -34, -25] : [-44, -34, -24]) {
    const i = edgeN.findIndex(([, yy]) => yy >= y); const p = edgeN[i - 1]!; const q = edgeN[i]!; const k = (y - p[1]) / (q[1] - p[1]);
    stud(pen, p[0] + (q[0] - p[0]) * k - 3, y, 1.15, trim, 0.42);
    if (cut.buttons === 'double') stud(pen, p[0] + (q[0] - p[0]) * k - 7.4, y + 0.6, 1.15, trim, 0.42);
  }
  if (cut.wear > 0.3) { pen.inside(N, () => { stain(pen, at(0.3, -44)[0], -44, 5, t.deep, 0.12 * cut.wear); stain(pen, at(0.26, -10)[0], -10, 5, '#b59a6b', 0.12 * cut.wear); }); grime(pen, N, { x: -30, y: -40, w: 40, h: 46 }, '#b59a6b', 60 * cut.wear); }
  for (const side of ['F', 'N'] as const) coatSleeve(c, side, t, lining, trim, cut);
  if (skirted) skirts(c, t, lining, trim, cut);
  cut.after?.(c, t, lining, trim);
}

function lapels(c: Costume, pen: Pen, t: Tone, lining: Tone, cut: CoatCut, edgeN: P[], edgeF: P[]): void {
  if (cut.lapel === 'none') return;
  const b = c.body.trunk;
  const [nx, fx] = [b.back(-82) - 2.4, b.front(-82) + 2.2];
  const e0 = edgeN[0]!; const f0 = edgeF[0]!;
  const satin = cut.lapel === 'shawl' ? { ...lining, base: mix(lining.base, t.base, 0.25) } : t;
  const wide = cut.lapel === 'wide' ? 1.6 : 0;
  const roll = edgeN[3]!; const rollF = edgeF[3]!;
  const nearL: P[] = cut.lapel === 'shawl'
    ? [[nx + 1, -88, 1], [e0[0], e0[1] - 1.4], [edgeN[1]![0], -63], [edgeN[2]![0], -48], [roll[0], -33, 1], [edgeN[2]![0] - 6.6, -47], [edgeN[1]![0] - 8.6, -62], [nx - 3, -76]]
    : [[e0[0] - 2.4, -75.4, 1], [e0[0], -77.4], [edgeN[1]![0], -63], [edgeN[2]![0], -48], [roll[0] + 0.4, -33.4, 1], [edgeN[2]![0] - 5.4 - wide, -47.4], [edgeN[1]![0] - 9 - wide, -63.4, 1], [edgeN[1]![0] - 5.6, -65.4], [e0[0] - 7.4, -71, 1]];
  const farL: P[] = [[f0[0] + 1.6, -75.4, 1], [f0[0], -77.4], [edgeF[1]![0], -63], [edgeF[2]![0], -48], [rollF[0] - 0.4, -34, 1], [edgeF[2]![0] + 3 + wide * 0.6, -48], [edgeF[1]![0] + 5.6 + wide, -64, 1], [edgeF[1]![0] + 3.2, -66], [f0[0] + 6.2, -71, 1]];
  for (const [l, isNear] of [[farL, false], [nearL, true]] as const) {
    pen.fill(l.map(([x, y, k]): P => [x - (isNear ? 1.6 : 0.8), y + 1.8, k ?? 0]), t.deep, 0.75);
    pen.form(l, satin, { depth: isNear ? 2 : 0.8, core: isNear ? 0.7 : 0, outline: 0, rim: 0.8 });
    if (cut.edge) pen.line(pen.curve([...l, l[0]!], false), 1, { color: cut.edge, taper: [0.9, 0.9] });
    ink(pen, l, 1.35, { color: t.line });
  }
  if (cut.lapel === 'shawl') return;
  // Collar, falling from the neck over the top of the lapels.
  const colN: P[] = [[nx, -88.6, 1], [e0[0] - 2.6, -81.6], [e0[0] - 1.2, -76.4, 1], [e0[0] - 6.6, -70.6 + wide, 1], [nx - 3.4, -74.6], [nx - 3.6, -80, 1]];
  const colF: P[] = [[fx, -87.6, 1], [f0[0] + 1.6, -81.4], [f0[0] + 0.8, -76.4, 1], [f0[0] + 5.8, -71 + wide, 1], [fx + 4, -75], [fx + 2.8, -80, 1]];
  for (const [l, isNear] of [[colF, false], [colN, true]] as const) { pen.form(l, t, { depth: isNear ? 2 : 0.8, core: isNear ? 0.8 : 0, outline: 0, rim: 0.8 }); if (cut.edge) pen.line(pen.curve(l.slice(1, 5), false), 1, { color: cut.edge, taper: [0.9, 0.9] }); ink(pen, l, 1.35, { color: t.line }); }
}

function coatSleeve(c: Costume, side: 'N' | 'F', cloth: Tone, lining: Tone, trim: Tone, cut: CoatCut): void {
  const pen = c.pen(`arm${side}`, 'coat');
  const { arm: a } = c.body;
  const t = side === 'F' ? { ...cloth, base: mix(cloth.base, SHADOW, 0.08) } : cloth;
  const shape = pen.curve(sleeveShape(c, 2.4, 65, 0.8));
  pen.fill(shape, t.base);
  if (cut.pattern) pen.inside(shape, () => cut.pattern!(pen, shape, 'arm'));
  sleeveFolds(pen, c, shape, t, 65);
  grime(pen, shape, { x: -14, y: 28, w: 28, h: 36 }, '#b59a6b', 30 * cut.wear);
  if (cut.wear > 0.75 && side === 'N') {
    const p = tone(mix(cloth.base, '#8a7a5c', 0.45));
    pen.inside(shape, () => { const patch: P[] = [[a.at(0.08, 0)[0], 31, 1], [a.at(0.62, 0)[0], 30, 1], [a.at(0.64, 0)[0], 42, 1], [a.at(0.1, 0)[0], 43, 1]]; pen.form(patch, p, { depth: 1.4, outline: 0.8 }); pen.stitch([...patch, patch[0]!], '#d9c9a5', 1.1, 1, 0.55); });
  }
  if (cut.cuff === 'fringe') fringe(pen, [a.at(0.02, 10), a.at(-0.06, 24), a.at(-0.04, 38), a.at(0, 54), a.at(0.02, 64)], 9, t, { gap: 1.5, dx: -2.4 });
  ink(pen, shape, 1.9, { color: t.line, keep: sleeveInk });
  // Hem or cuff, a little wider than the shirt under it.
  const cuffAt = (y0: number, y1: number, e: number): P[] => [[a.back(y0) - e, y0 + 0.8, 1], [a.at(0.5, y0)[0], y0 + 2], [a.front(y0) + e, y0, 1], [a.front(y1) + e + 0.5, y1, 1], [a.at(0.5, y1)[0], y1 + 2.2], [a.back(y1) - e - 0.5, y1 + 0.8, 1]];
  if (cut.cuff === 'turned' || cut.cuff === 'braid') {
    const cuff = cuffAt(53.4, 65.4, 3.4);
    const ct = cut.cuff === 'braid' ? { ...t, base: mix(t.base, lining.base, 0.25) } : t;
    pen.form(cuff, ct, { depth: 2.8, core: 1.1, outline: 1.5, rim: 0.7 });
    if (cut.edge ?? cut.cuff === 'braid') { const g = cut.edge ?? trim.base; pen.line([a.at(-0.2, 55.4), a.at(0.5, 57), a.at(1.2, 55)], 1.1, { color: g, taper: [0.9, 0.9] }); pen.line([a.at(-0.2, 58), a.at(0.5, 54.6), a.at(1.2, 57.4)], 0.8, { color: g, taper: [0.9, 0.9] }); }
    for (const y of [57.4, 62]) stud(pen, a.at(0.14, y)[0], y + 0.8, 1, trim, 0.4);
  } else if (cut.cuff === 'fur') {
    const f = tone(trim.base);
    pen.form(cuffAt(56, 65, 3.4), f, { depth: 2.6, outline: 0 });
    fur(pen, [[a.back(56) - 3.4, 57], [a.at(0.5, 0)[0], 58.4], [a.front(56) + 3.4, 56.4]], 4, f, { gap: 1.3, w: 2.4, side: -1, lean: 0.2, droop: 2 });
    fur(pen, [[a.back(65) - 4, 64], [a.at(0.5, 0)[0], 66], [a.front(65) + 4, 63.6]], 4, f, { gap: 1.3, w: 2.4, side: -1, lean: 0.2, droop: 2 });
  } else {
    pen.line([a.at(-0.18, 61.6), a.at(0.5, 63.4), a.at(1.18, 61.4)], 0.6, { color: t.line, alpha: 0.7 });
    if (cut.edge) pen.line([a.at(-0.2, 63.6), a.at(0.5, 65.4), a.at(1.2, 63.4)], 1.2, { color: cut.edge, taper: [0.9, 0.9] });
  }
}

/** Ragged or straight hem from `a` to `b`. */
function hem(pen: Pen, a: [number, number], b: [number, number], torn: number): P[] {
  const n = Math.round(Math.abs(b[0] - a[0]) / (torn > 0.5 ? 2.6 : 6)) + 1;
  return Array.from({ length: n + 1 }, (_, i): P => { const k = i / n; const x = a[0] + (b[0] - a[0]) * k; const y = a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 1.6; return torn > 0.5 ? [x + pen.rng.range(-0.8, 0.8), y + (i % 2 ? -1 : 1) * pen.rng.range(0.4, 4.6) * torn, 1] : [x, y + Math.sin(k * 9) * 0.9, i === 0 || i === n ? 1 : 0]; });
}

function skirts(c: Costume, t: Tone, lining: Tone, trim: Tone, cut: CoatCut): void {
  const b = c.body.trunk;
  const at = inTrunk(c);
  const L = cut.length;
  const k = L / 80;
  const torn = cut.wear > 0.7 ? (cut.wear - 0.4) : 0;
  c.hang.coat = L;
  const [bx, fx] = [b.back(-6) - 2.7, b.front(-6) + 2.7];
  // Behind the legs: the lining, in shadow.
  {
    const pen = c.pen('skirtB', 'coat');
    const low = cut.tails ? L + 6 : L + 1;
    const s = pen.curve([[bx + 1, -16, 1], [fx - 1, -16, 1], [fx + 5 * k, 16], [fx + 11 * k, L * 0.6], ...hem(pen, [fx + 16 * k, L - 2], [bx - 21 * k, low], torn), [bx - 13 * k, L * 0.55], [bx - 5 * k, 14]]);
    const l = { ...lining, base: mix(lining.base, SHADOW, 0.3) };
    pen.fill(s, l.base);
    pen.inside(s, () => {
      cut.pattern?.(pen, s, 'skirt');
      pen.fill([[-50, -20, 1], [50, -20, 1], [34, 16], [16, 34], [6, 60], [0, L * 0.92], [-9, 58], [-22, 34], [-50, 20, 1]], l.deep, 0.75);
      for (const [x, l2, w] of [[-20, 1, 3.4], [-10, 0.9, 2.8], [3, 1, 3], [14, 0.86, 2.6], [24, 1, 2.6]] as const) crease(pen, [[x * 0.6, 4], [x * 0.92, L * 0.5], [x * 1.18, L * l2]], l, w, 1, { line: 0.8, peak: 0.7 });
    });
    if (cut.edge) pen.line(s.pts.length ? [[bx - 20 * k, low - 1.6], [0, L], [fx + 15 * k, L - 3.4]] : [], 1.2, { color: mix(cut.edge, SHADOW, 0.3), taper: [0.9, 0.9] });
    ink(pen, s, 2, { color: t.line, keep: (_, y) => (y < -14 ? 0 : 1) });
  }
  // The far front.
  {
    const pen = c.pen('skirtF', 'coat');
    const top = at(0.92, -14);
    const s = pen.curve([[top[0], -15, 1], [fx - 0.4, -15, 1], [fx + 2.4, 4], [fx + 10 * k, L * 0.52], ...hem(pen, [fx + 17 * k, L - 5], [fx - 0.5 + 3 * k, L - 2], torn), [fx - 4 + 2 * k, L * 0.55], [at(0.99, 2)[0], 4]]);
    pen.fill(s, t.base);
    pen.inside(s, () => { cut.pattern?.(pen, s, 'skirt'); crease(pen, [[fx - 1, 0], [fx + 2 * k, L * 0.45], [fx + 5 * k, L]], t, 3, 1, { line: 0.8, peak: 0.6, lit: 0.8 }); pen.fill([[fx - 12, -20, 1], [fx - 2.6, -20, 1], [fx - 2, L * 0.5], [fx + 1, L + 4, 1], [fx - 12, L + 4, 1]], t.shade, 0.8); });
    if (cut.edge) pen.line([[at(0.99, 2)[0] + 0.9, 2], [fx - 3 + 2 * k, L * 0.55], [fx + 0.6 + 3 * k, L - 3]], 1.4, { color: cut.edge, taper: [0.9, 0.9] });
    grime(pen, s, { x: 0, y: L * 0.5, w: 46, h: L * 0.5 }, '#b59a6b', 60 * cut.wear);
    ink(pen, s, 1.9, { color: t.line, keep: (_, y) => (y < -8 ? 0 : 1) });
  }
  // The near front, swept back behind the holster.
  if (cut.tails) return;
  const pen = c.pen('skirtN', 'coat');
  const u = 0.27 - (1 - (cut.open ?? 0.6)) * -0.12;
  const x0 = at(u, -5)[0];
  const front = (y: number): number => x0 + 0.6 - y * 0.05 + Math.sin((y / L) * Math.PI) * 1.8;
  const s = pen.curve([[at(0.3, -12)[0], -12, 1], [front(4), 4], [front(L * 0.4), L * 0.4], [front(L * 0.75), L * 0.75], ...hem(pen, [front(L), L], [bx - 22 * k, L + 3], torn), [bx - 14 * k, L * 0.58], [bx - 5.6 * k, L * 0.22], [bx, -2], [b.back(-12) - 2.6, -12, 1]]);
  pen.fill(s, t.base);
  pen.inside(s, () => {
    cut.pattern?.(pen, s, 'skirt');
    pen.fill([[-60, -20, 1], [b.at(0.17, 0)[0], -20, 1], [b.at(0.13, 0)[0], L * 0.3], [bx - 5 * k, L * 0.7], [bx - 9 * k, L + 8, 1], [-60, L + 8, 1]], t.shade);
    crease(pen, [[x0 - 6, -6], [x0 - 8 - 2 * k, L * 0.4], [x0 - 9 - 5 * k, L * 0.98]], t, 4.2, 1, { line: 0.95, peak: 0.6, lit: 1.1 });
    crease(pen, [[x0 - 2.6, 6], [x0 - 3.4, L * 0.5], [x0 - 4.4 - k, L * 0.95]], t, 2.6, 1, { line: 0.75, peak: 0.6, lit: 0.8 });
    crease(pen, [[bx + 3, -4], [bx - 5 * k, L * 0.4], [bx - 13 * k, L]], t, 3.4, 1, { line: 0.85, peak: 0.6 });
    pen.fill([[-60, -20, 1], [bx + 1.6, -20, 1], [bx - 4 * k, L * 0.34], [bx - 15 * k, L + 8, 1], [-60, L + 8, 1]], t.deep, 0.75);
    if (cut.pockets) pen.form([[x0 - 9, 5, 1], [x0 - 1.4, 4.4, 1], [x0 - 1.6, 8.6, 1], [x0 - 9.2, 9.4, 1]], t, { depth: 1, outline: 0.9 });
    pen.crescent(s, t.rim, -0.8, 0.2, 0.55);
    if (cut.wear > 0.4) stain(pen, bx, L * 0.7, 8, '#3a2a1c', 0.12);
  });
  if (cut.edge) pen.line([[front(0) - 1, 0], [front(L * 0.5) - 1, L * 0.5], [front(L) - 1, L - 1.6], [bx - 20 * k, L + 0.8]], 1.6, { color: cut.edge, taper: [0.9, 0.9] });
  else pen.stitch([[front(0) - 1.4, 0], [front(L * 0.5) - 1.4, L * 0.5], [front(L) - 1.4, L - 2]], t.light, 1.1, 1, 0.4);
  grime(pen, s, { x: -46, y: L * 0.4, w: 60, h: L * 0.62 }, '#b59a6b', 60 + 120 * cut.wear);
  ink(pen, s, 2.05, { color: t.line, keep: (_, y) => (y < -8 ? 0 : Math.min(1, (y + 8) / 6)) });
}

/** A turned-up or fur collar that stands in front of the jaw. */
function highCollar(c: Costume, t: Tone, h: number, o: { fur?: Tone; edge?: string } = {}): void {
  const pen = c.pen('collar', 'coat');
  const b = c.body.trunk;
  const [nx, fx] = [b.back(-82) - 3.4, b.front(-82) + 3.4];
  const [mx] = b.middle(-74);
  const near: P[] = [[nx - 1.6, -84 - h, 1], [nx + 5, -82 - h * 0.7], [mx - 4.6, -77 - h * 0.2], [mx - 3.6, -73, 1], [mx - 9.6, -68.6], [nx - 5.6, -73], [nx - 4.4, -80]];
  const far: P[] = [[fx + 1.4, -83 - h * 0.7, 1], [mx + 5.4, -78 - h * 0.2], [mx + 3.6, -73, 1], [mx + 8.4, -69.4], [fx + 4.6, -74], [fx + 3.4, -80]];
  for (const l of [far, near]) {
    pen.form(l, t, { depth: l === near ? 3 : 1, core: l === near ? 1.2 : 0, outline: 1.6, rim: 0.8 });
    if (o.edge) pen.line(l.slice(0, 4), 1.3, { color: o.edge, taper: [0.8, 0.8] });
  }
  if (o.fur) for (const l of [far, near]) { const f = l as P[]; fur(pen, [f[0]!, f[1]!, f[2]!, f[3]!], 6.5, o.fur, { gap: 1.2, w: 3, side: 1, lean: 0.5, droop: 1 }); fur(pen, [f[f.length - 1]!, f[f.length - 2]!, f[f.length - 3]!, f[3]!], 6.5, o.fur, { gap: 1.2, w: 3, side: -1, lean: 0.4, droop: 2 }); }
}

/** Fur all over: rows of tufts, bottom row first. */
const pelt = (t: Tone, gap = 6) => (pen: Pen, _area: Curve, part: 'trunk' | 'arm' | 'skirt'): void => {
  const [x0, x1, y0, y1] = part === 'trunk' ? [-32, 34, -84, 20] : part === 'arm' ? [-15, 15, -8, 70] : [-44, 46, -14, 70];
  for (let y = y1; y > y0; y -= gap) fur(pen, [[x0, y], [(x0 + x1) / 2, y + 1], [x1, y]], 7, t, { gap: 2.4, w: 3.2, side: -1, lean: 0.15, droop: 5, outline: 0.5 });
};

function serape(c: Costume, colors: string[]): void {
  const t = tone(colors[0]!); const s2 = tone(colors[1]!); const s3 = tone(colors[2]!);
  const bands: [number, number, Tone][] = [[-62, 3.4, s2], [-57, 1.2, s3], [-46, 5.4, s2], [-39.6, 1.2, s3], [-37, 1.2, s3], [-26, 5.4, s2], [-19, 1.4, s3], [-12, 3.2, s2]];
  const stripe = (pen: Pen, dy: number, x0: number, x1: number, sag: number): void => { for (const [y, h, col] of bands) pen.fill([[x0, y + dy, 1], [(x0 + x1) / 2, y + dy + sag], [x1, y + dy, 1], [x1, y + dy + h, 1], [(x0 + x1) / 2, y + dy + h + sag], [x0, y + dy + h, 1]], col.base); };
  const b = c.body.trunk; const pen = c.pen('trunk', 'coat'); const [mx] = b.middle(-60);
  const e = (y: number): number => 1.8 + Math.max(0, (y + 60) / 14);
  const shape = pen.curve([[b.back(-82) - 1.6, -84, 1], [mx - 3, -76], [mx + 0.4, -66, 1], [mx + 4, -77], [b.front(-82) + 1.6, -83, 1], ...[-77.5, -74.5, -71, -66, -56, -44, -32, -22].map((y): P => [b.front(y, e(y)), y]), [b.front(-14, 5.6), -14, 1], [mx + 3, -4], [mx - 3, -1, 1], [-10, -5], [b.back(-13, 5.4), -11, 1], ...[-22, -32, -44, -56, -66, -71, -74.5, -77.5].map((y): P => [b.back(y, e(y)), y])]);
  pen.fill(shape, t.base);
  pen.inside(shape, () => {
    stripe(pen, 0, -40, 42, 6);
    pen.fill([[-48, -90, 1], [-10, -90, 1], [-6, -66], [-10, -48], [-5, -30], [-9, -14], [-6, 4, 1], [-48, 4, 1]], '#241527', 0.36);
    for (const [x0, y0, x1, y1, w] of [[-3, -72, -8, -30, 4], [2, -66, 1, -16, 3.6], [9, -72, 14, -34, 3], [16, -66, 21, -30, 2.6], [-12, -60, -16, -24, 3]] as const) { const line: P[] = [[x0, y0], [(x0 + x1) / 2 - 1, (y0 + y1) / 2], [x1, y1]]; pen.fill(pen.curve([...line, [(x0 + x1) / 2 + w, (y0 + y1) / 2 + 2]]), '#241527', 0.34); pen.line(line, 0.85, { color: t.line, taper: [0.4, 0.05] }); }
  });
  fringe(pen, [[b.back(-13, 5), -11], [-10, -5], [mx - 3, -1], [mx + 3, -4], [b.front(-14, 5.4), -14]], 6, s3, { gap: 1.6 });
  ink(pen, shape, 2, { color: t.line, keep: (_, y) => (y < -81 ? 0 : 1) });
  for (const side of ['F', 'N'] as const) {
    const p = c.pen(`arm${side}`, 'coat');
    const { arm: a } = c.body; const dark = side === 'F';
    const s = p.curve([[a.back(2) - 2.4, 2], [a.back(-4) + 1, -5], [-1, -5.8], [4, -4.2], [a.front(1) - 0.2, 1], [a.front(12) + 1.6, 12], [a.front(26) + 4, 26], [a.front(40) + 5.6, 39, 1], [0, 45], [a.back(40) - 6, 42, 1], [a.back(24) - 4.6, 24], [a.back(12) - 3, 12]]);
    p.fill(s, t.base);
    p.inside(s, () => { stripe(p, 70, -24, 24, 2); p.fill([[-30, -14, 1], [-2.4, -14, 1], [-1, 6], [-4, 20], [-2, 34], [-3, 50, 1], [-30, 50, 1]], '#241527', dark ? 0.5 : 0.36); crease(p, [[2, 0], [4, 18], [3.4, 42]], t, 2.6, 1, { alpha: 0.7 }); crease(p, [[-5, 8], [-6, 24], [-7, 42]], t, 2.6, 1, { alpha: 0.7 }); if (dark) p.fill(s, '#241527', 0.14); });
    fringe(p, [[a.back(40) - 5.6, 41.6], [0, 44.6], [a.front(40) + 5.2, 38.8]], 6, s3, { gap: 1.6 });
    ink(p, s, 1.9, { color: t.line, keep: sleeveInk });
  }
  // The folds that lie round his neck.
  const n = c.pen('collar', 'coat');
  for (const [y, w, col] of [[-82, 5.4, t], [-78, 6, s2], [-73.6, 6, t]] as const) { const k = (y + 86) * 0.55; n.form([[-9 - k, y - 1], [-2, y + 3.6], [mx - 1, y + 4.8], [12 + k * 0.6, y - 0.6], [12.6 + k * 0.6, y + w * 0.6], [mx, y + w + 5], [-3, y + w + 3.6], [-9.6 - k, y + w * 0.7]], col, { depth: 2.4, core: 1, outline: 1.4 }); }
}

export const COATS: Record<string, Painter> = {
  mantle: (c, i) => {
    const t = tone(i.colors[0]!); const under = tone(i.colors[1]!); const m = tone(i.colors[2]!, 0.7);
    const b = c.body.trunk; const [mx] = b.middle(-72); const at = inTrunk(c);
    const pen = c.pen('trunk', 'mantle');
    const cape = pen.curve([[b.back(-84) - 2.6, -86, 1], [mx - 4, -79], [mx + 5, -72], [at(0.86, -62)[0], -62, 1], [at(0.66, 0)[0], -48], [at(0.52, 0)[0], -30], ...hem(pen, [at(0.4, 0)[0], -14], [b.back(-12, 5), -8], 0.8), ...[-24, -40, -56, -66, -71, -74.5, -77.5].map((y): P => [b.back(y, 2 + Math.max(0, (y + 60) / 16)), y])]);
    pen.fill({ closed: true, pts: cape.pts.map((p) => ({ x: p.x + 1.6, y: p.y + 2.2 })) }, '#1d1018', 0.45);
    pen.form(cape, t, { depth: 6, outline: 2 });
    pen.inside(cape, () => { for (const [x0, y0, x1, y1, w] of [[12, -66, 3, -30, 3.4], [6, -72, -4, -22, 4], [-2, -76, -12, -16, 4.4], [-10, -74, -20, -18, 3.4]] as const) crease(pen, [[x0, y0], [(x0 + x1) / 2 - 2, (y0 + y1) / 2 + 4], [x1, y1]], t, w, 1, { line: 0.9, lit: 1, peak: 0.6 }); });
    grime(pen, cape, { x: -34, y: -40, w: 50, h: 36 }, '#b59a6b', 70);
    const arm = c.pen('armN', 'mantle'); const { arm: a } = c.body;
    const s = arm.curve([[a.back(2) - 1.8, 2], [a.back(-4) + 1.6, -4], [-2, -5.6], [3.4, -4.4], [a.front(1), 1], [a.front(14) + 2.4, 14], [a.front(32) + 5, 32], ...hem(arm, [a.front(50) + 7, 50], [a.back(50) - 8, 54], 0.8), [a.back(32) - 6, 32], [a.back(14) - 3.6, 14]]);
    arm.fill(s, t.base);
    arm.inside(s, () => { arm.fill([[-40, -14, 1], [-5, -14, 1], [-4, 10], [-8, 30], [-6, 60, 1], [-40, 60, 1]], t.shade); arm.fill([[-40, -14, 1], [-9, -14, 1], [-9, 10], [-14, 30], [-13, 60, 1], [-40, 60, 1]], t.deep, 0.8); crease(arm, [[2, -1], [4, 20], [3, 52]], t, 4, 1, { lit: 1, peak: 0.6 }); crease(arm, [[7, 6], [10, 26], [10, 50]], t, 2.8, 1, { peak: 0.6 }); crease(arm, [[-6, 8], [-9, 28], [-11, 52]], t, 3, 1, { peak: 0.6 }); });
    ink(arm, s, 2, { color: t.line, keep: sleeveInk });
    // Wound once round the neck and pinned with copper.
    const n = c.pen('collar', 'mantle');
    for (const [y, col] of [[-85, under], [-79.6, t]] as const) { const k = (y + 88) * 0.5; n.form([[-10 - k, y - 1.4], [-2, y + 3.4], [mx - 1, y + 5], [14 + k * 0.5, y - 0.4], [14.4 + k * 0.5, y + 4], [mx, y + 11.6], [-3, y + 10.4], [-10.8 - k, y + 5.4]], col, { depth: 2.8, core: 1.1, outline: 1.6 }); }
    const p = c.pen('collar', 'clasp'); const [qx] = at(0.76, 0); stud(p, qx, -67, 2.7, m, 0.7); stud(p, qx, -67, 1.1, { ...m, base: m.deep }, 0.3); p.line([[qx - 1, -64], [qx - 3, -58]], 0.8, { color: m.line });
  },
  duster: (c, i) => paintCoat(c, i.colors, { length: 80, lapel: 'wide', cuff: 'plain', wear: 0.95, open: 0.75, pockets: true, gloss: Costume.variant(i) === 'black' ? 0.15 : 0 }),
  frock: (c, i) => { const wine = Costume.variant(i) === 'wine'; paintCoat(c, i.colors, { length: 50, lapel: 'notch', cuff: 'turned', wear: 0.1, open: 0.5, buttons: 'double', gloss: 0.15, ...(wine ? { edge: i.colors[2]!, lapel: 'shawl' as const } : {}) }); },
  jacket: (c, i) => { const denim = Costume.variant(i) === 'denim'; paintCoat(c, i.colors, { length: 5, lapel: 'point', cuff: 'plain', wear: denim ? 0.4 : 0.8, open: 0.55, pockets: false, after: (cc, t, _l, trim) => { const pen = cc.pen('trunk', 'jacket'); const b = cc.body.trunk; const p = (u: number, y: number): P => b.at(u, y); pen.form([p(0.2, -58), p(0.42, -57), p(0.42, -52), p(0.31, -49), p(0.2, -52.6)].map(([x, y]): P => [x, y, 1]), t, { depth: 0.9, outline: 0.9 }); stud(pen, p(0.31, 0)[0], -52, 1, trim, 0.4); pen.stitch([p(0.02, 1), p(0.2, 2), p(0.34, 2)], denim ? '#c08a3a' : t.light, 1.1, 0.9, 0.5); if (denim) for (const y of [-64, -36]) pen.stitch([p(0.08, y), p(0.26, y + 1), p(0.43, y)], '#c08a3a', 1.1, 0.9, 0.5); } }); },
  fur: (c, i) => { const t = tone(i.colors[0]!); paintCoat(c, [i.colors[0]!, i.colors[1]!, i.colors[1]!], { length: 48, lapel: 'none', cuff: 'fur', wear: 0.2, open: 0.6, buttons: 'none', pattern: pelt(t), after: (cc) => highCollar(cc, tone(i.colors[1]!), 1, { fur: tone(mix(i.colors[0]!, i.colors[1]!, 0.4)) }) }); },
  serape: (c, i) => serape(c, i.colors),
  caped: (c, i) => {
    const gold = i.colors[1]!;
    paintCoat(c, [i.colors[0]!, '#6b5a3a', i.colors[2]!], { length: 78, lapel: 'notch', cuff: 'braid', edge: gold, wear: 0.1, open: 0.55, buttons: 'double', gloss: 0.1, after: (cc, t) => {
      const b = cc.body.trunk; const pen = cc.pen('trunk', 'cape'); const [mx] = b.middle(-74);
      const cape = pen.curve([[b.back(-82) - 2.6, -83, 1], [mx - 7.4, -78], [mx - 9, -62], [mx - 12, -45, 1], [-14, -40], [b.back(-46, 2), -43, 1], ...[-59, -67, -71, -74.5, -77.5].map((y): P => [b.back(y, 2.3), y])]);
      pen.form(cape, t, { depth: 5, outline: 1.8 }); pen.line([[mx - 8.4, -77], [mx - 10, -62], [mx - 13, -46], [-14, -41.4], [b.back(-46, 1), -44.4]], 1.4, { color: gold, taper: [0.9, 0.9] });
      for (const side of ['F', 'N'] as const) { const p = cc.pen(`arm${side}`, 'cape'); const { arm: a } = cc.body; const s = p.curve([[a.back(2) - 3, 2], [a.back(-4) + 0.6, -5.2], [-1, -6], [4, -4.6], [a.front(1), 1], [a.front(12) + 2.2, 12], [a.front(26) + 5, 26, 1], [0, 31], [a.back(26) - 5.4, 29, 1], [a.back(12) - 4, 13]]); p.fill(s, t.base); p.inside(s, () => { p.fill([[-30, -14, 1], [-3, -14, 1], [-2, 8], [-4.6, 40, 1], [-30, 40, 1]], t.shade); p.fill([[-30, -14, 1], [-7.4, -14, 1], [-7, 8], [-10, 40, 1], [-30, 40, 1]], t.deep, 0.8); crease(p, [[1, 0], [2.4, 14], [2, 29]], t, 3, 1, { lit: 0.8 }); crease(p, [[6, 4], [8, 16], [8.6, 26]], t, 2, 1); }); p.line([[a.back(26) - 5, 27.6], [0, 29.4], [a.front(26) + 4.6, 24.6]], 1.4, { color: gold, taper: [0.9, 0.9] }); ink(p, s, 1.9, { color: t.line, keep: sleeveInk }); }
    } });
  },
  fringe: (c, i) => { const t = tone(i.colors[1]!); paintCoat(c, i.colors, { length: 5, lapel: 'point', cuff: 'fringe', wear: 0.5, open: 0.6, buttons: 'none', after: (cc) => { const pen = cc.pen('trunk', 'fringe'); const p = (u: number, y: number): P => cc.body.trunk.at(u, y); fringe(pen, [p(0.06, -58), p(0.22, -55), p(0.44, -59)], 12, t, { gap: 1.6 }); fringe(pen, [p(0.88, -60), p(1.02, -58)], 10, t, { gap: 1.5 }); fringe(pen, [p(-0.06, 4), p(0.14, 5), p(0.34, 4.6)], 10, t, { gap: 1.6 }); fringe(pen, [p(0.95, 4), p(1.06, 3.4)], 9, t, { gap: 1.5 }); } }); },
  bolero: (c, i) => { const g = i.colors[1]!; paintCoat(c, [i.colors[0]!, '#3a1c20', i.colors[2]!], { length: -30, lapel: 'none', cuff: 'braid', edge: g, wear: 0, open: 0.95, buttons: 'none', gloss: 0.15, after: (cc) => { const pen = cc.pen('trunk', 'bolero'); const p = (u: number, y: number): P => cc.body.trunk.at(u, y); for (const [u, y] of [[0.36, -60], [0.35, -50], [0.33, -40]] as const) { const [x] = p(u, y); pen.line([[x - 4, y + 2], [x - 2, y - 2.4], [x + 1, y], [x - 1, y + 2], [x - 2.6, y]], 0.85, { color: g }); stud(pen, x + 2, y + 2.6, 0.8, tone(g, 0.7), 0.3); } } }); },
  bounty: (c, i) => paintCoat(c, i.colors, { length: 76, lapel: 'wide', cuff: 'turned', wear: 1, open: 0.75, pockets: true, after: (cc, t, _l, trim) => {
    highCollar(cc, t, 5); const pen = cc.pen('skirtN', 'bounty'); const p = tone(mix(i.colors[0]!, '#8a6a42', 0.5));
    for (const [x, y, w, h] of [[-26, 34, 9, 10], [-20, 56, 7, 8]] as const) { const q: P[] = [[x, y, 1], [x + w, y - 1, 1], [x + w + 0.6, y + h, 1], [x - 0.6, y + h + 1, 1]]; pen.form(q, p, { depth: 1.4, outline: 0.9 }); pen.stitch([...q, q[0]!], '#d9c9a5', 1.2, 1.1, 0.6); }
    const tr = cc.pen('trunk', 'bounty'); const at = (u: number, y: number): P => cc.body.trunk.at(u, y);
    // Strips of old warrants, tucked in a row over the chest.
    for (let k = 0; k < 3; k++) { const [x] = at(0.2 + k * 0.075, -50); tr.form([[x, -56 + k, 1], [x + 2.4, -56 + k, 1], [x + 2.2, -47, 1], [x + 0.2, -46.4, 1]], tone('#d9c9a5'), { depth: 0.4, outline: 0.7 }); }
    tr.line([at(0.17, -53), at(0.32, -52), at(0.42, -52.4)], 2, { color: tone(i.colors[1]!).base }); stud(tr, at(0.42, 0)[0], -52.4, 1.1, trim, 0.4);
  } }),
  jackal: (c, i) => { const f = tone(i.colors[1]!); paintCoat(c, [i.colors[0]!, '#2a2320', i.colors[2]!], { length: 68, lapel: 'none', cuff: 'fur', wear: 1, open: 0.7, buttons: 'none', after: (cc, t) => {
    highCollar(cc, t, 5, { fur: f });
    for (const id of ['skirtN'] as const) { const pen = cc.pen(id, 'jackal'); fur(pen, [[-40, 66], [-26, 68], [-12, 67]], 7, f, { gap: 1.8, w: 2.8, side: -1, lean: 0.1, droop: 3 }); }
    const pen = cc.pen('trunk', 'jackal'); const bone = tone(i.colors[2]!, 0.3); const at = (u: number, y: number): P => cc.body.trunk.at(u, y);
    for (const y of [-52, -42, -32]) { const [x] = at(0.44, y); pen.line([[x - 5, y], [x + 1, y + 0.6]], 1.2, { color: tone('#8a5a34').base, taper: [0.9, 0.9] }); pen.form([[x - 1.6, y - 1.4], [x + 2, y - 0.6], [x + 5.4, y + 1.8, 1], [x + 1.6, y + 1.8], [x - 1.6, y + 1.2]], bone, { depth: 0.7, outline: 0.8 }); }
  } }); },
  undertaker: (c, i) => paintCoat(c, i.colors, { length: 66, lapel: 'shawl', cuff: 'turned', wear: 0, gloss: 0.4, tails: true, open: 0.35, buttons: 'double', after: (cc, t) => { highCollar(cc, t, 7.4); const pen = cc.pen('armN', 'band'); const { arm: a } = cc.body; pen.form([[a.back(16) - 3, 16, 1], [a.front(16) + 2.8, 15, 1], [a.front(24) + 2.8, 23, 1], [a.back(24) - 3, 24, 1]], tone('#0f0d11', 0.5), { depth: 2, outline: 1.1, rim: 0.5 }); } }),
  reckoning: (c, i) => paintCoat(c, i.colors, { length: 88, lapel: 'wide', cuff: 'turned', wear: 1, open: 0.8, buttons: 'none', after: (cc, t, lining, trim) => {
    highCollar(cc, t, 8);
    // The hem burns down to black; embers are still in it.
    for (const id of ['skirtN', 'skirtB', 'skirtF'] as const) { const pen = cc.pen(id, 'ash'); const { ctx } = pen; ctx.save(); ctx.globalCompositeOperation = 'source-atop'; const char: P[] = Array.from({ length: 23 }, (_, k): P => [-46 + k * 4.4, 66 + (k % 2 ? 7 : 0) + pen.rng.range(-5, 5), 1]); pen.fill([...char, [54, 110, 1], [-50, 110, 1]], lining.base, 0.9); for (let k = 0; k < 26; k++) { const x = pen.rng.range(-40, 34); const y = pen.rng.range(66, 90); pen.fill([[x - 0.6, y], [x, y - 0.7], [x + 0.6, y], [x, y + 0.7]], k % 3 ? trim.base : '#e8884a', 0.9); } ctx.restore(); }
    const pen = cc.pen('trunk', 'ash'); const at = (u: number, y: number): P => cc.body.trunk.at(u, y);
    // Nine tallies cut in the breast, one for each who came before.
    for (let k = 0; k < 9; k++) { const [x] = at(0.17 + k * 0.026 + (k > 4 ? 0.016 : 0), -52); pen.line([[x, -56], [x - 0.4, -49.6]], 0.8, { color: k === 8 ? trim.base : INK, taper: [0.8, 0.4] }); }
  } }),
};
