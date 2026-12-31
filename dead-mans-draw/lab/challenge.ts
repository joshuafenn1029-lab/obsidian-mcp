/** The two challenges by themselves. ?mode=quickdraw, ?seed=3, ?trigger=button, ?manual=1 stops the clock: then __lab.step(seconds). __lab.over holds the score. */
import { createGallery, createQuickdraw, type ChallengeOptions } from '../src/challenge';
import { combatStats } from '../src/combat';
import { weaponById } from '../src/content/weapons';
import { nav } from '../src/app/router';
import { stage } from '../src/stage/stage';
import { watchViewport } from '../src/stage/viewport';
import type { Settings } from '../src/types/profile';
import { mountUi } from '../src/ui/root';

const q = new URLSearchParams(location.search);
const settings: Settings = { master: 1, music: 1, effects: 1, ambience: 1, mute: true, ignoreSilent: false, haptics: false, handed: q.get('hand') === 'left' ? 'left' : 'right', trigger: q.get('trigger') === 'button' ? 'button' : 'release', sensitivity: 1, assist: 0.5, blood: 'full', finishers: 'full', shake: true, flashes: true, zoneLabel: true, quality: 'auto' };
const lab = { over: [] as unknown[], stage, scene: null as unknown, step: (t: number, dt = 1 / 60) => { for (let i = 0; i < t; i += dt) stage.step(dt); } };
(window as unknown as Record<string, unknown>).__lab = lab;
watchViewport();
await stage.init(document.getElementById('stage') as HTMLCanvasElement);
mountUi();
const o: ChallengeOptions<never> = { seed: Number(q.get('seed') ?? 3), settings, onOver: (s) => { lab.over.push(s); }, player: { name: 'Stranger', weaponId: q.get('weapon') ?? 'frontier', stats: combatStats(weaponById(q.get('weapon') ?? 'frontier')), appearance: { body: 'male', build: 'average', skin: 1, face: 0, hairColor: 2, items: { hat: 'hat.straw-worn', hair: 'hair.shaggy-loose', shirt: 'shirt.work-white', pants: 'pants.work-brown', boots: 'boots.plain-brown', belt: 'belt.plain-leather', buckle: 'buckle.square-brass' } } } };
const mode = q.get('mode') === 'quickdraw' ? 'quickdraw' : 'gallery';
const scene = lab.scene = mode === 'quickdraw' ? await createQuickdraw(o) : await createGallery(o);
stage.show(scene);
nav.set({ route: { at: mode } });
if (!q.has('manual')) stage.start();
(window as unknown as { __ready: boolean }).__ready = true;
