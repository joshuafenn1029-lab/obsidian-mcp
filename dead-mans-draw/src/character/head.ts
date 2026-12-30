// Faces, in three-quarter view, looking right. Planes first, lines second.
//
// The light stands in front of him, so the side of the head that is turned to us lies in shade: the terminator runs from the temple over
// the cheekbone to the chin. Everything below the nose moves with the jaw; beards, cigars and masks read the same map.
import { lerp } from '../core/math';
import type { P, Pen } from '../art/pen';
import { INK, mix, tone } from '../art/color';
import type { FaceShape } from '../rig/skeleton';
import { crease, ink, lens, stain } from './brush';
import type { Costume, Skin } from './costume';
import { FACE_DEFS, LOOKS, type FaceDef, type Look } from './faces';

/** Where things are in one face, head space. */
export interface HeadMap {
  face: FaceDef;
  look: Look;
  female: boolean;
  /** Moves a point below the nose down with the jaw. */
  jaw(x: number, y: number): [number, number];
  skull: P[];
  /** Jaw line from below the ear to the far cheek, for beards. */
  jawLine: P[];
  eyeN: { x: number; y: number; w: number };
  eyeF: { x: number; y: number; w: number };
  noseTip: [number, number];
  noseBase: [number, number];
  mouthN: [number, number];
  mouthM: [number, number];
  mouthF: [number, number];
  chin: [number, number];
  ear: { x: number; y: number };
}

export function mapHead(c: Pick<Costume, 'who' | 'body'>, shape: FaceShape): HeadMap {
  const { female } = c.body;
  const defs = FACE_DEFS[c.who.body];
  const f = defs[c.who.face] ?? defs[1]!;
  const look = LOOKS[shape];
  const drop = look.jaw;
  // Full strength at the chin, nothing at the ear or the nose.
  const jaw = (x: number, y: number): [number, number] => { const k = Math.max(0, Math.min(1, (y + 9.4) / 7)) * Math.max(0, Math.min(1, (x + 4) / 9)); return [x - drop * 0.16 * k, y + drop * k]; };
  const w = (female ? -0.75 : 0) + f.jaw * 0.95;
  const fat = f.fat * (female ? 1.2 : 1.7);
  const long = f.chin * 1.15 - (female ? 0.45 : 0);
  const ridge = female ? f.ridge * 0.5 : f.ridge;
  const hollow = f.hollow * 0.75 - f.fat * 0.6;
  const cornerY = -4.8 + (female ? -0.7 : 0) + f.jaw * 0.5 + fat * 0.4;
  const chinX = 9.8 + long * 0.55;
  const jawPts: P[] = [
    [-4.7, -10],
    [-3.5 - w * 0.75 - fat * 0.35, cornerY, 0],
    [1.4 - w * 0.2, -0.4 + fat * 0.9 + long * 0.2],
    [chinX - 3.7 - f.jaw * 0.35, 1.9 + long * 0.75 + fat * 0.35],
    [chinX, 2.5 + long + fat * 0.1],
    [chinX + 3, 0.8 + long * 0.8],
    [14 + long * 0.3 + (female ? -0.5 : 0), -3],
    [14.3 - hollow * 0.6 + fat * 0.4 + (female ? -0.3 : 0), -7.5],
  ];
  const moved = jawPts.map(([x, y, k]): P => [...jaw(x, y), k ?? 0] as P);
  const skull: P[] = [
    [-8.6, -10.4], [-10.6, -18], [-10.5, -26], [-6.6, -32.4], [1, -35.2], [8.4, -33.8], [12.9, -30], [14.6, -26],
    [15 + ridge * 0.7, -22.7], [14.2 - ridge * 0.25, -19.7], [15.2 + f.hollow * 0.35, -16.2], [15 - hollow * 0.45 + fat * 0.3, -11.8],
    ...[...moved].reverse(),
  ];
  const n = f.nose;
  const tipX = 16.9 + n.len * 1.25 + (female ? -0.75 : 0);
  const tipY = -11.7 - n.tip * 0.8 + (female ? -0.2 : 0);
  return {
    face: f, look, female, jaw, skull, jawLine: moved,
    eyeN: { x: 6.6, y: -17.4, w: 5 + f.eyes.size * 0.5 + (female ? 0.35 : 0) },
    eyeF: { x: 13.5, y: -17.6, w: 2.7 + f.eyes.size * 0.25 },
    noseTip: [tipX, tipY], noseBase: [13.7, -9.1 + n.len * 0.35],
    mouthN: jaw(7.3 - f.mouth.wide * 0.8, -5), mouthM: jaw(12, -5.5), mouthF: jaw(14.1 + f.mouth.wide * 0.2, -5.4),
    chin: jaw(chinX, 2.5 + long), ear: { x: -3.9, y: -15.2 },
  };
}

/** One head with one expression, without hair. `on` is the region's pen. */
export function paintFace(c: Costume, shape: FaceShape): HeadMap {
  const pen = c.pen(`head.${shape}`, 'face');
  const m = mapHead(c, shape);
  const s = c.skin;
  const { face: f } = m;
  const skull = pen.curve(m.skull);
  pen.fill(skull, s.base);
  pen.inside(skull, () => {
    planes(pen, m, s);
    if (f.marks.includes('dirt')) { stain(pen, 10.4, -11.8, 2.3, '#4a3322', 0.09); stain(pen, 2.4, -4.6, 3, '#4a3322', 0.1); }
    if (f.marks.includes('freckles')) for (let i = 0; i < 26; i++) { const x = pen.rng.range(3, 15); const y = -13.6 + pen.rng.normal(0, 1.5); pen.fill([[x - 0.26, y], [x, y - 0.24], [x + 0.26, y], [x, y + 0.24]], mix(s.shade, '#8a4a2a', 0.5), 0.75); }
    if (f.marks.includes('pox')) for (let i = 0; i < 12; i++) { const x = pen.rng.range(1, 14); const y = pen.rng.range(-13, -3); pen.fill(lens([[x - 0.6, y], [x, y - 0.4], [x + 0.6, y]], 0.5, 1), s.shade, 0.9); }
    lines(pen, m, s);
  });
  // Weathered men carry the shadow of a beard whether they grow one or not.
  if (!m.female && f.age > 0.3 && !c.wears('facialHair')) { const [, corner, mid, near, bottom] = m.jawLine as [P, P, P, P, P]; const beard: P[] = [[0.4, -13], [4.4, -8.6], [9.6, -8.8], [14, -8], [14, -2.6], [bottom[0] + 3, bottom[1] - 0.6], [near[0], near[1]], [mid[0], mid[1]], [corner[0], corner[1]], [-3.4, -10]]; pen.inside(skull, () => { pen.fill(beard, mix(s.shade, c.hair.base, 0.5), 0.3); pen.inside(beard, () => { for (let i = 0; i < 90; i++) { const x = pen.rng.range(-3, 15); const y = pen.rng.range(-12, m.chin[1]); pen.line([[x, y], [x + 0.1, y + 0.7]], 0.32, { color: c.hair.line, alpha: 0.6, taper: [0.8, 0.4] }); } }); }); }
  mouth(pen, m, s, shape);
  eyes(pen, m, s, shape, tone('#3a2c22'));
  nose(pen, m, s);
  brows(pen, m, c);
  marks(pen, m, s);
  // The outline: heavy under the jaw and at the back of the head, thin on the side of the light.
  ink(pen, skull, 1.75, { color: s.line, keep: (x, y) => (y > -12.4 && x < -5.2 ? 0 : x > 13.4 && y > -18.6 && y < -8 ? 0.8 : 1) });
  ear(pen, m, s);
  return m;
}

function planes(pen: Pen, m: HeadMap, s: Skin): void {
  const { face: f, jaw, female } = m;
  const hol = f.hollow;
  // Light first: forehead, cheekbone, the front of the chin.
  pen.fill([[7.4, -31], [12.6, -29.4], [14.2, -25.4], [12.8, -23.8], [8.4, -24.8], [6.6, -28]], s.light, 0.75);
  pen.fill([[8, -14.8], [11.2, -14.9], [11, -12.7], [7.6, -11.8], [5.4, -13]], s.light, 0.8);
  pen.fill([[14.2, -15.8], [15.6, -15.6], [15.2, -11.4], [14.4, -11.8]], s.light, 0.6);
  // Blood close to the skin: cheeks and nose, ears later.
  pen.fill([[4.6, -13.4], [9.8, -13.6], [10.6, -10.8], [6.4, -9.2], [3, -11]], s.blush, 0.3);
  // The side of the head.
  const edge: P[] = [
    [4.4, -40, 1], [4.2, -30], [3.4, -25.6], [3.6, -22.6], [5.2, -21], [3.4, -19.4], [2.4, -16.8], [0.8, -14.6],
    [2.4 + hol * 0.8, -12.2], [4.4 + hol * 1.7, -9.8], [6 + hol * 0.6, -7.4],
    jaw(5.7, -5), jaw(6.2, -2), jaw(8, 0.6), jaw(9.4, 6),
  ];
  pen.fill([[-30, -40, 1], ...edge, [-30, 8, 1]], s.shade);
  // Its darkest part: behind the jaw, under the cheekbone, round the back of the skull.
  pen.fill([[-30, -40, 1], [-5.4, -40, 1], [-5, -28], [-3.4, -20], [-0.6, -13.6], [2.8 + hol * 1.4, -10.8], [2.2 + hol, -9.2], [-0.4, -8.6], jaw(-0.2, -5.6), jaw(2.6, -2.2), jaw(6.8, 0.8), jaw(8.4, 6), [-30, 8, 1]], s.deep, 0.62);
  // A little light comes back off the collar onto the jaw.
  pen.line([jaw(-1.6, -4.4), jaw(2, -1.6), jaw(6, 0.5)], 0.9, { color: s.shade, alpha: 0.9, taper: [0.1, 0.1] });
  // Sockets.
  pen.fill([[3.6, -20.6], [7, -21.2], [10.8, -19.8], [11.6, -17], [9.6, -15.6], [6, -15.2], [3.4, -16.4]], s.shade, female ? 0.6 : 0.85);
  pen.fill([[8.6, -20.4], [11, -19.8], [11.7, -17], [10.4, -16.2], [9.4, -18.2]], s.deep, 0.7);
  pen.fill([[12.6, -20.4], [15.6, -20.6], [15.6, -16.6], [13, -16]], s.shade, 0.8);
  // The hatching that makes it a drawing.
  pen.hatch({ x: -9, y: -14, w: 12, h: 13 }, { angle: 0.95, gap: 1.35, w: 0.36, color: s.line, alpha: 0.34, length: 0.5, loose: 0.7 });
  pen.hatch({ x: 0, y: -31, w: 6, h: 9 }, { angle: 0.95, gap: 1.4, w: 0.3, color: s.line, alpha: 0.24, length: 0.6, loose: 0.7 });
}

/** Wrinkles and folds. */
function lines(pen: Pen, m: HeadMap, s: Skin): void {
  const { face: f, look, jaw, female } = m;
  const a = f.age * (female ? 0.85 : 1);
  const say = (pts: P[], w: number, alpha = 0.8) => pen.line(pts, w, { color: s.line, alpha, taper: [0.5, 0.06] });
  // From the wing of the nose round the mouth.
  const fold = Math.min(1, a * 0.75 + look.fold * 0.75 + f.fat * 0.2);
  if (fold > 0.12) { crease(pen, [[10.2, -10.9], [8, -8.7], jaw(6.1, -5.4)], s, 0.8 + fold * 1.1, 1, { line: 0.4 + fold * 0.45, alpha: 0.55 + fold * 0.45 }); }
  if (a > 0.35) { say([jaw(6.4, -3.4), jaw(6.2, -1.6), jaw(6.8, 0)], 0.55, 0.65 * a + 0.2); say([[4.2, -11.4], [3, -8.6], jaw(3, -5)], 0.5, 0.6 * a); }
  if (f.hollow > 0.5) say([[0.2, -12.4], [2.8, -10.6], [4.6, -8]], 0.6, 0.6);
  // Forehead.
  const frown = look.furrow * (0.5 + a * 0.6);
  if (a > 0.3) for (let i = 0; i < 3; i++) say([[5.4 + i * 0.4, -26.6 + i * 1.9], [9.4, -27.1 + i * 1.9], [13 - i * 0.2, -26.3 + i * 1.8]], 0.5, 0.65 * a);
  if (frown > 0.3) { say([[11, -23.8], [11.4, -21.8], [11, -20.2]], 0.75, frown); say([[12.5, -23.6], [12.4, -21.8], [12.7, -20.4]], 0.6, frown); }
  // Crow's feet, and what a poor night leaves under the eye.
  if (a > 0.3 || look.squint > 0.7) for (const [dx, dy] of [[-2.2, -1.5], [-2.6, 0.1], [-2, 1.6]] as const) say([[3.5, -17.2], [3.5 + dx * 0.5, -17.2 + dy * 0.6], [3.5 + dx, -17.2 + dy]], 0.45, 0.45 + a * 0.4);
  if (f.marks.includes('bags') || a > 0.6) { say([[4.6, -14.9], [7, -14], [9.4, -14.9]], 0.6, 0.75); say([[5.6, -13.9], [7.4, -13.3], [9, -13.8]], 0.4, 0.5); }
  if (f.fat > 0.4) { crease(pen, [jaw(0.4, -4.6), jaw(3.6, -1.7), jaw(6.8, -0.6)], s, 1.5, -1, { line: 0.65 }); }
  if (f.marks.includes('cleft') || (f.chin > 0.3 && !female)) say([jaw(11.6, -0.4), jaw(11.8, 1), jaw(11.4, 2)], 0.6, 0.6);
  // The dent under the lower lip.
  pen.fill(lens([jaw(8.8, -2.3), jaw(11, -1.7), jaw(13, -2.2)], 0.95, 1), s.shade);
}

function eyes(pen: Pen, m: HeadMap, s: Skin, shape: FaceShape, iris: { base: string; deep: string }): void {
  const { face: f, look, female } = m;
  const white = mix('#ece0ca', s.shade, 0.26);
  const tilt = f.eyes.tilt * 0.55;
  for (const near of [false, true]) {
    const e = near ? m.eyeN : m.eyeF;
    const half = e.w / 2;
    const [x0, x1] = [e.x - half, e.x + half];
    const outer = near ? x0 : x1;
    const inner = near ? x1 : x0;
    // The outer corner of a tilted eye sits higher.
    const yo = e.y - tilt;
    const yi = e.y + tilt * 0.35 + 0.15;
    const hood = f.eyes.hood * 0.35 + f.age * 0.12;
    const open = Math.max(0, look.lid * (1 - hood * 0.45)) * (near ? 2.9 : 2.5) * (1 + f.eyes.size * 0.18);
    const up = e.y - open * 0.74;
    const low = e.y + 0.85 - look.squint * 0.8 + open * 0.14;
    const peak = near ? lerp(outer, inner, 0.58) : e.x;
    if (look.lid < 0.12) {
      // Squeezed shut: one hard line and the skin bunching around it.
      pen.line([[outer, yo + 0.2], [peak, e.y + 0.75], [inner, yi + 0.1]], near ? 1.15 : 0.9, { color: INK, taper: [0.5, 0.3] });
      if (near) { pen.line([[x0 + 0.4, e.y - 1.3], [e.x, e.y - 0.7], [x1 - 0.6, e.y - 1.1]], 0.5, { color: s.line, alpha: 0.8 }); pen.line([[x0 + 0.8, e.y + 1.9], [e.x + 0.4, e.y + 2.2], [x1 - 0.4, e.y + 1.5]], 0.5, { color: s.line, alpha: 0.8 }); }
      continue;
    }
    const lidTop: P[] = [[outer, yo], [lerp(outer, peak, 0.5), lerp(yo, up, 0.78)], [peak, up], [lerp(peak, inner, 0.6), lerp(up, yi, 0.45)], [inner, yi]];
    const lidLow: P[] = [[inner, yi], [peak, low], [lerp(outer, peak, 0.4), low - 0.1], [outer, yo]];
    const ball = pen.curve([[outer, yo, 1], ...lidTop.slice(1, -1), [inner, yi, 1], ...lidLow.slice(1, -1)]);
    pen.fill(ball, white);
    pen.inside(ball, () => {
      const r = near ? 1.42 : 1.12;
      const gx = e.x + (near ? look.gaze.x * 1.5 : look.gaze.x * 0.5);
      const gy = e.y - 0.35 + look.gaze.y * 1.6;
      const { ctx } = pen;
      const disc = (x: number, y: number, q: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, q, 0, 7); ctx.fill(); };
      disc(gx, gy, r, iris.deep);
      disc(gx + 0.2, gy + 0.3, r * 0.72, iris.base);
      disc(gx, gy, r * 0.5, INK);
      // The shadow of the lid on the ball.
      pen.line(lidTop, 1.1, { color: s.deep, alpha: 0.6, taper: [1, 1] });
    });
    pen.line(lidTop, near ? (female ? 1.25 : 1.05) : 0.9, { color: INK, taper: [0.55, 0.45], wobble: 0 });
    pen.line(lidLow, 0.5, { color: s.line, alpha: 0.85, taper: [0.3, 0.6] });
    if (near) {
      // Fold over the lid, sagging with age.
      pen.line([[x0 + 0.1, yo - 1 + hood * 1.1], [peak, up - 1.05 + hood * 0.8], [x1 - 0.4, yi - 1.5]], 0.6, { color: s.line, alpha: 0.75 });
      if (female) for (const [dx, dy] of [[-1.3, -0.9], [-1.1, -0.2]] as const) pen.line([[x0 + 0.5, yo - 0.2], [x0 + dx, yo + dy]], 0.6, { color: INK, taper: [1, 0.1] });
    } else if (female) pen.line([[x1 - 0.2, yo - 0.1], [x1 + 0.8, yo - 0.9]], 0.5, { color: INK, taper: [1, 0.1] });
    // One dot of light. The dead have none.
    if (shape !== 'dead') { const gx = e.x + (near ? look.gaze.x * 1.5 : look.gaze.x * 0.5) + 0.5; const gy = Math.max(up + 0.55, e.y - 0.95); pen.fill([[gx - 0.42, gy], [gx, gy - 0.42], [gx + 0.42, gy], [gx, gy + 0.42]], '#fff6e2'); }
  }
}

function brows(pen: Pen, m: HeadMap, c: Costume): void {
  const { face: f, look, female } = m;
  const h = c.who.hairColor >= 6 && f.age < 0.6 ? tone('#5a5148') : c.hair;
  const thick = f.brows * (female ? 0.72 : 1);
  const y = -21.4 + (female ? -0.7 : 0) - f.ridge * 0.1 + f.age * 0.15;
  const near: P[] = [[2.6, y + 0.5 - look.browOut * 0.9 - look.cock], [5.4, y - 1.15 - look.browOut * 0.5 - look.cock * 1.3], [8.4, y - 0.45 + look.browIn * 0.55 - look.cock * 0.5], [10.9, y + 0.45 + look.browIn * 1.25]];
  const far: P[] = [[12.5, y + 0.5 + look.browIn * 1.15], [14, y - 0.35 + look.browIn * 0.4], [15.9, y - 0.5 - look.browOut * 0.7]];
  for (const [line, w] of [[far, 1.35], [near, 1.75]] as const) {
    pen.line(line, w * thick, { color: h.line, taper: [0.35, 0.75], wobble: 0.3 });
    pen.line(line.map(([x, yy]): P => [x + 0.1, yy - 0.18]), w * thick * 0.55, { color: h.base, taper: [0.2, 0.6] });
    const n = Math.round(5 * thick);
    for (let i = 0; i < n; i++) { const k = (i + 0.4) / n; const a = line[Math.floor(k * (line.length - 1))]!; const b = line[Math.floor(k * (line.length - 1)) + 1]!; const t = k * (line.length - 1) % 1; const x = lerp(a[0], b[0], t); const yy = lerp(a[1], b[1], t); const lean = line === near ? -1 : 1; pen.line([[x, yy + 0.35 * w * thick], [x + lean * 0.5, yy - 0.7 * w * thick]], 0.45, { color: h.line, taper: [0.9, 0.1] }); }
  }
}

function nose(pen: Pen, m: HeadMap, s: Skin): void {
  const n = m.face.nose;
  const { female } = m;
  const [tx, ty] = m.noseTip;
  const [bx, by] = m.noseBase;
  const wide = n.wide * 0.7;
  const hump = n.hump * 0.85;
  const kink = n.bent ? 1 : 0;
  const wing: [number, number] = [10.4 - wide * 0.8 + (female ? 0.45 : 0), -10.9];
  const outline: P[] = [[10.9, -19.6], [12.4, -20.2], [13 + hump * 0.2 + kink * 0.7, -18], [13.9 + hump + kink * 0.2, -15.6], [lerp(13.9, tx, 0.62) + hump * 0.35 - kink * 0.4, lerp(-15.6, ty, 0.55)], [tx - 0.3, ty - 0.6], [tx, ty + 0.5], [tx - 1, by - 0.7], [bx, by], [wing[0] + 1.4, by - 0.1], [wing[0], wing[1] + 0.5], [wing[0] + 0.5, wing[1] - 1.4], [10.9, -15]];
  const shape = pen.curve(outline);
  pen.fill(shape, s.base);
  pen.inside(shape, () => {
    // The side of the nose that is turned to us.
    pen.fill([[4, -22, 1], [11.5, -20.6], [12, -17.6], [12.8 + hump * 0.5, -14.6], [tx - 2.1, ty - 0.5], [tx - 1.9, ty + 0.9], [bx - 0.4, by + 1, 1], [4, by + 1, 1]], s.shade);
    pen.fill([[tx - 3, by - 0.8], [tx - 0.4, ty + 1.2], [bx, by + 1], [wing[0], by + 1], [wing[0] + 1, by - 0.8]], s.deep, 0.75);
    pen.line([[12.7, -18.4], [13.4 + hump * 0.8, -15.4], [tx - 0.9, ty - 0.5]], 0.85, { color: s.light, taper: [0.2, 0.3] });
    pen.fill([[tx - 1.5, ty - 0.7], [tx - 0.6, ty - 0.8], [tx - 0.4, ty + 0.1], [tx - 1.3, ty + 0.3]], s.rim, 0.75);
    if (m.face.age > 0.6 || m.face.marks.includes('bags')) pen.fill([[tx - 2.4, ty - 0.4], [tx - 0.4, ty - 0.8], [tx - 0.3, ty + 0.8], [tx - 2, ty + 1]], s.blush, 0.45);
  });
  const line = (pts: P[], w: number, alpha = 1) => pen.line(pts, w, { color: s.line, alpha, taper: [0.25, 0.35] });
  line([[12.5, -20], [13 + hump * 0.2 + kink * 0.7, -18], [13.9 + hump + kink * 0.2, -15.6], [lerp(13.9, tx, 0.62) + hump * 0.35 - kink * 0.4, lerp(-15.6, ty, 0.55)], [tx - 0.3, ty - 0.6], [tx, ty + 0.5], [tx - 1, by - 0.7], [bx + 0.2, by]], 1.05);
  line([[wing[0] + 1.1, wing[1] - 1.9], [wing[0] - 0.05, wing[1] - 0.2], [wing[0] + 0.7, by - 0.2], [wing[0] + 1.9, by - 0.4]], 0.8);
  pen.fill(lens([[wing[0] + 1.6, by - 0.5], [bx - 0.7, by - 1], [bx + 0.5, by - 0.5]], 0.75, 1), INK);
  if (n.bent) line([[12.2, -17.4], [13.3, -16.9], [14.2, -15.9]], 0.6, 0.8);
}

export function mouth(pen: Pen, m: HeadMap, s: Skin, shape: FaceShape): void {
  const { look, female, face: f } = m;
  const c = look.corner * 0.75 - f.age * 0.3;
  const nose = m.noseBase[1];
  const N: [number, number] = [m.mouthN[0] - (look.mouth === 'open' ? -0.6 : 0), m.mouthN[1] - c * (look.mouth === 'smirk' ? 1.25 : 1)];
  const F: [number, number] = [m.mouthF[0], m.mouthF[1] - c * 0.6];
  const M = m.mouthM;
  const full = 0.7 + f.mouth.full * 0.5 + (female ? 0.55 : 0);
  const lip = female ? mix(s.lip, '#8a2f2a', 0.18) : mix(s.lip, s.shade, 0.35);
  const line = (pts: P[], w: number, alpha = 1, taper: [number, number] = [0.45, 0.35]) => pen.line(pts, w, { color: INK, alpha, taper });
  // Groove under the nose.
  pen.line([[12.6, nose + 0.7], [12.3, nose + 2]], 0.55, { color: s.shade });
  if (look.mouth === 'line' || look.mouth === 'smirk') {
    const cut: P[] = [N, [lerp(N[0], M[0], 0.5), lerp(N[1], M[1], 0.5) - 0.35], [M[0] - 0.5, M[1] + 0.15], [M[0] + 0.8, M[1] - 0.1], F];
    pen.fill([N, [lerp(N[0], M[0], 0.55), M[1] - full * 0.7], [M[0] - 0.4, M[1] - full * 0.95], [M[0] + 0.3, M[1] - full * 0.7], [M[0] + 0.9, M[1] - full * 0.9], F, [M[0], M[1] + 0.2]], mix(lip, s.deep, 0.35), female ? 0.95 : 0.7);
    pen.fill([[N[0] + 0.8, N[1] + 0.1], [M[0], M[1]], [F[0] - 0.1, F[1]], [M[0] + 1.2, M[1] + full * 1.35], [M[0] - 1.4, M[1] + full * 1.55], [N[0] + 1.8, N[1] + full * 0.9]], lip, female ? 0.95 : 0.6);
    pen.line([[M[0] - 0.9, M[1] + full * 0.7], [M[0] + 0.9, M[1] + full * 0.6]], 0.6, { color: s.rim, alpha: female ? 0.8 : 0.4, taper: [0.1, 0.1] });
    line(cut, 1);
    // The corner tucks in.
    line([[N[0] - 0.5, N[1] - 0.7 * Math.sign(c || -1) * 0.4], [N[0] - 0.15, N[1] + 0.2], [N[0] - 0.4, N[1] + 1]], 0.65, 0.85);
    if (look.mouth === 'smirk') crease(pen, [[N[0] - 0.7, N[1] - 2], [N[0] - 1.5, N[1] - 0.3], [N[0] - 1, N[1] + 1.5]], s, 1, 1, { line: 0.6 });
    return;
  }
  // An open mouth: dark hole, teeth, tongue, lips around it.
  const open = look.mouth === 'open' ? 5 : look.mouth === 'grimace' ? 2.8 : look.mouth === 'teeth' ? 2 : 1.7;
  const top = M[1] - (look.mouth === 'open' ? 3.6 : look.mouth === 'grimace' ? 1.9 : 1.1);
  const hole = pen.curve(look.mouth === 'open' || look.mouth === 'slack'
    ? [[N[0], N[1] - 0.6, 1], [M[0] - 1.6, top], [M[0] + 0.6, top + 0.1], [F[0], F[1] - 0.8, 1], [F[0] - 0.5, top + open * 0.75], [M[0] - 0.4, top + open], [N[0] + 1.4, top + open * 0.82]]
    : [[N[0] - 0.4, N[1] + 0.2, 1], [N[0] + 1.6, top + 0.1], [M[0], top - 0.1], [F[0] + 0.2, top + 0.4, 1], [F[0], top + open - 0.4, 1], [M[0], top + open + 0.1], [N[0] + 1.2, top + open * 0.9]]);
  pen.fill(hole, '#2a0f12');
  pen.inside(hole, () => {
    const teeth = mix('#e6d8b4', '#a58a5a', 0.25 + f.age * 0.35);
    if (look.mouth !== 'slack' || shape === 'wide') pen.fill([[N[0] - 1, top - 1, 1], [F[0] + 1, top - 1, 1], [F[0] + 1, top + (look.mouth === 'open' ? 1.35 : open * 0.48)], [M[0], top + (look.mouth === 'open' ? 1.6 : open * 0.52)], [N[0] - 1, top + (look.mouth === 'open' ? 1.5 : open * 0.62)]], teeth);
    if (look.mouth === 'teeth' || look.mouth === 'grimace') {
      pen.fill([[N[0] - 1, top + open * 0.68], [M[0], top + open * 0.6], [F[0] + 1, top + open * 0.56], [F[0] + 1, top + open + 1, 1], [N[0] - 1, top + open + 1, 1]], mix(teeth, s.deep, 0.22));
      for (const x of [1.5, 2.8, 4, 5.1, 6]) pen.line([[N[0] + x, top - 0.6], [N[0] + x + 0.1, top + open + 0.6]], 0.38, { color: '#3a1f1a', alpha: 0.85, taper: [1, 1], wobble: 0 });
    } else if (look.mouth === 'open') pen.fill([[N[0] + 1, top + open * 0.8], [M[0] - 0.8, top + open * 0.6], [F[0], top + open * 0.72], [F[0], top + open + 1, 1], [N[0], top + open + 1, 1]], '#8a3a38');
    if (f.marks.includes('gold-tooth')) pen.fill([[N[0] + 3, top - 0.4, 1], [N[0] + 4.1, top - 0.4, 1], [N[0] + 4.1, top + 1.5, 1], [N[0] + 3, top + 1.5, 1]], '#d9ae4e');
  });
  pen.line([[N[0] + 0.6, top + open + 0.3], [M[0] - 0.4, top + open + 0.7], [F[0] - 0.4, top + open * 0.85 + 0.2]], 1.3 + full * 0.4, { color: lip, taper: [0.2, 0.2] });
  ink(pen, hole, 0.95, { color: INK });
}

function ear(pen: Pen, m: HeadMap, s: Skin): void {
  const { x, y } = m.ear;
  const lobe = m.face.age * 0.8;
  const notch = m.face.marks.includes('notched-ear');
  const shape: P[] = [[x + 1.9, y - 2.2], [x + 1.2, y - 4.6], [x - 1.2, y - 5.4], [x - 2.9, y - 3.6], ...(notch ? [[x - 2.2, y - 1.8, 1] as P, [x - 3.1, y - 1, 1] as P] : []), [x - 2.7, y + 0.4], [x - 1.4, y + 3], [x - 0.6, y + 5 + lobe], [x + 1.1, y + 4.6 + lobe], [x + 1.7, y + 1.6]];
  const c = pen.curve(shape);
  pen.fill(c, s.shade);
  pen.inside(c, () => { pen.fill([[x - 1.6, y - 4.4], [x + 1.4, y - 4], [x + 1.6, y - 1.4], [x - 0.4, y - 2.8], [x - 1.8, y - 0.6]], s.base, 0.9); pen.fill([[x - 0.9, y - 1.6], [x + 0.9, y - 1.2], [x + 0.6, y + 1.6], [x - 0.9, y + 1.2]], s.deep); pen.crescent(c, s.blush, 0.7, -0.6, 0.5); });
  pen.line([[x - 1.9, y + 0.6], [x - 1.8, y - 2.8], [x - 0.4, y - 4], [x + 1, y - 3]], 0.6, { color: s.line, alpha: 0.85 });
  pen.line([[x + 1.2, y - 1.2], [x + 0.2, y - 0.2], [x + 0.5, y + 1.8], [x - 0.5, y + 2.6]], 0.55, { color: s.line, alpha: 0.85 });
  ink(pen, c, 1.15, { color: s.line });
}

function marks(pen: Pen, m: HeadMap, s: Skin): void {
  const scar = (pts: P[], w = 0.95) => {
    pen.line(pts, w * 1.9, { color: s.shade, alpha: 0.8, taper: [0.2, 0.1] });
    pen.line(pts, w, { color: mix(s.rim, s.blush, 0.45), taper: [0.3, 0.2] });
    pen.line(pts.map(([x, y]): P => [x - 0.45, y + 0.15]), 0.4, { color: s.line, alpha: 0.8 });
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i]!; const b = pts[i + 1]!; const [x, y] = [lerp(a[0], b[0], 0.55), lerp(a[1], b[1], 0.55)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; pen.line([[x - nx * 1.1, y - ny * 1.1], [x + nx * 1.1, y + ny * 1.1]], 0.4, { color: s.line, alpha: 0.7 }); }
  };
  for (const k of m.face.marks) switch (k) {
    case 'scar-long': scar([[6.4, -24.4], [7.4, -21], [7, -14.4], [5.6, -10.4], [6, -7]]); break;
    case 'scar-cheek': scar([[3.4, -13.6], [6, -11.4], [8.6, -10.4]]); break;
    case 'scar-brow': scar([[6.8, -24.2], [6.4, -21.4], [5.6, -19.4]], 0.8); break;
    case 'scar-lip': scar([[10.2, m.noseBase[1] + 0.8], [9.6, m.mouthM[1] - 0.2], [9.9, m.mouthM[1] + 2]], 0.7); break;
    case 'mole': pen.fill([[7.4, -9.8], [8, -10.3], [8.6, -9.8], [8, -9.2]], '#3a201c'); break;
    default: break;
  }
}

/** The shadow the hat throws over the eyes, as a layer of its own that comes off with the hat. Leaves the glint in the eyes. */
export function paintHatShade(c: Costume, face: FaceShape, drop = 0): void {
  const pen = c.pen('shade', 'hat');
  const m = mapHead(c, 'calm');
  const { ctx } = pen;
  const area: P[] = [[-16, -44, 1], [24, -44, 1], [22, -21 + drop], [19, -17.4 + drop], [13.4, -15 + drop], [9.6, -15.6 + drop], [5.4, -13.8 + drop], [0, -13.4 + drop], [-5, -11 + drop], [-9, -9.4 + drop], [-16, -9 + drop, 1]];
  pen.fill(area, '#2a1226', 0.58); pen.fill([[-16, -44, 1], [24, -44, 1], [20, -25 + drop], [12, -21.6 + drop], [4, -20.6 + drop], [-6, -18 + drop], [-16, -16 + drop, 1]], '#1d0d1c', 0.52);
  ctx.save();
  // Only where there is a head to fall on, hair and nose included.
  const { canvas, box } = c.sheet(`head.${face}`);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(canvas, box.x, box.y, box.w, box.h);
  ctx.globalCompositeOperation = 'destination-out';
  for (const e of [m.eyeN, m.eyeF]) { const gx = e.x + (e === m.eyeN ? 1.2 : 0.7); pen.fill([[gx - 0.6, e.y - 0.9], [gx, e.y - 1.5], [gx + 0.6, e.y - 0.9], [gx, e.y - 0.3]], '#000', 0.95); }
  ctx.restore();
}
