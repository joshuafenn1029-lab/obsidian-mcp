// Gets somebody dressed: every painter in its fixed order, a little at a time so the browser can breathe.
import { tone } from '../art/color';
import { crease, ink, stud } from './brush';
import { Costume, FACE_SHAPES, type Painter, type RegionId } from './costume';
import type { Appearance, CosmeticItem, Slot } from '../types/appearance';
import type { WeaponLook } from '../types/weapons';
import { BELTS, paintBuckle } from './belts';
import { BOOTS, TALL_BOOTS } from './boots';
import { COATS } from './coats';
import { paintGun } from './guns';
import { paintBeard, paintHair } from './hair';
import { HATS, paintTrinket } from './hats';
import { paintFace, paintHatShade } from './head';
import { SHIRTS } from './shirts';
import { paintArm, paintHands, paintNeck } from './skin';
import { TROUSERS } from './trousers';
import { BANDANAS, CHEST, NECKWEAR, STRAPS } from './trims';
import { GLOVES } from './gloves';
import { EYEWEAR, MOUTHS, paintMask } from './facewear';
import { VESTS } from './vests';

/** Which table draws which slot. Hair, beards, trinkets and buckles have their own signatures; the test checks those too. */
export const PAINTERS: Partial<Record<Slot, Record<string, Painter>>> = { shirt: SHIRTS, pants: TROUSERS, boots: BOOTS, gloves: GLOVES, vest: VESTS, strap: STRAPS, belt: BELTS, coat: COATS, neck: NECKWEAR, bandana: BANDANAS, chest: CHEST, hat: HATS };

/** Everything to paint, in order, as small jobs. */
export function jobs(c: Costume, look: WeaponLook | null, faces: readonly (typeof FACE_SHAPES)[number][] = FACE_SHAPES): (() => void)[] {
  const items = new Map<Slot, CosmeticItem>();
  for (const slot of Object.keys(c.who.items) as Slot[]) { const i = c.wears(slot); if (i) items.set(slot, i); }
  // Some things cannot be seen under others.
  for (const i of [...items.values()]) for (const h of i.hides ?? []) items.delete(h);
  const wear = (slot: Slot): (() => void)[] => { const i = items.get(slot); const paint = i && PAINTERS[slot]?.[i.shape]; return i && paint ? [() => paint(c, i)] : []; };
  const hat = items.get('hat');
  c.hang.tucked = TALL_BOOTS.has(items.get('boots')?.shape ?? '') && !['chaps', 'riding', 'buckskin'].includes(items.get('pants')?.shape ?? '');
  const under = items.get('strap')?.shape === 'suspenders';
  return [
    () => { paintNeck(c); paintArm(c, 'F'); paintArm(c, 'N'); },
    () => paintHands(c),
    ...wear('shirt'), ...wear('pants'), ...wear('boots'), ...wear('gloves'),
    ...(under ? wear('strap') : []), ...wear('vest'), ...(under ? [] : wear('strap')),
    ...wear('belt'), ...(items.has('buckle') ? [() => paintBuckle(c, items.get('buckle')!.shape, items.get('buckle')!.colors)] : []),
    ...wear('coat'), ...wear('neck'), ...wear('bandana'), ...wear('chest'),
    () => paintHair(c),
    ...faces.map((f) => () => {
      paintFace(c, f);
      paintBeard(c, f);
      const { ctx, box } = c.sheet(`head.${f}`);
      ctx.drawImage(c.sheet('hairFront').canvas, box.x, box.y, box.w, box.h);
      const eye = items.get('eyewear'); if (eye) EYEWEAR[eye.shape]?.(c, f, eye);
      const mouth = items.get('mouth'); if (mouth && items.get('bandana')?.shape !== 'mask') MOUTHS[mouth.shape]?.(c, f, mouth);
      if (items.get('bandana')?.shape === 'mask') paintMask(c, f, items.get('bandana')!);
    }),
    ...(hat ? [...wear('hat'), () => { paintTrinket(c); paintHatShade(c); }] : []),
    ...(look ? [() => { paintGun(c.pen('gun', 'gun'), look); paintHolster(c, look); }] : []),
  ];
}
/** Regions that only fed others and need no texture of their own. */
export const SCAFFOLD: ReadonlySet<RegionId> = new Set(['hairFront']);

/** A plain holster in the leather of his belt, tied to the thigh. */
function paintHolster(c: Costume, look: WeaponLook): void {
  const pen = c.pen('holster', 'holster');
  const belt = c.wears('belt');
  const t = tone(belt && belt.shape !== 'sash' && belt.shape !== 'snake' ? belt.colors[0]! : '#5b3d27', 0.35);
  const metal = tone(belt?.colors[1] ?? '#c39a4a', 0.7);
  const end = Math.min(43, 15 + look.barrel);
  // The skirt of leather behind the pouch, up to the belt.
  const back = pen.curve([[-7, -11, 1], [5, -12, 1], [8.4, -3], [9, 12], [6, 26], [-6.6, 27], [-9.6, 12], [-9, -2]]);
  pen.form(back, t, { depth: 2.6, outline: 1.5 });
  const pouch = pen.curve([[-5.4, 5, 1], [0, 3.4], [8.2, 1.2, 1], [8, 12], [6, end * 0.62], [4.4, end - 1], [0.6, end + 1.4], [-2.6, end - 0.6], [-4.4, end * 0.6], [-6.4, 15]]);
  pen.fill(pouch.pts.length ? { closed: true, pts: pouch.pts.map((p) => ({ x: p.x - 1.2, y: p.y + 1.4 })) } : pouch, t.deep, 0.7);
  pen.form(pouch, t, { depth: 3, core: 1.2, outline: 1.7 });
  pen.inside(pouch, () => { crease(pen, [[7.6, 13], [4, 15], [0, 14.6]], t, 1.6, -1, { line: 0.6 }); pen.line([[5.4, 7], [4.8, 18], [3, end - 5]], 1.2, { color: t.light, taper: [0.1, 0.1] }); pen.stitch([[-4, 6.6], [-4.8, 15], [-2.8, end * 0.6], [-1.2, end - 2]], t.light, 1, 0.9, 0.45); });
  // Two straps hold the pouch to the skirt, and a thong goes round the leg.
  for (const y of [9, 19]) { pen.form([[-9, y + 0.6, 1], [8.6, y - 0.6, 1], [8.8, y + 2.6, 1], [-9, y + 3.8, 1]], t, { depth: 0.9, outline: 1, rim: 0.4 }); stud(pen, -0.4, y + 1.7, 1.1, metal, 0.4); }
  pen.line([[-3, end - 3], [-9, end - 1], [-15, end - 5]], 1, { color: t.line }); pen.line([[2.6, end - 2], [8, end - 1], [14, end - 4]], 1, { color: t.line });
  ink(pen, back, 0.6, { color: t.line });
}

const breathe = (): Promise<void> => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
/** Paints a whole person, never holding the browser for much longer than `slice` milliseconds at a time. */
export async function dress(who: Appearance, look: WeaponLook | null, scale: number, faces = FACE_SHAPES, slice = 9): Promise<Costume> {
  const c = new Costume(who, scale);
  let t = performance.now();
  for (const job of jobs(c, look, faces)) { job(); if (performance.now() - t > slice) { await breathe(); t = performance.now(); } }
  for (const id of SCAFFOLD) { const s = c.sheets.get(id); if (s) { s.canvas.width = 0; c.sheets.delete(id); } }
  return c;
}
