/**
 * Every picture the effects are made of, painted once with the pen and kept on one sheet, so that hundreds of particles are
 * one texture to the graphics chip. Units are world units; the origin of a picture is the point it is placed by.
 */
import { CanvasSource, Rectangle, Texture } from 'pixi.js';
import { BLOOD, INK, tone } from '../art/color';
import { curve, ellipse, Pen, type Ctx, type P } from '../art/pen';
import { TAU } from '../core/math';
import type { WeaponDef } from '../types/weapons';

export type FlashStyle = WeaponDef['flash'];
export interface Art { tex: Texture; /** Scale that shows it at its natural size. */ unit: number; ax: number; ay: number; w: number; h: number }
interface Cell { name: string; /** Left, top, right, bottom around the origin. */ box: [number, number, number, number]; k: number; paint(pen: Pen, ctx: Ctx): void }

const GORE = '#5e0b0c';
const CLOT = '#38070a';

/* ------------------------------------------------------------------ flashes */

interface Fire { outer: string; mid: string; inner: string; core: string }
const FIRES: Record<FlashStyle, Fire> = {
  standard: { outer: '#c8511b', mid: '#f49430', inner: '#ffd772', core: '#fffbe8' },
  heavy: { outer: '#a53b14', mid: '#ea741f', inner: '#ffbf48', core: '#fff2cc' },
  light: { outer: '#dd8128', mid: '#ffbd4e', inner: '#ffe9a0', core: '#ffffff' },
  long: { outer: '#cb5c24', mid: '#ffab45', inner: '#ffe8ab', core: '#ffffff' },
  firework: { outer: '#b8402f', mid: '#f2a233', inner: '#ffe583', core: '#ffffff' },
  grave: { outer: '#a9cdb4', mid: '#4a4170', inner: '#241c36', core: '#e9fbe6' },
  silver: { outer: '#7f9fc2', mid: '#bcd8ea', inner: '#ecf6fc', core: '#ffffff' },
};
/** The light it throws on smoke, ground and faces. */
export const FLASH_LIGHT: Record<FlashStyle, number> = { standard: 0xffb45a, heavy: 0xff8f3a, light: 0xffcf7a, long: 0xffc070, firework: 0xffc85a, grave: 0x9fd8b0, silver: 0xc4e2ff };

interface Tongue { len: number; wide: number; side: number; back: number; teeth: number; rough: number }
const TONGUES: Partial<Record<FlashStyle, Tongue>> = {
  standard: { len: 47, wide: 0.42, side: 17, back: 6, teeth: 15, rough: 0.34 },
  heavy: { len: 62, wide: 0.95, side: 30, back: 11, teeth: 21, rough: 0.3 },
  light: { len: 34, wide: 0.24, side: 11, back: 4, teeth: 11, rough: 0.3 },
  long: { len: 88, wide: 0.12, side: 13, back: 4, teeth: 13, rough: 0.24 },
  firework: { len: 46, wide: 0.7, side: 26, back: 12, teeth: 17, rough: 0.4 },
  grave: { len: 54, wide: 0.5, side: 20, back: 9, teeth: 13, rough: 0.36 },
};
/** A ragged tongue of flame around the muzzle, pointing right. */
function flame(pen: Pen, t: Tongue, size: number, lick: number): P[] {
  const pts: P[] = [];
  const n = t.teeth * 2;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI + (i / n) * TAU;
    const ahead = Math.exp(-((a / t.wide) ** 2) * 0.5);
    const flank = Math.exp(-(((Math.abs(a) - 1.32) / 0.24) ** 2));
    const r = t.back + (t.len - t.back) * ahead + (t.side - t.back) * flank * (1 - ahead);
    const tip = i % 2 === 0;
    const k = tip ? 1 + pen.rng.range(-0.1, t.rough) * (0.4 + ahead) : 1 - pen.rng.range(0.3, 0.52) * (0.45 + 0.55 * Math.min(1, r / 24));
    pts.push([Math.cos(a) * r * k * size, Math.sin(a) * r * k * size + lick * Math.sin(a * 3 + 1) * 2, tip ? 1 : 0]);
  }
  return pts;
}
/** Four points, for anything that glitters. */
const sparkle = (x: number, y: number, r: number, waist = 0.2): P[] => Array.from({ length: 8 }, (_, i): P => { const a = (i / 8) * TAU; const k = i % 2 ? r * waist : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k, 1]; });
/** Quicksilver burns like a cut stone: every ray has a bright side and a dark one. */
function star(pen: Pen, c: Fire, size: number, frame: number): void {
  const rays: [number, number, number][] = [[0, 72, 7.5], [Math.PI, 20, 6], [-Math.PI / 2, 42, 5.5], [Math.PI / 2, 42, 5.5], [-0.62, 34, 3.4], [0.62, 34, 3.4], [-2.4, 18, 3], [2.4, 18, 3]];
  for (const [a, len, wide] of rays) {
    const l = len * size * pen.rng.range(0.92, 1.06);
    const w = wide * (frame === 2 ? 0.55 : 1);
    const at = (r: number, off: number): P => [Math.cos(a) * r - Math.sin(a) * off, Math.sin(a) * r + Math.cos(a) * off, 1];
    pen.fill([at(0, 0), at(l * 0.16, -w), at(l, 0)], c.outer).fill([at(0, 0), at(l * 0.16, w), at(l, 0)], c.mid);
    pen.fill([at(0, 0), at(l * 0.14, -w * 0.5), at(l * 0.82, 0), at(l * 0.14, w * 0.5)], frame === 2 ? c.mid : c.inner);
  }
  if (frame < 2) pen.fill(ellipse(3, 0, 11 * size, 8 * size), c.inner).fill(ellipse(4, 0, 7 * size, 5 * size), c.core);
}
function paintFlash(style: FlashStyle, frame: 0 | 1 | 2): Cell {
  const t = TONGUES[style];
  const reach = (t?.len ?? 66) * 1.36 + 6;
  const tall = style === 'silver' ? 52 : Math.max((t?.side ?? 0) * 1.5, (t?.len ?? 0) * Math.min(0.62, (t?.wide ?? 0) + 0.12)) + 7;
  return {
    name: `flash.${style}.${frame}`, box: [-(t?.back ?? 18) * 1.8 - 6, -tall, reach, tall], k: 2.5,
    paint(pen, ctx) {
      const c = FIRES[style];
      const size = [0.62, 1, 1.06][frame] as number;
      if (!t) { star(pen, c, size, frame); return; }
      if (style === 'grave') {
        // A flame with the dark on the inside.
        pen.fill(flame(pen, t, size, 1), c.outer, frame === 2 ? 0.8 : 1);
        pen.fill(flame(pen, { ...t, rough: 0.2 }, size * 0.86, 1), c.mid);
        pen.fill(flame(pen, { ...t, rough: 0.16 }, size * 0.66, 1), c.inner);
        if (frame < 2) pen.line([[-2, 0], [t.len * 0.3 * size, -1.5], [t.len * 0.74 * size, 1]], 4.4 * size, { color: c.core, taper: [0.6, 0.05] });
        for (let i = 0; i < 5; i++) { const y = pen.rng.range(-16, 16); const x = pen.rng.range(10, 40); pen.line([[x, y], [x + 9, y + 7], [x + 5, y + 15], [x + 10, y + 21]], 1.5, { color: c.outer, alpha: 0.8, taper: [0.9, 0.05] }); }
        return;
      }
      pen.fill(flame(pen, t, size, 0), c.outer, frame === 2 ? 0.86 : 1);
      pen.fill(flame(pen, { ...t, rough: t.rough * 0.7 }, size * 0.8, 0), c.mid);
      if (frame < 2) {
        pen.fill(flame(pen, { ...t, rough: t.rough * 0.5 }, size * 0.58, 0), c.inner);
        pen.fill(ellipse(t.len * 0.17 * size, 0, t.len * 0.25 * size, Math.max(3.4, t.side * 0.27) * size), c.core);
      } else {
        // The last of it is torn: the root burns out first.
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        pen.fill(flame(pen, { ...t, len: t.len * 0.62, side: t.side * 0.7 }, 0.95, 0), '#000');
        for (let i = 0; i < 6; i++) { const a = pen.rng.range(-1, 1) * (t.wide + 0.25); const r = pen.rng.range(0.55, 1) * t.len; pen.fill(ellipse(Math.cos(a) * r, Math.sin(a) * r, pen.rng.range(2, 5), pen.rng.range(1.4, 3), a), '#000'); }
        ctx.restore();
      }
      if (style === 'long' && frame < 2) for (let i = 1; i < 5; i++) pen.fill(ellipse(i * 15.5 * size, 0, 4.6 - i * 0.6, 3.4 - i * 0.5), c.core);
      // The pen follows the fire: a few strokes flying off the tips.
      for (let i = 0; i < 9; i++) {
        const a = pen.rng.range(-1, 1) * (t.wide * 1.5 + 0.16);
        const r = t.len * size * pen.rng.range(0.94, 1.12) * Math.exp(-((a / (t.wide + 0.3)) ** 2) * 0.6);
        pen.line([[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * (r + pen.rng.range(5, 13)), Math.sin(a) * (r + pen.rng.range(4, 10))]], 1.5, { color: c.mid, taper: [1, 0.05] });
      }
      if (style === 'firework') {
        const paints = ['#ffe583', '#e8604a', '#7cc7b5', '#fff6dc'];
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * TAU + pen.rng.range(-0.1, 0.1);
          const near = pen.rng.range(15, 22) * size;
          const far = pen.rng.range(30, 56) * size * (Math.cos(a) > 0.2 ? 1.12 : 0.72);
          const color = paints[i % 4] as string;
          pen.line([[Math.cos(a) * near, Math.sin(a) * near], [Math.cos(a) * far, Math.sin(a) * far]], 1.9, { color, taper: [0.1, 0.8] });
          pen.fill(sparkle(Math.cos(a) * far, Math.sin(a) * far, frame === 2 ? 4.4 : 3.2), color);
        }
      }
    },
  };
}

/* ------------------------------------------------------- smoke, dust, liquids */

/** A cloud with a lit side and a shaded one, in greys, coloured by whoever uses it. */
function puff(pen: Pen, ctx: Ctx, r: number, lobes: number, flat: number, grit: number): void {
  const blobs = Array.from({ length: lobes }, (_, i) => {
    const a = (i / lobes) * TAU + pen.rng.range(-0.3, 0.3);
    const d = i === 0 ? 0 : r * pen.rng.range(0.24, 0.5);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * flat, r: r * (i === 0 ? 0.62 : pen.rng.range(0.32, 0.5)) };
  });
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, 'rgba(255,255,255,0.92)'); g.addColorStop(0.55, 'rgba(255,255,255,0.8)'); g.addColorStop(0.82, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
  }
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  for (const b of blobs) {
    // Light comes from the upper right, so each lobe is dark towards the lower left.
    const g = ctx.createRadialGradient(b.x + b.r * 0.42, b.y - b.r * 0.5, b.r * 0.25, b.x, b.y, b.r * 1.08);
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(196,184,196,0.12)'); g.addColorStop(1, 'rgba(116,98,122,0.5)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
  }
  for (const b of blobs.slice(1, 5)) {
    const from = pen.rng.range(1.9, 2.6);
    pen.line(Array.from({ length: 5 }, (_, i): P => { const a = from + i * 0.32; return [b.x + Math.cos(a) * b.r * 0.74, b.y + Math.sin(a) * b.r * 0.74]; }), 1.1, { color: '#6d5c70', alpha: 0.26, taper: [0.1, 0.1] });
  }
  if (grit) pen.grain({ x: -r, y: -r * flat, w: r * 2, h: r * 2 * flat }, grit, '#4a3b40', 0.3, 0.9);
  ctx.restore();
}
/** A thread of smoke that has begun to curl. */
function wisp(pen: Pen, ctx: Ctx, turn: number): void {
  const path = Array.from({ length: 12 }, (_, i): P => { const t = i / 11; const a = t * t * turn; return [Math.sin(a) * (4 + t * 15), -t * 52 + Math.cos(a) * t * 9]; });
  for (const [w, alpha] of [[13, 0.16], [8, 0.26], [3.4, 0.42]] as const) pen.line(path, w, { color: '#ffffff', alpha, taper: [0.35, 0.1], wobble: 0.3 });
  ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  pen.line(path.map(([x, y]): P => [x - 2.4, y + 1.2]), 2.2, { color: '#7a687e', alpha: 0.35, taper: [0.3, 0.05] });
  ctx.restore();
}
/** Wet, so it has a dark edge and one spot of light. */
function drop(pen: Pen, r: number, tail: number): void {
  const shape = curve([[r, 0], [r * 0.5, -r * 0.92], [-r * 0.5, -r * 0.72], [-r - tail, 0, 1], [-r * 0.5, r * 0.72], [r * 0.5, r * 0.92]]);
  pen.fill(shape, CLOT).inside(shape, () => { pen.fill(ellipse(r * 0.16, -r * 0.1, r * 0.8, r * 0.66), GORE); pen.fill(ellipse(r * 0.2, -r * 0.2, r * 0.5, r * 0.36), BLOOD); });
  pen.fill(ellipse(r * 0.34, -r * 0.4, r * 0.2, r * 0.12, -0.5), '#f0c9b0', 0.75);
}
/** Lies on the ground, so it is squashed by the way we look at it. */
function stain(pen: Pen, ctx: Ctx, r: number, thrown: number): void {
  ctx.save(); ctx.scale(1, 0.3);
  pen.spatter(0, 0, r, 0, GORE);
  for (let i = 0; i < thrown; i++) { const x = r * pen.rng.range(1.2, 3.4); pen.fill(ellipse(x, pen.rng.normal(0, r * 0.5), r * pen.rng.range(0.1, 0.32), r * pen.rng.range(0.08, 0.2)), GORE); }
  pen.fill(curve(Array.from({ length: 8 }, (_, i): P => { const a = (i / 8) * TAU; const k = r * pen.rng.range(0.5, 0.8); return [Math.cos(a) * k, Math.sin(a) * k + r * 0.1]; })), CLOT, 0.85);
  ctx.restore();
  pen.line([[-r * 0.42, -r * 0.13], [0, -r * 0.2], [r * 0.4, -r * 0.14]], Math.max(0.5, r * 0.07), { color: '#d79a86', alpha: 0.5, taper: [0.05, 0.05] });
}
function pool(pen: Pen): void {
  const edge = curve(Array.from({ length: 15 }, (_, i): P => { const a = (i / 15) * TAU; const k = pen.rng.range(0.82, 1.08); return [Math.cos(a) * 46 * k, Math.sin(a) * 9.4 * k]; }));
  pen.fill(edge, CLOT);
  pen.inside(edge, () => {
    pen.fill(curve(Array.from({ length: 13 }, (_, i): P => { const a = (i / 13) * TAU; const k = pen.rng.range(0.8, 1); return [Math.cos(a) * 42 * k + 1, Math.sin(a) * 7.6 * k - 0.4]; })), GORE);
    // The sky in it.
    pen.line([[-30, -3.4], [-8, -5], [18, -4.2]], 1.7, { color: '#c98f86', alpha: 0.6, taper: [0.05, 0.05] });
    pen.line([[4, -1.6], [20, -2], [31, -1]], 0.9, { color: '#c98f86', alpha: 0.4, taper: [0.05, 0.05] });
  });
}

/* ---------------------------------------------------------------- hard things */

const WOOD = tone('#8a5a34');
const HEMP = tone('#b08a55');
function splinter(pen: Pen, len: number, w: number): void {
  pen.form([[-len / 2, 0, 1], [-len * 0.2, -w * 0.6, 1], [len * 0.12, -w * 0.35], [len / 2, -w * 0.12, 1], [len * 0.2, w * 0.4, 1], [-len * 0.1, w * 0.3], [-len * 0.3, w * 0.55, 1]], WOOD, { depth: w * 0.3, outline: 0.7, rim: 0.4 });
  pen.line([[-len * 0.3, 0], [len * 0.3, -w * 0.06]], 0.5, { color: WOOD.deep, alpha: 0.7 });
}
function clod(pen: Pen, r: number): void {
  const n = 7;
  pen.form(Array.from({ length: n }, (_, i): P => { const a = (i / n) * TAU; const k = r * pen.rng.range(0.68, 1.16); return [Math.cos(a) * k, Math.sin(a) * k * 0.82, 1]; }), tone('#d8c3a2'), { depth: r * 0.55, outline: 0.7, rim: 0.4 });
}
function shard(pen: Pen, r: number): void {
  const a = pen.rng.range(0, TAU);
  const pts = [0, 2.2, 3.7].map((d): P => [Math.cos(a + d) * r * pen.rng.range(0.7, 1.25), Math.sin(a + d) * r * pen.rng.range(0.5, 1), 1]);
  pen.fill(pts, '#a9cbbd', 0.72).contour(pts, 0.7, { color: '#24413c', alpha: 0.85 });
  pen.line([pts[0] as P, pts[1] as P], 0.9, { color: '#f6fff8', taper: [0.4, 0.1] });
}
export const CARD_FACES = ['A', 'K', 'Q', 'J', '2'] as const;
function card(pen: Pen, face: string | null): void {
  pen.form([[-7, -10, 1], [7, -10, 1], [7, 10, 1], [-7, 10, 1]], tone('#efe4cb'), { depth: 0.7, outline: 0.9, rim: 0.3 });
  const { ctx } = pen;
  if (!face) {
    const back: P[] = [[-5.6, -8.6, 1], [5.6, -8.6, 1], [5.6, 8.6, 1], [-5.6, 8.6, 1]];
    pen.fill(back, '#6e2a22').inside(back, () => { for (const angle of [0.8, -0.8]) pen.hatch({ x: -6, y: -9, w: 12, h: 18 }, { angle, gap: 1.7, w: 0.5, color: '#efe4cb', alpha: 0.7, loose: 0, length: 1.2 }); });
    return;
  }
  const red = face === 'Q' || face === 'J';
  const ink = red ? '#8c2f1c' : INK;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 9.4px Georgia, serif';
  ctx.fillText(face, 0, 2.6);
  const suit = (x: number, y: number, r: number): P[] => (red ? [[x, y - r, 1], [x + r * 0.72, y, 1], [x, y + r, 1], [x - r * 0.72, y, 1]] : [[x, y - r, 1], [x + r * 0.95, y + r * 0.28], [x + r * 0.42, y + r * 0.66], [x + r * 0.3, y + r, 1], [x - r * 0.3, y + r, 1], [x - r * 0.42, y + r * 0.66], [x - r * 0.95, y + r * 0.28]]);
  pen.fill(suit(0, -5.8, 2), ink);
  for (const [x, y] of [[-4.9, -7.8], [4.9, 7.8]] as const) pen.fill(suit(x, y, 1.1), ink);
}
/** Three beats of a wing, flying right. */
function crow(pen: Pen, beat: 0 | 1 | 2): void {
  const up = [-1, -0.1, 0.72][beat] as number;
  const ink = tone('#221c2b');
  const wing = (x: number, len: number, back: number): P[] => [[x + 5, -1], [x + 1, up * len * 0.5 - 2], [x - back * 0.4, up * len], [x - back, up * len * 1.02 + 2, 1], [x - back * 0.7, up * len * 0.78 + 3, 1], [x - back * 0.92, up * len * 0.62 + 4, 1], [x - back * 0.55, up * len * 0.4 + 4, 1], [x - 8, 1]];
  pen.form(wing(2, 17, 9), ink, { depth: 1, outline: 0.7, rim: 0.5 });
  pen.form([[14, -2, 1], [9, -4], [2, -3.4], [-9, -0.6], [-17, 2.6, 1], [-15, 4.4, 1], [-7, 3], [3, 3.2], [9, 1]], ink, { depth: 1.2, outline: 0.8, rim: 0.5 });
  pen.form(wing(-1, 21, 13), ink, { depth: 1.4, outline: 0.8, rim: 0.6 });
}
function bullet(pen: Pen): void {
  const lead = tone('#a7673a', 0.8);
  pen.form([[-5.6, -2.7, 1], [0.6, -2.7], [4.4, -1.7], [6.3, 0], [4.4, 1.7], [0.6, 2.7], [-5.6, 2.7, 1]], lead, { depth: 1.7, outline: 0.75, rim: 0.5 });
  pen.line([[-5, -1.3], [0.8, -1.4], [4.2, -0.6]], 0.9, { color: '#fff3d6', taper: [0.3, 0.05] });
  for (const x of [-4.2, -3]) pen.line([[x, -2.5], [x - 0.3, 0], [x, 2.5]], 0.45, { color: lead.line });
}
/** The air a bullet pushes aside, then the rings it leaves behind. */
function wake(pen: Pen): void {
  const white = '#ffffff';
  for (const side of [-1, 1] as const) {
    pen.line([[9, 0], [1, side * 4], [-16, side * 9.4], [-44, side * 14.4], [-76, side * 17]], 1.9, { color: white, alpha: 0.85, taper: [0.5, 0.03], wobble: 0.2 });
    pen.line([[-3, side * 1.8], [-24, side * 4.4], [-54, side * 6.8], [-88, side * 7.4]], 1.1, { color: white, alpha: 0.55, taper: [0.6, 0.02], wobble: 0.3 });
  }
  for (let i = 0; i < 5; i++) { const x = -20 - i * 16; const r = 4.6 + i * 2.1; pen.line(Array.from({ length: 9 }, (_, j): P => { const a = -1.9 + (j / 8) * 3.8; return [x - Math.cos(a) * r * 0.42, Math.sin(a) * r]; }), 1.3 - i * 0.14, { color: white, alpha: 0.6 - i * 0.1, taper: [0.1, 0.1] }); }
  pen.line([[-6, 0], [-40, 0.8], [-100, -0.6]], 2.6, { color: white, alpha: 0.5, taper: [0.9, 0.02], wobble: 0.4 });
}
function rope(pen: Pen, ctx: Ctx): void {
  pen.fill([[-8, -2.2, 1], [8, -2.2, 1], [8, 2.2, 1], [-8, 2.2, 1]], HEMP.base).fill([[-8, 0.5, 1], [8, 0.5, 1], [8, 2.2, 1], [-8, 2.2, 1]], HEMP.shade);
  ctx.save(); ctx.beginPath(); ctx.rect(-8, -2.3, 16, 4.6); ctx.clip();
  for (let x = -12; x < 12; x += 4) { pen.line([[x, 2.3], [x + 2.6, 0], [x + 4.4, -2.3]], 1, { color: HEMP.deep, taper: [0.5, 0.5], wobble: 0 }); pen.line([[x + 1.2, 2], [x + 3.7, -0.2], [x + 5.4, -2]], 0.6, { color: HEMP.rim, alpha: 0.7, wobble: 0 }); }
  ctx.restore();
  ctx.fillStyle = HEMP.line;
  ctx.fillRect(-8, -2.8, 16, 0.6); ctx.fillRect(-8, 2, 16, 1);
}
function noose(pen: Pen): void {
  const ring = (r: number): { pts: { x: number; y: number }[]; closed: false } => ({ closed: false, pts: Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * TAU; return { x: Math.cos(a) * (19 + r), y: Math.sin(a) * (11.5 + r) }; }) });
  pen.line(ring(0), 6, { color: HEMP.line, taper: [1, 1], wobble: 0 }).line(ring(0), 4.2, { color: HEMP.base, taper: [1, 1], wobble: 0 }).line(ring(-1), 1.2, { color: HEMP.shade, taper: [1, 1], wobble: 0 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; pen.line([[Math.cos(a) * 17, Math.sin(a) * 9.5], [Math.cos(a + 0.11) * 21, Math.sin(a + 0.11) * 13.5]], 0.8, { color: HEMP.deep, wobble: 0 }); }
  pen.form([[14, -5], [24, -4], [25, 3], [15, 5]], HEMP, { depth: 1.6, outline: 1 });
  for (let i = 0; i < 4; i++) pen.line([[15.5 + i * 2.5, -4.6], [16.6 + i * 2.5, 4.4]], 0.8, { color: HEMP.deep });
}

/* -------------------------------------------------------------------- the sheet */

const FLASHES: FlashStyle[] = ['standard', 'heavy', 'light', 'long', 'firework', 'grave', 'silver'];
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const soft = (ctx: Ctx, r: number, stops: [number, number][]): void => {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
};
/** Drawn in white where the colour is chosen by whoever uses it. */
const cells = (): Cell[] => [
  ...FLASHES.flatMap((s) => ([0, 1, 2] as const).map((f) => paintFlash(s, f))),
  ...range(4).map((i): Cell => ({ name: `smoke.${i}`, box: [-34, -34, 34, 34], k: 1.9, paint: (pen, ctx) => puff(pen, ctx, 32, 8, 0.86, 0) })),
  ...range(2).map((i): Cell => ({ name: `wisp.${i}`, box: [-26, -58, 26, 8], k: 2, paint: (pen, ctx) => wisp(pen, ctx, i ? -3.6 : 4.2) })),
  ...range(3).map((i): Cell => ({ name: `dust.${i}`, box: [-34, -24, 34, 24], k: 1.7, paint: (pen, ctx) => puff(pen, ctx, 32, 9, 0.52, 90) })),
  { name: 'glow', box: [-50, -50, 50, 50], k: 1.3, paint: (_p, ctx) => soft(ctx, 50, [[0, 0.95], [0.16, 0.62], [0.42, 0.22], [0.72, 0.06], [1, 0]]) },
  { name: 'ember', box: [-3, -3, 3, 3], k: 5, paint: (_p, ctx) => soft(ctx, 3, [[0, 1], [0.35, 0.95], [0.6, 0.35], [1, 0]]) },
  { name: 'spark', box: [-17, -2.4, 6, 2.4], k: 4, paint: (pen) => { pen.line([[4.6, 0], [-4, 0], [-16, 0]], 3.4, { color: '#ffffff', alpha: 0.4, taper: [0.5, 0.02], wobble: 0 }); pen.line([[4.6, 0], [-2, 0], [-13, 0]], 1.7, { color: '#ffffff', taper: [0.8, 0.02], wobble: 0 }); } },
  {
    name: 'glint', box: [-52, -52, 52, 52], k: 2.4,
    paint(pen, ctx) {
      soft(ctx, 34, [[0, 0.7], [0.3, 0.24], [1, 0]]);
      for (const [a, l, w] of [[0.1, 50, 4.4], [Math.PI + 0.1, 46, 4.4], [Math.PI / 2 + 0.1, 40, 3.8], [-Math.PI / 2 + 0.1, 50, 3.8], [0.86, 24, 2.4], [2.43, 20, 2.4], [-0.7, 25, 2.4], [-2.3, 22, 2.4]] as const) pen.fill([[Math.cos(a + 1.57) * w, Math.sin(a + 1.57) * w, 1], [Math.cos(a) * l, Math.sin(a) * l, 1], [Math.cos(a - 1.57) * w, Math.sin(a - 1.57) * w, 1]], '#ffffff', 0.92);
      soft(ctx, 9, [[0, 1], [0.6, 1], [1, 0]]);
    },
  },
  {
    name: 'beam', box: [-130, -5, 130, 5], k: 1.4,
    paint(_p, ctx) {
      const g = ctx.createLinearGradient(-130, 0, 130, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      for (const [h, a] of [[5, 0.14], [2.6, 0.3], [1, 0.95]] as const) { ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(0, 0, 130, h, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    },
  },
  { name: 'bullet', box: [-8, -4, 8, 4], k: 10, paint: bullet },
  { name: 'wake', box: [-104, -26, 12, 26], k: 2.2, paint: wake },
  {
    name: 'trail', box: [-60, -3, 60, 3], k: 1.6,
    paint(_p, ctx) {
      const g = ctx.createLinearGradient(-60, 0, 60, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.86, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,1)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.quadraticCurveTo(0, -1.4, 57, -1.7); ctx.quadraticCurveTo(60, 0, 57, 1.7); ctx.quadraticCurveTo(0, 1.4, -60, 0); ctx.fill();
    },
  },
  { name: 'drop.0', box: [-7, -4, 5, 4], k: 6, paint: (pen) => drop(pen, 3, 1.6) },
  { name: 'drop.1', box: [-15, -4, 5, 4], k: 5, paint: (pen) => drop(pen, 2.7, 9) },
  { name: 'drop.2', box: [-5, -4, 5, 4], k: 6, paint: (pen) => drop(pen, 3.2, 0) },
  ...range(2).map((i): Cell => ({
    // Thrown out behind the wound, the way the bullet went.
    name: `burst.${i}`, box: [-12, -26, 58, 26], k: 3,
    paint(pen) {
      const n = 13;
      const crown: P[] = [];
      for (let j = 0; j < n * 2; j++) { const a = -1.5 + (j / (n * 2 - 1)) * 3; const tip = j % 2 === 0; const r = (tip ? pen.rng.range(20, 42) : pen.rng.range(7, 13)) * (0.45 + 0.55 * Math.cos(a)); crown.push([Math.cos(a) * r, Math.sin(a) * r * 0.86, tip ? 1 : 0]); }
      crown.push([-7, 6], [-9, 0], [-7, -6]);
      const inner = (k: number, dx: number, dy: number): P[] => crown.map(([x, y, c]): P => [x * k + dx, y * k + dy, c ?? 0]);
      pen.fill(crown, CLOT).fill(inner(0.85, 0.6, -0.8), GORE).fill(inner(0.53, 1, -1.2), BLOOD);
      for (let j = 0; j < 15; j++) { const a = pen.rng.normal(0, 0.42); const r = pen.rng.range(24, 54); pen.fill(ellipse(Math.cos(a) * r, Math.sin(a) * r, pen.rng.range(0.8, 2.6), pen.rng.range(0.5, 1.4), a), j % 3 ? GORE : CLOT); }
    },
  })),
  ...range(4).map((i): Cell => ({ name: `stain.${i}`, box: [-14, -7, 26, 8], k: 4, paint: (pen, ctx) => stain(pen, ctx, 3 + i * 1.3, i > 1 ? 5 : 0) })),
  { name: 'pool', box: [-52, -11, 52, 11], k: 3, paint: pool },
  ...range(3).map((i): Cell => ({ name: `wood.${i}`, box: [-11, -4, 11, 4], k: 5, paint: (pen) => splinter(pen, 11 + i * 4, 3.4 - i * 0.5) })),
  ...range(3).map((i): Cell => ({ name: `clod.${i}`, box: [-5, -5, 5, 5], k: 5, paint: (pen) => clod(pen, 2 + i * 0.8) })),
  ...range(3).map((i): Cell => ({ name: `glass.${i}`, box: [-7, -7, 7, 7], k: 5, paint: (pen) => shard(pen, 3 + i * 1.2) })),
  { name: 'grain', box: [-2, -2, 2, 2], k: 6, paint: (pen) => { pen.fill([[-1, -0.8, 1], [0.9, -1.1, 1], [1.2, 0.5, 1], [-0.5, 1.1, 1]], '#ffffff').fill([[-1, 0.1, 1], [0.2, 0.3, 1], [-0.5, 1.1, 1]], '#8d7c80', 0.8); } },
  ...range(2).map((i): Cell => ({
    // Grit on the glass: grains, and the smears where they slid.
    name: `grit.${i}`, box: [-56, -36, 56, 36], k: 1.7,
    paint(pen) {
      for (let j = 0; j < 5; j++) { const y = pen.rng.range(-26, 26); const x = pen.rng.range(-34, 10); pen.dry([[x - 18, y + pen.rng.range(-4, 4)], [x + 10, y], [x + 40, y + pen.rng.range(-6, 6)]], pen.rng.range(6, 15), '#ffffff', 0.55); }
      for (let j = 0; j < 95; j++) { const a = pen.rng.next() * TAU; const d = Math.sqrt(pen.rng.next()); const s = pen.rng.range(0.6, 2.3); const x = Math.cos(a) * d * 52; const y = Math.sin(a) * d * 32; pen.fill([[x - s, y - s * 0.7, 1], [x + s * 0.8, y - s, 1], [x + s, y + s * 0.6, 1], [x - s * 0.4, y + s, 1]], j % 3 ? '#ffffff' : '#a08f88', pen.rng.range(0.6, 1)); }
    },
  })),
  { name: 'rope', box: [-8, -3.2, 8, 3.2], k: 5, paint: rope },
  { name: 'loop', box: [-26, -20, 26, 20], k: 4, paint: noose },
  { name: 'card.back', box: [-8.5, -11.5, 8.5, 11.5], k: 6, paint: (pen) => card(pen, null) },
  ...CARD_FACES.map((f): Cell => ({ name: `card.${f}`, box: [-8.5, -11.5, 8.5, 11.5], k: 6, paint: (pen) => card(pen, f) })),
  ...([0, 1, 2] as const).map((b): Cell => ({ name: `crow.${b}`, box: [-24, -26, 18, 24], k: 3.4, paint: (pen) => crow(pen, b) })),
  { name: 'feather', box: [-7, -2.5, 7, 2.5], k: 5, paint: (pen) => { pen.form([[-6, 0, 1], [-2, -1.7], [3, -1.4], [6, 0, 1], [2, 1.5], [-3, 1.4]], tone('#221c2b'), { depth: 0.6, outline: 0.5, rim: 0.4 }); pen.line([[-5, 0], [5, 0]], 0.4, { color: '#6d6478' }); } },
  {
    // Darkness at the edges of the picture. Stretched over the whole screen.
    name: 'edges', box: [-64, -64, 64, 64], k: 1,
    paint(_p, ctx) { const g = ctx.createRadialGradient(0, 0, 30, 0, 0, 90); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.34, 'rgba(255,255,255,0.16)'); g.addColorStop(0.66, 'rgba(255,255,255,0.62)'); g.addColorStop(1, 'rgba(255,255,255,1)'); ctx.fillStyle = g; ctx.fillRect(-64, -64, 128, 128); },
  },
  {
    // For the finishing panel: strokes that all point at the wound.
    name: 'rays', box: [-160, -160, 160, 160], k: 1.6,
    paint(pen) {
      for (let i = 0; i < 74; i++) {
        const a = (i / 74) * TAU + pen.rng.range(-0.03, 0.03);
        const from = pen.rng.range(52, 96);
        pen.line([[Math.cos(a) * from, Math.sin(a) * from], [Math.cos(a) * 118, Math.sin(a) * 118], [Math.cos(a) * 172, Math.sin(a) * 172]], pen.rng.range(1.3, 10), { color: '#ffffff', alpha: pen.rng.range(0.6, 1), taper: [0.02, 1], wobble: 0.2 });
      }
    },
  },
  ...range(2).map((i): Cell => ({
    // The same spray as `burst`, as a printer would cut it: one ink, big, with threads.
    name: `ink.${i}`, box: [-20, -62, 150, 62], k: 2.2,
    paint(pen) {
      const crown: P[] = [];
      const n = 17;
      for (let j = 0; j < n * 2; j++) { const a = -1.25 + (j / (n * 2 - 1)) * 2.5; const tip = j % 2 === 0; const r = (tip ? pen.rng.range(34, 88) : pen.rng.range(12, 22)) * (0.35 + 0.65 * Math.cos(a) ** 2); crown.push([Math.cos(a) * r, Math.sin(a) * r * 0.8, tip ? 1 : 0]); }
      crown.push([-9, 9], [-13, 0], [-9, -9]);
      pen.fill(crown, '#ffffff');
      for (let j = 0; j < 46; j++) {
        const a = pen.rng.normal(0, 0.3);
        const r = pen.rng.range(40, 142);
        const s = pen.rng.range(0.8, 5.4) * (1.25 - r / 160);
        pen.fill(ellipse(Math.cos(a) * r, Math.sin(a) * r, s * pen.rng.range(1, 2.4), s, a), '#ffffff');
        if (j % 4 === 0) pen.line([[Math.cos(a) * 24, Math.sin(a) * 20], [Math.cos(a) * r, Math.sin(a) * r]], s * 0.9, { color: '#ffffff', taper: [1, 0.2] });
      }
    },
  })),
  {
    // Ground for the panel, and the rough edge of the letterbox.
    name: 'brush', box: [-300, -10, 300, 34], k: 1.6,
    paint(pen) {
      pen.fill([[-300, 6, 1], ...range(41).map((i): P => [-300 + i * 15, pen.rng.range(1, 6)]), [300, 6, 1], [300, 34, 1], [-300, 34, 1]], '#ffffff');
      for (let i = 0; i < 26; i++) { const x = pen.rng.range(-300, 180); const y = pen.rng.range(-7, 5); pen.dry([[x, y + 2], [x + 30, y], [x + pen.rng.range(50, 120), y + 1.5]], pen.rng.range(2, 6), '#ffffff', 0.95); }
    },
  },
];

export type Atlas = ReadonlyMap<string, Art>;
const sheets = new Map<boolean, Atlas>();

/** Painted the first time somebody asks, kept for the rest of the session. In Node there is nothing to paint on: every picture is empty. */
export function atlas(fine = true): Atlas {
  const old = sheets.get(fine);
  if (old) return old;
  const out = new Map<string, Art>();
  sheets.set(fine, out);
  const quality = fine ? 1 : 0.6;
  const items = cells().map((c) => { const [l, t, r, b] = c.box; const k = c.k * quality; return { c, k, w: r - l, h: b - t, pw: Math.ceil((r - l) * k), ph: Math.ceil((b - t) * k), x: 0, y: 0 }; }).sort((a, b) => b.ph - a.ph);
  const keep = (p: (typeof items)[number], tex: Texture, unit: number) => out.set(p.c.name, { tex, unit, ax: -p.c.box[0] / p.w, ay: -p.c.box[1] / p.h, w: p.w, h: p.h });
  if (typeof document === 'undefined') { for (const p of items) keep(p, Texture.EMPTY, 1); return out; }
  const wide = fine ? 2048 : 1024;
  const pad = 2;
  let x = pad;
  let y = pad;
  let row = 0;
  for (const p of items) {
    if (x + p.pw + pad > wide) { x = pad; y += row + pad; row = 0; }
    p.x = x; p.y = y; x += p.pw + pad; row = Math.max(row, p.ph);
  }
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = y + row + pad;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.lineJoin = ctx.lineCap = 'round';
  items.forEach((p, i) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(p.x, p.y, p.pw, p.ph); ctx.clip();
    ctx.setTransform(p.k, 0, 0, p.k, p.x - p.c.box[0] * p.k, p.y - p.c.box[1] * p.k);
    p.c.paint(new Pen(ctx, 31 + i * 7), ctx);
    ctx.restore();
  });
  const source = new CanvasSource({ resource: canvas, autoGenerateMipmaps: true });
  for (const p of items) keep(p, new Texture({ source, frame: new Rectangle(p.x, p.y, p.pw, p.ph) }), 1 / p.k);
  return out;
}
/** The whole sheet as one picture, for the lab. */
export const sheetCanvas = (): HTMLCanvasElement => (atlas().get('glow') as Art).tex.source.resource as HTMLCanvasElement;
