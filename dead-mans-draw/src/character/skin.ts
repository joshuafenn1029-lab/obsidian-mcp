// What is under the clothes: neck and chest, bare arms, and the hands in every shape they take.
import type { P } from '../art/pen';
import { mix, SHADOW, type Tone } from '../art/color';
import type { HandShape } from '../rig/skeleton';
import { crease, fingers, ink, over } from './brush';
import { hull } from './body';
import { HANDS, type Costume, type Skin } from './costume';

/** Neck, throat and the bit of chest an open collar shows. */
export function paintNeck(c: Costume): void {
  const pen = c.pen('trunk', 'skin');
  const { trunk: b } = c.body;
  const s = c.skin;
  const [mx] = b.middle(-73);
  const neck: P[] = [[b.back(-94), -94, 1], [b.back(-86), -86], [b.back(-81) + 0.6, -80], [mx - 11, -74], [mx - 9, -56, 1], [mx + 7, -54, 1], [mx + 7.6, -73], [b.front(-81) - 0.6, -80], [b.front(-86), -86], [b.front(-94), -94, 1]];
  pen.fill(neck, s.base);
  pen.inside(neck, () => {
    // The jaw throws its shadow down the throat; the far side of it stays lit.
    pen.fill([[-20, -100, 1], [16, -100, 1], [11, -82.5], [7.4, -79.4], [3.2, -77.2], [-1.5, -72], [-6, -62], [-20, -58, 1]], s.shade);
    pen.fill([[-20, -100, 1], [14, -100, 1], [9.5, -85.5], [3, -82.5], [-2.5, -79.6], [-20, -76, 1]], s.deep, 0.85);
    // The strap of muscle from behind the ear to the pit of the throat, and the collarbones.
    crease(pen, [[-1.6, -86], [1.2, -80], [mx - 3.4, -75.4]], s, 1.5, -1, { line: 0.7 });
    crease(pen, [[mx - 1.4, -73.6], [mx - 6, -73], [-7, -75]], s, 1.5, -1, { line: 0.6 });
    crease(pen, [[mx + 1.4, -73.4], [mx + 5, -73.4], [16, -75]], s, 1.2, 1, { line: 0.55 });
    pen.line([[mx, -71], [mx + 0.6, -64], [mx + 0.4, -57]], 0.6, { color: s.line, alpha: 0.6 });
    if (!c.body.female) pen.line([[6.4, -82], [8.4, -80.4], [7.6, -78.6]], 0.7, { color: s.line, alpha: 0.7 });
    pen.hatch({ x: -8, y: -90, w: 18, h: 13 }, { angle: 1.1, gap: 1.7, w: 0.42, color: s.line, alpha: 0.34, length: 0.7 });
  });
  ink(pen, neck, 1.7, { color: s.line, keep: (_, y) => (y > -76 ? 0 : 1) });
}

/** A bare arm. Sleeves cover most of it; rolled ones show the forearm. */
export function paintArm(c: Costume, side: 'N' | 'F'): void {
  const pen = c.pen(`arm${side}`, 'skin');
  const { arm: a } = c.body;
  const s = c.skin;
  // Only from below the shoulder: every shirt has sleeves, and skin must not peep out where the sleeve turns.
  const shape = hull(a, [22, 30, 36, 42, 50, 60, 68], 0);
  pen.fill(shape, s.base);
  pen.inside(shape, () => {
    const edge = ([[0.36, -4], [0.34, 14], [0.3, 30], [0.4, 40], [0.36, 52], [0.4, 70]] as const).map(([u, y]) => a.at(u, y));
    pen.fill(fingers(edge, [{ at: 34, reach: 3.4, drop: 2.4, w: 2 }, { at: 45, reach: 4.6, drop: 6, w: 2.4 }], -20), s.shade);
    pen.fill([[-20, -6, 1], [a.at(0.14, -6)[0], -6, 1], a.at(0.12, 20), a.at(0.12, 38), a.at(0.16, 52), a.at(0.12, 70), [-20, 70, 1]], s.deep, 0.8);
    // Tendons of the forearm.
    pen.line([a.at(0.56, 42), a.at(0.62, 52), a.at(0.56, 65)], 0.6, { color: s.line, alpha: 0.5 });
    pen.line([a.at(0.78, 40), a.at(0.8, 50), a.at(0.72, 60)], 0.5, { color: s.line, alpha: 0.38 });
    if (!c.body.female) pen.hatch({ x: -7, y: 42, w: 12, h: 20 }, { angle: 1.25, gap: 1.6, w: 0.34, color: s.line, alpha: 0.3, length: 0.24, loose: 0.9 });
  });
  ink(pen, shape, 1.6, { color: s.line, keep: (_, y) => (y > 64 || y < 26 ? 0 : 1) });
}

/** A digit as a bent sausage: a root, a knuckle and a tip. */
function digit(at: P, knuckle: P, tip: P, w: number): P[] {
  const [ax, ay] = at;
  const [kx, ky] = knuckle;
  const [tx, ty] = tip;
  const side = (x0: number, y0: number, x1: number, y1: number, k: number): [number, number] => { const l = Math.hypot(x1 - x0, y1 - y0) || 1; return [(-(y1 - y0) / l) * k, ((x1 - x0) / l) * k]; };
  const [px, py] = side(ax, ay, kx, ky, w / 2);
  const [qx, qy] = side(kx, ky, tx, ty, w * 0.46);
  const l = Math.hypot(tx - kx, ty - ky) || 1;
  const ex = tx + ((tx - kx) / l) * w * 0.34;
  const ey = ty + ((ty - ky) / l) * w * 0.34;
  return [[ax + px, ay + py, 1], [kx + (px + qx) * 0.52, ky + (py + qy) * 0.52], [tx + qx, ty + qy], [ex, ey], [tx - qx, ty - qy], [kx - (px + qx) * 0.52, ky - (py + qy) * 0.52], [ax - px, ay - py, 1]];
}

interface HandDrawing { palm: P[]; /** Drawn before the palm, back to front. */ under?: P[][]; /** Drawn after it. */ over?: P[][]; lines?: P[][]; shade?: P[]; nails?: P[] }

/** Near hand: we look at its back, thumb to the front. Far hand: we look at the thumb side and the fingertips. */
function handDrawing(shape: HandShape, far: boolean): HandDrawing {
  switch (shape) {
    case 'loose': return {
      under: [digit([1.6, 6], [2.9, 12.2], [1.6, 17.2], 2.7)],
      palm: [[-4, -10, 1], [3.8, -10, 1], [4, -3], [4.7, 2], [4.3, 7], [2.8, 10.6], [-1.6, 11.2], [-4.5, 9.2], [-5, 4], [-4.2, -3]],
      over: [digit([-3.3, 8], [-4.1, 12.8], [-3.3, 16.4], 2.5), digit([-1, 9], [-1, 14.4], [-0.4, 18.4], 2.8), digit([1.7, 8.6], [2.3, 14], [1.6, 18.2], 2.75), digit([3.4, 0.6], [6.3, 5.6], [5.4, 11], 2.9)],
      lines: [[[-2.2, 9.6], [-2.4, 6.6]], [[0.4, 10.2], [0.3, 6.8]], [[3.4, 3.4], [2.6, 6.4]]],
      shade: [[-9, -11, 1], [-1.4, -11, 1], [-1.6, 0], [-2.2, 8], [-2.6, 20], [-9, 20, 1]],
    };
    case 'ready': return {
      under: [digit([-3.2, 7], [-6.4, 11.4], [-6.8, 15.8], 2.5)],
      palm: [[-4, -10, 1], [3.8, -10, 1], [4.2, -3], [5, 1.6], [4.4, 7], [2.6, 10], [-2, 10.4], [-4.7, 8.4], [-5, 3.4], [-4.2, -3]],
      over: [digit([-1.4, 8.6], [-3, 13.8], [-2.8, 18], 2.75), digit([1, 8.8], [1.2, 14.4], [2, 18.6], 2.8), digit([3.2, 7.4], [5.4, 12.6], [6.6, 16.6], 2.7), digit([3.6, 0.4], [8.2, 3.4], [10.8, 6.8], 2.9)],
      lines: [[[-2.8, 9], [-2.6, 5.8]], [[-0.2, 9.6], [-0.2, 6]], [[2.2, 8.8], [1.8, 5.6]], [[3.6, 3], [2.6, 5.6]]],
      shade: [[-9, -11, 1], [-1.6, -11, 1], [-1.8, 0], [-2.6, 8], [-4.4, 20], [-9, 20, 1]],
    };
    case 'grip': return far ? {
      // Fingertips come round the grip towards us; the thumb lies along the frame.
      palm: [[-3.8, -12, 1], [3.9, -12, 1], [4.8, -8], [4.6, -3.6], [1.4, -3.4], [-6.4, -5.4], [-10.6, -7.4], [-9, -10.6], [-4.4, -10.4]],
      over: [digit([4.4, -8], [5, -2.4], [3.2, 4.6], 2.8), digit([1.2, 5.4], [-1.4, 4.6], [-1.6, 0.6], 2.7), digit([-1.8, 5.6], [-4.4, 4.8], [-4.6, 0.4], 2.7), digit([-4.8, 5.2], [-7.3, 4.2], [-7.4, 0], 2.6), digit([-7.6, 4.2], [-9.9, 3], [-9.8, -0.8], 2.3)],
      nails: [[-1.6, 0.6], [-4.6, 0.4], [-7.4, 0]],
      lines: [[[1.6, -10], [0, -6.4]]],
      shade: [[-14, -13, 1], [-3, -13, 1], [-4.6, -4], [-5.4, 8], [-14, 8, 1]],
    } : {
      palm: [[-3.8, -12, 1], [3.9, -12, 1], [5, -7.6], [4.8, -2.6], [3, 1.6], [1.4, 4.4], [-2.4, 5.4], [-6.4, 5], [-9.8, 3.6], [-10.6, 0.4], [-9.4, -3.6], [-5.6, -8]],
      over: [digit([2.4, 1.8], [2.7, 7.4], [1.4, 12.2], 2.75), digit([-1, 2], [-0.6, 7.2], [-3, 8.4], 2.9), digit([-3.7, 2], [-3.7, 7.4], [-5.8, 8], 2.8), digit([-6.4, 1.6], [-6.8, 6.8], [-8.6, 7], 2.7)],
      lines: [[[-2.3, 2.4], [-2.9, -1.8]], [[-5, 2.2], [-5.4, -1.8]], [[0.6, 2.2], [0, -2.6]], [[3.6, -9], [2, -5]]],
      shade: [[-14, -13, 1], [-2.6, -13, 1], [-4, -5], [-5.2, 1.6], [-5, 12], [-14, 12, 1]],
    };
    case 'fist': return {
      palm: [[-4, -10, 1], [3.8, -10, 1], [4.2, -3], [5.6, 1], [5.8, 6], [4, 9.4], [0, 10.6], [-4, 9.8], [-5.6, 6.6], [-5.2, 1.4], [-4.2, -3]],
      over: [digit([-4.4, 5.6], [-4.6, 10.2], [-3, 11.4], 2.6), digit([-1.8, 6.4], [-1.8, 11.2], [0, 12.2], 2.8), digit([1.1, 6.4], [1.3, 11], [2.8, 11.8], 2.8), digit([4, 5.2], [4.4, 9.4], [5.4, 9.8], 2.6), digit([4.2, 0.2], [6.9, 4.8], [4.6, 8.2], 2.9)],
      lines: [[[-3.2, 6.6], [-3, 3.4]], [[-0.4, 7], [-0.3, 3.4]], [[2.5, 6.6], [2.4, 3.6]]],
      shade: [[-9, -11, 1], [-1.4, -11, 1], [-1.8, 0], [-2.4, 14], [-9, 14, 1]],
    };
    case 'clutch': return {
      under: [digit([3.2, 6], [6.4, 9.6], [8, 13.4], 2.7)],
      palm: [[-4, -10, 1], [3.8, -10, 1], [4.4, -3], [5.4, 2], [4.8, 7], [2.4, 9.6], [-2, 9.8], [-4.8, 7.6], [-5, 3], [-4.2, -3]],
      over: [digit([-3.2, 6.8], [-6, 10.4], [-7.4, 13], 2.6), digit([-1, 8], [-2.4, 13], [-2.8, 16.2], 2.8), digit([1.3, 8], [2, 13.4], [2.4, 17], 2.8), digit([3.8, 0], [8, 1.6], [10.8, 4], 2.9)],
      lines: [[[-2.4, 8], [-2.2, 5]], [[0.1, 8.6], [0, 5.2]], [[2.4, 7.8], [2.2, 5]]],
      shade: [[-9, -11, 1], [-1.6, -11, 1], [-2, 0], [-2.6, 8], [-4, 20], [-9, 20, 1]],
    };
    case 'dead': return {
      under: [digit([2.2, 6], [4.2, 10], [3.6, 14.4], 2.6)],
      palm: [[-4, -10, 1], [3.8, -10, 1], [3.9, -3], [4.5, 2], [4, 6.6], [2.4, 9.6], [-1.8, 10], [-4.4, 8.2], [-4.8, 3.6], [-4.2, -3]],
      over: [digit([-3.1, 7.4], [-4.6, 11.4], [-3.2, 14], 2.45), digit([-0.9, 8.2], [-1.6, 13], [0, 16], 2.7), digit([1.4, 7.8], [1.7, 12.6], [3.4, 15.2], 2.65), digit([3.4, 0.8], [6.8, 4.6], [7.4, 9.4], 2.7)],
      lines: [[[-2, 8.4], [-2.2, 5.6]], [[0.2, 9], [0.1, 6]]],
      shade: [[-9, -11, 1], [-1.4, -11, 1], [-1.6, 0], [-2.2, 8], [-2.4, 18], [-9, 18, 1]],
    };
  }
}

export interface HandStyle { t: Tone; line: string; /** Leather is thicker than skin. */ fat: number; seams: boolean; /** Colour of the bare fingertips of a fingerless glove. */ tips?: Skin }

/** One hand on the current pen. Used for skin and, a little fatter, for gloves. */
export function drawHand(c: Costume, side: 'N' | 'F', shape: HandShape, style: HandStyle): void {
  const pen = c.pen(`hand${side}.${shape}`, 'hand');
  const d = handDrawing(shape, side === 'F');
  const k = (c.body.female ? 0.88 : c.body.build === 'heavy' ? 1.1 : 1) * 1.17;
  const { t, line, fat } = style;
  const { ctx } = pen;
  ctx.save();
  ctx.scale(k, k);
  const part = (shape_: P[], w: number, depth: number) => {
    if (fat > 0) ink(pen, shape_, w + fat, { color: line });
    pen.fill(shape_, t.base);
    pen.inside(shape_, () => { pen.crescent(pen.curve(shape_), t.shade, 0.6 * depth, -0.8 * depth); pen.crescent(pen.curve(shape_), t.light, -0.6, 0.8, 0.55); });
    ink(pen, shape_, w, { color: line });
  };
  for (const u of d.under ?? []) { part(u, 0.95, 1.2); over(pen, u, u, t.shade, 0.45); }
  // The wrist runs into the sleeve, so no line closes it.
  pen.fill(d.palm, t.base);
  if (d.shade) over(pen, d.palm, d.shade, t.shade);
  pen.inside(d.palm, () => pen.crescent(pen.curve(d.palm), t.deep, 0.9, -1.1, 0.8));
  ink(pen, d.palm, 1.25, { color: line, keep: (_, y) => (y < -8.4 ? 0 : 1) });
  for (const f of d.over ?? []) part(f, 0.95, 1.1);
  for (const l of d.lines ?? []) pen.line(l, 0.62, { color: line, alpha: 0.7, taper: [0.9, 0.1] });
  if (style.tips) {
    const tips = [...(d.under ?? []), ...(d.over ?? [])];
    for (const f of tips) {
      // The outer third of each finger is bare.
      const [, , a, e, b2] = f as [P, P, P, P, P];
      const cut: P[] = [[(a[0] * 2 + (f[1] as P)[0]) / 3, (a[1] * 2 + (f[1] as P)[1]) / 3, 1], a, e, b2, [(b2[0] * 2 + (f[5] as P)[0]) / 3, (b2[1] * 2 + (f[5] as P)[1]) / 3, 1]];
      pen.fill(cut, style.tips.base);
      ink(pen, cut, 0.8, { color: style.tips.line });
    }
  }
  if (!style.seams) for (const n of d.nails ?? []) pen.fill([[n[0] - 0.7, n[1] - 0.9], [n[0] + 0.7, n[1] - 0.9], [n[0] + 0.6, n[1] + 0.5], [n[0] - 0.6, n[1] + 0.5]], t.light, 0.9);
  if (style.seams && side === 'N') pen.stitch([[-2.6, -1], [-2.2, 3], [-2.4, 7]], t.light, 0.8, 0.9, 0.35);
  ctx.restore();
}

/** Bare hands in all six shapes. */
export function paintHands(c: Costume): void {
  const s = c.skin;
  const far: Skin = { ...s, base: mix(s.base, SHADOW, 0.07) };
  for (const side of ['N', 'F'] as const) for (const shape of HANDS) drawHand(c, side, shape, { t: side === 'N' ? s : far, line: s.line, fat: 0, seams: false });
}
