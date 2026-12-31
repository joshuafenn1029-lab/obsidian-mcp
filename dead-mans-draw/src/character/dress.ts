// Gets somebody dressed: every painter in its fixed order, a little at a time so the browser can breathe.
import { crease, stud } from './brush';
import { Costume, FACE_SHAPES, type Painter, type RegionId } from './costume';
import type { Appearance, CosmeticItem, Slot } from '../types/appearance';
import type { WeaponLook } from '../types/weapons';
import { BELTS, paintBuckle } from './belts';
import { BOOTS, TALL_BOOTS } from './boots';
import { COATS } from './coats';
import { paintGun, paintHolster } from './guns';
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
  const legs = items.get('pants')?.shape ?? '';
  // Skirts end above the ankle, so the boots go on first and show their shafts, whatever boots they are.
  const skirt = legs === 'riding' || legs === 'skirt';
  c.hang.tucked = skirt || (TALL_BOOTS.has(items.get('boots')?.shape ?? '') && !['chaps', 'buckskin'].includes(legs));
  const masked = ['mask', 'skull'].includes(items.get('bandana')?.shape ?? '');
  const under = items.get('strap')?.shape === 'suspenders';
  return [
    () => { paintNeck(c); paintArm(c, 'F'); paintArm(c, 'N'); },
    () => paintHands(c),
    ...wear('shirt'), ...(legs === 'riding' ? [...wear('boots'), ...wear('pants')] : [...wear('pants'), ...wear('boots')]), ...wear('gloves'),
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
      const mouth = items.get('mouth'); if (mouth && !masked) MOUTHS[mouth.shape]?.(c, f, mouth);
      if (masked) paintMask(c, f, items.get('bandana')!);
    }),
    ...(hat ? [...wear('hat'), () => { paintTrinket(c); paintHatShade(c, faces[0]!); }] : []),
    ...(look ? [() => { paintGun(c.pen('gun', 'gun'), look); hangHolster(c, look); }] : []),
  ];
}
/** Regions that only fed others and need no texture of their own. */
export const SCAFFOLD: ReadonlySet<RegionId> = new Set(['hairFront']);

/** A holster in the leather of his belt. The revolver goes between its two halves. */
function hangHolster(c: Costume, look: WeaponLook): void {
  const belt = c.wears('belt');
  const leather = belt && belt.shape !== 'sash' && belt.shape !== 'snake' ? belt.colors[0]! : '#5b3d27';
  const metal = belt?.colors[1] ?? '#c39a4a';
  paintHolster(c.pen('holsterB', 'holster'), 'back', leather, metal, look.barrel);
  paintHolster(c.pen('holster', 'holster'), 'front', leather, metal, look.barrel);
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
