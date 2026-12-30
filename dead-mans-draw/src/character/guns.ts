// CONTRACT: the revolvers, painted. Owner: combat engineer. Placeholder until then.
// Gun space: the trigger hand is at (0,0), the barrel runs along +x (muzzle at x = 9 + look.barrel, y = -5.5), the grip hangs down towards +y.
import type { Pen } from '../art/pen';
import { tone } from '../art/color';
import type { WeaponLook } from '../types/weapons';

export const GUN_BOX = { x: -12, y: -16, w: 70, h: 32 };
export function paintGun(pen: Pen, look: WeaponLook): void {
  pen.form([[-4, -3, 1], [5, -3, 1], [4, 10], [-3, 13], [-8, 10]], tone(look.grip), { depth: 1.6, outline: 1 });
  pen.form([[-5, -9, 1], [9 + look.barrel, -7.5, 1], [9 + look.barrel, -3.5, 1], [8, -2, 1], [-5, -1, 1]], tone(look.metal, 0.6), { depth: 1.4, outline: 1.1 });
}
/** The revolver on its own, lying level, muzzle to the right. */
export async function gunPicture(look: WeaponLook, w: number, h: number): Promise<HTMLCanvasElement> {
  const { Pen: P } = await import('../art/pen');
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  const k = Math.min(c.width / GUN_BOX.w, c.height / GUN_BOX.h);
  x.setTransform(k, 0, 0, k, -GUN_BOX.x * k, -GUN_BOX.y * k);
  paintGun(new P(x, 3), look);
  return c;
}
