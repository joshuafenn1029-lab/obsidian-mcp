/** All revolvers, all engraving, some finishes, at hand size and in the holster. ?only=undertaker,eagle for some, large. */
import { Pen } from '../src/art/pen';
import { gunPicture, paintGun, paintHolster } from '../src/character/guns';
import { lookOf, skinById, WEAPONS } from '../src/content/weapons';
import type { WeaponLook } from '../src/types/weapons';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const dpr = devicePixelRatio;
canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; canvas.style.width = '100%';
const ctx = canvas.getContext('2d')!;
ctx.scale(dpr, dpr);
ctx.font = '12px serif'; ctx.fillStyle = '#1a1216';
const only = new URLSearchParams(location.search).get('only');
const tile = async (look: WeaponLook, name: string, x: number, y: number, w: number, h: number) => { ctx.drawImage(await gunPicture(look, w, h), x, y, w, h); ctx.fillStyle = '#1a1216'; ctx.fillText(name, x + 6, y + h + 2); };
if (only) { const ids = only.split(','); const w = innerWidth / ids.length; for (const [i, id] of ids.entries()) { const g = WEAPONS.find((q) => q.id === id)!; await tile(lookOf(g), g.name, i * w, 0, w - 8, innerHeight - 20); } }
else {
  const w = innerWidth / 5; const h = 118;
  for (const [i, g] of WEAPONS.entries()) await tile(lookOf(g), g.name, (i % 5) * w, Math.floor(i / 5) * (h + 16) + 4, w - 10, h);
  const y0 = 5 * (h + 16) + 8;
  const army = WEAPONS[0]!;
  let i = 0;
  for (const [n, look] of [['plain', army.look], ['engraved 1', { ...army.look, engraving: 1 as const }], ['engraved 2', { ...army.look, engraving: 2 as const }], ['gold', lookOf(army, skinById('skin.gold'))], ['blued target', lookOf(WEAPONS[3]!, skinById('skin.blued'))]] as const) await tile(look, n, i++ * w, y0, w - 10, h);
  // As large as in a hand, on the game's own scale, then in the holster at three times that.
  const y1 = y0 + h + 44;
  for (const [n, g] of WEAPONS.entries()) { ctx.save(); ctx.translate(26 + n * 62, y1); paintGun(new Pen(ctx, 3), g.look); ctx.restore(); }
  for (const [n, id] of ['frontier', 'quickhand', 'long-tom', 'undertaker'].entries()) { const g = WEAPONS.find((q) => q.id === id)!; ctx.save(); ctx.translate(90 + n * 170, y1 + 70); ctx.scale(3, 3); const [leather, metal] = [['#5b3d27', '#c39a4a'], ['#2b1c18', '#b9bcbd'], ['#8a5a34', '#d9ae4e'], ['#241a20', '#8f86a3']][n]!; paintHolster(new Pen(ctx, 2), 'back', leather!, metal!, g.look.barrel); ctx.save(); ctx.rotate(Math.PI / 2); paintGun(new Pen(ctx, 3), g.look); ctx.restore(); paintHolster(new Pen(ctx, 2), 'front', leather!, metal!, g.look.barrel); ctx.restore(); }
}
(window as unknown as { __ready: boolean }).__ready = true;
