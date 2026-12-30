// One item lying on the shopkeeper's counter: the same painters, without the person.
import type { P, Pen } from '../art/pen';
import { Pen as PenClass, sheet as makeSheet } from '../art/pen';
import { tone } from '../art/color';
import { itemById } from '../content/items';
import type { Appearance } from '../types/appearance';
import { BUCKLE_DRAWINGS } from './belts';
import { Costume, type RegionId } from './costume';
import { PAINTERS } from './dress';
import { mapHead } from './head';
import { BITES, GLASSES } from './facewear';
import { paintBeard, paintHair } from './hair';
import { TRINKETS } from './hats';
import { TALL_BOOTS } from './boots';
import { PENDANT, PINS } from './trims';

/** Crops what was drawn and centres it in a square. */
function framed(from: HTMLCanvasElement, size: number): HTMLCanvasElement {
  const { width: w, height: h } = from;
  const d = from.getContext('2d')!.getImageData(0, 0, w, h).data;
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3]! > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const out = document.createElement('canvas');
  out.width = out.height = size * 2;
  if (x1 <= x0) return out;
  const pad = 3; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w, x1 + pad); y1 = Math.min(h, y1 + pad);
  const k = (size * 2 * 0.94) / Math.max(x1 - x0, y1 - y0);
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(from, x0, y0, x1 - x0, y1 - y0, size - ((x1 - x0) * k) / 2, size - ((y1 - y0) * k) / 2, (x1 - x0) * k, (y1 - y0) * k);
  from.width = 0;
  return out;
}
const small = (size: number, box: number, draw: (pen: Pen) => void): HTMLCanvasElement => { const s = makeSheet(box, box, (size * 3) / box, box / 2, box / 2); draw(new PenClass(s.ctx, 5)); return framed(s.canvas, size); };

/** A person nobody painted: only the garment goes on. */
export async function drawItem(id: string, size: number): Promise<HTMLCanvasElement> {
  const item = itemById(id);
  if (!item) { const c = document.createElement('canvas'); c.width = c.height = size * 2; return c; }
  const [a, b] = [item.colors[0] ?? '#6b4427', item.colors[1] ?? item.colors[0] ?? '#6b4427'];
  const variant = Costume.variant(item);
  switch (item.slot) {
    case 'buckle': return small(size, 18, (p) => (BUCKLE_DRAWINGS[item.shape] ?? BUCKLE_DRAWINGS.square!)(p, item.colors));
    case 'trinket': return small(size, 46, (p) => TRINKETS[item.shape]?.(p, item.colors, variant));
    case 'chest': return small(size, 34, (p) => PINS[item.shape]?.(p, a, b, variant));
    case 'eyewear': return small(size, 52, (p) => GLASSES[item.shape]?.(p, a, b));
    case 'mouth': return small(size, 52, (p) => { p.ctx.rotate(-0.3); BITES[item.shape]?.(p, a, b, variant); });
    case 'neck': return small(size, 80, (p) => { const cord = tone(['cross', 'bones'].includes(item.shape) ? b : a); if (item.shape !== 'pearls') { const loop: P[] = [[0, 0], [-9, -8], [-10, -20], [0, -26], [10, -20], [9, -8], [0, 0]]; p.line(loop, 2.4, { color: cord.line, taper: [1, 1] }); p.line(loop, 1.3, { color: cord.base, taper: [1, 1] }); } PENDANT[item.shape]?.(p, a, b, variant); });
    default: break;
  }
  const body = item.fits?.length === 1 && item.fits[0] === 'female' ? 'female' : 'male';
  const who: Appearance = { body, build: 'average', skin: 2, face: 1, hairColor: 2, items: { [item.slot]: id } };
  // Small things are painted larger, so that they stay crisp when they fill the square.
  const scale = item.slot === 'facialHair' || item.slot === 'hair' ? Math.max(4, (size * 2) / 34) : Math.min(8, Math.max(2.5, (size * 2) / 70));
  const c = new Costume(who, scale);
  c.hang.tucked = item.slot === 'boots' && TALL_BOOTS.has(item.shape);
  if (item.slot === 'hair' || item.slot === 'facialHair') {
    // On a barber's wooden head: a beard alone is a smudge, and baldness needs something to be bald.
    const pen = c.pen(item.slot === 'hair' ? 'hairFront' : 'head.calm', 'block');
    const wood = tone('#c2a075');
    const m = mapHead(c, 'calm');
    pen.form([...m.skull], wood, { depth: 5, outline: 1.3 });
    pen.form([[12.4, -19], [m.noseTip[0], m.noseTip[1]], [13, -9], [10.6, -11]], wood, { depth: 1.2, outline: 0.9 });
    if (item.slot === 'hair') paintHair(c); else paintBeard(c, 'calm');
  }
  else if (item.slot === 'bandana' && (item.shape === 'mask' || item.shape === 'skull')) { const { paintMask } = await import('./facewear'); paintMask(c, 'calm', item); }
  else PAINTERS[item.slot]?.[item.shape]?.(c, item);
  const head = item.slot === 'hair' || item.slot === 'facialHair';
  const out = head ? makeSheet(80, 130, scale, 44, 58) : makeSheet(230, 250, scale, 115, 145);
  const put = (r: RegionId, x: number, y: number, turn = 0): void => { const s = c.sheets.get(r); if (!s) return; out.ctx.save(); out.ctx.translate(x, y); out.ctx.rotate(turn); out.ctx.drawImage(s.canvas, s.box.x, s.box.y, s.box.w, s.box.h); out.ctx.restore(); };
  const { shoulderN: N, shoulderF: F, spec } = c.body;
  const legs = (): void => { put('legF', spec.hipF.x + 3, 0, -0.05); put('legN', spec.hipN.x - 3, 1, 0.05); };
  if (item.shape === 'sash') { const [x, y] = c.body.trunk.at(0.5, -8); put('trunk', 0, 0); put('sash', x + 1, y + 2); } else switch (item.slot) {
    case 'shirt': case 'coat': put('skirtB', 0, 0); put('armF', F.x, F.y, -0.42); put('skirtF', 0, 0); put('trunk', 0, 0); put('skirtN', 0, 0); put('armN', N.x, N.y, 0.42); put('collar', 0, 0); break;
    case 'pants': put('skirtB', 0, 0); legs(); put('trunk', 0, 0); put('skirtN', 0, 0); break;
    case 'boots': for (const [side, x] of [['F', 17], ['N', -13]] as const) { if (!c.hang.tucked) { put(`foot${side}`, x, 101); put(`leg${side}`, x, 0); } else { put(`leg${side}`, x, 0); put(`foot${side}`, x, 101); } } break;
    case 'gloves': put('handF.ready', 16, 69, -0.25); put('armF', 16, 0, 0); put('handN.loose', -14, 69, 0); put('armN', -14, 0, 0); break;
    case 'hair': put('tailA', -9, -11); put('tailB', 9, -6); put('hairBack', 0, 0); put('hairFront', 0, 0); break;
    case 'facialHair': put('head.calm', 0, 0); break;
    case 'bandana': put('tailB', -9, -76, 0.2); put('head.calm', 3.5, -86); put('collar', 0, 0); break;
    case 'hat': put('hat', 0, 0); break;
    default: put('trunk', 0, 0);
  }
  c.destroy();
  return framed(out.canvas, size);
}
