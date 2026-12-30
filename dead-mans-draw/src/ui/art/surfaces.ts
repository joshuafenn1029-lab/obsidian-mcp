/**
 * Big sheets of material, painted on the phone at exactly the size they are needed: no stretched corners, no repeated tears.
 * Units are CSS pixels at 1 rem = 16. The canvas is BLEED units larger on every side, for the shadow.
 */
import { INK, mix, tone } from '../../art/color';
import { curve, ellipse, moved, Pen, sheet, type Curve, type P } from '../../art/pen';
import { cast, cut, nail, thread, torn } from './craft';
import { texture, type TextureName } from './textures';

export const BLEED = 10;
export type SurfaceKind = 'paper' | 'old' | 'ledger' | 'leather' | 'wood' | 'felt' | 'slip';
export interface SurfaceOptions {
  seed?: number;
  /** 0 cut with scissors, 1 torn, 2 torn in a hurry. */
  rough?: number;
  /** Distance between ruled lines on a ledger page. */
  ruled?: number;
  /** Ledger: which side is sewn into the book. */
  spine?: 'left' | 'right' | 'none';
  nails?: boolean;
  /** Folded for a pocket once. */
  folded?: boolean;
}

/** Fills a shape with a painted material, or with its flat colour while the picture is not here. `size` is how many units one tile covers. */
function lay(pen: Pen, shape: Curve, name: TextureName, color: string, size: number, tint?: [string, number]): void {
  const { ctx } = pen;
  pen.fill(shape, color);
  const img = texture(name);
  if (img) {
    const pattern = (ctx as CanvasRenderingContext2D).createPattern(img, 'repeat');
    if (pattern) {
      const k = size / img.naturalWidth;
      pattern.setTransform(new DOMMatrix([k, 0, 0, k, pen.rng.range(0, size), pen.rng.range(0, size)]));
      pen.trace(shape);
      ctx.fillStyle = pattern;
      ctx.fill();
    }
  }
  if (tint) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; pen.fill(shape, tint[0], tint[1]); ctx.restore(); }
}

function paper(pen: Pen, w: number, h: number, o: SurfaceOptions, old: boolean): void {
  const rough = (o.rough ?? 1) * (old ? 2.2 : 1.5);
  const shape = curve(torn(BLEED, BLEED, w, h, o.seed ?? 1, rough), true, 0.4);
  cast(pen, shape, -3, 4.4, 0.5);
  lay(pen, shape, 'parchment', old ? '#d9bd86' : '#efdcb0', 300, old ? ['#cfa467', 0.6] : undefined);
  pen.inside(shape, () => {
    if (o.folded) {
      const x = BLEED + w * pen.rng.range(0.44, 0.56);
      const y = BLEED + h * pen.rng.range(0.44, 0.56);
      pen.line([[x, BLEED], [x + 1, BLEED + h]], 1.4, { color: '#a88556', alpha: 0.35, taper: [1, 1], wobble: 0.4 }); pen.line([[x + 1.2, BLEED], [x + 2.2, BLEED + h]], 1, { color: '#fff8e2', alpha: 0.65, taper: [1, 1], wobble: 0.4 });
      pen.line([[BLEED, y], [BLEED + w, y + 1]], 1.4, { color: '#a88556', alpha: 0.35, taper: [1, 1], wobble: 0.4 }); pen.line([[BLEED, y + 1.2], [BLEED + w, y + 2.2]], 1, { color: '#fff8e2', alpha: 0.65, taper: [1, 1], wobble: 0.4 });
    }
    pen.crescent(shape, '#7d5a34', 5, -6.4, old ? 0.3 : 0.16);
    pen.crescent(shape, '#6b4526', 1.8, -2.3, 0.4);
    pen.crescent(shape, '#fffaea', -1, 1.3, 0.75);
    // Handled for years: darker at the corners.
    const reach = old ? 34 : 22;
    for (const [x, y, dx, dy] of [[BLEED, BLEED, 1, 1], [BLEED + w, BLEED, -1, 1], [BLEED, BLEED + h, 1, -1], [BLEED + w, BLEED + h, -1, -1]] as const) {
      for (let i = 0; i < (old ? 60 : 34); i++) { const a = pen.rng.next() * pen.rng.range(0, reach); const b = pen.rng.next() * pen.rng.range(0, reach); pen.fill(ellipse(x + dx * a, y + dy * b, pen.rng.range(0.4, 2), pen.rng.range(0.4, 1.8), 0, 9), '#6b4526', 0.13); }
    }
  });
  pen.contour(shape, 1.1, { color: '#3a2618', alpha: 0.9 });
}

function ledger(pen: Pen, w: number, h: number, o: SurfaceOptions): void {
  const b = BLEED;
  const spine = o.spine ?? 'left';
  const page = (dx: number, dy: number) => curve(cut([[b + dx, b + dy], [b + w + dx, b + dy + 1], [b + w + dx - 0.6, b + h + dy], [b + dx, b + h + dy - 0.6]], (o.seed ?? 3) + Math.round(dx * 3), 0.5, 60));
  // The pages underneath.
  const under = spine === 'right' ? -1 : 1;
  cast(pen, page(under * 3, 3), -3, 4, 0.5);
  for (const k of [3, 2, 1]) { const p = page(under * k * 1.5, k * 1.5); pen.fill(p, k % 2 ? '#cdb181' : '#e2caa0'); pen.contour(p, 0.7, { color: '#5a4029', alpha: 0.8 }); }
  const top = page(0, 0);
  lay(pen, top, 'parchment', '#efdcb0', 300);
  pen.inside(top, () => {
    const gap = o.ruled ?? 22;
    for (let y = b + gap * 1.9; y < b + h - 4; y += gap) pen.line([[b, y], [b + w / 2, y + 0.3], [b + w, y]], 0.55, { color: '#7d8b8a', alpha: 0.42, taper: [1, 1], wobble: 0.1 });
    const mx = spine === 'right' ? b + w - 15 : b + 15;
    for (const d of [0, 2.4]) pen.line([[mx + d, b], [mx + d, b + h]], 0.6, { color: '#a0463a', alpha: 0.5, taper: [1, 1], wobble: 0.1 });
    if (spine !== 'none') {
      const x = spine === 'left' ? b : b + w;
      const s = spine === 'left' ? 1 : -1;
      for (const [r, a] of [[16, 0.1], [10, 0.14], [5, 0.22]] as const) pen.fill([[x, b, 1], [x + s * r, b, 1], [x + s * r * 0.86, b + h / 2], [x + s * r, b + h, 1], [x, b + h, 1]], '#4a2d1a', a);
    }
    pen.crescent(top, '#fffaea', -0.9, 1.1, 0.7);
  });
  pen.contour(top, 1.1, { color: '#3a2618', alpha: 0.9 });
}

const hide = (w: number, h: number, seed: number, inset = 0): Curve => {
  const [l, t, r, d] = [BLEED + inset, BLEED + inset, BLEED + w - inset, BLEED + h - inset];
  const c = 6;
  const pts: [number, number][] = [[l + c, t], [r - c, t], [r, t + c], [r, d - c], [r - c, d], [l + c, d], [l, d - c], [l, t + c]];
  return inset ? curve(pts.map(([x, y]): P => [x, y, 1])) : curve(cut(pts, seed, 0.9, 40), true, 0.5);
};
function leather(pen: Pen, w: number, h: number, o: SurfaceOptions): void {
  const shape = hide(w, h, o.seed ?? 2);
  const t = tone('#5a3622', 0.3);
  cast(pen, shape, -3.4, 5, 0.6);
  lay(pen, shape, 'leather', '#452a1d', 280);
  pen.inside(shape, () => { pen.crescent(shape, INK, 5, -6, 0.42); pen.crescent(shape, INK, 2.2, -2.8, 0.4); pen.crescent(shape, t.rim, -1.2, 1.5, 0.5); });
  const seam = hide(w, h, 1, 8);
  pen.contour(moved(seam, -0.5, 0.8), 2, { color: INK, alpha: 0.6 });
  pen.contour(moved(seam, 0.5, -1), 0.7, { color: t.rim, alpha: 0.35 });
  thread(pen, seam, '#d3b27e');
  pen.contour(shape, 2.2, { color: INK });
}

function wood(pen: Pen, w: number, h: number, o: SurfaceOptions): void {
  const b = BLEED;
  const shape = curve(cut([[b, b + 1], [b + w, b], [b + w - 0.6, b + h], [b + 1, b + h - 1]], o.seed ?? 5, 1.2, 34));
  const t = tone('#4a3122');
  cast(pen, shape, -3.4, 5, 0.55);
  lay(pen, shape, 'wood-dark', '#38251b', 384);
  pen.inside(shape, () => { pen.crescent(shape, INK, 4, -5, 0.4); pen.crescent(shape, t.rim, -1.2, 1.6, 0.4); });
  pen.contour(shape, 2.3, { color: INK });
  if (o.nails !== false) for (const [x, y] of [[b + 9, b + 9], [b + w - 9, b + 9], [b + 9, b + h - 9], [b + w - 9, b + h - 9]] as const) nail(pen, x, y, 2.6);
}

/** Baize in a frame of dark wood: where a gunsmith lays things down. */
function felt(pen: Pen, w: number, h: number, o: SurfaceOptions): void {
  const b = BLEED;
  const rail = 11;
  wood(pen, w, h, { ...o, nails: false });
  const inner = curve(cut([[b + rail, b + rail], [b + w - rail, b + rail], [b + w - rail, b + h - rail], [b + rail, b + h - rail]], (o.seed ?? 5) + 1, 0.5, 40));
  lay(pen, inner, 'felt', '#1d3f32', 300);
  pen.inside(inner, () => { pen.crescent(inner, INK, -5, 7, 0.45); pen.crescent(inner, INK, -2.2, 3, 0.45); pen.crescent(inner, mix('#1d3f32', '#ffe0a3', 0.3), 1.1, -1.4, 0.6); });
  pen.contour(inner, 1.5, { color: INK, light: { x: -0.6, y: 0.8 } });
  for (const [x, y] of [[b + 5.6, b + 5.6], [b + w - 5.6, b + 5.6], [b + 5.6, b + h - 5.6], [b + w - 5.6, b + h - 5.6]] as const) nail(pen, x, y, 2.4, '#c39a4a');
}
/** A narrow note: hardly torn, one light shadow. */
function slip(pen: Pen, w: number, h: number, o: SurfaceOptions): void {
  const shape = curve(torn(BLEED, BLEED, w, h, o.seed ?? 1, (o.rough ?? 1) * 0.9), true, 0.4);
  cast(pen, shape, -2, 3, 0.45);
  lay(pen, shape, 'parchment', '#efdcb0', 300);
  pen.inside(shape, () => { pen.crescent(shape, '#6b4526', 1.4, -1.8, 0.35); pen.crescent(shape, '#fffaea', -0.8, 1, 0.7); });
  pen.contour(shape, 1, { color: '#3a2618', alpha: 0.9 });
}

/** `scale` is device pixels per unit. */
export function paintSurface(kind: SurfaceKind, w: number, h: number, scale: number, o: SurfaceOptions = {}): HTMLCanvasElement {
  const s = sheet(w + BLEED * 2, h + BLEED * 2, scale);
  const pen = new Pen(s.ctx, o.seed ?? 1);
  if (kind === 'paper') paper(pen, w, h, o, false);
  else if (kind === 'old') paper(pen, w, h, o, true);
  else if (kind === 'ledger') ledger(pen, w, h, o);
  else if (kind === 'leather') leather(pen, w, h, o);
  else if (kind === 'wood') wood(pen, w, h, o);
  else if (kind === 'felt') felt(pen, w, h, o);
  else slip(pen, w, h, o);
  return s.canvas;
}
