// Shirts. Every one is the same cut (body, two sleeves, collar) with its own cloth, front and finish.
import type { Curve, P, Pen } from '../art/pen';
import { mix, SHADOW, tone, type Tone } from '../art/color';
import { crease, fingers, fringe, grime, ink, stain, stud } from './brush';
import { hull } from './body';
import { Costume, type Painter } from './costume';

/** Paints a pattern over the whole cloth. Called inside a clip; `along` is the region it is on. */
type Pattern = (pen: Pen, area: { x: number; y: number; w: number; h: number }, along: 'trunk' | 'arm') => void;

export interface ShirtCut {
  /** Rolled to below the elbow, or buttoned at the wrist. */
  sleeve: 'rolled' | 'cuffed' | 'full' | 'ruffled' | 'fringed' | 'tight';
  collar: 'point' | 'band' | 'none' | 'ruffle' | 'laced' | 'soft';
  /** How low the neck is open, trunk space. */
  open: number;
  front: 'placket' | 'bib' | 'henley' | 'laced' | 'plain' | 'ruffle';
  pattern?: Pattern;
  pocket?: boolean;
  /** 0-1: how tired it is. */
  wear: number;
  sheen?: number;
}

const YS = [-77.5, -74.5, -71, -67, -59, -49, -39, -29, -21, -14, -8] as const;

/** Body of the shirt: from the shoulders to under the belt. Also used by vests and coats to know where the cloth is. */
export function shirtShape(c: Costume, open: number, ease = 0.9): P[] {
  const b = c.body.trunk;
  const [mx, my] = b.middle(open);
  const room = (y: number): number => ease + (y > -30 && y < -9 ? Math.sin(((y + 30) / 21) * Math.PI) * 1.5 : 0) - (y > -10 ? 0.6 : 0);
  return hull(b, YS, room, [[b.back(-84) - 1.6, -84, 1], [b.back(-82) + 2, -81.4], [mx - 4.6, my - 7], [mx, my, 1], [mx + 3.4, my - 7], [b.front(-82) - 0.6, -81], [b.front(-84) + 1.4, -84, 1]]);
}

export function sleeveShape(c: Costume, ease: number, hem: number, puff = 0): P[] {
  const { arm: a } = c.body;
  const e = (y: number): number => ease * Math.min(1, 0.72 + y / 60) + puff * Math.sin(Math.min(1, Math.max(0, (y - 6) / (hem - 6))) * Math.PI) + (y > 30 && y < 42 ? 0.5 : 0);
  const ys = [8, 16, 24, 31, 37, 43, 51, 58, hem].filter((y, i, all) => y < hem - 3 || i === all.length - 1);
  // The cap stays inside the shoulder at the top and in front, and covers it behind: that is what hides the joint at every angle.
  // Up there it is no wider than the body, or the outline would jump from one to the other.
  const snug = Math.min(ease, 1.9) * 0.75;
  const top: P[] = [[a.back(2, snug), 2], [a.back(-4, snug) + 2.7, -3.1], [-2.2, -4.9], [3, -4], [a.front(1) - 0.6, 1]];
  return [...top, ...ys.map((y): P => [a.front(y, e(y)), y, y === hem ? 1 : 0]), ...[...ys].reverse().map((y): P => [a.back(y, e(y)), y, y === hem ? 1 : 0])];
}
/** Where the outline of a sleeve may be drawn: not over the shoulder. */
export const sleeveInk = (x: number, y: number): number => (x < 0 ? Math.min(1, Math.max(0, (y + 5) / 4)) : Math.min(1, Math.max(0, (y - 1) / 7)));

/** Shadow and folds every sleeve has: gathered at the shoulder, crushed at the elbow, slack above the cuff. */
export function sleeveFolds(pen: Pen, c: Costume, shape: Curve, t: Tone, hem: number, o: { seed?: number; soft?: number } = {}): void {
  const { arm: a } = c.body;
  const k = o.soft ?? 1;
  pen.inside(shape, () => {
    const edge = ([[0.4, -8], [0.33, 6], [0.3, 18], [0.28, 28], [0.34, 36], [0.3, 46], [0.33, 56], [0.36, hem + 2]] as const).map(([u, y]): [number, number] => a.at(u, y));
    pen.fill(fingers(edge.filter(([, y]) => y <= hem + 2), [
      { at: 9, reach: 5.6 * k, drop: 5.5, w: 2.6 }, { at: 22, reach: 4.6 * k, drop: 3.4, w: 2.1 }, { at: 31.5, reach: 7.6 * k, drop: 1.2, w: 2 }, { at: 37, reach: 8.6 * k, drop: -1.6, w: 1.9 }, { at: 43, reach: 6.4 * k, drop: -3.4, w: 2.1 }, { at: 53, reach: 6 * k, drop: 2.6, w: 2 },
    ].filter((f) => f.at < hem - 4), -26), t.shade);
    pen.fill([[-26, -10, 1], [a.back(-6) + 2.4, -10, 1], a.at(0.1, 6), a.at(0.12, 20), a.at(0.07, 32), a.at(0.13, 40), a.at(0.09, 52), a.at(0.12, hem + 2), [-26, hem + 2, 1]], t.deep, 0.75);
    // Creases in the light.
    crease(pen, [a.at(0.96, 27), a.at(0.74, 30.5), a.at(0.5, 31)], t, 1.9 * k, -1, { line: 0.7, lit: 0.8 });
    crease(pen, [a.at(1, 34), a.at(0.76, 35.6), a.at(0.56, 34.6)], t, 1.7 * k, -1, { line: 0.65 });
    if (hem > 50) crease(pen, [a.at(0.98, 41), a.at(0.8, 45), a.at(0.7, 51)], t, 1.7 * k, 1, { line: 0.65, lit: 0.7 });
    crease(pen, [a.at(0.92, 6), a.at(0.8, 12), a.at(0.78, 20)], t, 1.4 * k, 1, { line: 0.55 });
    // No light on the edge of the cap: it would draw the joint.
    pen.inside(pen.curve([[-30, 11, 1], [30, 11, 1], [30, 90, 1], [-30, 90, 1]]), () => pen.crescent(shape, t.rim, -0.8, 0.7, 0.7));
  });
}

function sleeve(c: Costume, side: 'N' | 'F', t: Tone, trim: Tone, cut: ShirtCut): void {
  const pen = c.pen(`arm${side}`, 'shirt');
  const { arm: a } = c.body;
  const dark = side === 'F' ? { ...t, base: mix(t.base, SHADOW, 0.06) } : t;
  const rolled = cut.sleeve === 'rolled';
  const hem = rolled ? 45 : 62;
  const ease = cut.sleeve === 'tight' ? 0.7 : 1.5;
  const puff = cut.sleeve === 'full' ? 3.4 : cut.sleeve === 'ruffled' ? 2.6 : cut.sleeve === 'tight' ? 0.2 : rolled ? 0.7 : 1.3;
  const shape = pen.curve(sleeveShape(c, ease, hem, puff));
  pen.fill(shape, dark.base);
  if (cut.pattern) pen.inside(shape, () => cut.pattern!(pen, { x: -22, y: -14, w: 44, h: 96 }, 'arm'));
  sleeveFolds(pen, c, shape, dark, hem, { soft: cut.sleeve === 'tight' ? 0.6 : 1 });
  if (cut.wear > 0.4) { pen.inside(shape, () => { stain(pen, a.at(0.24, 36)[0], 37, 4, trim.shade, 0.14); }); grime(pen, shape, { x: -14, y: 20, w: 28, h: hem - 20 }, '#6b5236', 34 * cut.wear); }
  ink(pen, shape, 1.75, { color: t.line, keep: sleeveInk });

  if (rolled) {
    // Two thick turns of cloth.
    const roll = (y: number, h: number, e: number): P[] => [[a.back(y) - e, y + 0.6], [a.at(0.5, y)[0], y + 1.6], [a.front(y) + e, y], [a.front(y) + e + 0.5, y + h * 0.5], [a.front(y) + e - 0.3, y + h], [a.at(0.5, y)[0], y + h + 1.6], [a.back(y) - e + 0.2, y + h + 0.7], [a.back(y) - e - 0.6, y + h * 0.55]];
    for (const [y, h, e] of [[42.5, 5.4, 2.3], [46.4, 5.6, 2.7]] as const) {
      const r = pen.curve(roll(y, h, e));
      pen.form(r, dark, { depth: 2.4, core: 0.9, rim: 0.6, outline: 0 });
      pen.inside(r, () => { crease(pen, [a.at(0.2, y + 1), a.at(0.34, y + h * 0.6), a.at(0.3, y + h + 1)], dark, 1.2, 1, { line: 0.5 }); crease(pen, [a.at(0.86, y + 1), a.at(0.72, y + h * 0.7)], dark, 1, -1, { line: 0.45 }); });
      ink(pen, r, 1.25, { color: t.line });
    }
    // Its shadow on the arm, and a few threads that gave up.
    pen.inside(pen.curve(hull(a, [50, 56, 62, 68], 0)), () => pen.fill([[-20, 50, 1], [20, 50, 1], a.at(1, 54.4), a.at(0.5, 56.4), a.at(0, 55)], c.skin.deep, 0.75));
    for (let i = 0; i < 5; i++) { const u = pen.rng.range(0.05, 0.95); pen.line([a.at(u, 52.6), a.at(u + pen.rng.range(-0.08, 0.08), 53.8 + pen.rng.range(0.6, 2))], 0.4, { color: dark.base }); }
    return;
  }
  if (cut.sleeve === 'fringed') return;
  const w = cut.sleeve === 'tight' ? 0.5 : 1;
  if (cut.sleeve === 'ruffled') {
    // Lace falling over the hand.
    const e = 3.4;
    const lace: P[] = [[a.back(60) - 0.6, 59, 1], [a.front(60) + 0.6, 59, 1], [a.front(66) + e, 66], [a.front(66) + e - 1, 69.4], [a.at(0.78, 0)[0], 67.8], [a.at(0.6, 0)[0], 71], [a.at(0.42, 0)[0], 68.4], [a.at(0.22, 0)[0], 71.2], [a.at(0.08, 0)[0], 68.4], [a.back(66) - e, 69.6], [a.back(66) - e, 65]];
    pen.form(lace, dark, { depth: 2, outline: 1.1 });
    for (const u of [0.12, 0.32, 0.52, 0.7, 0.9]) crease(pen, [a.at(0.3 + u * 0.4, 61), [a.back(66) - e + (a.front(66) - a.back(66) + e * 2) * u, 69]], dark, 1.1, 1, { line: 0.5 });
    return;
  }
  const cuff: P[] = [[a.back(60) - 1.3 * w, 58.6, 1], [a.at(0.5, 60)[0], 59.6], [a.front(60) + 1.3 * w, 58.4, 1], [a.front(66) + 1.2 * w, 66.2, 1], [a.at(0.5, 66)[0], 67.4], [a.back(66) - 1.2 * w, 66.6, 1]];
  pen.form(cuff, cut.wear > 0.6 ? dark : { ...dark, base: mix(dark.base, trim.base, 0.3) }, { depth: 2, core: 0.8, outline: 1.2, rim: 0.6 });
  pen.stitch([a.at(0.04, 65), a.at(0.5, 66.2), a.at(0.96, 65)], trim.shade, 0.9, 0.8, 0.35);
  stud(pen, a.at(0.3, 63)[0], 62.8, 0.85, trim, 0.35);
}

/** Collar and neck opening. Drawn on the trunk, over the shirt and the throat. */
function collar(c: Costume, t: Tone, trim: Tone, cut: ShirtCut): void {
  const pen = c.pen('trunk', 'collar');
  const b = c.body.trunk;
  const [mx, my] = b.middle(cut.open);
  const nx = b.back(-82) - 1.6;
  const fx = b.front(-81) + 1.2;
  if (cut.collar === 'none') { pen.line([[nx + 1, -80.6], [mx - 5, my - 7], [mx, my], [mx + 3.6, my - 7.4], [fx - 1, -80]], 1.3, { color: t.line }); return; }
  if (cut.collar === 'band' || cut.collar === 'laced') {
    const band: P[] = [[nx, -87, 1], [mx - 6.6, -81.4], [mx - 0.8, -76.4, 1], [mx - 0.4, -73.4, 1], [mx - 6.8, -76.4], [nx - 0.2, -79.8, 1]];
    pen.form(band, t, { depth: 1.6, outline: 1.1 });
    pen.form([[fx, -86, 1], [mx + 3.4, -81], [mx + 0.8, -76.2, 1], [mx + 0.6, -73.2, 1], [mx + 4.2, -76], [fx + 0.4, -79, 1]], t, { depth: 1, outline: 1 });
    return;
  }
  // Two flaps that fall from the neck to a point.
  const soft = cut.collar === 'soft' ? 1.4 : 0;
  const near: P[] = [[nx + 0.2, -87.4, 1], [mx - 7.4, -82.4], [mx - 2.2, my - 6.4, 1], [mx - 5.8 - soft, -65.6 + soft, 1], [mx - 10.6, -70.4], [nx - 3.4, -77.4, 1]];
  const far: P[] = [[fx, -86, 1], [mx + 4.6, -81.4], [mx + 1.8, my - 6.6, 1], [mx + 6 + soft * 0.6, -66.4 + soft, 1], [mx + 9, -70.6], [fx + 3.2, -76.6, 1]];
  // The shadow the flaps throw on the shirt.
  pen.inside(shirtShape(c, cut.open), () => { pen.fill(near.map(([x, y, k]): P => [x - 1.4, y + 2.2, k ?? 0]), t.shade, 0.9); pen.fill(far.map(([x, y, k]): P => [x - 1.2, y + 2, k ?? 0]), t.shade, 0.9); });
  for (const [f, s] of [[far, 1], [near, 0]] as const) {
    pen.form(f, t, { depth: s ? 0.9 : 1.9, core: s ? 0 : 0.7, outline: 0, rim: 0.7 });
    pen.stitch(pen.curve(f.map(([x, y, k]): P => [x + (s ? -0.2 : 0.7), y - 1.1, k ?? 0]), false), trim.shade, 0.9, 0.8, 0.32);
    ink(pen, f, 1.3, { color: t.line });
  }
  pen.line([[nx + 0.4, -87], [mx - 6.4, -81.6], [mx - 1.6, my - 5.6]], 0.8, { color: t.line });
}

function front(c: Costume, pen: Pen, t: Tone, trim: Tone, metal: Tone, cut: ShirtCut): void {
  const b = c.body.trunk;
  const at = (y: number, dx: number): P => { const [x] = b.middle(y); return [x + dx, y]; };
  const down = (from: number, to: number, dx: number): P[] => { const ys: number[] = []; for (let y = from; y < to; y += 8) ys.push(y); ys.push(to); return ys.map((y) => at(y, dx)); };
  switch (cut.front) {
    case 'placket': {
      pen.fill([...down(cut.open, -8, -1.8), ...down(cut.open, -8, 1.9).reverse()], t.light, 0.35);
      pen.line(down(cut.open - 1, -8, 2), 0.95, { color: t.line, taper: [0.6, 0.6] });
      pen.line(down(cut.open - 1, -8, -1.9), 0.55, { color: t.line, alpha: 0.75, taper: [0.6, 0.6] });
      pen.stitch(down(cut.open, -9, 1.1), trim.shade, 0.9, 0.9, 0.3);
      for (let y = cut.open + 4; y < -14; y += 10.6) { const [x] = at(y, 0); stud(pen, x, y, 1.05, metal, 0.4); if (y < -24) crease(pen, [[x - 1.6, y + 0.4], [x - 6, y + 2], [x - 10.4, y + 5]], t, 1.1, 1, { line: 0.45, alpha: 0.8 }); }
      break;
    }
    case 'henley': {
      pen.line(down(cut.open, cut.open + 26, 1.7), 0.8, { color: t.line });
      pen.line(down(cut.open, cut.open + 26, -1.8), 0.55, { color: t.line, alpha: 0.75 });
      pen.line([at(cut.open + 26, -1.8), at(cut.open + 26.6, 1.7)], 0.7, { color: t.line });
      for (let y = cut.open + 4; y < cut.open + 24; y += 6.4) stud(pen, at(y, 0)[0], y, 0.95, metal, 0.35);
      break;
    }
    case 'laced': {
      pen.fill([at(cut.open - 1, -1.2), at(cut.open + 20, -0.4), at(cut.open + 20, 0.5), at(cut.open - 1, 1.6)], c.skin.deep);
      pen.line(down(cut.open - 1, cut.open + 20, -1.3), 0.8, { color: t.line });
      pen.line(down(cut.open - 1, cut.open + 20, 1.5), 0.9, { color: t.line });
      for (let y = cut.open + 1; y < cut.open + 18; y += 4) { pen.line([at(y, -3.2), at(y + 3.4, 3.2)], 0.9, { color: trim.base }); pen.line([at(y, 3.2), at(y + 3.4, -3.2)], 0.9, { color: trim.shade }); }
      break;
    }
    case 'bib': {
      const y0 = -66;
      const y1 = -22;
      const bib: P[] = [at(y0, -9.6), at(y0 - 1, 0), at(y0, 6.8), at(y1 - 10, 7), at(y1, 4.6), at(y1 + 1.6, 0), at(y1, -7), at(y1 - 10, -10)].map(([x, y], i): P => [x, y, i === 0 || i === 2 ? 1 : 0]);
      pen.fill(bib.map(([x, y, k]): P => [x - 1.1, y + 1.4, k ?? 0]), t.deep, 0.7);
      pen.form(bib, t, { depth: 1.4, core: 0.4, outline: 1, rim: 0.8 });
      pen.stitch(pen.curve(bib.map(([x, y, k]): P => { const [mx] = b.middle(y); return [x + (x < mx ? 1.1 : -1), y + (y < -50 ? 1.1 : -1), k ?? 0]; })), trim.base, 1.1, 0.9, 0.42);
      for (let i = 0; i < 5; i++) { const y = y0 + 4 + i * 8.6; stud(pen, at(y, i > 3 ? -5.6 : -7.6)[0], y, 1.15, metal, 0.42); stud(pen, at(y, i > 3 ? 3.4 : 4.9)[0], y, 1.15, metal, 0.42); }
      break;
    }
    case 'ruffle': {
      pen.line(down(cut.open, -8, 0.4), 0.8, { color: t.line });
      for (const s of [-1, 1] as const) for (let y = cut.open + 1; y < -14; y += 5.2) {
        const w = s < 0 ? 5.6 : 3.8;
        const f: P[] = [at(y - 2, 0.2 * s), [at(y, w * s)[0], y - 1.6], [at(y, (w + 1.1) * s)[0], y + 1.6], [at(y, w * 0.7 * s)[0], y + 4], at(y + 4.4, 0.3 * s)];
        pen.form(f, t, { depth: 1.3, core: 0.5, outline: 0.75, rim: 0.4 });
        pen.line([at(y + 0.6, 0.6 * s), at(y + 1.4, w * 0.8 * s)], 0.45, { color: t.line, alpha: 0.6 });
      }
      break;
    }
    case 'plain': break;
  }
}

/** The whole shirt. */
export function paintShirt(c: Costume, colors: string[], cut: ShirtCut): void {
  const t = tone(colors[0]!, cut.sheen ?? 0);
  const trim = tone(colors[1] ?? colors[0]!);
  const metal = tone(colors[2] ?? '#8a8070', 0.4);
  const pen = c.pen('trunk', 'shirt');
  const b = c.body.trunk;
  const shape = pen.curve(shirtShape(c, cut.open));
  pen.fill(shape, t.base);
  if (cut.pattern) pen.inside(shape, () => cut.pattern!(pen, { x: -34, y: -84, w: 70, h: 80 }, 'trunk'));
  pen.inside(shape, () => {
    const edge = ([[0.02, -90], [0.04, -74], [0.16, -66], [0.35, -58], [0.33, -45], [0.36, -34], [0.4, -22], [0.4, -4]] as const).map(([u, y]): [number, number] => b.at(u, y));
    pen.fill(fingers(edge, [{ at: -55, reach: 7.4, drop: 6.4, w: 2.4 }, { at: -47, reach: 5.8, drop: 3.6, w: 2.2 }, { at: -37, reach: 8.6, drop: 3, w: 2.4 }, { at: -26, reach: 6.6, drop: -2.4, w: 2.2 }, { at: -16, reach: 8.4, drop: -4.6, w: 2.4 }], -44), t.shade);
    pen.fill([[-44, -90, 1], [b.at(-0.1, -80)[0], -90, 1], b.at(-0.02, -68), b.at(0.17, -56), b.at(0.15, -42), b.at(0.2, -28), b.at(0.18, -14), b.at(0.2, -4), [-44, -4, 1]], t.deep, 0.8);
    // Under the far side of the chest, and the cloth blousing over the belt.
    pen.fill([b.at(1.05, -50), b.at(0.9, -46.4), b.at(0.76, -47.6), b.at(0.9, -43.6), b.at(1.05, -44)], t.shade, 0.7);
    crease(pen, [b.at(1, -64), b.at(0.9, -58.6), b.at(0.78, -56.4)], t, 2, 1, { line: 0.75, lit: 0.8 });
    crease(pen, [b.at(1, -60), b.at(0.93, -54), b.at(0.88, -49)], t, 1.6, 1, { line: 0.65 });
    crease(pen, [b.at(1, -34), b.at(0.9, -29), b.at(0.82, -27.4)], t, 1.7, 1, { line: 0.65, lit: 0.7 });
    for (const [u, h, lean] of [[0.44, 11, -0.03], [0.55, 15, 0.02], [0.8, 12, -0.03], [0.89, 16, -0.05], [0.96, 9, -0.05]] as const) crease(pen, [b.at(u, -8.4), b.at(u + lean, -8.4 - h * 0.55), b.at(u + lean * 2.4, -8.4 - h)], t, 1.8, 1, { line: 0.7, peak: 0.25 });
    // The shadow of the head and the hat on the shoulders.
    pen.fill([[-30, -90, 1], [b.front(-82) + 1, -90, 1], [b.front(-80) + 1.4, -78.4], b.at(0.62, -74.6), b.at(0.42, -73), b.at(0.22, -73.6), [-30, -72, 1]], t.shade, 0.85);
  });
  front(c, pen, t, trim, metal, cut);
  if (cut.pocket) {
    const p: P[] = [[b.at(0.34, 0)[0], -61, 1], [b.at(0.53, 0)[0], -60, 1], [b.at(0.525, 0)[0], -49.6, 1], [b.at(0.43, 0)[0], -47.6], [b.at(0.34, 0)[0], -50.6, 1]];
    pen.inside(shape, () => { pen.contour(p, 0.8, { color: t.line, alpha: 0.85 }); pen.line([b.at(0.335, -58), b.at(0.53, -57)], 0.65, { color: t.line, alpha: 0.8 }); pen.stitch([b.at(0.35, -59.6), b.at(0.52, -58.6)], trim.shade, 0.9, 0.8, 0.32); stud(pen, b.at(0.435, 0)[0], -58.4, 0.8, metal, 0.35); });
  }
  if (cut.wear > 0) {
    pen.inside(shape, () => {
      stain(pen, b.at(0.62, -30)[0], -30, 6 * cut.wear, trim.shade, 0.13);
      stain(pen, b.at(0.84, -18)[0], -20, 4.6 * cut.wear, '#7a5a36', 0.11);
      stain(pen, b.at(0.5, -52)[0], -53, 3.6 * cut.wear, trim.shade, 0.12);
      // Sweat under the arm and at the collar.
      if (cut.wear > 0.5) stain(pen, b.at(0.95, -58)[0] + 2, -58, 6, trim.shade, 0.16);
    });
    grime(pen, shape, { x: -26, y: -46, w: 54, h: 40 }, '#6b5236', 60 * cut.wear);
  }
  ink(pen, shape, 1.95, { color: t.line, keep: (x, y) => (y < -79 || (Math.abs(x - b.middle(cut.open)[0]) < 6 && y < cut.open + 1) ? 0 : 1) });
  collar(c, t, trim, cut);
  for (const side of ['F', 'N'] as const) sleeve(c, side, t, trim, cut);
}

export const PATTERNS = {
  /** Woven checks: two weights of stripe both ways, darker where they cross. */
  check: (dark: string, thin: string, size = 8.4): Pattern => (pen, area) => {
    const { ctx } = pen;
    ctx.save();
    ctx.fillStyle = dark;
    ctx.globalAlpha *= 0.42;
    for (let x = area.x; x < area.x + area.w; x += size) ctx.fillRect(x, area.y, size * 0.42, area.h);
    for (let y = area.y; y < area.y + area.h; y += size) ctx.fillRect(area.x, y, area.w, size * 0.42);
    ctx.globalAlpha *= 1.6;
    ctx.fillStyle = thin;
    for (let x = area.x + size * 0.68; x < area.x + area.w; x += size) ctx.fillRect(x, area.y, size * 0.07, area.h);
    for (let y = area.y + size * 0.68; y < area.y + area.h; y += size) ctx.fillRect(area.x, y, area.w, size * 0.07);
    ctx.restore();
  },
  stripe: (color: string, gap = 3.4, w = 0.75, alpha = 0.75): Pattern => (pen, area) => {
    const { ctx } = pen;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha *= alpha;
    for (let x = area.x; x < area.x + area.w; x += gap) ctx.fillRect(x, area.y, w, area.h);
    ctx.restore();
  },
} as const;

export const SHIRTS: Record<string, Painter> = {
  work: (c, item) => paintShirt(c, item.colors, { sleeve: Costume.variant(item) === 'white' ? 'rolled' : 'cuffed', collar: 'point', open: Costume.variant(item) === 'white' ? -64 : -69, front: 'placket', pocket: Costume.variant(item) !== 'white', wear: Costume.variant(item) === 'white' ? 1 : 0.55 }),
  check: (c, item) => paintShirt(c, item.colors, { sleeve: 'cuffed', collar: 'point', open: -69, front: 'placket', pocket: true, wear: 0.4, pattern: PATTERNS.check(item.colors[1]!, item.colors[2]!) }),
  bib: (c, item) => paintShirt(c, item.colors, { sleeve: 'cuffed', collar: 'band', open: -73, front: 'bib', wear: 0.2 }),
  union: (c, item) => paintShirt(c, item.colors, { sleeve: 'tight', collar: 'none', open: -68, front: 'henley', wear: 0.8 }),
  ruffle: (c, item) => paintShirt(c, item.colors, { sleeve: 'ruffled', collar: 'point', open: -72, front: 'ruffle', wear: 0 }),
  blouse: (c, item) => paintShirt(c, item.colors, { sleeve: 'full', collar: 'soft', open: -64, front: 'placket', wear: 0.3 }),
  black: (c, item) => paintShirt(c, item.colors, { sleeve: 'cuffed', collar: 'point', open: -68, front: 'placket', wear: 0, sheen: 0.7 }),
  buckskin: (c, item) => {
    paintShirt(c, item.colors, { sleeve: 'cuffed', collar: 'laced', open: -70, front: 'laced', wear: 0.5 });
    const t = tone(item.colors[1]!);
    const at = (u: number, y: number): P => c.body.trunk.at(u, y);
    fringe(c.pen('trunk', 'fringe'), [at(0.3, -56), at(0.5, -52), at(0.8, -53), at(0.98, -57)], 11, t, { gap: 1.7 });
    for (const side of ['F', 'N'] as const) { const { arm: a } = c.body; fringe(c.pen(`arm${side}`, 'fringe'), [a.at(-0.02, 14), a.at(-0.08, 28), a.at(-0.08, 42), a.at(0, 56)], 9, t, { gap: 1.7, dx: -2.6 }); }
  },
  stripe: (c, item) => paintShirt(c, item.colors, { sleeve: 'cuffed', collar: 'band', open: -73, front: 'placket', wear: 0.15, pattern: PATTERNS.stripe(item.colors[1]!) }),
};
