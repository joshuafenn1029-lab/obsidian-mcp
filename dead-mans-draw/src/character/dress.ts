// Gets somebody dressed: every painter in its fixed order, a little at a time so the browser can breathe.
import { tone } from '../art/color';
import { crease, stud } from './brush';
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
    ...(look ? [() => { paintGun(c.pen('gun', 'gun'), look); paintHolster(c, look); }] : []),
  ];
}
/** Regions that only fed others and need no texture of their own. */
export const SCAFFOLD: ReadonlySet<RegionId> = new Set(['hairFront']);

/** A plain holster in the leather of his belt, tied to the thigh. The revolver goes between its two halves. */
function paintHolster(c: Costume, look: WeaponLook): void {
  const belt = c.wears('belt');
  const t = tone(belt && belt.shape !== 'sash' && belt.shape !== 'snake' ? belt.colors[0]! : '#5b3d27', 0.35);
  const metal = tone(belt?.colors[1] ?? '#c39a4a', 0.7);
  const end = Math.min(42, 13 + look.barrel);
  // Behind: the loop from the belt and the skirt of leather against the leg.
  const b = c.pen('holsterB', 'holster');
  b.form([[-1.6, -8, 1], [6.4, -8.6, 1], [7, 2], [8.6, 12], [6.4, 25], [-5.4, 26], [-7.4, 12], [-3, 3]], t, { depth: 2.4, outline: 1.4 });
  const pen = c.pen('holster', 'holster');
  const pouch = pen.curve([[-4.6, 5.6, 1], [0.6, 4], [7.8, 2.2, 1], [7.4, 12], [5.6, end * 0.62], [4.2, end - 1], [0.8, end + 1.2], [-2.2, end - 0.6], [-3.8, end * 0.6], [-5.6, 14]]);
  pen.form(pouch, t, { depth: 3, core: 1.2, outline: 1.6 });
  pen.inside(pouch, () => { crease(pen, [[7.6, 13], [4, 15], [0, 14.6]], t, 1.6, -1, { line: 0.6 }); pen.line([[5.2, 7], [4.6, 18], [2.8, end - 5]], 1.1, { color: t.light, taper: [0.1, 0.1] }); pen.stitch([[-3.4, 7], [-4.2, 15], [-2.4, end * 0.6], [-0.8, end - 2]], t.light, 1, 0.9, 0.45); });
  // The strap that holds the pouch, and the thong round the leg.
  pen.form([[-6.6, 13.6, 1], [8, 12.4, 1], [8.2, 15.6, 1], [-6.6, 16.8, 1]], t, { depth: 0.9, outline: 1, rim: 0.4 });
  stud(pen, 0.4, 14.6, 1.1, metal, 0.4);
  pen.line([[-2.4, end - 3], [-7, end - 1.6], [-11, end - 4]], 0.9, { color: t.line });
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
