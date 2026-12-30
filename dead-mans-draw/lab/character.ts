/** The figures, whole and moving. ?sheet=key|faces|people|bodies, ?big=1 for one row at three times the size, ?hat=0, ?light=night, ?live=1 keeps moving. */
import { Application, Sprite, Texture } from 'pixi.js';
import { CharacterView, DAYLIGHT, type SceneLight } from '../src/character/view';
import { lookOf, skinById, weaponById } from '../src/content/weapons';
import { Animator, idleIntent, type Intent } from '../src/rig/animator';
import { bodySpec } from '../src/rig/skeleton';
import { portrait } from '../src/character/pictures';
import type { Appearance } from '../src/types/appearance';
import { FACES } from '../src/character/palette';

const q = new URLSearchParams(location.search);
export const HERO: Appearance = { body: 'male', build: 'average', skin: 1, face: 1, hairColor: 2, items: { hat: 'hat.straw-worn', hair: 'hair.shaggy-loose', shirt: 'shirt.work-white', pants: 'pants.work-brown', boots: 'boots.plain-brown', belt: 'belt.plain-leather', buckle: 'buckle.square-brass' } };
export const VILLAIN: Appearance = { body: 'male', build: 'lean', skin: 2, face: 3, hairColor: 0, items: { hat: 'hat.cattleman-black', hair: 'hair.slick-back', facialHair: 'facialHair.handlebar-waxed', shirt: 'shirt.stripe-town', vest: 'vest.brocade-wine', coat: 'coat.duster-black', neck: 'neck.string-black', belt: 'belt.cartridge-black', buckle: 'buckle.oval-silver', pants: 'pants.stripe-town', boots: 'boots.riding-black' } };
const NIGHT: SceneLight = { tint: 0x8d9cc8, rim: 0xffb25a, rimStrength: 0.9, shadow: 0x101020, shadowAlpha: 0.5 };
const aim = { x: 420, y: -165 };
const STANCES: Partial<Intent>[] = [{}, { stance: 'hover', nerve: 1 }, { stance: 'aim', aimAt: aim }, { stance: 'aim', aimAt: aim, kneeling: true }, { stance: 'hover', doubled: true }, { stance: 'down', down: { manner: 'killed', zone: 'chest' } }];

const canvas = document.getElementById('c') as HTMLCanvasElement;
const app = new Application();
await app.init({ canvas, width: innerWidth, height: innerHeight, resolution: devicePixelRatio, autoDensity: true, antialias: true, preference: 'webgl', background: q.get('light') === 'night' ? 0x2a3148 : 0xcdb891, autoStart: false, sharedTicker: false });
const gun = lookOf(weaponById('frontier'), skinById(undefined));
const live: (() => void)[] = [];
const times: number[] = [];
async function stand(who: Appearance, x: number, y: number, k: number, over: Partial<Intent>, facing: 1 | -1 = 1, seconds = 1.6): Promise<CharacterView> {
  const t = performance.now();
  const view = await CharacterView.create({ appearance: who, look: gun, facing });
  times.push(performance.now() - t);
  view.light(q.get('light') === 'night' ? NIGHT : DAYLIGHT);
  const a = new Animator(bodySpec(who.body, who.build), 3);
  const intent = { ...idleIntent(), ...over };
  const tick = () => { a.update(1 / 60, intent); view.apply(a.solved, a.pose, 1 / 60, 0.35 * facing); };
  for (let i = 0; i < seconds * 60; i++) tick();
  if (q.get('hat') === '0') view.setHat(false);
  view.root.position.set(x, y); view.root.scale.set(k);
  app.stage.addChild(view.root);
  live.push(tick);
  return view;
}
async function face(who: Appearance, x: number, y: number, size: number, look: 'calm' | 'narrow' | 'smirk' | 'dead' = 'narrow', style: 'color' | 'print' | 'silhouette' = 'color', crop: 'bust' | 'full' = 'bust'): Promise<void> {
  const c = await portrait(who, { w: size, h: Math.round(size * 1.15), crop, face: look, style });
  const s = new Sprite(Texture.from(c)); s.width = size; s.height = Math.round(size * 1.15); s.position.set(x, y); app.stage.addChild(s);
}
const [w, h] = [innerWidth, innerHeight];
const sheet = q.get('sheet') ?? 'key';
if (sheet === 'key') {
  const people = [HERO, VILLAIN];
  for (const [row, who] of people.entries()) {
    const rh = h / 2; const k = (rh - 26) / 262; const fs = rh * 0.86;
    await face(who, 6, row * rh + rh * 0.06, fs / 1.15, row ? 'smirk' : 'narrow');
    const left = fs / 1.15 + 30; const step = (w - left) / (STANCES.length + 0.45);
    for (const [i, s] of STANCES.entries()) await stand(who, left + step * (i + (i === 5 ? 1 : 0.5)), (row + 1) * rh - 14, k, s);
  }
} else if (sheet === 'one') {
  await stand(q.get('who') === 'hero' ? HERO : VILLAIN, w * 0.3, h - 16, (h - 40) / 262, STANCES[Number(q.get('stance') ?? 0)]!);
  await stand(q.get('who') === 'hero' ? HERO : VILLAIN, w * 0.72, h - 16, (h - 40) / 262, STANCES[Number(q.get('stance2') ?? 2)]!);
} else if (sheet === 'faces') {
  // Ten men, ten women; skins and hair walk through every tone.
  const hairs = { male: ['side-part', 'short-plain', 'slick-back', 'long-straight', 'crest-cut', 'shaggy-loose', 'curls-loose', 'wild-grey', 'balding-ring', 'bald-clean'], female: ['tail-low', 'braid-long', 'bun-pinned', 'side-part', 'short-plain', 'twin-braids', 'curls-loose', 'bun-pinned', 'long-straight', 'shaggy-loose'] };
  const beards = [null, 'stubble-day', 'goatee-sharp', 'handlebar-waxed', 'moustache-plain', 'vandyke-fine', 'chops-mutton', 'walrus-full', 'beard-long', 'beard-full'];
  const size = w / 11;
  await face(HERO, 10 * size, 4, size, 'calm'); await face(VILLAIN, 10 * size, h / 2 + 4, size, 'calm');
  for (const [r, body] of (['male', 'female'] as const).entries()) for (let i = 0; i < FACES[body].length; i++) {
    const who: Appearance = { body, build: i === 6 ? 'heavy' : 'average', skin: [1, 2, 0, 3, 6, 2, 1, 4, 5, 0][(i + r * 3) % 10]!, face: i, hairColor: i > 6 ? 6 + (i % 2) : [4, 2, 0, 1, 0, 3, 5][(i + r) % 7]!, items: { hair: `hair.${hairs[body][i]}`, shirt: 'shirt.work-white', ...(body === 'male' && beards[i] ? { facialHair: `facialHair.${beards[i]}` } : {}) } };
    await face(who, i * size, r * (h / 2) + 4, size, (['calm', 'narrow', 'smirk', 'calm'] as const)[i % 4]!);
  }
}
else if (sheet === 'marks') {
  // Shot, hatless, flat, by night; then the same people as they look on posters.
  const k = (h * 0.62 - 20) / 262; const y = h * 0.62 - 8;
  const hit = (view: CharacterView, a: Animator, part: 'chest' | 'stomach' | 'armN' | 'legN' | 'legF' | 'head', x: number, yy: number, shot: number) => view.wound({ shot, by: 'enemy', victim: 'player', zone: 'chest', part, at: { x: 0, y: 0 }, local: { x, y: yy }, from: { x: 300, y: -160 }, armored: false, lethal: false, undying: false, trauma: 30, quality: 0.5 }, a.solved);
  const shot = async (who: Appearance, x: number, over: Partial<Intent>, hits: ['chest' | 'stomach' | 'armN' | 'legN' | 'legF' | 'head', number, number][]) => { const view = await stand(who, x, y, k, over); const a = new Animator(bodySpec(who.body, who.build), 3); const intent = { ...idleIntent(), ...over }; for (let i = 0; i < 96; i++) a.update(1 / 60, intent); view.apply(a.solved, a.pose, 0, 0); hits.forEach(([p, px, py], n) => hit(view, a, p, px, py, n + 1)); for (let i = 0; i < 200; i++) view.apply(a.solved, a.pose, 1 / 60, 0.3); return view; };
  (await shot(HERO, w * 0.07, {}, [['chest', 8, -158], ['stomach', 4, -122], ['legF', 16, -70], ['chest', -2, -164]])).setHat(false);
  await shot(VILLAIN, w * 0.2, { stance: 'aim', aimAt: aim }, [['chest', 9, -160], ['armN', 20, -170], ['legF', 18, -72], ['head', 10, -205]]);
  (await stand(VILLAIN, w * 0.36, y, k, { stance: 'aim', aimAt: aim })).silhouette(0x7a1512);
  (await stand({ ...HERO, body: 'female', face: 2, items: { ...HERO.items, hair: 'hair.braid-long', coat: 'coat.duster-tan', hat: 'hat.gambler-wine' } }, w * 0.52, y, k, { stance: 'aim', aimAt: aim, hand: 'F', hurtN: true })).light(NIGHT);
  const v = await stand({ ...VILLAIN, build: 'heavy', skin: 7, items: { ...VILLAIN.items, coat: 'coat.jackal-hide', hat: 'hat.jackal-black' } }, w * 0.68, y, k, { stance: 'hover' }, -1); v.light(NIGHT);
  const hs = v.hatSprite(); hs.position.set(w * 0.8, 70); hs.scale.set(hs.scale.x * k, k); app.stage.addChild(hs); const gs = v.gunSprite(); gs.position.set(w * 0.8, 160); gs.scale.set(gs.scale.x * k, k); app.stage.addChild(gs);
  await face(HERO, w * 0.87, 6, w * 0.12, 'calm');
  const crowd: Appearance[] = [HERO, VILLAIN, { ...VILLAIN, face: 9, skin: 5, hairColor: 7, items: { ...VILLAIN.items, facialHair: 'facialHair.beard-full', hat: 'hat.preacher-black', coat: 'coat.frock-grey' } }, { ...HERO, body: 'female', face: 2, items: { ...HERO.items, hat: 'hat.veil-black', shirt: 'shirt.ruffle-white', hair: 'hair.bun-pinned' } }, { ...HERO, face: 6, build: 'heavy', items: { shirt: 'shirt.check-red', pants: 'pants.work-grey', boots: 'boots.plain-brown', belt: 'belt.plain-leather', hair: 'hair.bald-clean', facialHair: 'facialHair.walrus-full', bandana: 'bandana.kerchief-black' } }, { ...VILLAIN, face: 5, items: { ...VILLAIN.items, bandana: 'bandana.mask-black', hat: 'hat.sombrero-ochre' } }];
  for (const [i, who] of crowd.entries()) await face(who, 8 + i * 96, h * 0.66, 90, 'narrow', 'print');
  for (const [i, who] of crowd.slice(0, 3).entries()) await face(who, 590 + i * 170, h * 0.64, 160, 'narrow', 'print');
  await face(VILLAIN, 1110, h * 0.64, 110, 'calm', 'print', 'full'); await face(VILLAIN, 1230, h * 0.66, 90, 'calm', 'silhouette'); await face(crowd[3]!, 1330, h * 0.66, 90, 'calm', 'silhouette');
} else if (sheet === 'cloth') {
  // The loosest things there are, in the poses that are hardest on them.
  const base = { shirt: 'shirt.work-white', boots: 'boots.cuffed-tall', belt: 'belt.cartridge-brown', buckle: 'buckle.square-brass', pants: 'pants.straps-thigh' };
  const outfits: Appearance[] = [
    { body: 'female', build: 'average', skin: 3, face: 3, hairColor: 1, items: { ...base, pants: 'pants.skirt-ruffled', vest: 'vest.corset-laced', hair: 'hair.braid-long', hat: 'hat.gambler-black' } },
    { body: 'male', build: 'heavy', skin: 4, face: 6, hairColor: 0, items: { ...base, coat: 'coat.serape-striped', hair: 'hair.long-straight', hat: 'hat.sombrero-ochre', belt: 'belt.sash-madder' } },
    { body: 'male', build: 'average', skin: 1, face: 5, hairColor: 3, items: { ...base, coat: 'coat.mantle-ash', bandana: 'bandana.skull-bone', hair: 'hair.long-straight', hat: 'hat.hangman-hood', belt: 'belt.sash-madder' } },
    { body: 'female', build: 'heavy', skin: 6, face: 8, hairColor: 7, items: { ...base, coat: 'coat.reckoning-ash', bandana: 'bandana.scarf-crimson', hair: 'hair.twin-braids', hat: 'hat.reckoning-bone', gloves: 'gloves.gauntlet-fringe' } },
  ];
  const k = (h / 2 - 20) / 262; const cell = w / 10;
  for (const [i, who] of outfits.entries()) { const y = (Math.floor(i / 2) + 1) * (h / 2) - 12; const x = (i % 2) * (w / 2); for (const [n, st] of [0, 2, 3, 4, 5].entries()) await stand(who, x + cell * (n + (n === 4 ? 0.95 : 0.5)), y, k, STANCES[st]!); }
} else if (sheet === 'leak') {
  // Freed entries stay as null until Pixi tidies up, so only count what is alive.
  const alive = (o: unknown): number => Object.values(o as object).filter(Boolean).length;
  const r = app.renderer as unknown as { texture: { managedTextures: object }; geometry: { _managedGeometries: { items: object } }; buffer: { _managedBuffers: { items: object } } };
  const count = (): string => `textures ${alive(r.texture.managedTextures)} geometries ${alive(r.geometry._managedGeometries?.items ?? {})} buffers ${alive(r.buffer._managedBuffers?.items ?? {})}`;
  await stand(HERO, 200, 300, 1, {}); app.render(); const before = count();
  for (let i = 0; i < 100; i++) { const v = await stand(i % 2 ? HERO : VILLAIN, 300, 300, 1, {}, 1, 0.05); app.render(); live.pop(); v.destroy(); }
  app.render(); console.info('managed before:', before, '| after a hundred people:', count());
}
document.getElementById('t')!.textContent = times.length ? `painting: ${times.map((t) => Math.round(t)).join(', ')} ms` : '';
console.info('ms per person', times.map((t) => Math.round(t)).join(' '));
app.render();
if (q.has('live')) app.ticker.add(() => { for (const t of live) t(); }), app.start();
(window as unknown as Record<string, unknown>).__ready = true;
