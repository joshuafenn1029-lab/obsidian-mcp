/** Flat drawings that get hung on solids or stood up as cards: windows, doors, signs, wheels, horses, plants. */
import { INK, mix, tone } from '../../src/art/color';
import { curve, ellipse, Pen, rect, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { boards as boardFinish, flat } from './finish';
import type { Flat } from './solid';

const shelf = new Map<string, Flat>();
/** Each drawing is made once. */
const once = (key: string, make: () => Flat): Flat => { let f = shelf.get(key); if (!f) { f = make(); shelf.set(key, f); } return f; };
const seedOf = (key: string): number => [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function planks(pen: Pen, x: number, y: number, w: number, h: number, color: string, size: number, tall: boolean): void {
  const t = tone(color);
  const n = Math.max(1, Math.round((tall ? w : h) / size));
  const s = (tall ? w : h) / n;
  for (let i = 0; i < n; i++) {
    const c = mix(color, pen.rng.chance(0.5) ? t.shade : t.light, pen.rng.range(0, 0.3));
    pen.fill(tall ? rect(x + i * s, y, s + 0.3, h) : rect(x, y + i * s, w, s + 0.3), c);
    for (let k = 0; k < 3; k++) { const o = pen.rng.range(0.15, 0.85) * s; const a = pen.rng.range(0, 0.4); const b = pen.rng.range(0.6, 1); pen.line(tall ? [[x + i * s + o, y + h * a], [x + i * s + o + pen.rng.range(-1, 1), y + h * b]] : [[x + w * a, y + i * s + o], [x + w * b, y + i * s + o + pen.rng.range(-1, 1)]], 0.7, { color: t.deep, alpha: 0.5 }); }
    if (i) pen.line(tall ? [[x + i * s, y], [x + i * s, y + h]] : [[x, y + i * s], [x + w, y + i * s]], 1.4, { taper: [0.8, 0.6] });
  }
}
/** Shadow a deep opening throws on what lies in it: from the top, and from the side away from the middle of the street. */
function recess(pen: Pen, x: number, y: number, w: number, h: number, d: number): void {
  pen.fill([[x, y, 1], [x + w, y, 1], [x + w, y + d, 1], [x + d * 0.7, y + d * 1.2, 1], [x + d * 0.6, y + h, 1], [x, y + h, 1]], INK, 0.55);
}

export interface WindowStyle { trim?: string; panes?: [number, number]; curtain?: string | null; state?: 'whole' | 'broken' | 'boarded' | 'dark'; round?: boolean }
export function windowArt(w: number, h: number, o: WindowStyle = {}): Flat {
  const { trim = '#8a7252', panes = [2, 2], curtain = '#c9b48c', state = 'whole', round = false } = o;
  const key = `window ${w} ${h} ${JSON.stringify(o)}`;
  const f = 9;
  const hole = (): P[] => (round ? [[f, h, 1], [f, w * 0.42], [w * 0.5, f], [w - f, w * 0.42], [w - f, h, 1]] : [[f, f, 1], [w - f, f, 1], [w - f, h - f, 1], [f, h - f, 1]]);
  const drape = (pen: Pen, c: string): void => {
    const t = tone(c);
    for (const s of [0, 1]) {
      const X = (v: number): number => (s ? w - v : v);
      pen.form([[X(f), f, 1], [X(w * 0.44), f, 1], [X(w * 0.36), h * 0.42], [X(w * 0.2), h * 0.72], [X(f), h * 0.78, 1]], t, { depth: 3, core: 1, rim: 0, outline: 1 });
      for (let k = 1; k < 4; k++) pen.line([[X(f + k * w * 0.08), f], [X(f + k * w * 0.05), h * 0.6]], 1, { color: t.deep, alpha: 0.7 });
    }
  };
  return once(key, () => flat(w, h, 2, (pen) => {
    pen.fill(rect(0, 0, w, h), trim);
    pen.inside(hole(), () => {
      pen.fill(rect(0, 0, w, h), '#241d27');
      if (state !== 'dark') {
        pen.fill([[0, 0, 1], [w, 0, 1], [w, h * 0.3, 1], [0, h * 0.62, 1]], '#6f6470', 0.7);
        pen.fill([[w * 0.12, h * 0.52, 1], [w * 0.62, 0, 1], [w * 0.8, 0, 1], [w * 0.12, h * 0.72, 1]], '#e8c08a', 0.4);
        if (curtain) drape(pen, curtain);
      }
      if (state === 'broken') { pen.fill([[w * 0.2, h * 0.2, 1], [w * 0.52, h * 0.32, 1], [w * 0.8, h * 0.16, 1], [w * 0.68, h * 0.5, 1], [w * 0.86, h * 0.74, 1], [w * 0.5, h * 0.62, 1], [w * 0.24, h * 0.8, 1], [w * 0.36, h * 0.46, 1]], '#0f0b10'); for (const [x, y] of [[0.1, 0.1], [0.9, 0.08], [0.92, 0.86], [0.1, 0.92]]) pen.line([[w * 0.5, h * 0.45], [w * x, h * y]], 1, { color: '#a89aa0', alpha: 0.6 }); }
      recess(pen, f, f, w - f * 2, h - f * 2, 7);
      const t = tone(trim);
      const bar = (a: P[]): void => { pen.form(a, t, { depth: 1.4, core: 0, rim: 0.5, outline: 0.9 }); };
      for (let i = 1; i < panes[0]; i++) { const x = (w * i) / panes[0]; bar([[x - 2.2, 0, 1], [x + 2.2, 0, 1], [x + 2.2, h, 1], [x - 2.2, h, 1]]); }
      for (let i = 1; i < panes[1]; i++) { const y = (h * i) / panes[1]; const b = i * 2 === panes[1] ? 3.6 : 2.2; bar([[0, y - b, 1], [w, y - b, 1], [w, y + b, 1], [0, y + b, 1]]); }
    });
    pen.contour(curve(hole()), 1.7);
    if (state === 'boarded') { const r = new Rng(seedOf(key)); for (let i = 0; i < 3; i++) { const y = h * (0.2 + i * 0.28); const a = r.range(-9, 9); pen.form([[-2, y - 8 + a, 1], [w + 2, y - 8 - a, 1], [w + 2, y + 9 - a, 1], [-2, y + 9 + a, 1]], tone(mix('#8a7a66', '#5d5048', r.next())), { depth: 3, outline: 1.5, rim: 0.6 }); } }
  }, state === 'whole' || state === 'broken' ? (pen, ctx) => {
    ctx.save();
    pen.trace(hole()); ctx.clip();
    pen.fill(rect(0, 0, w, h), '#ffffff', state === 'broken' ? 0.4 : 1);
    if (curtain) for (const s of [0, 1]) { const X = (v: number): number => (s ? w - v : v); pen.fill([[X(f), f, 1], [X(w * 0.44), f, 1], [X(w * 0.36), h * 0.42], [X(w * 0.2), h * 0.72], [X(f), h * 0.78, 1]], '#8a8a8a'); }
    for (let i = 1; i < panes[0]; i++) pen.fill(rect((w * i) / panes[0] - 2.2, 0, 4.4, h), '#000');
    for (let i = 1; i < panes[1]; i++) pen.fill(rect(0, (h * i) / panes[1] - 2.4, w, 4.8), '#000');
    ctx.restore();
  } : undefined, seedOf(key)));
}

export type DoorKind = 'plain' | 'glass' | 'swing' | 'barn' | 'open' | 'arch';
export function doorArt(w: number, h: number, kind: DoorKind, color = '#6b4a33', trim = '#8a7252'): Flat {
  const key = `door ${w} ${h} ${kind} ${color} ${trim}`;
  const f = kind === 'barn' ? 6 : 9;
  const lit = kind === 'swing' || kind === 'open' || kind === 'glass';
  const hole = (): P[] => (kind === 'arch' ? [[f, h, 1], [f, w * 0.62], [w * 0.5, f], [w - f, w * 0.62], [w - f, h, 1]] : [[f, f, 1], [w - f, f, 1], [w - f, h, 1], [f, h, 1]]);
  return once(key, () => flat(w, h, 2, (pen) => {
    const t = tone(color);
    pen.fill(rect(0, 0, w, h), trim);
    pen.inside(hole(), () => {
      if (kind === 'swing' || kind === 'open') {
        pen.fill(rect(0, 0, w, h), '#1c1519');
        pen.fill([[w * 0.3, h, 1], [w * 0.42, h * 0.62, 1], [w * 0.8, h * 0.62, 1], [w, h, 1]], '#3b2a24');
        if (kind === 'swing') for (const s of [0, 1]) {
          const X = (v: number): number => (s ? w - v : v);
          pen.form([[X(f), h * 0.36, 1], [X(w * 0.28), h * 0.38], [X(w * 0.49), h * 0.44, 1], [X(w * 0.49), h * 0.8, 1], [X(f), h * 0.8, 1]], t, { depth: 3, outline: 1.6 });
          for (let i = 0; i < 6; i++) { const y = h * (0.47 + i * 0.05); pen.line([[X(f + 5), y], [X(w * 0.44), y]], 1.6, { color: t.deep, alpha: 0.85 }); }
        }
      } else if (kind === 'barn') {
        planks(pen, 0, 0, w, h, color, 15, true);
        for (const [a, b] of [[0.02, 0.1], [0.46, 0.54], [0.9, 0.98]]) pen.form(rect(0, h * a, w, h * (b - a)), tone(mix(color, trim, 0.6)), { depth: 2, outline: 1.5 });
        for (const y of [0.1, 0.54]) pen.form([[0, h * (y + 0.36), 1], [w * 0.1, h * (y + 0.36), 1], [w, h * (y + 0.03), 1], [w, h * y, 1], [w * 0.9, h * y, 1], [0, h * (y + 0.32), 1]], tone(mix(color, trim, 0.6)), { depth: 2, outline: 1.5 });
        pen.line([[w * 0.5, 0], [w * 0.5, h]], 3, { taper: [1, 1] });
      } else {
        planks(pen, 0, 0, w, h, color, kind === 'arch' ? 17 : 26, true);
        const panel = (x: number, y: number, a: number, b: number, c: string): void => { pen.form(rect(x * w, y * h, a * w, b * h), tone(c), { depth: 3, core: 1.2, rim: 0.8, outline: 1.3, light: { x: -0.6, y: 0.8 } }); };
        if (kind === 'plain') for (const [x, y, a, b] of [[0.2, 0.12, 0.24, 0.34], [0.56, 0.12, 0.24, 0.34], [0.2, 0.56, 0.24, 0.34], [0.56, 0.56, 0.24, 0.34]]) panel(x, y, a, b, mix(color, t.shade, 0.4));
        if (kind === 'glass') { panel(0.2, 0.1, 0.6, 0.44, '#4a4048'); pen.fill([[w * 0.22, h * 0.5, 1], [w * 0.6, h * 0.12, 1], [w * 0.74, h * 0.12, 1], [w * 0.22, h * 0.53, 1]], '#d9b98c', 0.4); panel(0.2, 0.62, 0.6, 0.28, mix(color, t.shade, 0.4)); }
        if (kind === 'arch') for (const y of [0.36, 0.78]) { pen.line([[f, h * y], [w * 0.38, h * y]], 4, { color: '#2a2224', taper: [1, 0.2] }); pen.line([[w - f, h * y], [w * 0.62, h * y]], 4, { color: '#2a2224', taper: [1, 0.2] }); }
        pen.fill(ellipse(w * (kind === 'arch' ? 0.56 : 0.86), h * 0.54, 3.4, 3.4), '#c9a052');
        if (kind === 'arch') pen.line([[w * 0.5, 0], [w * 0.5, h]], 2, { taper: [1, 1] });
      }
      recess(pen, f, f, w - f * 2, h, 8);
    });
    pen.contour(curve(hole()), 1.8);
  }, lit ? (pen, ctx) => {
    ctx.save();
    pen.trace(hole()); ctx.clip();
    if (kind === 'glass') pen.fill(rect(0.2 * w, 0.1 * h, 0.6 * w, 0.44 * h), '#fff');
    else { pen.fill(rect(0, 0, w, h), '#d8d8d8'); if (kind === 'swing') for (const s of [0, 1]) { const X = (v: number): number => (s ? w - v : v); pen.fill([[X(f), h * 0.36, 1], [X(w * 0.28), h * 0.38], [X(w * 0.49), h * 0.44, 1], [X(w * 0.49), h * 0.8, 1], [X(f), h * 0.8, 1]], '#101010'); } }
    ctx.restore();
  } : undefined, seedOf(key)));
}

/** A painted word. With `ground` it is a board, without one the letters go straight onto the wall. */
export function signArt(text: string, w: number, h: number, o: { ground?: string; ink?: string; worn?: number; frame?: boolean; small?: string } = {}): Flat {
  const { ground, ink = '#efe0bd', worn = 0.35, frame = true, small } = o;
  const key = `sign ${text} ${w} ${h} ${JSON.stringify(o)}`;
  return once(key, () => flat(w, h, 2, (pen, ctx) => {
    const rng = new Rng(seedOf(key));
    if (ground) {
      planks(pen, 0, 0, w, h, ground, h / 2.6, false);
      if (frame) { ctx.strokeStyle = ink; ctx.globalAlpha = 0.75; ctx.lineWidth = Math.max(1.4, h * 0.028); ctx.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h - h * 0.18); ctx.globalAlpha = 1; }
    }
    const letter = (line: string, y: number, size: number, most: number, font: string): void => {
      ctx.save();
      ctx.font = `${size}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const k = Math.min(1, most / ctx.measureText(line).width);
      ctx.translate(w / 2, y);
      ctx.scale(k, 1);
      if (!ground) { ctx.fillStyle = INK; ctx.globalAlpha = 0.6; ctx.fillText(line, -size * 0.035 / k, size * 0.045); ctx.globalAlpha = 1; }
      ctx.fillStyle = ink;
      ctx.fillText(line, 0, 0);
      ctx.restore();
    };
    letter(text, h * (small ? 0.4 : 0.53), h * (small ? 0.56 : 0.74), w - h * 0.42, 'Sancreek');
    if (small) letter(small, h * 0.8, h * 0.2, w - h * 0.6, '"Arbutus Slab"');
    // Weather takes the paint off along the grain.
    ctx.globalCompositeOperation = ground ? 'source-over' : 'destination-out';
    for (let i = 0; i < worn * w * 0.5; i++) { const x = rng.range(0, w); const y = rng.range(0, h); const l = rng.range(4, 26); pen.line([[x, y], [x + l, y + rng.range(-0.8, 0.8)]], rng.range(0.6, 2.2), { color: ground ? mix(ground, INK, 0.25) : '#000', alpha: rng.range(0.4, 0.95) }); }
    ctx.globalCompositeOperation = 'source-over';
    if (ground) pen.contour(rect(0.6, 0.6, w - 1.2, h - 1.2), 2.2);
  }, undefined, seedOf(key)));
}

export const wheelArt = (color = '#7a5a3c', iron = '#3d3536', spokes = 12): Flat => once(`wheel ${color} ${iron} ${spokes}`, () => flat(120, 120, 2, (pen, ctx) => {
  const t = tone(color);
  const m = tone(iron, 0.2);
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2 + 0.13; const [c, s] = [Math.cos(a), Math.sin(a)]; pen.form([[60 + c * 9 - s * 3.4, 60 + s * 9 + c * 3.4, 1], [60 + c * 50 - s * 2.3, 60 + s * 50 + c * 2.3, 1], [60 + c * 50 + s * 2.3, 60 + s * 50 - c * 2.3, 1], [60 + c * 9 + s * 3.4, 60 + s * 9 - c * 3.4, 1]], t, { depth: 1.8, outline: 1.2, rim: 0.5 }); }
  const ring = (r0: number, r1: number, c: string): void => { ctx.beginPath(); ctx.arc(60, 60, r1, 0, 7); ctx.arc(60, 60, r0, 0, 7, true); ctx.fillStyle = c; ctx.fill('evenodd'); };
  ring(46.5, 55, t.base); ring(46.5, 49, t.shade); ring(55, 58, m.base);
  ring(45.4, 46.6, t.line); ring(54.4, 55.2, t.line); ring(57.6, 59, m.line);
  pen.form(ellipse(60, 60, 11, 11), t, { depth: 3, outline: 1.6 });
  pen.form(ellipse(60, 60, 5, 5), m, { depth: 1.6, outline: 1.1 });
}));

/** A tied saddle horse, standing easy, seen from the side with its head to the right. 330 x 262 units, a little over life. */
export const horseArt = (coat = '#5c3a27', mane = '#241a1c', o: { saddle?: boolean; sock?: boolean } = {}): Flat => once(`horse ${coat} ${mane} ${JSON.stringify(o)}`, () => flat(330, 262, 2, (pen) => {
  const t = tone(coat, 0.15);
  const d = tone(mix(coat, INK, 0.45));
  const m = tone(mane, 0.2);
  const g = 10;
  const at = (pts: P[], dx = 0): P[] => pts.map(([x, y, c]): P => [x + dx, y + g, c]);
  const hoof = (x: number): void => { pen.form(at([[x - 9, 238, 1], [x + 6, 238, 1], [x + 11, 250, 1], [x - 11, 250, 1]]), tone('#3a2f2c'), { depth: 2, outline: 1.4 }); };
  // The legs on the far side.
  pen.form(at([[222, 132], [240, 150], [226, 182], [225, 200], [221, 226], [225, 240, 1], [211, 240, 1], [212, 226], [212, 198], [208, 176], [202, 146]]), d, { depth: 3, outline: 1.6 }); hoof(219);
  pen.form(at([[100, 120], [118, 146], [106, 172], [94, 192], [94, 212], [92, 230], [96, 240, 1], [82, 240, 1], [82, 226], [80, 204], [78, 190], [82, 170], [76, 146]]), d, { depth: 3, outline: 1.6 }); hoof(90);
  // Tail.
  pen.form(at([[44, 66], [32, 74], [22, 104], [20, 140], [14, 176], [20, 204], [26, 186], [32, 200], [38, 170], [40, 136], [44, 104], [50, 82]]), m, { depth: 5, outline: 1.6 });
  for (let i = 0; i < 5; i++) pen.line(at([[40 - i * 2, 80], [32 - i * 2.4, 120], [30 - i * 3, 180]]), 1, { color: m.line, alpha: 0.8 });
  const body = curve(at([
    [205, 52], [226, 38], [250, 20], [264, 11], [268, -3, 1], [275, 9, 1], [285, 19], [299, 42], [313, 63], [319, 73], [316, 83], [304, 86], [293, 76], [281, 64], [270, 61], [262, 72], [257, 90], [251, 108], [253, 124], [248, 140],
    [246, 154], [242, 178], [243, 190], [239, 214], [238, 226], [243, 240, 1], [229, 240, 1], [229, 226], [230, 198], [226, 180], [219, 156], [212, 146], [190, 150], [160, 152], [130, 147], [107, 134],
    [104, 152], [94, 172], [82, 190], [80, 210], [76, 228], [81, 240, 1], [66, 240, 1], [66, 226], [63, 206], [58, 194, 1], [62, 178], [52, 160], [41, 138], [36, 112], [36, 90], [43, 70], [58, 55], [80, 48], [110, 54], [140, 62], [170, 62], [192, 57]]));
  pen.form(body, t, { depth: 9, core: 4, rim: 2, outline: 2.4 });
  hoof(236); hoof(74);
  pen.inside(body, () => {
    // Muscle: shoulder, flank, thigh.
    pen.line(at([[206, 60], [222, 92], [216, 132]]), 2.2, { color: t.deep, alpha: 0.7 });
    pen.line(at([[108, 134], [98, 104], [104, 74]]), 2, { color: t.deep, alpha: 0.6 });
    pen.line(at([[62, 178], [74, 150], [70, 116]]), 1.8, { color: t.deep, alpha: 0.55 });
    pen.line(at([[262, 72], [276, 60], [284, 44]]), 1.6, { color: t.deep, alpha: 0.7 });
    pen.hatch({ x: 110, y: 120 + g, w: 110, h: 40 }, { angle: 0.35, gap: 3.6, w: 1, alpha: 0.4, color: t.deep });
    pen.hatch({ x: 36, y: 90 + g, w: 40, h: 70 }, { angle: 1.1, gap: 3.6, w: 1, alpha: 0.4, color: t.deep });
    if (o.sock) { pen.fill(at([[222, 214, 1], [250, 214, 1], [250, 242, 1], [222, 242, 1]]), '#d9ccb0'); pen.fill(at([[290, 30], [302, 46], [310, 62], [304, 64], [290, 44]]), '#d9ccb0'); }
  });
  // Mane, forelock, head.
  pen.form(at([[262, 8], [246, 14], [222, 34], [203, 52], [206, 66], [214, 58], [218, 72], [226, 56], [232, 66], [238, 46], [246, 54], [252, 34], [260, 38], [264, 22]]), m, { depth: 3, outline: 1.4 });
  pen.form(at([[268, 4], [276, 12], [284, 30], [276, 26], [270, 14]]), m, { depth: 1, outline: 1 });
  pen.fill(at([[283, 34], [288, 32], [290, 37], [284, 39]]), INK);
  pen.fill(ellipse(312, 70 + g, 2.2, 1.7), INK);
  pen.line(at([[304, 80], [312, 78], [317, 80]]), 1.2);
  const strap = '#2c1c18';
  for (const l of [[[274, 14], [280, 36], [292, 72]], [[290, 58], [298, 66], [306, 58]], [[296, 74], [308, 72], [314, 64]], [[276, 24], [268, 44], [280, 62]]] as P[][]) pen.line(at(l), 2.2, { color: strap, taper: [0.8, 0.8] });
  if (o.saddle !== false) {
    const hide = tone('#7a4a2a', 0.3);
    pen.form(at([[136, 56, 1], [200, 50, 1], [204, 82, 1], [140, 88, 1]]), tone('#8b8069'), { depth: 5, outline: 1.6 });
    for (let i = 0; i < 3; i++) pen.line(at([[139, 66 + i * 8], [203, 60 + i * 8]]), 2.4, { color: i === 1 ? '#5b3a34' : '#4d5a5c', taper: [1, 1] });
    pen.form(at([[162, 70, 1], [186, 68, 1], [184, 108], [178, 128, 1], [168, 128, 1], [162, 104]]), hide, { depth: 4, outline: 1.6 });
    pen.form(at([[140, 44], [138, 32], [148, 34], [158, 48], [176, 50], [186, 40], [188, 28], [194, 29], [194, 42], [204, 56], [196, 72], [168, 76], [144, 70]]), hide, { depth: 5, core: 2, rim: 1.4, outline: 2 });
    pen.line(at([[172, 128], [168, 142], [180, 142], [175, 128]]), 2.6, { color: '#3a2b26', taper: [1, 1] });
    pen.line(at([[176, 100], [176, 150]]), 3, { color: strap, taper: [1, 1] });
  }
}));

/** Dry grass and weeds, `n` blades. */
export const tuftArt = (color: string, n = 22, w = 70, h = 46, seed = 1): Flat => once(`tuft ${color} ${n} ${w} ${h} ${seed}`, () => flat(w, h, 2.4, (pen) => {
  const t = tone(color);
  for (let i = 0; i < n; i++) {
    const x = w * (0.36 + 0.28 * pen.rng.next());
    const lean = pen.rng.normal(0, 0.34) + (x / w - 0.5) * 1.6;
    const l = h * pen.rng.range(0.45, 0.96);
    pen.line([[x, h], [x + lean * l * 0.4, h - l * 0.6], [x + lean * l, h - l]], pen.rng.range(1.4, 3), { color: [t.base, t.shade, t.deep, t.light][i % 4], taper: [1, 0.05] });
  }
}, undefined, seed));

export const cactusArt = (color = '#5d6b45', seed = 1): Flat => once(`cactus ${color} ${seed}`, () => flat(170, 330, 2, (pen) => {
  const t = tone(color);
  const f = seed % 2 ? 1 : -1;
  const X = (x: number): number => 85 + (x - 85) * f;
  const rib = (pts: P[], w: number): void => {
    const c = curve(pts, false);
    const left: P[] = [];
    const right: P[] = [];
    const n = 9;
    for (let i = 0; i <= n; i++) { const p = c.pts[Math.floor((i / n) * (c.pts.length - 1))]; const q = c.pts[Math.min(c.pts.length - 1, Math.floor((i / n) * (c.pts.length - 1)) + 2)]; const o = c.pts[Math.max(0, Math.floor((i / n) * (c.pts.length - 1)) - 2)]; const l = Math.hypot(q.x - o.x, q.y - o.y) || 1; const r = (w / 2) * (i === 0 ? 0.86 : i === n ? 0.55 : 1); const nx = (q.y - o.y) / l; const ny = -(q.x - o.x) / l; left.push([p.x + nx * r, p.y + ny * r]); right.push([p.x - nx * r, p.y - ny * r]); }
    const end = c.pts[c.pts.length - 1];
    const before = c.pts[c.pts.length - 6];
    const l = Math.hypot(end.x - before.x, end.y - before.y) || 1;
    const shape = curve([...left, [end.x + ((end.x - before.x) / l) * w * 0.32, end.y + ((end.y - before.y) / l) * w * 0.32], ...right.reverse()]);
    pen.form(shape, t, { depth: w * 0.26, core: w * 0.1, rim: 1.4, outline: 2.2 });
    pen.inside(shape, () => { for (let k = -2; k <= 2; k++) pen.line({ closed: false, pts: c.pts.map((p) => ({ x: p.x + k * w * 0.19, y: p.y })) }, 1.3, { color: t.deep, alpha: 0.8 }); });
  };
  rib([[X(84), 330], [X(82), 200], [X(86), 60], [X(86), 20]], 40);
  rib([[X(76), 214], [X(40), 210], [X(28), 186], [X(28), 116]], 28);
  rib([[X(96), 168], [X(130), 164], [X(140), 140], [X(139), 84]], 26);
}, undefined, seed));

export { boardFinish, planks };
