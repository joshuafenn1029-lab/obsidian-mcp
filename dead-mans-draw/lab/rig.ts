/** Motion as film strips: every row one action, every column a moment. ?set=stances|acts|falls|yields|gestures|fakes, ?real=1 for painted figures, ?k= size. */
import { Application, Container, RenderTexture, Sprite } from 'pixi.js';
import { CharacterView, DAYLIGHT } from '../src/character/view';
import { lookOf, skinById, weaponById } from '../src/content/weapons';
import { Animator, idleIntent, type Gesture, type Intent } from '../src/rig/animator';
import { hitShapes } from '../src/rig/hit';
import { bodySpec, type BoneId } from '../src/rig/skeleton';
import type { FakeKind } from '../src/types/duel';
import type { Appearance } from '../src/types/appearance';

const q = new URLSearchParams(location.search);
const real = q.has('real');
const aim = { x: 440, y: -160 };
interface Strip { name: string; at: number[]; before?: Partial<Intent>; go(a: Animator, i: Intent, t: number): void; seed?: number; style?: 'swaggering' | 'drunk' | 'slouched' | 'coiled' | 'stiff' | 'upright' }
const set = (i: Intent, o: Partial<Intent>): void => { Object.assign(i, o); };
/** What the simulation asks for during one shot. */
const shot = (over: Partial<Intent> = {}, draw = 0.4) => (a: Animator, i: Intent, t: number): void => {
  set(i, { aimAt: aim, ...over });
  if (t < draw) set(i, { stance: 'draw', drawT: t / draw });
  else if (t < draw + 0.6) set(i, { stance: 'aim' });
  else if (t < draw + 2) { if (i.stance === 'aim') a.recoil(1.1); set(i, { stance: 'fired' }); } else set(i, { stance: 'holster' });
};
const DRAW = [0, 0.08, 0.14, 0.2, 0.28, 0.4, 0.7, 1.03, 1.12, 1.5, 2.3, 2.6, 3];
const hit = (zone: Parameters<Animator['flinch']>[0], after: Partial<Intent>) => (a: Animator, i: Intent, t: number): void => { if (t < 0.012) { a.flinch(zone, 1); set(i, after); } };
const HIT = [0, 0.04, 0.09, 0.16, 0.26, 0.36, 0.5, 0.8, 1.4];
const fall = (seed: number, zone: 'head' | 'chest' | 'stomach' | 'gunArm', manner: 'killed' | 'yielded' | 'bled-out' = 'killed', over: Partial<Intent> = {}): Strip => ({ name: '', seed, at: [0, 0.08, 0.2, 0.34, 0.5, 0.68, 0.9, 1.15, 1.8], before: { stance: 'aim', aimAt: aim, ...over }, go: (a, i, t) => { if (t < 0.012) { a.flinch(zone, 1); set(i, { stance: 'down', down: { manner, zone } }); } } });
const gestures: Gesture[] = ['tip-hat', 'spin-gun', 'crack-neck', 'spit', 'beckon', 'bow', 'roll-coin', 'pray', 'drink', 'flex-fingers'];
const SETS: Record<string, Strip[]> = {
  stances: [
    { name: 'styles', at: [], go: () => {} },
    { name: 'draw', at: DRAW, before: { stance: 'hover' }, go: shot() },
    { name: 'left hand', at: DRAW, before: { stance: 'hover', hand: 'F', hurtN: true }, go: shot({ hand: 'F', hurtN: true }) },
    { name: 'on a knee', at: DRAW, before: { stance: 'hover', kneeling: true }, go: shot({ kneeling: true }) },
    { name: 'gut shot', at: DRAW, before: { stance: 'hover', doubled: true }, go: shot({ doubled: true }) },
  ],
  acts: [
    { name: 'hip shot, spin', seed: 21, style: 'swaggering', at: DRAW, before: { stance: 'hover' }, go: (a, i, t) => { set(i, { aimAt: aim, hip: true }); if (t < 0.4) set(i, { stance: 'draw', drawT: t / 0.4 }); else if (t < 2) { if (i.stance === 'draw') a.recoil(1.3); set(i, { stance: 'fired' }); } else set(i, { stance: 'holster' }); } },
    { name: 'stomach', at: HIT, before: { stance: 'aim', aimAt: aim }, go: hit('stomach', { doubled: true, stance: 'lost' }) },
    { name: 'leg', at: HIT, before: { stance: 'aim', aimAt: aim }, go: hit('leg', { kneeling: true }) },
    { name: 'gun arm', at: HIT, before: { stance: 'aim', aimAt: aim }, go: hit('gunArm', { hurtN: true, stance: 'lost' }) },
    { name: 'gun', at: HIT, before: { stance: 'aim', aimAt: aim }, go: hit('gun', { stance: 'lost' }) },
  ],
  fakes: [...(['twitch', 'reach', 'shout', 'step', 'signal'] as FakeKind[]).map((k): Strip => ({ name: k, at: [0, 0.06, 0.12, 0.2, 0.3, 0.42, 0.55, 0.8], before: { stance: 'hover' }, go: (a, _i, t) => { if (t < 0.012) a.fake(k); } }))],
  falls: [fall(0, 'chest'), fall(1, 'chest'), fall(2, 'chest'), fall(3, 'chest'), fall(5, 'chest')],
  falls2: [fall(0, 'head'), fall(1, 'head'), fall(0, 'stomach', 'bled-out', { doubled: true }), fall(1, 'chest', 'killed', { kneeling: true }), { ...fall(1, 'gunArm', 'yielded') }, { ...fall(3, 'stomach', 'yielded') }],
  rise: [{ name: 'risen', seed: 0, at: [0, 0.6, 0.95, 1.3, 1.6, 2, 2.3, 2.6, 2.7, 3.1], before: { stance: 'down', down: { manner: 'killed', zone: 'chest' } }, go: (a, i, t) => { if (t < 0.012) { a.revive(); set(i, { down: null, stance: 'idle' }); } } }, { name: 'hoisted', seed: 1, at: [0, 0.6, 0.95, 1.3, 1.6, 2, 2.3, 2.6, 2.7, 3.1], before: { stance: 'down', down: { manner: 'killed', zone: 'chest' } }, go: (a, i, t) => { if (t < 0.012) { a.revive(); set(i, { down: null, stance: 'idle' }); } } }],
  gestures: gestures.slice(0, 5).map((g): Strip => ({ name: g, at: [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.35, 1.7], go: (a, _i, t) => { if (t < 0.012) a.gesture(g); } })),
  gestures2: gestures.slice(5).map((g): Strip => ({ name: g, at: [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.35, 1.7], go: (a, _i, t) => { if (t < 0.012) a.gesture(g); } })),
};
SETS.stances![0] = { name: 'styles', at: [0, 1, 2, 3, 4, 5], go: () => {} };
const strips = SETS[q.get('set') ?? 'stances']!;

const canvas = document.getElementById('c') as HTMLCanvasElement;
const app = new Application();
await app.init({ canvas, width: innerWidth, height: innerHeight, resolution: devicePixelRatio, autoDensity: true, antialias: true, preference: 'webgl', background: 0xd8c7a4, autoStart: false, sharedTicker: false });
const paper = document.createElement('canvas');
paper.width = innerWidth * devicePixelRatio; paper.height = innerHeight * devicePixelRatio;
const VILLAIN: Appearance = { body: 'male', build: 'average', skin: 2, face: 3, hairColor: 0, items: { hat: 'hat.cattleman-black', hair: 'hair.slick-back', facialHair: 'facialHair.handlebar-waxed', shirt: 'shirt.stripe-town', vest: 'vest.brocade-wine', belt: 'belt.cartridge-black', buckle: 'buckle.oval-silver', pants: 'pants.stripe-town', boots: 'boots.riding-black' } };
const view = real ? await CharacterView.create({ appearance: VILLAIN, look: lookOf(weaponById('frontier'), skinById(undefined)), facing: 1 }) : null;
view?.light(DAYLIGHT);
const body = bodySpec('male', 'average');
const colors: Record<string, number> = { head: 0xdd3333, chest: 0xee8800, stomach: 0xccbb00, armN: 0x0066cc, armF: 0x66aadd, legN: 0x008800, legF: 0x66bb66, hat: 0xaa55aa, gun: 0x000000 };
const { Graphics, Text } = await import('pixi.js');
const rowH = innerHeight / strips.length;
const down = (q.get('set') ?? '').startsWith('falls') || q.get('set') === 'rise';
const k = Number(q.get('k') ?? Math.min(1.4, (rowH - 18) / 262));
strips.forEach((strip, row) => {
  const cols = strip.at.length;
  const step = innerWidth / cols;
  const draw = (a: Animator, col: number, label: string): void => {
    const cell = new Container();
    const at = { x: step * (col + (down ? 0.55 : 0.42)), y: rowH * (row + 1) - 14 };
    if (view) {
      view.apply(a.solved, a.pose, 0.3, 0.2); view.apply(a.solved, a.pose, 0, 0.2);
      const [w, h] = [400, 310];
      const rt = RenderTexture.create({ width: w * k, height: h * k, resolution: devicePixelRatio, antialias: true });
      const hold = new Container(); hold.addChild(view.root); hold.scale.set(k); hold.position.set(230 * k, 285 * k);
      const root = new Container(); root.addChild(hold);
      app.renderer.render({ container: root, target: rt, clear: true, clearColor: [0, 0, 0, 0] });
      const sp = new Sprite(rt); sp.position.set(-230 * k, -285 * k); cell.addChild(sp);
    } else {
      const g = new Graphics(); g.scale.set(k);
      for (const s of hitShapes(a.solved, body, { hat: a.pose.face !== 'dead', gun: a.pose.gun }).reverse()) g.moveTo(s.a.x, s.a.y).lineTo(s.b.x + 0.01, s.b.y).stroke({ width: s.r * 2, color: colors[s.part]!, alpha: 0.42, cap: 'round' });
      const s = a.solved;
      const line = (...b: BoneId[]) => { b.forEach((n, i) => (i ? g.lineTo(s[n].x, s[n].y) : g.moveTo(s[n].x, s[n].y))); g.stroke({ width: 1.5, color: 0x221100 }); };
      line('pelvis', 'spine', 'chest', 'neck', 'head'); line('armN1', 'armN2', 'handN'); line('armF1', 'armF2', 'handF'); line('legN1', 'legN2', 'footN'); line('legF1', 'legF2', 'footF');
      cell.addChild(g);
    }
    cell.position.set(at.x, at.y);
    const ground = new Graphics().moveTo(at.x - step * 0.46, at.y).lineTo(at.x + step * 0.46, at.y).stroke({ width: 1, color: 0x221100, alpha: 0.35 });
    const text = new Text({ text: label, style: { fontSize: 10, fill: 0x221100 } }); text.position.set(step * col + 4, rowH * row + 2);
    app.stage.addChild(ground, cell, text);
  };
  if (strip.name === 'styles') {
    (['upright', 'slouched', 'coiled', 'swaggering', 'stiff', 'drunk'] as const).forEach((style, col) => { const a = new Animator(body, 3 + col, style); const i = idleIntent(); if (style === 'drunk') i.sway = 7; if (style === 'stiff') i.stance = 'hover'; for (let t = 0; t < 2; t += 1 / 120) a.update(1 / 120, i); draw(a, col, style); });
    return;
  }
  const a = new Animator(body, strip.seed ?? 3, strip.style ?? 'upright');
  const intent = { ...idleIntent(), ...strip.before };
  for (let t = 0; t < 2; t += 1 / 120) a.update(1 / 120, intent);
  let next = 0;
  for (let t = 0; next < cols && t < 6; t += 1 / 120) {
    strip.go(a, intent, t);
    a.update(1 / 120, intent);
    while (next < cols && t >= strip.at[next]! - 1e-6) { draw(a, next, `${next ? '' : `${strip.name || a.falling || ''}  `}${strip.at[next]}`); next += 1; }
  }
});
app.renderer.render(app.stage);
(window as unknown as { __ready: boolean }).__ready = true;
