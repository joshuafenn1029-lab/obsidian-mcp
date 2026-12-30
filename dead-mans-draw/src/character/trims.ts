// The small things on the trunk: neckwear, bandanas and scarves, straps, badges.
import type { P, Pen } from '../art/pen';
import { INK, mix, tone, type Tone } from '../art/color';
import { cartridge, crease, fringe, ink, stud } from './brush';
import { Costume, type Painter } from './costume';
import { ropeLine, starShape } from './hats';

const spot = (c: Costume) => { const b = c.body.trunk; return { at: (u: number, y: number): P => b.at(u, y), mid: (y: number, dx = 0): P => b.middle(y, dx), pen: (salt: string): Pen => c.pen('trunk', salt), nx: b.back(-82) - 2, fx: b.front(-81) + 1.6 }; };
/** The cord runs under the collar, so only the last bit before the knot is seen. */
const loopRound = (pen: Pen, s: ReturnType<typeof spot>, w: number, t: Tone, y = -74): void => { const [mx] = s.mid(y); for (const side of [[mx - 3.6, y - 3.6], [mx + 3.2, y - 3.4]] as const) { const line: P[] = [[side[0], side[1]], [(side[0] + mx) / 2, (side[1] + y) / 2 + 0.3], [mx, y]]; pen.line(line, w + 0.9, { color: t.line, taper: [0.7, 1] }); pen.line(line, w, { color: t.base, taper: [0.7, 1] }); } };

/** Hung around (0,0), the throat, so the inventory can show them alone. */
const PENDANT: Record<string, (pen: Pen, a: string, b: string, variant: string) => void> = {
  string: (pen, a) => { const t = tone(a, 0.3); for (const [dx, l] of [[-3.4, 17], [2.2, 14]] as const) { pen.line([[0, 0], [dx * 0.7, l * 0.5], [dx, l]], 2.3, { color: t.line, taper: [0.9, 0.7] }); pen.line([[0.2, 0], [dx * 0.7 + 0.2, l * 0.5], [dx + 0.1, l - 0.4]], 0.7, { color: t.light, taper: [0.5, 0.3], alpha: 0.7 }); } for (const s of [-1, 1]) pen.form([[0, 0], [s * 3.4, -2.6], [s * 6, -1], [s * 5.2, 2.4], [s * 2, 1.6]], t, { depth: 0.9, outline: 0.9 }); pen.form([[-1.3, -1.4, 1], [1.4, -1.5, 1], [1.4, 1.5, 1], [-1.2, 1.6, 1]], t, { depth: 0.6, outline: 0.8 }); },
  bolo: (pen, a, b, v) => { const t = tone(a, 0.3); const m = tone(b, 0.7); for (const dx of [-2, 2]) { pen.line([[dx * 0.3, 2], [dx, 10], [dx * 1.3, 19]], 1.5, { color: t.line, taper: [0.9, 0.9] }); pen.line([[dx * 0.3, 2], [dx, 10], [dx * 1.3, 19]], 0.8, { color: t.light, taper: [0.9, 0.9] }); pen.form([[dx * 1.3 - 0.9, 18, 1], [dx * 1.3 + 0.9, 18, 1], [dx * 1.3 + 0.5, 22], [dx * 1.3 - 0.5, 22]], tone('#b9bcbd', 0.7), { depth: 0.5, outline: 0.6 }); } pen.form([[-3.6, 0], [-2.4, -3.8], [2.4, -3.8], [3.6, 0], [2.4, 3.8], [-2.4, 3.8]], v === 'turquoise' ? tone('#b9bcbd', 0.7) : m, { depth: 1, outline: 1 }); if (v === 'turquoise') { pen.form([[-2.4, 0], [-1.4, -2.6], [1.6, -2.5], [2.4, 0.2], [1.4, 2.6], [-1.6, 2.5]], m, { depth: 0.8, outline: 0.6 }); pen.line([[-1, -1.6], [0.2, 0], [-0.4, 1.6]], 0.4, { color: INK, alpha: 0.7 }); } else pen.contour([[-2.2, 0], [0, -2.4], [2.2, 0], [0, 2.4]], 0.6, { color: m.deep }); },
  cravat: (pen, a, b) => { const t = tone(a); pen.form([[-4.4, -1], [-7, 7], [-5, 16], [1, 18.6, 1], [6, 14], [6.4, 5], [4, -1]], t, { depth: 2.6, outline: 1.3 }); for (const [x, l] of [[-3, 14], [0, 16], [3, 12]] as const) crease(pen, [[x * 0.4, 1], [x * 1.1, l * 0.5], [x * 1.3, l]], t, 1.7, 1, { line: 0.6 }); pen.form([[-4, -2.6], [4, -3], [4.4, 2], [0, 3.4], [-4.2, 2.4]], t, { depth: 1.2, outline: 1.1 }); stud(pen, 0.4, 7, 1.3, tone(b, 0.8), 0.45); },
  tie: (pen, a, b) => { const t = tone(a, 0.15); pen.form([[-1.8, 1, 1], [2, 1, 1], [4, 20], [0.4, 26, 1], [-3.8, 20]], t, { depth: 1.8, outline: 1.2 }); for (const y of [6, 12, 18]) pen.line([[-2.6, y + 3], [3, y]], 1.2, { color: tone(b).light, taper: [0.8, 0.8] }); pen.form([[-2.6, -2.6, 1], [2.8, -2.8, 1], [1.9, 2, 1], [-1.7, 2.2, 1]], t, { depth: 1, outline: 1 }); },
  cross: (pen, a) => { const m = tone(a, 0.6); pen.form([[-1.2, 8, 1], [1.2, 8, 1], [1.2, 12, 1], [5, 12, 1], [5, 14.6, 1], [1.2, 14.6, 1], [1.4, 22, 1], [-1.4, 22, 1], [-1.2, 14.6, 1], [-5, 14.6, 1], [-5, 12, 1], [-1.2, 12, 1]], m, { depth: 0.9, outline: 1 }); stud(pen, 0, 13.3, 1, m, 0.4); pen.contour([[-0.8, 6], [0.8, 6], [0.8, 8.2], [-0.8, 8.2]], 0.7, { color: m.line }); },
  bones: (pen, a) => { const t = tone(a, 0.2); for (let k = -4; k <= 4; k++) { const x = k * 3; const y = 9 - k * k * 0.42; const l = 7 - Math.abs(k) * 0.5; pen.form([[x - 0.9, y - 1.2], [x + 0.9, y - 1.2], [x + 0.6, y + l * 0.5], [x + 1.1, y + l], [x - 1, y + l + 0.2], [x - 0.5, y + l * 0.5]], t, { depth: 0.6, outline: 0.75 }); } },
  pearls: (pen, a, b) => { for (let k = -5; k <= 5; k++) stud(pen, k * 1.9, 3.4 - k * k * 0.19, 1.25, tone(a, 0.6), 0.4); pen.form([[-1.8, 4.6], [0, 3.8], [1.8, 4.6], [1.4, 8], [0, 9.6], [-1.4, 8]], tone(b, 0.8), { depth: 0.8, outline: 0.7 }); },
  noose: (pen, a) => { const t = tone(a); for (let k = 0; k < 5; k++) ropeLine(pen, [[-2.6, 3 + k * 2.6], [0, 3.8 + k * 2.6], [2.8, 2.8 + k * 2.6]], 2.4, t); ropeLine(pen, [[0.4, 15], [1.4, 22], [0, 29]], 2.8, t); for (let k = 0; k < 6; k++) pen.line([[0, 28.6], [-2.6 + k, 33 + (k % 2) * 1.6]], 0.7, { color: k % 2 ? t.base : t.shade }); },
};
const LOOP: Record<string, number> = { string: 1.6, bolo: 1.3, cross: 0.9, bones: 1, noose: 2.8, pearls: 0 };
const neck = (shape: string): Painter => (c, i) => {
  const s = spot(c); const pen = s.pen('neck'); const y = ['cross', 'bones'].includes(shape) ? -70 : -73; const [mx] = s.mid(y);
  const cord = tone(shape === 'cross' || shape === 'bones' ? i.colors[1]! : i.colors[0]!);
  if (shape === 'noose') { ropeLine(pen, [[s.nx - 1, -82], [mx - 7, -75], [mx, -71]], 2.9, cord); ropeLine(pen, [[s.fx + 0.6, -81], [mx + 5, -75], [mx, -71]], 2.9, cord); } else if (LOOP[shape]) loopRound(pen, s, LOOP[shape]!, cord, y);
  const { ctx } = pen; ctx.save(); ctx.translate(mx + 0.2, y); ctx.scale(0.92, 0.96); PENDANT[shape]!(pen, i.colors[0]!, i.colors[1] ?? i.colors[0]!, Costume.variant(i)); ctx.restore();
};
export const NECKWEAR: Record<string, Painter> = Object.fromEntries(Object.keys(PENDANT).map((k) => [k, neck(k)]));
export { PENDANT };

/** Paisley, or the old scattered dots. */
export function printed(pen: Pen, area: { x: number; y: number; w: number; h: number }, color: string, paisley: boolean): void {
  for (let y = area.y; y < area.y + area.h; y += 3.6) for (let x = area.x + ((Math.round((y - area.y) / 3.6) % 2) * 2.2); x < area.x + area.w; x += 4.4) {
    if (paisley) pen.line([[x - 1, y + 1], [x - 1.1, y - 0.7], [x + 0.5, y - 1], [x + 0.6, y + 0.4], [x - 0.3, y + 0.2]], 0.55, { color });
    else pen.fill([[x - 0.6, y], [x, y - 0.6], [x + 0.6, y], [x, y + 0.6]], color);
  }
}
export const BANDANAS: Record<string, Painter> = {
  kerchief: (c, i) => {
    const s = spot(c); const pen = c.pen('collar', 'kerchief'); const t = tone(i.colors[0]!); const [mx] = s.mid(-72);
    const drop = pen.curve([[s.nx - 2, -79, 1], [mx - 6, -73], [mx + 1, -71.4], [s.fx + 2.4, -78, 1], [mx + 7, -64], [mx + 0.6, -52.6, 1], [mx - 9, -62], [s.nx - 4, -72]]);
    const n = drop; pen.fill({ closed: true, pts: n.pts.map((p) => ({ x: p.x - 1, y: p.y + 1.6 })) }, '#1d1018', 0.36);
    pen.form(drop, t, { depth: 3, outline: 0 }); pen.inside(drop, () => { printed(pen, { x: -24, y: -82, w: 52, h: 34 }, i.colors[1]!, false); crease(pen, [[mx - 8, -72], [mx - 5, -64], [mx, -56]], t, 2.2); crease(pen, [[mx + 5, -72], [mx + 4.4, -65], [mx + 1.4, -57]], t, 1.8, -1); crease(pen, [[mx - 1, -71], [mx - 1, -65], [mx + 0.4, -59]], t, 1.6); }); ink(pen, drop, 1.6, { color: t.line });
    const roll = pen.curve([[s.nx - 1.6, -85, 1], [mx - 7, -79.6], [mx, -76.4], [s.fx + 0.6, -82, 1], [s.fx + 1.8, -77], [mx + 1, -70.4], [mx - 7, -73], [s.nx - 3, -79]]);
    pen.form(roll, t, { depth: 2.2, outline: 1.5 }); pen.inside(roll, () => { crease(pen, [[s.nx, -82], [mx - 6, -76.4], [mx, -73.4]], t, 1.4); crease(pen, [[s.fx, -79.6], [mx + 5, -75.6], [mx + 1, -73]], t, 1.2, -1); });
    // The knot, at the back.
    for (const [x, y] of [[-15, -80], [-13, -72]] as const) pen.form([[s.nx - 1, -81], [x, y - 3], [x - 2, y + 2, 1], [s.nx - 1.6, -77]], t, { depth: 1.2, outline: 1.2 });
  },
  // Drawn on the face, see facewear.ts.
  mask: () => undefined, skull: () => undefined,
  scarf: (c, i) => {
    const s = spot(c); const long = i.colors[0] === '#7c2320'; const t = tone(i.colors[0]!); const d = tone(i.colors[1]!); const pen = c.pen('collar', 'scarf'); const [mx] = s.mid(-73);
    for (const [dy, e, col] of [[7, 3.4, t], [0, 1, t]] as const) { const r = pen.curve([[s.nx - 2 - e, -86 + dy, 1], [mx - 7, -81 + dy], [mx + 0.6, -78.4 + dy], [s.fx + 1 + e * 0.5, -84 + dy, 1], [s.fx + 2 + e * 0.5, -77 + dy], [mx + 1, -70 + dy], [mx - 7.4, -72.6 + dy], [s.nx - 3.6 - e, -78 + dy]]); pen.form(r, col, { depth: 3, outline: 1.6 }); pen.inside(r, () => { for (let k = 0; k < 4; k++) crease(pen, [[s.nx + 1 + k * 5, -84 + dy + k * 1.6], [s.nx + 3.6 + k * 5, -78 + dy + k], [s.nx + 3 + k * 5, -73 + dy]], col, 1.6, 1, { line: 0.6 }); if (!long) for (let k = 0; k < 3; k++) pen.line([[s.nx - 5, -83 + dy + k * 3.6], [mx, -76 + dy + k * 3.2], [s.fx + 3, -82 + dy + k * 3.4]], 0.6, { color: d.base }); }); }
    const len = long ? 70 : 34; const tail = c.pen('tailB', 'scarf');
    const sh = tail.curve([[-4, -4, 1], [4, -4, 1], [6, len * 0.4], [7, len * 0.8], [6.4, len, 1], [-6.6, len + 0.6, 1], [-7, len * 0.7], [-5, len * 0.3]]);
    tail.form(sh, t, { depth: 3, outline: 1.6 }); tail.inside(sh, () => { crease(tail, [[-1, 0], [-2, len * 0.5], [-1, len]], t, 2.6, 1, { peak: 0.6 }); crease(tail, [[3, 2], [3.6, len * 0.4], [4, len * 0.9]], t, 1.8); for (let k = 0; k < 3; k++) tail.line([[-9, len - 5 - k * 3], [9, len - 5.4 - k * 3]], long ? 1.5 : 1, { color: d.base, taper: [1, 1] }); }); fringe(tail, [[-6.4, len], [6.2, len]], 5, d, { gap: 1.5 });
    if (!c.hang.tails.some((x) => x.region === 'tailB')) c.hang.tails.push({ region: 'tailB', bone: 'neck', at: { x: -13, y: 3 }, length: len + 5, rest: long ? 0.8 : 0.5, stiff: long ? 0.12 : 0.3, behind: true });
  },
};

const belt = (pen: Pen, line: P[], w: number, t: Tone): void => { pen.fill(pen.curve([...line.map(([x, y]): P => [x - 1, y + 1.6]), ...[...line].reverse().map(([x, y]): P => [x - 1 + w * 0.5, y + w + 1.6])]), '#1d1018', 0.3); pen.line(line, w + 1.8, { color: t.line, taper: [1, 1], wobble: 0 }); pen.line(line, w, { color: t.base, taper: [1, 1], wobble: 0 }); pen.line(line.map(([x, y]): P => [x - w * 0.16, y + w * 0.28]), w * 0.34, { color: t.shade, taper: [1, 1], wobble: 0 }); pen.line(line.map(([x, y]): P => [x + w * 0.14, y - w * 0.36]), 0.5, { color: t.light, taper: [1, 1] }); };
function bandolier(c: Costume, pen: Pen, down: boolean, t: Tone, brass: Tone): void {
  const s = spot(c);
  const line: P[] = down ? [s.at(0.3, -77), s.at(0.5, -58), s.at(0.74, -36), s.at(1.02, -16)] : [s.at(0.86, -76), s.at(0.7, -58), s.at(0.42, -36), s.at(0.04, -15)];
  belt(pen, line, 8.4, t); const c2 = pen.curve(line, false); const lead = tone(mix(brass.base, '#6a6468', 0.7), 0.4); let d = 0;
  for (let k = 1; k < c2.pts.length; k++) { const a = c2.pts[k - 1]!; const b = c2.pts[k]!; const l = Math.hypot(b.x - a.x, b.y - a.y); d += l; if (d < 3.4) continue; d = 0; const r = Math.atan2(b.y - a.y, b.x - a.x); cartridge(pen, b.x, b.y, 8.6, 2.2, r + (down ? 0 : Math.PI), brass, lead); }
}
export const STRAPS: Record<string, Painter> = {
  bandolier: (c, i) => { const pen = c.pen('trunk', 'strap'); const t = tone(i.colors[0]!, 0.3); const m = tone(i.colors[1]!, 0.8); if (Costume.variant(i) === 'crossed') bandolier(c, pen, false, t, m); bandolier(c, pen, true, t, m); },
  suspenders: (c, i) => { const s = spot(c); const pen = s.pen('strap'); const t = tone(i.colors[0]!, 0.15); for (const u of [[0.42, 0.47, 0.44], [0.86, 0.87, 0.86]] as const) { const line: P[] = [s.at(u[0], -77), s.at(u[1], -44), s.at(u[2], -12)]; belt(pen, line, 3.2, t); const [x, y] = s.at(u[1], -34); pen.form([[x - 2.3, y - 1.8, 1], [x + 2.4, y - 1.8, 1], [x + 2.4, y + 1.8, 1], [x - 2.3, y + 1.8, 1]], tone(i.colors[1]!, 0.8), { depth: 0.7, outline: 0.8 }); } },
  satchel: (c, i) => { const s = spot(c); const pen = s.pen('strap'); const t = tone(i.colors[0]!, 0.25); belt(pen, [s.at(0.3, -77), s.at(0.52, -56), s.at(0.8, -30), s.at(1.04, -12)], 3.6, t); const bag = pen.curve([[11, -14, 1], [27, -13, 1], [29, 0], [27, 9, 1], [12, 8, 1], [10, -2]]); pen.form(bag, t, { depth: 3, outline: 1.7 }); pen.form([[10.4, -14.6, 1], [27.6, -13.6, 1], [28, -3], [19, 1.6], [10.4, -4]], t, { depth: 1.6, outline: 1.2 }); pen.stitch([[11.6, -4.6], [19, 0.2], [27, -3.8]], t.light, 1, 0.9, 0.45); stud(pen, 19, -1.4, 1.5, tone(i.colors[1]!, 0.8), 0.5); },
  rope: (c, i) => { const s = spot(c); const pen = s.pen('strap'); const t = tone(i.colors[0]!); for (const k of [0, 1, 2, 3]) ropeLine(pen, [s.at(0.24 + k * 0.03, -78 + k), s.at(0.44 + k * 0.035, -58 + k * 1.4), s.at(0.7 + k * 0.03, -36 + k * 2), s.at(1.02, -20 + k * 3)], 2.5, t); const [x, y] = s.at(0.56, -48); ropeLine(pen, [[x - 5, y + 5], [x, y + 1], [x + 5, y - 5]], 2.6, tone(i.colors[1]!)); },
  shoulder: (c, i) => { const s = spot(c); const pen = s.pen('strap'); const t = tone(i.colors[0]!, 0.35); belt(pen, [s.at(0.4, -77), s.at(0.5, -60), s.at(0.5, -44)], 3.6, t); belt(pen, [s.at(0.82, -77), s.at(0.9, -60), s.at(1.02, -46)], 3.4, t); belt(pen, [s.at(0.5, -47), s.at(0.76, -44), s.at(1.02, -46)], 2.8, t); const [x, y] = s.at(0.9, -44); pen.form([[x - 4, y - 5, 1], [x + 6, y - 6, 1], [x + 5, y + 6], [x + 2, y + 15, 1], [x - 2.4, y + 14, 1], [x - 4, y + 5]], t, { depth: 2, outline: 1.4 }); stud(pen, x - 2, y - 2, 1.1, tone(i.colors[1]!, 0.7), 0.4); },
};

/** Drawn around (0,0), about 9 units across. */
export const PINS: Record<string, (pen: Pen, a: string, b: string, variant: string) => void> = {
  star: (pen, a, b, v) => { const m = tone(a, 0.8); starShape(pen, 0, 0, 5, m); if (v === 'shot') { pen.fill([[-1.6, 0.2], [-0.4, -1.4], [1.4, -1], [1.7, 0.7], [0.2, 1.6]], INK); for (const [x, y] of [[3.4, 2.8], [-3, 2.4], [2.6, -3]] as const) pen.line([[x * 0.4, y * 0.4], [x, y]], 0.55, { color: INK }); } else { pen.contour([[-1.9, 0], [0, -1.9], [1.9, 0], [0, 1.9]], 0.6, { color: tone(b).deep }); } },
  badge: (pen, a, b) => { const m = tone(a, 0.8); pen.form([[-3.8, -4.4, 1], [0, -3.4], [3.8, -4.4, 1], [3.6, 0.6], [0, 5.2, 1], [-3.6, 0.6]], m, { depth: 1.1, outline: 1 }); starShape(pen, 0, -0.4, 2.3, tone(b, 0.3), 5, false); },
  watch: (pen, a) => { const m = tone(a, 0.8); for (let k = 0; k < 11; k++) { const u = k / 10; pen.contour([[-8.6 + u * 15, 0.4 + Math.sin(u * Math.PI) * 5], [-7.6 + u * 15, -0.5 + Math.sin(u * Math.PI) * 5], [-6.6 + u * 15, 0.4 + Math.sin(u * Math.PI) * 5], [-7.6 + u * 15, 1.3 + Math.sin(u * Math.PI) * 5]], 0.75, { color: k % 2 ? m.base : m.light }); } pen.form([[-11, 0], [-8, -2.8], [-5, 0], [-8, 2.8]], m, { depth: 0.9, outline: 0.9 }); pen.fill([[-9.6, 0], [-8, -1.5], [-6.4, 0], [-8, 1.5]], '#efe4cb'); pen.line([[-8, -1], [-8, 0], [-7.2, 0.4]], 0.45, { color: INK, taper: [1, 1] }); },
  rose: (pen, a, b) => { const g = tone(b); pen.line([[0, 1], [-0.6, 5], [0.4, 8]], 0.9, { color: g.base }); pen.form([[0, 3], [3.4, 2], [4, 4.6], [1, 5]], g, { depth: 0.6, outline: 0.7 }); const t = tone(a); for (const [x, y, r] of [[-1.8, 0.4, 2.6], [1.8, 0.4, 2.6], [0, -1.8, 2.7], [0, 0, 2.2]] as const) pen.form([[x - r, y], [x, y - r], [x + r, y], [x, y + r * 0.9]], t, { depth: r * 0.4, outline: 0.75 }); pen.line([[-0.9, 0.2], [0, -0.9], [0.9, 0], [0, 0.6]], 0.5, { color: t.line }); },
  medal: (pen, a, b) => { const r = tone(b); pen.form([[-2.6, -6, 1], [2.6, -6, 1], [2.2, 0, 1], [0, 1.4, 1], [-2.2, 0, 1]], r, { depth: 0.9, outline: 0.9 }); pen.line([[0, -5.6], [0, 0.6]], 1.2, { color: '#efe4cb', taper: [1, 1] }); starShape(pen, 0, 4, 3.6, tone(a, 0.8), 8, false); stud(pen, 0, 4, 1.2, tone(a, 0.8), 0.35); },
};
const pin = (shape: string): Painter => (c, i) => { const s = spot(c); const pen = s.pen('pin'); const coat = c.wears('coat'); const open = coat && coat.shape !== 'serape'; const [x, y] = shape === 'watch' ? s.at(0.62, -23) : s.at(open ? 0.3 : 0.42, shape === 'rose' ? -60 : -56); const { ctx } = pen; ctx.save(); ctx.translate(x + (shape === 'watch' ? 2 : 0), y); ctx.scale(0.92, 0.92); PINS[shape]!(pen, i.colors[0]!, i.colors[1]!, Costume.variant(i)); ctx.restore(); };
export const CHEST: Record<string, Painter> = Object.fromEntries(Object.keys(PINS).map((k) => [k, pin(k)]));
