// CONTRACT: the revolvers, painted. Owner: combat engineer.
// Gun space: the trigger hand is at (0,0), the barrel runs along +x (muzzle at x = 9 + look.barrel, y = -5.5), the grip hangs down towards +y.
//
// Every revolver is the same few parts (barrel, frame, cylinder, hammer, guard, grip) cut differently. PLANS says how; the two that belong
// to nobody living, `grave` and `reckoning`, bring parts of their own.
import { INK, lightness, mix, tone, type Tone } from '../art/color';
import { curve as coarse, Pen, type Curve, type FormStyle, type LineStyle, type P } from '../art/pen';
import { TAU } from '../core/math';
import type { WeaponLook } from '../types/weapons';
import { gleam, stud } from './brush';

export const GUN_BOX = { x: -12, y: -16, w: 70, h: 32 };
/** Middle of the bore. */
const BORE = -5.5;

interface Plan {
  /** Height of the barrel, and whether it is eight-sided. */
  bore: number; flats?: boolean;
  /** Cylinder: from, to, half its height. */
  drum: [number, number, number]; cut: 'flutes' | 'scene' | 'coffins' | 'embers';
  under: 'ejector' | 'lever' | 'lug' | 'slab' | 'keel';
  guard: 'round' | 'square' | 'hook' | 'slim' | 'arch' | 'claw';
  hammer: 'spur' | 'bob' | 'broad' | 'swept' | 'beak' | 'horn';
  sight: 'blade' | 'bead' | 'tall' | 'cross' | 'fang';
  grip: 'plow' | 'round' | 'big' | 'target' | 'bird' | 'coffin' | 'wrapped';
}
const PLANS: Record<string, Plan> = {
  army: { bore: 3.5, drum: [-0.7, 7.9, 4.5], cut: 'flutes', under: 'ejector', guard: 'round', hammer: 'spur', sight: 'blade', grip: 'plow' },
  snub: { bore: 4.3, drum: [-0.6, 6.9, 4.4], cut: 'flutes', under: 'lug', guard: 'slim', hammer: 'bob', sight: 'bead', grip: 'round' },
  dragoon: { bore: 4.9, flats: true, drum: [-1.3, 9.3, 5.3], cut: 'scene', under: 'lever', guard: 'square', hammer: 'spur', sight: 'blade', grip: 'big' },
  target: { bore: 4.2, flats: true, drum: [-0.7, 8.1, 4.6], cut: 'flutes', under: 'ejector', guard: 'hook', hammer: 'broad', sight: 'tall', grip: 'target' },
  bird: { bore: 3.2, drum: [-0.6, 7.5, 4.3], cut: 'flutes', under: 'ejector', guard: 'slim', hammer: 'swept', sight: 'bead', grip: 'bird' },
  buntline: { bore: 3.4, drum: [-0.7, 8.1, 4.5], cut: 'flutes', under: 'ejector', guard: 'round', hammer: 'spur', sight: 'tall', grip: 'plow' },
  grave: { bore: 4.4, flats: true, drum: [-1, 8.7, 4.9], cut: 'coffins', under: 'slab', guard: 'arch', hammer: 'beak', sight: 'cross', grip: 'coffin' },
  reckoning: { bore: 3.9, drum: [-0.9, 8.5, 4.9], cut: 'embers', under: 'keel', guard: 'claw', hammer: 'horn', sight: 'fang', grip: 'wrapped' },
};
const GRIPS: Record<Plan['grip'], P[]> = {
  plow: [[-4.6, -3.4], [0.2, 0.8, 1], [0.6, 2.6], [-0.4, 6], [-1.9, 10], [-2.1, 13.4, 1], [-9.6, 14, 1], [-9.8, 11.6], [-7.8, 6.4], [-7, 1.4], [-6.4, -1.6]],
  round: [[-4.4, -3.2], [0, 0.8, 1], [0.8, 2.6], [0, 5.4], [-1.2, 8], [-2.6, 10.8], [-6.6, 11.8], [-9.2, 9.8], [-8.6, 6], [-7, 2.4], [-6.2, -1.2]],
  big: [[-4.8, -3.8], [0.4, 0.8, 1], [1.2, 3], [0.2, 7], [-1.2, 11], [-1, 14.4, 1], [-10.6, 15.2, 1], [-10.8, 12.4], [-8.6, 6.8], [-7.6, 1.4], [-6.8, -1.8]],
  target: [[-4.6, -4.6], [0.2, 0.8, 1], [1.6, 2.4], [0.8, 4.8], [-0.4, 6.8], [-0.4, 9.6], [-1.6, 11.8], [-0.4, 14.4, 1], [-10, 14.8, 1], [-10.6, 11], [-8.4, 6], [-7.9, 1], [-7.6, -2.6]],
  bird: [[-4.4, -3.2], [0.2, 0.8, 1], [0.8, 2.8], [0, 6], [-1.8, 8.8], [-2.4, 11.4], [-1.9, 12.8, 1], [-5.6, 12.6], [-8.8, 10], [-8.4, 5.8], [-7, 1.6], [-6.2, -1.4]],
  coffin: [[-4.8, -4, 1], [0.4, 0.8, 1], [1.4, 5, 1], [-1.4, 14.6, 1], [-7.2, 15.2, 1], [-10.4, 6.2, 1], [-7.4, -0.8, 1]],
  wrapped: [[-4.8, -4.2], [0.2, 0.8, 1], [1, 3], [-0.6, 7], [-1.6, 10.4], [-0.2, 14.6, 1], [-5.4, 13], [-9.6, 15, 1], [-10.2, 10.6], [-8.2, 5.4], [-7.4, 0.6], [-7, -2.2]],
};

/** A revolver is small and gets shown large, so its curves are sampled four times as finely as a coat's. */
const curve = (points: readonly P[], closed = true, tension = 0.5, step = 0.36): Curve => coarse(points, closed, tension, step);
const fine = (s: Curve | readonly P[], closed = true): Curve => ('pts' in s ? s : curve(s, closed));
class FinePen extends Pen {
  override fill(s: Curve | readonly P[], color: string | CanvasGradient, alpha = 1): this { return super.fill(fine(s), color, alpha); }
  override inside(s: Curve | readonly P[], fn: () => void): this { return super.inside(fine(s), fn); }
  override form(s: Curve | readonly P[], t: Tone, style: FormStyle = {}): this { return super.form(fine(s), t, style); }
  override contour(s: Curve | readonly P[], w = 1.5, style: { color?: string; alpha?: number } = {}): this { return super.contour(fine(s), w, style); }
  override line(s: Curve | readonly P[], w = 1.1, style: LineStyle = {}): this { return super.line(fine(s, false), w, style); }
  override curve(points: readonly P[], closed = true): Curve { return curve(points, closed); }
}

/** A strip of metal of even width along a line. */
function strip(points: readonly P[], w: number, end = w): Curve {
  const { pts } = curve(points, false);
  const n = pts.length;
  const side = (k: 1 | -1) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)]!; const b = pts[Math.min(n - 1, i + 1)]!; const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; const h = ((w + (end - w) * (i / (n - 1))) / 2) * k; return { x: p.x + ((b.y - a.y) / d) * h, y: p.y - ((b.x - a.x) / d) * h }; });
  return { closed: true, pts: [...side(1), ...side(-1).reverse()] };
}
const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];

/** A line cut into metal: dark, with the light caught on its lower lip. */
function cut(pen: Pen, points: readonly P[] | Curve, w: number, t: Tone, taper: [number, number] = [0.5, 0.15]): void {
  const c = 'pts' in points ? points : curve(points, false, 0.5, 0.22);
  pen.line({ closed: false, pts: c.pts.map((p) => ({ x: p.x + 0.12, y: p.y + 0.24 })) }, w * 0.8, { color: t.rim, alpha: 0.75, taper, wobble: 0 });
  pen.line(c, w, { color: mix(t.deep, INK, 0.45), taper, wobble: 0.1 });
}
/** One curl of scrollwork with its leaves. */
function curl(pen: Pen, x: number, y: number, r: number, from: number, turn: 1 | -1, t: Tone, w = 0.42): void {
  const at = (k: number, q = 1): P => { const a = from + turn * k * TAU * 1.3; const d = r * (1 - k * 0.82) * q; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; };
  cut(pen, Array.from({ length: 15 }, (_, i) => at(i / 14)), w, t);
  for (const k of [0.08, 0.26, 0.45]) { const [ax, ay] = at(k); const [bx, by] = at(k + 0.09, 1.34); const [cx, cy] = at(k + 0.17, 1.02); cut(pen, [[ax, ay], [bx, by], [cx, cy]], w * 0.85, t, [0.2, 0.1]); }
  pen.fill(curve([[x - r * 0.12, y], [x, y - r * 0.12], [x + r * 0.12, y], [x, y + r * 0.12]]), mix(t.deep, INK, 0.4));
}
/** Curls rolling along a band, turning over one after the other. */
function vine(pen: Pen, x0: number, x1: number, y: number, r: number, t: Tone): void {
  const n = Math.max(1, Math.floor((x1 - x0) / (r * 2.05)));
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const up = i % 2 === 0; curl(pen, x0 + step * (i + 0.5), y + (up ? 0.1 : -0.1) * r, r * 0.86, up ? Math.PI * 0.95 : -Math.PI * 0.95, up ? 1 : -1, t, Math.min(0.42, r * 0.24)); }
}

function barrel(pen: Pen, plan: Plan, look: WeaponLook, t: Tone, gold: Tone): void {
  const end = 9 + look.barrel;
  const h = plan.bore / 2;
  const top = BORE - h;
  const low = BORE + h;
  // What hangs under it comes first.
  if (plan.under === 'ejector') {
    const to = 9 + Math.min(look.barrel * 0.66, 17);
    pen.form([[8, low - 0.8, 1], [to, low - 0.8, 1], [to + 0.7, low + 0.6], [to, low + 1.7, 1], [8, low + 2.1, 1]], t, { depth: 0.9, outline: 0.8, rim: 0.3 });
    pen.line([[9.5, low + 0.5], [to - 1, low + 0.35]], 0.42, { color: t.rim, wobble: 0 });
    pen.line([[to - 5.4, low + 1.2], [to - 0.8, low + 1.1]], 0.5, { color: t.line, wobble: 0 });
    pen.form(curve([[to + 0.4, low + 0.2], [to + 2.1, low - 0.1], [to + 2.5, low + 1.2], [to + 1.2, low + 1.9], [to + 0.3, low + 1.4]]), gold, { depth: 0.5, outline: 0.6, rim: 0.25 });
  } else if (plan.under === 'lug') {
    pen.form([[7.4, low - 0.6, 1], [end - 1.4, low - 0.6, 1], [end - 2.6, low + 1.5], [8, low + 2.3, 1]], t, { depth: 0.8, outline: 0.85, rim: 0.3 });
  } else if (plan.under === 'lever') {
    // The rammer: hinged at the frame, held by a catch near the muzzle.
    pen.form([[8, low - 0.5, 1], [14, low - 0.5, 1], [15.4, low + 1.2], [13, low + 3.4], [9.2, low + 3.6, 1]], t, { depth: 1, outline: 0.9, rim: 0.3 });
    pen.form(strip([[12.6, low + 1.7], [20, low + 1.7], [end - 5, low + 1.2]], 1.7, 1.2), t, { depth: 0.6, outline: 0.75, rim: 0.3 });
    pen.form([[end - 6.2, low - 0.4, 1], [end - 3.4, low - 0.4, 1], [end - 4, low + 1.9], [end - 6.4, low + 2.2]], t, { depth: 0.5, outline: 0.7, rim: 0.2 });
    stud(pen, 11.4, low + 1.4, 0.8, gold, 0.4);
  } else if (plan.under === 'slab') {
    // Shaped like a lid, screwed down along its edge.
    pen.form([[8, low - 0.6, 1], [end - 1.2, low - 0.6, 1], [end - 3.4, low + 2.3, 1], [12.6, low + 3.1, 1], [8, low + 2, 1]], t, { depth: 1, outline: 0.95, rim: 0.35 });
    for (let x = 12; x < end - 4; x += 4.4) stud(pen, x, low + 1.2, 0.48, gold, 0.28);
  } else {
    // One long blade, ground from the inside like a scythe.
    const blade = curve([[8, low - 0.6, 1], [end - 0.6, low - 0.6, 1], [end + 0.6, low + 3, 1], [end - 5, low + 1.7], [15, low + 1.6], [11.6, low + 3.2], [8, low + 3.4, 1]]);
    pen.form(blade, t, { depth: 0.5, outline: 0.95, rim: 0.3 });
    pen.inside(blade, () => { pen.line([[11, low + 2.3], [15.4, low + 0.9], [end - 5, low + 0.9], [end, low + 2.6]], 0.45, { color: t.line, alpha: 0.85, wobble: 0 }); pen.line([[12, low + 2.7], [16, low + 1.35], [end - 5, low + 1.4]], 0.4, { color: t.rim, wobble: 0 }); });
  }
  const mouth: P[] = look.shape === 'reckoning' ? [[end - 3, top - 0.8], [end, top - 1.2, 1], [end - 0.9, BORE - 0.9, 1], [end, BORE + 0.6], [end - 0.7, low + 0.4, 1], [end - 3, low, 1]] : [[end, top + 0.15, 1], [end, low - 0.15, 1]];
  const pipe: P[] = [[7.6, top - 0.3, 1], [10.4, top - 0.2], [12, top, 1], ...mouth, [12, low, 1], [7.6, low + 0.4, 1]];
  pen.form(pipe, t, { depth: 1.1, core: 0.5, outline: 1.05, rim: 0.35 });
  pen.inside(pipe, () => {
    if (plan.flats) {
      pen.fill(box(7, top - 1, end + 1, top + h * 0.62), t.light, 0.75);
      pen.fill(box(7, low - h * 0.55, end + 1, low + 1), t.deep, 0.85);
      pen.line([[8, top + h * 0.62], [end, top + h * 0.62]], 0.4, { color: t.line, alpha: 0.8, wobble: 0, taper: [1, 1] });
      pen.line([[8, low - h * 0.55], [end, low - h * 0.55]], 0.4, { color: t.line, alpha: 0.8, wobble: 0, taper: [1, 1] });
    }
    gleam(pen, { x: 10, y: top + h * 0.5 }, { x: end - 0.8, y: top + h * 0.5 }, h * 0.36, t);
    pen.line([[12, low - 0.35], [end - 2, low - 0.35]], 0.3, { color: t.light, alpha: 0.7, wobble: 0 });
  });
  // The hole everybody looks at.
  if (look.shape !== 'reckoning') pen.fill([[end - 0.7, top + 0.2, 1], [end + 0.1, top + 0.3, 1], [end + 0.1, low - 0.3, 1], [end - 0.7, low - 0.2, 1]], t.line, 0.85);
  const ring = (x: number, w: number) => { pen.form(box(x, top - 0.35, x + w, low + 0.35), gold, { depth: 0.6, outline: 0.6, rim: 0.25 }); pen.line([[x + 0.2, top + 0.7], [x + w - 0.2, top + 0.7]], 0.45, { color: gold.rim, wobble: 0, taper: [1, 1] }); };
  if (look.engraving === 2) { ring(end - 2.8, 1.1); ring(11, 1.1); }
  if (look.shape === 'buntline') { ring(9 + look.barrel * 0.5, 1.3); ring(end - 3, 1.2); }
  if (look.shape === 'reckoning') for (let x = 13; x < end - 4; x += 2.7) pen.form([[x, top + 0.3, 1], [x + 0.5, top - 1.5], [x + 1.6, top - 1.2], [x + 2.1, top + 0.3, 1]], t, { depth: 0.5, outline: 0.65, rim: 0.3 });
  if (look.engraving) { const r = h * 0.78; vine(pen, 12.8, look.engraving === 2 ? end - 3.4 : Math.min(end - 2, 12.8 + r * 6.2), BORE + 0.15, r, t); }

  // Front sight.
  const s = end - 2.4;
  const brass = lightness(look.accent) > 0.62 ? gold : t;
  if (plan.sight === 'blade') pen.form([[s - 2.6, top + 0.2, 1], [s - 0.4, top - 2.1], [s + 0.9, top - 1.9], [s + 1.2, top + 0.2, 1]], brass, { depth: 0.6, outline: 0.7, rim: 0.3 });
  if (plan.sight === 'bead') { pen.form([[s - 1, top + 0.2, 1], [s - 0.4, top - 0.9, 1], [s + 0.6, top - 0.9, 1], [s + 1, top + 0.2, 1]], t, { depth: 0.3, outline: 0.6, rim: 0.2 }); stud(pen, s + 0.1, top - 1.4, 0.8, gold, 0.4); }
  if (plan.sight === 'tall') pen.form([[s - 2.4, top + 0.2, 1], [s - 1.2, top - 1, 1], [s - 1.6, top - 3, 1], [s + 0.6, top - 3.2, 1], [s + 1.2, top + 0.2, 1]], brass, { depth: 0.6, outline: 0.7, rim: 0.3 });
  if (plan.sight === 'cross') { pen.form(box(s - 1.6, top - 0.8, s + 1.6, top + 0.3), t, { depth: 0.3, outline: 0.6, rim: 0.2 }); pen.form([[s - 0.5, top - 0.7, 1], [s - 0.5, top - 2.1, 1], [s - 1.5, top - 2.1, 1], [s - 1.5, top - 3.1, 1], [s - 0.5, top - 3.1, 1], [s - 0.5, top - 4.3, 1], [s + 0.5, top - 4.3, 1], [s + 0.5, top - 3.1, 1], [s + 1.5, top - 3.1, 1], [s + 1.5, top - 2.1, 1], [s + 0.5, top - 2.1, 1], [s + 0.5, top - 0.7, 1]], gold, { depth: 0.4, outline: 0.6, rim: 0.25 }); }
  if (plan.sight === 'fang') pen.form([[s - 2.8, top + 0.2, 1], [s - 0.8, top - 1.4], [s + 1.8, top - 3.6, 1], [s + 1.2, top - 1], [s + 1.4, top + 0.2, 1]], t, { depth: 0.6, outline: 0.7, rim: 0.35 });
}

function hammer(pen: Pen, plan: Plan, t: Tone, gold: Tone): void {
  const shapes: Record<Plan['hammer'], P[]> = {
    spur: [[-1.4, -6, 1], [-1.6, -9.8, 1], [-3.2, -10.4], [-5.4, -11.2], [-8.6, -13, 1], [-7.8, -10.6], [-5.8, -8.4], [-5.4, -4.6, 1]],
    bob: [[-1.4, -6, 1], [-1.6, -9.6, 1], [-3.4, -10.6], [-5.6, -9.8], [-5.9, -7.6], [-5.4, -4.6, 1]],
    broad: [[-1.4, -6, 1], [-1.6, -10, 1], [-4, -10.6], [-6.4, -11.4], [-9.6, -11.2, 1], [-9.4, -9.6], [-6.4, -8], [-5.8, -4.6, 1]],
    swept: [[-1.4, -6, 1], [-1.6, -9.4, 1], [-3.4, -10], [-6.6, -9.8], [-9, -11, 1], [-8.6, -8.8], [-6.2, -7.2], [-5.4, -4.4, 1]],
    beak: [[-1.4, -6, 1], [-1.4, -10.4, 1], [-3.8, -13.2], [-7, -13.4], [-10.2, -10.4, 1], [-7.6, -10.8], [-6, -9.4], [-5.8, -4.6, 1]],
    horn: [[-1.4, -6, 1], [-1.4, -10, 1], [-4, -10.6], [-6.6, -12], [-7, -15.2, 1], [-9.4, -12.6], [-9, -9.4], [-6, -4.4, 1]],
  };
  const shape = curve(shapes[plan.hammer]);
  pen.form(shape, t, { depth: 1, outline: 0.95, rim: 0.4 });
  if (plan.hammer === 'beak') { stud(pen, -5.2, -11.6, 0.7, gold, 0.35); return; }
  pen.inside(shape, () => { for (let i = 0; i < 4; i++) pen.line([[-8.8 + i * 0.95, -14], [-7.4 + i * 0.95, -9.8]], 0.32, { color: t.line, alpha: 0.75 }); });
}

function guard(pen: Pen, plan: Plan, t: Tone): void {
  pen.form(strip([[3.2, 0.8], [2.4, 2.8], [2.5, 4.2], [3.4, 5.3]], 1.3, 0.8), t, { depth: 0.5, outline: 0.65, rim: 0.25 });
  const lines: Record<Plan['guard'], P[]> = {
    round: [[-0.6, 1.4], [0, 4.6], [2.2, 6.9], [5.2, 6.6], [7.2, 4], [7.8, 1.2]],
    slim: [[-0.4, 1.4], [0.4, 4.2], [2.4, 5.9], [5, 5.7], [6.6, 3.6], [7, 1.2]],
    square: [[8.6, 1.2], [8, 4.6], [5.4, 7], [1.6, 7], [-1, 6.4, 1], [-0.4, 3.6], [-0.4, 1.2]],
    hook: [[7.8, 1.2], [7.2, 4], [5.2, 6.4], [2.4, 6.8], [0.2, 4.6], [-0.4, 1.4]],
    arch: [[-0.6, 1.4], [0.2, 4.8], [3.8, 8.6, 1], [7.2, 4.8], [8.2, 1.2]],
    claw: [[8, 1.2], [8.4, 4], [6.8, 6.8], [3.4, 7.8], [0.4, 9.2]],
  };
  const w = plan.guard === 'slim' ? 1 : 1.35;
  if (plan.guard === 'hook') pen.form(strip([[2.4, 6.8], [0.8, 8.6], [-1.8, 9]], 1.2, 0.6), t, { depth: 0.5, outline: 0.65, rim: 0.25 });
  pen.form(strip(lines[plan.guard], w, plan.guard === 'claw' ? 0.35 : w), t, { depth: 0.6, outline: 0.75, rim: 0.3 });
}

function grip(pen: Pen, plan: Plan, look: WeaponLook, t: Tone, gold: Tone): void {
  const shape = curve(GRIPS[plan.grip]);
  const stuff = tone(look.grip, 0.35);
  pen.form(shape, stuff, { depth: 1.7, core: 0.8, outline: 1.1, rim: 0.4 });
  const pale = lightness(look.grip) > 0.76;
  pen.inside(shape, () => {
    if (plan.grip === 'wrapped') {
      // Wound with wire, red as it gets.
      for (let y = -2; y < 15; y += 1.75) { pen.line([[-12, y + 1.4], [-5, y - 0.2], [3, y + 0.5]], 0.95, { color: stuff.line, wobble: 0 }); pen.line([[-12, y + 0.8], [-5, y - 0.8], [3, y - 0.1]], 0.42, { color: gold.base, wobble: 0, taper: [0.6, 0.6] }); }
    } else if (plan.grip === 'target') {
      const field = curve([[-4.4, 1.4], [-1, 3], [-1.6, 8], [-2.6, 12.2, 1], [-8.4, 12.4, 1], [-8, 8], [-6.6, 3]]);
      pen.inside(field, () => { pen.fill(field, stuff.shade, 0.7); for (let i = -14; i < 16; i += 1.05) { pen.line([[-14, i], [4, i + 13]], 0.3, { color: stuff.line, alpha: 0.85, wobble: 0, taper: [1, 1] }); pen.line([[-14, i + 9], [4, i - 4]], 0.3, { color: stuff.line, alpha: 0.85, wobble: 0, taper: [1, 1] }); } });
      pen.contour(field, 0.4, { color: stuff.line });
    } else if (pale) {
      // Mother-of-pearl, ivory, bone: it glows in bands.
      for (const [y, c] of [[1, '#e7d3da'], [4.6, '#cfe0da'], [8.4, '#efe0bf'], [11.6, '#d8cfe2']] as const) pen.line([[-11, y + 2.4], [-5, y], [2, y + 1.2]], 2.6, { color: mix(look.grip, c, 0.6), alpha: 0.42, taper: [1, 1] });
      pen.line([[-2.4, 1], [-2.8, 6], [-4.2, 11.6]], 0.9, { color: '#fffaf0', alpha: 0.9 });
    } else {
      for (let i = 0; i < 8; i++) { const x = -8.6 + i * 1.3 + pen.rng.range(-0.3, 0.3); pen.line([[x + 3.6, -4], [x + 1.6, 3], [x + 0.4 + Math.sin(i) * 0.7, 8], [x - 0.8, 15]], 0.36, { color: i % 3 ? stuff.deep : stuff.light, alpha: 0.75 }); }
      pen.line([[-1.6, 1.8], [-2.2, 6], [-3.6, 11.4]], 0.8, { color: stuff.rim, alpha: 0.7 });
    }
    if (look.engraving === 2 && plan.grip !== 'wrapped' && plan.grip !== 'coffin' && plan.grip !== 'target') { curl(pen, -5.4, 9.6, 2, 0, 1, stuff, 0.4); curl(pen, -3.8, 3, 1.6, Math.PI, -1, stuff, 0.36); }
  });
  if (plan.grip === 'coffin') {
    // A lid with its cross on it.
    pen.contour([[-4.6, -1.6, 1], [-0.6, 1.8, 1], [0.1, 5, 1], [-2.4, 13.2, 1], [-6.6, 13.6, 1], [-9, 6, 1], [-6.8, 0.4, 1]], 0.5, { color: gold.base });
    pen.ctx.save(); pen.ctx.translate(-4.6, 6.2); pen.ctx.rotate(0.13);
    pen.form([[-0.6, -4, 1], [0.6, -4, 1], [0.6, -1.8, 1], [2.4, -1.8, 1], [2.4, -0.6, 1], [0.6, -0.6, 1], [0.6, 4.4, 1], [-0.6, 4.4, 1], [-0.6, -0.6, 1], [-2.4, -0.6, 1], [-2.4, -1.8, 1], [-0.6, -1.8, 1]], gold, { depth: 0.4, outline: 0.5, rim: 0.25 });
    pen.ctx.restore();
    return;
  }
  // Metal down the back and across the butt, and the screw that holds it all together.
  if (plan.grip === 'plow' || plan.grip === 'big') { const b = GRIPS[plan.grip]; const [ax, ay] = b[5]!; const [bx, by] = b[6]!; pen.form([[ax + 0.3, ay - 1.3, 1], [ax + 0.2, ay + 0.3, 1], [bx - 0.2, by + 0.3, 1], [bx - 0.1, by - 1.5, 1]], gold, { depth: 0.6, outline: 0.75, rim: 0.3 }); }
  if (plan.grip === 'target' || look.shape === 'buntline') { stud(pen, -3.2, 1.6, 1.25, gold, 0.45); return; }
  const [x, y] = plan.grip === 'round' || plan.grip === 'bird' ? [-4.4, 5.4] : plan.grip === 'wrapped' ? [-5, 11.9] : [-4.3, 7];
  stud(pen, x, y, 0.95, gold, 0.4);
  if (plan.grip !== 'wrapped') pen.line([[x - 0.6, y + 0.25], [x + 0.6, y - 0.25]], 0.35, { color: gold.line, wobble: 0, taper: [1, 1] });
}

function drum(pen: Pen, plan: Plan, look: WeaponLook, t: Tone, gold: Tone): void {
  const [x0, x1, r] = plan.drum;
  const mid = BORE + r - plan.bore * 0.36 - 0.9;
  const shape = curve([[x0 + 0.3, mid - r + 0.5], [x0 + 1, mid - r, 1], [x1 - 1.2, mid - r, 1], [x1, mid - r + 1.2], [x1, mid + r - 1.2], [x1 - 1.2, mid + r, 1], [x0 + 1, mid + r, 1], [x0 + 0.3, mid + r - 0.5]]);
  pen.form(shape, t, { depth: 1.2, core: 0.6, outline: 1.1, rim: 0.4 });
  pen.inside(shape, () => {
    pen.fill(box(x0, mid + r * 0.42, x1, mid + r + 1), t.shade);
    pen.fill(box(x0, mid + r * 0.72, x1, mid + r + 1), t.deep);
    gleam(pen, { x: x0 + 0.8, y: mid - r * 0.62 }, { x: x1 - 0.4, y: mid - r * 0.62 }, 0.75, t);
    if (plan.cut === 'flutes' || plan.cut === 'embers') {
      const hot = plan.cut === 'embers';
      for (const [k, h] of [[-0.42, 0.95], [0.12, 1.15], [0.66, 0.8]] as const) {
        const y = mid + r * k;
        const from = x0 + (x1 - x0) * 0.4;
        const f = curve([[from, y], [from + 0.9, y - h], [x1 + 1, y - h, 1], [x1 + 1, y + h, 1], [from + 0.9, y + h]]);
        pen.fill(f, hot ? mix(gold.base, '#ff7a3a', 0.25) : t.deep);
        pen.inside(f, () => { pen.crescent(f, hot ? gold.deep : t.line, 0, 0.75, 0.9); pen.line([[from + 0.8, y + h * 0.62], [x1, y + h * 0.62]], 0.42, { color: hot ? '#ffd09a' : t.rim, wobble: 0 }); });
        pen.contour(f, 0.42, { color: t.line });
        pen.fill(box(x0 + 1.4, y - 0.5, x0 + 2.4, y + 0.45), t.line, 0.85);
      }
    } else if (plan.cut === 'coffins') {
      for (const k of [-0.44, 0.34]) { const y = mid + r * k; const f: P[] = [[x0 + 2, y - 0.75, 1], [x0 + 4.2, y - 1.45, 1], [x1 - 1.1, y - 0.7, 1], [x1 - 1.1, y + 0.7, 1], [x0 + 4.2, y + 1.45, 1], [x0 + 2, y + 0.75, 1]]; pen.fill(f, t.line); pen.contour(f, 0.5, { color: gold.base }); pen.line([[x0 + 3, y + 0.05], [x1 - 1.8, y + 0.05]], 0.35, { color: gold.shade }); }
    } else {
      // A roll-engraved scene round the cylinder: hills, a rider, a sun nobody is going to reach.
      pen.line([[x0 + 1.6, mid - r], [x0 + 1.7, mid + r]], 0.35, { color: t.line, taper: [1, 1] });
      for (let i = 0; i < 3; i++) pen.fill(box(x0 + 0.5, mid - r * 0.5 + i * r * 0.6, x0 + 1.2, mid - r * 0.26 + i * r * 0.6), t.line, 0.8);
      cut(pen, [[x0 + 2.2, mid + 1.4], [x0 + 4.2, mid - 0.4], [x0 + 5.6, mid + 0.9], [x0 + 7.4, mid - 0.9], [x1 - 0.5, mid + 1]], 0.4, t);
      cut(pen, [[x0 + 2.2, mid + 2.7], [x0 + 5, mid + 2.2], [x1 - 0.5, mid + 2.8]], 0.34, t);
      cut(pen, curve([[x0 + 7.6, mid - 2.6], [x0 + 8.4, mid - 3.3], [x0 + 9.1, mid - 2.6], [x0 + 8.4, mid - 1.9]]), 0.34, t);
      cut(pen, [[x0 + 3.3, mid - 0.9], [x0 + 3.5, mid - 2], [x0 + 4.4, mid - 1.9], [x0 + 4.8, mid - 0.9]], 0.42, t);
    }
    if (look.engraving === 2 && plan.cut !== 'coffins') { curl(pen, x0 + 2.1, mid - r * 0.15, 1.2, 0.4, 1, t, 0.32); curl(pen, x0 + 2.1, mid + r * 0.45, 1.05, 2.6, -1, t, 0.3); }
  });
  pen.contour(shape, 0.5, { color: t.line });
}

export function paintGun(on: Pen, look: WeaponLook): void {
  const pen = new FinePen(on.ctx, 3);
  const plan = PLANS[look.shape] ?? (PLANS.army as Plan);
  const t = tone(look.metal, 0.7);
  const gold = tone(look.accent, 0.7);
  const [x0, x1, r] = plan.drum;
  const mid = BORE + r - plan.bore * 0.36 - 0.9;
  const roof = mid - r - 1.3;
  const sole = mid + r + 0.9;
  hammer(pen, plan, t, gold);
  barrel(pen, plan, look, t, gold);
  guard(pen, plan, plan.guard === 'square' || plan.guard === 'round' || plan.guard === 'claw' ? gold : t);
  grip(pen, plan, look, t, gold);
  // Frame: strap over the cylinder, shield behind it, and the belly the guard hangs from.
  const square = look.shape === 'target' || look.shape === 'grave';
  const frame: P[] = [[-5.2, -5.6], [-4.4, roof + 1.6], [x0 - 1.4, roof + 0.1, square ? 1 : 0], [x1 - 1, roof, square ? 1 : 0], [x1 + 2, roof + 0.7, 1], [x1 + 2.4, -4], [x1 + 2, sole - 0.6, 1], [x1 - 0.6, sole + 0.7], [2, sole + 0.9], [-1, sole + 0.6, 1], [-3.4, -0.4], [-5.4, -2.8]];
  const shape = curve(frame);
  pen.form(shape, t, { depth: 1.2, core: 0.55, outline: 1.1, rim: 0.4 });
  pen.inside(shape, () => {
    pen.line([[x0 - 1, roof + 0.75], [x1 + 1.4, roof + 0.75]], 0.6, { color: t.rim, wobble: 0 });
    pen.fill(box(x0 - 0.5, roof + 1.25, x1 + 0.7, sole - 0.1), t.line);
    pen.line([[-3.6, -6.8], [-4.1, -4], [-3, -1.4]], 0.7, { color: t.rim, alpha: 0.85 });
    pen.line([[-2.6, -6.8], [-3, -4], [-2.1, -1.2]], 0.6, { color: t.deep });
    if (look.engraving) { curl(pen, -2.9, -3.6, 1.5, 1.2, -1, t, 0.4); if (look.engraving === 2) { vine(pen, 0.4, x1, sole + 0.15, 0.75, t); curl(pen, x1 + 1.3, -1, 1, 2, 1, t, 0.32); } }
  });
  stud(pen, -1.9, sole - 0.6, 0.6, t, 0.32);
  stud(pen, x1 + 1.3, sole - 1.4, 0.55, t, 0.3);
  if (look.shape === 'target') { pen.form(box(-4.6, roof - 1.5, -1.2, roof + 0.2), t, { depth: 0.5, outline: 0.7, rim: 0.3 }); pen.fill(box(-3.4, roof - 1.6, -2.6, roof - 0.7), t.line); }
  drum(pen, plan, look, t, gold);
}

/**
 * An open-top holster with tooled leather, tied to the leg. The grip of the revolver that sits in it is at the origin and its barrel points down.
 * Paint 'back', hang the gun, paint 'front' over it. `leather` and `metal` are colours, `barrel` is look.barrel.
 */
export function paintHolster(on: Pen, half: 'back' | 'front', leather: string, metal: string, barrel = 24): void {
  const pen = new FinePen(on.ctx, 5);
  const t = tone(leather, 0.35);
  const m = tone(metal, 0.7);
  const end = Math.min(43, 12 + barrel);
  if (half === 'back') {
    // The loop from the belt, and the skirt that keeps it off the leg.
    pen.form([[0, -10, 1], [9.4, -10.4, 1], [10.4, -2], [12.4, 6], [12.8, 16], [10.6, Math.min(end - 5, 28)], [4, Math.min(end - 2, 31)], [-4.6, Math.min(end - 5, 28)], [-5.6, 15], [-4, 5], [-1, -2]], t, { depth: 2.2, outline: 1.4 });
    pen.stitch([[0.8, -9], [0, -1.6], [-2.8, 5.6], [-4.4, 15], [-3.6, Math.min(end - 7, 26)]], t.light, 1, 0.9, 0.45);
    pen.stitch([[8.6, -9.2], [9.4, -1.6], [11.3, 6.6], [11.7, 16]], t.light, 1, 0.9, 0.45);
    return;
  }
  const pouch = pen.curve([[-3.4, 8.4, 1], [0.6, 5.2], [5, 6], [9.2, 3, 1], [11, 8], [10.8, 16], [9.6, end * 0.66], [8.6, end - 1.2], [5.2, end + 1.4], [2, end - 0.8], [0.2, end * 0.66], [-2.8, 17]]);
  pen.form(pouch, t, { depth: 2.6, core: 1.2, outline: 1.6 });
  pen.inside(pouch, () => {
    // Tooling: a border, and one long scroll down the middle.
    const inner = pen.curve([[-1.4, 9.8], [1.6, 7.4], [5.2, 8], [8.4, 5.8], [9.4, 9], [9.2, 16], [7.8, end * 0.66], [7, end - 3], [5, end - 1.4], [3.2, end - 3], [1.9, end * 0.64], [-1, 17]]);
    pen.contour(inner, 0.5, { color: t.line, alpha: 0.9 });
    pen.inside(inner, () => { for (let y = 9, i = 0; y < end - 5; y += 5.2, i++) curl(pen, 4.4 + (i % 2 ? -0.8 : 0.8) - y * 0.01, y + 2.4, Math.max(1.4, 2.7 - y * 0.035), i % 2 ? 0.4 : 2.7, i % 2 ? -1 : 1, t, 0.45); });
    pen.line([[9.8, 7], [9.9, 16], [8.4, end - 4]], 0.7, { color: t.rim, alpha: 0.7 });
    pen.stitch([[-2.2, 9.8], [-1.9, 17], [1.1, end * 0.66], [2.9, end - 2]], t.light, 1, 0.9, 0.45);
  });
  // The strap that holds the pouch to its skirt, with a silver dollar somebody hammered flat.
  const strap = pen.curve([[-5, 14.4, 1], [3, 14.9], [12.2, 12.8, 1], [12.4, 16.6, 1], [3, 18.8], [-5, 18.2, 1]]);
  pen.form(strap, t, { depth: 1, outline: 1.1, rim: 0.4 });
  stud(pen, 4.4, 16.6, 1.5, m, 0.5);
  pen.line([[1.6, end - 3.2], [-3.4, end - 2], [-8, end - 4.4]], 0.95, { color: t.line });
  pen.line([[1.6, end - 3.4], [-2.4, end - 0.4], [-5.4, end + 1.4]], 0.7, { color: t.line });
}

/** The revolver on its own, lying level, muzzle to the right, as large as the frame allows. */
export async function gunPicture(look: WeaponLook, w: number, h: number): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  const long = look.barrel + 22;
  const k = Math.min(c.width / long, c.height / GUN_BOX.h);
  x.setTransform(k, 0, 0, k, (c.width - long * k) / 2 + 11.4 * k, (c.height - GUN_BOX.h * k) / 2 - GUN_BOX.y * k);
  paintGun(new Pen(x, 3), look);
  return c;
}
