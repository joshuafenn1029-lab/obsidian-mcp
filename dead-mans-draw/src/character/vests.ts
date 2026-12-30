// Vests. Cut round the shoulder, so the shirt sleeve turns in the armhole at any angle.
import type { Curve, P, Pen } from '../art/pen';
import { mix, tone, type Tone } from '../art/color';
import { crease, fingers, fringe, grime, ink, stain, stud } from './brush';
import { Costume, type Painter } from './costume';

interface VestCut { open?: boolean; lapel?: boolean; gloss?: number; wear: number; pattern?: (pen: Pen, shape: Curve) => void; edge?: string; pockets?: 'welt' | 'flap' | 'none'; buttons?: number; after?: (pen: Pen, c: Costume, t: Tone, trim: Tone, at: (u: number, y: number) => P) => void }

export function paintVest(c: Costume, colors: string[], cut: VestCut): void {
  const t = tone(colors[0]!, cut.gloss ?? 0); const trim = tone(colors[1] ?? colors[0]!); const metal = tone(colors[2] ?? '#c39a4a', 0.6);
  const pen = c.pen('trunk', 'vest'); const b = c.body.trunk; const { shoulderN: N, shoulderF: F } = c.body;
  const at = (u: number, y: number): P => b.at(u, y);
  const [mx] = b.middle(-74);
  const holeN: P[] = [[N.x + 4.6, -78.4, 1], [N.x + 9.4, -72], [N.x + 10, -64], [N.x + 5.4, -56], [b.back(-51, 1.2), -51, 1]];
  const holeF: P[] = [[F.x - 1.4, -77, 1], [F.x - 0.8, -70], [F.x + 0.6, -62], [b.front(-55, 0.8), -55, 1]];
  const sideN = [-42, -30, -20, -12].map((y): P => [b.back(y, 1.6), y]); const sideF = [-46, -36, -26, -17].map((y): P => [b.front(y, 1.5), y]);
  const V = cut.open ? -66 : -50;
  const m = (y: number, dx = 0): P => b.middle(y, dx);
  const shapes: Curve[] = cut.open
    ? [pen.curve([[F.x - 5, -79, 1], ...holeF, ...sideF, [b.front(-7, 1.4), -7, 1], at(0.9, -4), [at(0.84, -5)[0], -5, 1], at(0.83, -30), at(0.82, -52), [mx + 6, -74]]), pen.curve([[N.x + 4.6, -78.4, 1], [mx - 7, -78, 1], at(0.5, -62), at(0.52, -46), at(0.5, -26), [at(0.46, -4)[0], -3.4, 1], at(0.3, -2.6), [b.back(-6, 1.4), -6, 1], ...[...sideN].reverse(), ...[...holeN.slice(1)].reverse()])]
    : [pen.curve([[N.x + 4.6, -78.4, 1], [mx - 7.4, -78.6, 1], [mx - 5, -66], [...m(V), 1] as unknown as P, [mx + 5.6, -66], [mx + 5.8, -78.4, 1], ...holeF, ...sideF, [b.front(-8, 1.4), -8, 1], at(0.86, -4.6), [m(-1, 3)[0], -2, 1], [m(-5)[0], -6.4, 1], [m(-1, -4.4)[0], -1.4, 1], at(0.32, -4), [b.back(-7, 1.4), -7, 1], ...[...sideN].reverse(), ...[...holeN.slice(1)].reverse()])];
  for (const s of shapes) { pen.fill({ closed: true, pts: s.pts.map((p) => ({ x: p.x - 0.4, y: p.y + 1.7 })) }, '#1d1018', 0.42); }
  for (const s of shapes) {
    pen.fill(s, t.base);
    pen.inside(s, () => {
      cut.pattern?.(pen, s);
      const edge = ([[0.3, -84], [0.34, -68], [0.36, -56], [0.33, -44], [0.36, -30], [0.39, -18], [0.38, 2]] as const).map(([u, y]) => b.at(u, y));
      pen.fill(fingers(edge, [{ at: -48, reach: 6, drop: 4, w: 2.2 }, { at: -34, reach: 6.6, drop: 2.4, w: 2.2 }, { at: -21, reach: 6, drop: -2.4, w: 2 }], -40), t.shade);
      pen.fill([[-40, -84, 1], [b.at(0.1, 0)[0], -84, 1], at(0.17, -54), at(0.15, -38), at(0.19, -22), at(0.18, 2), [-40, 2, 1]], t.deep, 0.75);
      pen.fill([at(1.06, -50), at(0.92, -46), at(0.8, -47), at(0.92, -42.6), at(1.06, -43)], t.shade, 0.7);
      crease(pen, [at(1, -30), at(0.88, -26), at(0.77, -26.4)], t, 1.8, 1, { line: 0.7, lit: 0.7 }); crease(pen, [at(1, -20), at(0.9, -16.6), at(0.8, -17.6)], t, 1.6, 1, { line: 0.6 }); crease(pen, [at(0.5, -18), at(0.58, -15), at(0.65, -16)], t, 1.5, -1, { line: 0.6 });
      pen.crescent(s, t.rim, -0.8, 0.6, 0.6);
    });
    if (cut.edge) pen.contour({ closed: true, pts: s.pts }, 2.6, { color: cut.edge });
    ink(pen, s, 1.65, { color: t.line });
  }
  if (cut.lapel && !cut.open) for (const [s, isNear] of [[1, false], [-1, true]] as const) { const l: P[] = [[mx + 6.2 * s, -78, 1], [mx + (isNear ? -5 : 5.6), -66], [m(V)[0], V, 1], [m(V)[0] + 6.4 * s * (isNear ? 1.1 : 0.7), V - 9], [mx + 9 * s * (isNear ? 1.2 : 0.8), -64, 1], [mx + 6.6 * s, -68]]; pen.form(l, { ...t, base: mix(t.base, trim.base, 0.45) }, { depth: isNear ? 1.6 : 0.6, core: 0, outline: 1.1 }); }
  if (!cut.open) {
    const line = [V, -40, -28, -16, -6].map((y): P => m(y, 1.8)); pen.line(line, 0.95, { color: t.line, taper: [0.7, 0.7] }); pen.line(line.map(([x, y]): P => [x + 0.8, y]), 0.5, { color: t.light, alpha: 0.6 });
    const n = cut.buttons ?? 5; for (let k = 0; k < n; k++) { const y = V + 4 + (k * (-9 - V - 4)) / (n - 1); stud(pen, m(y)[0], y, 1.2, metal, 0.45); }
  }
  const welt = (u0: number, u1: number, y: number) => { const p: P[] = [at(u0, y), at(u1, y + 1), at(u1, y + 3.4), at(u0, y + 2.6)].map(([x, yy]): P => [x, yy, 1]); if (cut.pockets === 'flap') p.splice(3, 0, [at((u0 + u1) / 2, 0)[0], y + 5.4, 0]); pen.form(p, { ...t, base: mix(t.base, trim.base, 0.35) }, { depth: 0.7, outline: 0.8, rim: 0.3 }); };
  if (cut.pockets !== 'none') { welt(0.4, 0.56, -21); welt(0.8, 0.93, -21); welt(0.42, 0.54, -46); }
  if (cut.wear > 0.2) { pen.inside(shapes[shapes.length - 1]!, () => stain(pen, at(0.55, -30)[0], -30, 5, t.deep, 0.14 * cut.wear)); for (const s of shapes) grime(pen, s, { x: -24, y: -44, w: 50, h: 42 }, '#b59a6b', 40 * cut.wear); }
  cut.after?.(pen, c, t, trim, at);
}

/** Curling leaves, woven rather than printed: brocade. */
const brocade = (color: string, alpha = 0.75) => (pen: Pen): void => { for (let y = -80; y < 4; y += 8.4) for (let x = -26 + ((y / 8.4) % 2 ? 4 : 0); x < 28; x += 8) { pen.line([[x - 2.6, y + 2], [x - 2, y - 1.6], [x + 0.6, y - 2], [x + 1, y + 0.2], [x - 0.6, y + 0.4]], 0.75, { color, alpha }); pen.line([[x + 1, y + 0.2], [x + 2.6, y + 2.4], [x + 3.4, y - 0.4]], 0.65, { color, alpha }); pen.fill([[x + 2.8, y - 2], [x + 3.5, y - 2.8], [x + 4.2, y - 2], [x + 3.5, y - 1.2]], color, alpha); } };
export const VESTS: Record<string, Painter> = {
  corset: (c, i) => {
    const t = tone(i.colors[0]!, 0.4); const lace = tone(i.colors[1]!); const m = tone(i.colors[2]!, 0.8);
    const pen = c.pen('trunk', 'vest'); const b = c.body.trunk; const at = (u: number, y: number): P => b.at(u, y);
    const ys = [-52, -44, -36, -28, -20, -12, -6];
    const s = pen.curve([[b.back(-54, 0.9), -53, 1], at(0.3, -57.6), at(0.5, -59.6), [b.middle(-56)[0], -55, 1], at(0.84, -59.4), [b.front(-54, 0.9), -54, 1], ...ys.map((y): P => [b.front(y, 0.9), y]), [b.front(-4, 1), -4, 1], at(0.84, -2), [b.middle(1)[0], 1.6, 1], at(0.4, -2), [b.back(-4, 1), -4, 1], ...[...ys].reverse().map((y): P => [b.back(y, 0.9), y])]);
    for (const u of [0.4, 0.86]) { pen.line([at(u, -78), at(u + 0.02, -68), at(u, -57)], 4.2, { color: t.line, taper: [1, 1] }); pen.line([at(u, -78), at(u + 0.02, -68), at(u, -57)], 2.8, { color: t.base, taper: [1, 1] }); }
    pen.form(s, t, { depth: 5, outline: 1.8 });
    pen.inside(s, () => {
      // Panels, each with a bone sewn in.
      for (const u of [0.16, 0.34, 0.5, 0.84, 0.94]) { const seam = [at(u, -58), at(u + 0.03, -34), at(u + 0.02, -22), at(u, 0)]; pen.line(seam, 0.9, { color: t.line, taper: [1, 1] }); pen.stitch(seam.map(([x, y]): P => [x + 1.3, y]), t.light, 1, 0.8, 0.4); }
      pen.line([at(0.58, -52), at(0.6, -32), at(0.58, -14)], 1.7, { color: t.rim, alpha: 0.4, taper: [0.1, 0.1] });
      const mid = [-56, -40, -24, -8, 2].map((y): P => b.middle(y)); pen.line(mid, 2.6, { color: lace.deep, taper: [1, 1] });
    });
    for (let k = 0; k < 11; k++) { const y = -52 + k * 4.7; const [x] = b.middle(y); pen.line([[x - 3, y], [x + 3, y + 3.6]], 0.95, { color: '#c8b48c', taper: [1, 1] }); pen.line([[x + 3, y], [x - 3, y + 3.6]], 0.95, { color: '#a8946c', taper: [1, 1] }); stud(pen, x - 3.2, y, 0.75, m, 0.3); stud(pen, x + 3.2, y, 0.75, m, 0.3); }
    for (const y of [-34, -19]) { const l: P[] = [at(0.02, y + 2), at(0.3, y), at(0.52, y + 0.6)]; pen.line(l, 3.8, { color: t.line, taper: [1, 1] }); pen.line(l, 2.6, { color: lace.base, taper: [1, 1] }); const [x] = at(0.42, y); pen.form([[x - 2.2, y - 2.4, 1], [x + 2.2, y - 2.4, 1], [x + 2.2, y + 2.6, 1], [x - 2.2, y + 2.6, 1]], m, { depth: 0.8, outline: 0.9 }); pen.fill([[x - 1, y - 1.1], [x + 1, y - 1.1], [x + 1, y + 1.2], [x - 1, y + 1.2]], lace.deep); }
  },
  plain: (c, i) => paintVest(c, i.colors, { wear: Costume.variant(i) === 'brown' ? 0.7 : 0.2, lapel: Costume.variant(i) !== 'brown', pockets: 'welt' }),
  stripe: (c, i) => paintVest(c, i.colors, { wear: 0, lapel: true, pockets: 'welt', buttons: 6, pattern: (pen) => { for (let x = -30; x < 32; x += 3) pen.line([[x * 0.9 + 1, -84], [x, -40], [x * 0.96, 2]], 0.5, { color: i.colors[1]!, alpha: 0.85, taper: [0.9, 0.9], wobble: 0 }); } }),
  brocade: (c, i) => paintVest(c, i.colors, { wear: 0, lapel: true, gloss: 0.25, pockets: 'welt', buttons: 6, pattern: brocade(i.colors[1]!) }),
  silver: (c, i) => paintVest(c, i.colors, { wear: 0, lapel: true, gloss: 0.6, edge: i.colors[1]!, pockets: 'welt', buttons: 6, pattern: brocade(i.colors[1]!, 0.95), after: (pen, _c, _t, trim, at) => { for (let k = 0; k < 14; k++) { const [x, y] = at(0.4 + pen.rng.next() * 0.55, -66 + pen.rng.next() * 58); pen.line([[x - 1.2, y], [x + 1.2, y]], 0.45, { color: trim.rim }); pen.line([[x, y - 1.2], [x, y + 1.2]], 0.45, { color: trim.rim }); } } }),
  hide: (c, i) => paintVest(c, i.colors, { wear: 0.5, open: true, pockets: 'none', pattern: (pen) => { for (const [x, y, r] of [[-12, -46, 8], [-2, -66, 6], [0, -24, 7], [-16, -16, 7], [18, -60, 5], [19, -28, 7], [6, -8, 5], [-4, -44, 4]] as const) pen.fill(Array.from({ length: 8 }, (_, k): P => { const a = (k / 8) * 6.283; const q = r * pen.rng.range(0.6, 1.3); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 1.2]; }), i.colors[1]!); }, after: (pen, _c, t, _tr, at) => { pen.stitch([at(0.48, -60), at(0.5, -30), at(0.44, -6)], t.line, 1.6, 1.4, 0.6); const [x] = at(0.36, -20); pen.line([[x - 2, -24], [x + 2, -24], [x + 2, -18], [x - 2, -18], [x - 2, -24]], 0.7, { color: '#4a2a1c' }); } }),
  fringe: (c, i) => paintVest(c, i.colors, { wear: 0.4, open: true, pockets: 'none', after: (pen, _c, t, trim, at) => { fringe(pen, [at(0.33, -58), at(0.42, -54), at(0.51, -56)], 13, trim, { gap: 1.5 }); fringe(pen, [at(0.84, -57), at(0.97, -55)], 12, trim, { gap: 1.5 }); fringe(pen, [at(-0.03, -6), at(0.24, -3), at(0.45, -4)], 11, t, { gap: 1.5 }); fringe(pen, [at(0.85, -5), at(1.03, -7)], 10, t, { gap: 1.5 }); } }),
  leather: (c, i) => paintVest(c, i.colors, { wear: 0.1, open: true, gloss: 0.8, pockets: 'flap', after: (pen, _c, t, trim, at) => { pen.line([at(0.46, -58), at(0.48, -36), at(0.44, -12)], 1.5, { color: t.rim, alpha: 0.4, taper: [0.1, 0.1] }); for (const y of [-44, -30, -16]) { const [x0] = at(0.48, y); const [x1] = at(0.85, y); pen.line([[x0, y], [x1, y + 1]], 1.7, { color: t.line, taper: [0.9, 0.9] }); pen.line([[x0, y - 0.2], [x1, y + 0.8]], 0.9, { color: trim.base, taper: [0.9, 0.9] }); stud(pen, x0 + 0.6, y, 1.3, tone(i.colors[2]!, 0.7), 0.4); } } }),
};
