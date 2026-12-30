/** Everything there is to wear. ?mode=alone&size=48, ?mode=worn&slot=hat,coat, ?mode=print, ?mode=sweep (every item once, on all bodies), ?from=0&count=60. */
import { itemPicture, portrait } from '../src/character/pictures';
import { ITEMS, itemById } from '../src/content/items';
import { SLOTS, type Appearance, type Slot } from '../src/types/appearance';
import { Rng } from '../src/core/rng';

const q = new URLSearchParams(location.search);
const mode = q.get('mode') ?? 'alone';
const size = Number(q.get('size') ?? 64);
const g = document.getElementById('g')!;
const show = (c: HTMLCanvasElement, w: number, h: number, label: string) => { const f = document.createElement('figure'); f.style.width = `${w}px`; c.style.width = `${w}px`; c.style.height = `${h}px`; f.append(c); const t = document.createElement('figcaption'); t.textContent = label; f.append(t); g.append(f); };
const slots = (q.get('slot')?.split(',') ?? SLOTS) as Slot[];
const base = (female: boolean, k: number): Appearance => ({ body: female ? 'female' : 'male', build: (['average', 'lean', 'heavy'] as const)[k % 3]!, skin: k % 8, face: (k * 3) % 10, hairColor: (k * 5) % 8, items: { shirt: 'shirt.work-blue', pants: 'pants.work-grey', boots: 'boots.riding-black', belt: 'belt.plain-leather', buckle: 'buckle.square-brass', hair: female ? 'hair.tail-low' : 'hair.short-plain' } });
const t0 = performance.now();
if (mode === 'alone') for (const i of ITEMS.filter((x) => slots.includes(x.slot))) show(await itemPicture(i.id, size), size, size, i.id.split('.')[1]!);
if (mode === 'worn' || mode === 'print') {
  const list = ITEMS.filter((x) => slots.includes(x.slot)).slice(Number(q.get('from') ?? 0), Number(q.get('from') ?? 0) + Number(q.get('count') ?? 60));
  const bust = q.get('crop') === 'bust';
  for (const [k, i] of list.entries()) { const who = base(i.fits?.[0] === 'female' || (!i.fits && k % 3 === 1), q.has('plain') ? 0 : k); who.items = { ...who.items, [i.slot]: i.id }; if (i.slot === 'trinket') who.items.hat = 'hat.plainsman-tan'; const w = size; const h = Math.round(size * (bust ? 1.15 : 2.05)); show(await portrait(who, { w, h, crop: bust ? 'bust' : 'full', face: 'calm', style: mode === 'print' ? 'print' : 'color' }), w, h, i.id.split('.')[1]!); }
}
if (mode === 'sweep') {
  // Deal every item out once; whoever comes out of it has to look like somebody.
  const rng = new Rng(Number(q.get('seed') ?? 5));
  const piles = Object.fromEntries(SLOTS.map((s) => [s, rng.shuffle(ITEMS.filter((i) => i.slot === s))])) as Record<Slot, typeof ITEMS>;
  const n = Number(q.get('count') ?? 34);
  for (let k = 0; k < n; k++) {
    const female = k % 5 > 2;
    const who = base(female, k); who.build = (['average', 'lean', 'heavy', 'average', 'heavy', 'lean'] as const)[k % 6]!; who.skin = rng.int(0, 7); who.face = rng.int(0, 9); who.hairColor = rng.int(0, 7);
    for (const s of SLOTS) { const at = piles[s].findIndex((i) => !i.fits || i.fits.includes(who.body)); const item = at >= 0 ? piles[s].splice(at, 1)[0] : undefined; const need = ['shirt', 'pants', 'boots', 'belt', 'hair'].includes(s); if (item && (need || s === 'hat' || s === 'coat' || rng.chance(0.75))) who.items[s] = item.id; }
    for (const id of Object.values(who.items)) for (const h of itemById(id!)?.hides ?? []) delete who.items[h];
    const w = size; const h = Math.round(size * 2.05);
    show(await portrait(who, { w, h, crop: 'full', face: (['calm', 'narrow', 'smirk'] as const)[k % 3]! }), w, h, `${who.body[0]} ${who.build} ${who.items.coat?.split('.')[1] ?? ''}`);
  }
}
console.info('took', Math.round(performance.now() - t0), 'ms for', g.children.length);
(window as unknown as Record<string, unknown>).__ready = true;
