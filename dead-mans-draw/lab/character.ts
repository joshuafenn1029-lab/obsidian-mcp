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
  const size = w / 10;
  for (const [r, body] of (['male', 'female'] as const).entries()) for (let i = 0; i < FACES[body].length; i++) {
    const who: Appearance = { body, build: i === 6 ? 'heavy' : 'average', skin: [1, 2, 0, 3, 6, 2, 1, 4, 5, 0][(i + r * 3) % 10]!, face: i, hairColor: i > 6 ? 6 + (i % 2) : [4, 2, 0, 1, 0, 3, 5][(i + r) % 7]!, items: { hair: `hair.${hairs[body][i]}`, shirt: 'shirt.work-white', ...(body === 'male' && beards[i] ? { facialHair: `facialHair.${beards[i]}` } : {}) } };
    await face(who, i * size, r * (h / 2) + 4, size, (['calm', 'narrow', 'smirk', 'calm'] as const)[i % 4]!);
  }
}
document.getElementById('t')!.textContent = times.length ? `painting: ${times.map((t) => Math.round(t)).join(', ')} ms` : '';
console.info('ms per person', times.map((t) => Math.round(t)).join(' '));
app.render();
if (q.has('live')) app.ticker.add(() => { for (const t of live) t(); }), app.start();
(window as unknown as Record<string, unknown>).__ready = true;
