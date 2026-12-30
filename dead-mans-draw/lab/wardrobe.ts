/** Everything there is to wear. ?mode=alone&size=48, ?mode=worn&slot=hat,coat, ?mode=print, ?mode=sweep (every item once, on all bodies), ?from=0&count=60. */
import { itemPicture, portrait } from '../src/character/pictures';
import { ITEMS, itemById } from '../src/content/items';
import { SLOTS, type Appearance, type Slot } from '../src/types/appearance';
import { Rng } from '../src/core/rng';
import { TERRITORY_IDS } from '../src/types/common';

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
  const only = q.get('ids')?.split(',');
  const list = ITEMS.filter((x) => (only ? only.includes(x.id) : slots.includes(x.slot))).slice(Number(q.get('from') ?? 0), Number(q.get('from') ?? 0) + Number(q.get('count') ?? 60));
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
if (mode === 'people') {
  // Sixty strangers from all nine territories, the way the game makes them.
  const { drifter } = await import('../src/enemies/people');
  for (let k = 0; k < Number(q.get('count') ?? 60); k++) { const t = TERRITORY_IDS[k % TERRITORY_IDS.length]!; const e = drifter({ seed: 1000 + k * 37, territory: t, level: 2 + Math.round((k / 60) * 46) }); show(await portrait(e.appearance, { w: size, h: Math.round(size * 2.05), crop: 'full', face: 'narrow' }), size, Math.round(size * 2.05), e.nickname || e.first); }
}
if (mode === 'boss') {
  const set = (body: 'male' | 'female', build: Appearance['build'], skin: number, face: number, hairColor: number, ...ids: string[]): Appearance => ({ body, build, skin, face, hairColor, items: Object.fromEntries(['shirt.stripe-town', 'pants.black-fine', 'boots.riding-black', 'belt.cartridge-black', 'buckle.oval-silver', ...ids].map((id) => [id.split('.')[0], id])) });
  const bosses: Record<string, Appearance> = {
    jackal: set('male', 'lean', 3, 5, 0, 'hat.jackal-black', 'coat.jackal-hide', 'buckle.jackal-head', 'hair.wild-grey', 'facialHair.stubble-day', 'pants.chaps-leather', 'neck.bones-string'),
    matron: set('female', 'heavy', 1, 7, 6, 'hat.matron-black', 'shirt.bib-navy', 'pants.riding-split', 'hair.bun-pinned', 'neck.pearls-choker', 'vest.brocade-wine', 'coat.frock-grey'),
    concho: set('male', 'average', 4, 2, 0, 'hat.concho-silver', 'vest.silver-thread', 'eyewear.round-dark', 'gloves.stud-silver', 'boots.silver-toe', 'neck.bolo-silver', 'hair.long-straight'),
    joker: set('male', 'lean', 0, 2, 4, 'hat.joker-red', 'coat.frock-wine', 'vest.brocade-teal', 'neck.cravat-silk', 'facialHair.vandyke-fine', 'mouth.cigarillo-thin', 'shirt.ruffle-white', 'hair.slick-back'),
    marshal: set('male', 'heavy', 2, 9, 6, 'hat.marshal-iron', 'buckle.shield-iron', 'coat.caped-navy', 'vest.plain-black', 'chest.star-sheriff', 'facialHair.walrus-full', 'neck.string-black', 'hair.short-plain'),
    widow: set('female', 'lean', 0, 2, 0, 'hat.veil-black', 'gloves.lace-black', 'coat.duster-black', 'shirt.black-silk', 'chest.rose-lapel', 'hair.bun-pinned'),
    hangman: set('male', 'heavy', 6, 4, 0, 'hat.hangman-hood', 'coat.bounty-long', 'strap.rope-coil', 'neck.noose-cut', 'hair.bald-clean', 'bandana.mask-black', 'gloves.work-tan'),
    undertaker: set('male', 'lean', 0, 8, 7, 'hat.undertaker-tall', 'coat.undertaker-tails', 'buckle.coffin-lead', 'vest.plain-black', 'neck.tie-town', 'facialHair.chops-mutton', 'hair.long-straight', 'chest.watch-chain'),
    reckoning: set('male', 'average', 7, 8, 7, 'hat.reckoning-bone', 'coat.reckoning-ash', 'bandana.scarf-crimson', 'hair.long-straight', 'mouth.cigar-legend', 'shirt.black-silk', 'strap.bandolier-crossed'),
  };
  for (const [name, who] of Object.entries(bosses)) { show(await portrait(who, { w: size, h: Math.round(size * 2.05), crop: 'full', face: 'narrow' }), size, Math.round(size * 2.05), name); }
  for (const [name, who] of Object.entries(bosses)) show(await portrait(who, { w: size, h: Math.round(size * 1.1), crop: 'bust', face: 'narrow' }), size, Math.round(size * 1.1), name);
}
if (mode === 'edges') {
  // Paint that touches the edge of its canvas has been cut off. Every item, on every body it fits.
  const { dress } = await import('../src/character/dress');
  const bad = new Map<string, Set<string>>();
  for (const i of ITEMS) for (const body of ['male', 'female'] as const) for (const build of ['lean', 'heavy'] as const) {
    if (i.fits && !i.fits.includes(body)) continue;
    const who = base(body === 'female', 0); who.build = build; who.items[i.slot] = i.id; if (i.slot === 'trinket') who.items.hat = 'hat.plainsman-tan';
    const c = await dress(who, null, 2, ['calm']);
    for (const [id, s] of c.sheets) { const { width: w, height: h } = s.canvas; const d = s.ctx.getImageData(0, 0, w, h).data; const a = (x: number, y: number) => d[(y * w + x) * 4 + 3]! > 40; let sides = ''; for (let y = 0; y < h; y++) { if (a(0, y) && !sides.includes('L')) sides += 'L'; if (a(w - 1, y) && !sides.includes('R')) sides += 'R'; } for (let x = 0; x < w; x++) { if (a(x, 0) && !sides.includes('T')) sides += 'T'; if (a(x, h - 1) && !sides.includes('B')) sides += 'B'; } if (sides) { const key = `${id} ${sides}`; if (!bad.has(key)) bad.set(key, new Set()); bad.get(key)!.add(i.id); } }
    c.destroy();
  }
  for (const [k, v] of bad) console.info('EDGE', k, v.size > 12 ? `${v.size} items` : [...v].join(' '));
}
console.info('took', Math.round(performance.now() - t0), 'ms for', g.children.length);
(window as unknown as Record<string, unknown>).__ready = true;
