import { mix } from '../../src/art/color';
import { Pen } from '../../src/art/pen';
import { range, type Range } from '../kit/nature';
import { blank } from '../kit/pixels';
import type { Layer } from './place';

/** Hills behind whatever stands in a layer. */
export const hills = (list: (Omit<Range, 'color' | 'lit'> & { color: string; lit: string; air: number })[], at: number, sunX = 0): Layer['over'] => (ctx, _pen, t) => {
  // Painted on a sheet of their own, which then goes underneath.
  const sheet = blank(ctx.canvas.width, ctx.canvas.height);
  sheet.ctx.setTransform(ctx.getTransform());
  const pen = new Pen(sheet.ctx, 6);
  for (const r of list) { const c = (a: number, x: string): string => mix(x, t.hazeColor(210, at), a); range(pen, { ...r, color: c(r.air, r.color), lit: c(r.air * (r.kind === 'peak' ? 0.35 : 0.8), r.lit) }, sunX); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-over'; ctx.drawImage(sheet.canvas, 0, 0); ctx.restore();
};
