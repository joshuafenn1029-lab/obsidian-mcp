import { Container } from 'pixi.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/audio', () => ({ audio: { play: () => {} } }));
import { runBot, AVERAGE_THUMB } from '../../src/combat/bot';
import { Director, FINISHERS, type DirectorDeps, type Finisher } from '../../src/duel/director';
import { WEAPONS, weaponById } from '../../src/content/weapons';
import { Fx } from '../../src/fx';
import { Camera } from '../../src/stage/camera';
import type { Settings } from '../../src/types/profile';
import type { TrickId, Zone } from '../../src/types/duel';
import { brain, duel, until } from './support';

const SETTINGS = { blood: 'full', finishers: 'full', shake: true, flashes: true, quality: 'high' } as Settings;
const step = (fx: Fx, seconds: number, dt = 1 / 60): void => { for (let t = 0; t < seconds; t += dt) fx.update(dt, 0.4); };

describe('effects', () => {
  it('never keep more than a few hundred particles, however many shots are fired', () => {
    for (const [quality, most] of [['high', 410], ['low', 210]] as const) {
      const fx = new Fx({ ...SETTINGS, quality });
      const sprites = fx.front.children.length + fx.behind.children.length;
      let peak = 0;
      for (let i = 0; i < 400; i++) {
        fx.muzzle({ x: 0, y: -150 }, 0, WEAPONS[i % WEAPONS.length]!.flash); fx.tracer({ x: 0, y: -150 }, { x: 400, y: -150 }, 0.1);
        fx.blood({ x: 200, y: -150 }, 0.1, 1); fx.sparks({ x: 100, y: -100 }, 0); fx.dust({ x: 0, y: 0 }, 2);
        for (const what of ['dirt', 'wood', 'glass', 'metal', 'air'] as const) fx.debris({ x: 20, y: -4 }, what);
        step(fx, 0.05);
        peak = Math.max(peak, fx.count);
      }
      expect(peak).toBeGreaterThan(80);
      expect(peak).toBeLessThanOrEqual(most);
      // Nothing is made while it runs.
      expect(fx.front.children.length + fx.behind.children.length).toBe(sprites);
    }
  });
  it('let go of what floats between exchanges and keep what lies on the ground', () => {
    const fx = new Fx(SETTINGS);
    fx.blood({ x: 0, y: -150 }, 0, 1); fx.muzzle({ x: 0, y: -150 }, 0, 'heavy');
    step(fx, 1.2); fx.settle(); step(fx, 0.7);
    const lying = fx.count;
    expect(lying).toBeGreaterThan(5);
    step(fx, 60);
    expect(fx.count).toBe(lying);
  });
  it('spill no blood for players who asked for none, and less for those who asked for less', () => {
    const left = (blood: Settings['blood']) => { const fx = new Fx({ ...SETTINGS, blood }); fx.blood({ x: 0, y: -150 }, 0, 1); fx.pool(0); step(fx, 5); return fx.count; };
    expect(left('off')).toBe(0);
    expect(left('less')).toBeLessThan(left('full') * 0.6);
  });
  it('let hats float and guns fall, and both come to rest on the ground', () => {
    const land = (kind: 'hat' | 'gun') => { const fx = new Fx(SETTINGS); const g = new Container(); fx.toss(g, { x: 0, y: -240 }, { x: 40, y: -100 }, 6, kind); let t = 0; let y = -999; while (t < 12 && (t < 0.3 || g.y !== y)) { y = g.y; fx.update(1 / 60, 0); t += 1 / 60; } expect(Math.abs(g.y)).toBeLessThan(8); return t; };
    expect(land('hat')).toBeGreaterThan(land('gun') * 1.8);
  });
  it('can show every trick and forget it again', () => {
    for (const trick of ['sand', 'glint', 'dark', 'rope', 'card', 'smoke', 'heartbeat', 'fake-signal', 'mirror'] as TrickId[]) {
      const fx = new Fx(SETTINGS);
      fx.trick(trick, { enemy: () => ({ x: 200, y: -150 }), player: () => ({ x: -200, y: -150 }) });
      step(fx, 1); fx.quench(); fx.settle(); step(fx, 10);
      expect(fx.count).toBe(0);
    }
  });
});

describe('the director', () => {
  // The bars, the haste and the time belong to the scene again once he has let go.
  const stage = (over: Parameters<typeof duel>[0] = {}, settings: Partial<Settings> = {}, weapon = 'frontier') => {
    const d = duel({ seed: 5, rules: { harmless: true }, ...over });
    const camera = new Camera();
    const fx = new Fx(SETTINGS);
    const looks = { player: null as number | null, enemy: null as number | null, back: null as number | null };
    const view = (who: 'player' | 'enemy') => ({ root: new Container(), setHat: () => {}, hatSprite: () => new Container(), gunSprite: () => new Container(), silhouette: (c: number | null) => { looks[who] = c; } });
    const views = { player: view('player'), enemy: view('enemy') };
    views.player.root.x = d.sim.player.x;
    const director = new Director({ sim: d.sim, camera, fx, env: { id: 'town', light: { tint: 0xffffff } }, views, settings: { ...SETTINGS, ...settings }, weapon: weaponById(weapon), backdrop: (c: number | null) => { looks.back = c; } } as unknown as DirectorDeps);
    const frame = (dt = 1 / 60): void => { director.update(dt); d.sim.advance(dt * director.timeScale); camera.update(dt); fx.update(dt * director.timeScale, 0); };
    const kill = (zone: Zone = 'chest'): void => {
      d.sim.begin(); until(d.sim, () => d.sim.phaseT > 1); d.sim.press(); until(d.sim, () => d.sim.phase === 'draw'); d.sim.move(0, -14); until(d.sim, () => d.sim.player.state === 'aiming');
      const y = { head: -205, chest: -152, leg: -60, gun: -170 }[zone as 'head'] ?? -150;
      for (let i = 0; i < 200; i++) { d.sim.move((d.sim.enemy.x - (zone === 'leg' ? 28 : 2) - d.sim.aim.x) * 0.3, (y - d.sim.aim.y) * 0.3); d.sim.advance(1 / 60); }
      d.sim.aim.spread = 0.5; d.sim.release();
    };
    return { ...d, director, camera, fx, looks, views, frame, kill };
  };
  beforeEach(() => { vi.spyOn(console, 'error'); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('always gives everything back, whichever way he shows it', () => {
    for (const f of FINISHERS) for (const distance of [8, 20, 60]) {
      const s = stage({ distance });
      Director.next(f);
      s.kill(f === 'still' ? 'head' : 'chest');
      s.frame();
      expect(s.director.busy, f).toBe(true);
      expect(s.director.playing).toBe(f);
      expect(s.director.timeScale).toBeLessThan(0.6);
      let t = 0;
      for (; s.director.busy && t < 8; t += 1 / 60) { s.frame(); for (const v of [s.camera.x, s.camera.y, s.camera.zoom, s.camera.roll, s.director.timeScale]) expect(Number.isFinite(v)).toBe(true); }
      expect(t, f).toBeLessThan(4.7);
      expect(t, f).toBeGreaterThan(1);
      expect(s.sim.enemy.state).toBe('down');
      for (let i = 0; i < 60; i++) s.frame();
      expect(s.director.timeScale).toBe(1);
      expect(s.looks).toEqual({ player: null, enemy: null, back: null });
      expect(s.views.player.root.scale.x).toBe(1);
      expect(s.views.player.root.x).toBe(s.sim.player.x);
      expect(s.fx.haste).toBe(1);
    }
  });
  it('lets the player cut it short at any moment', () => {
    for (const f of ['panel', 'over', 'lid'] as Finisher[]) for (const at of [0, 0.3, 0.7, 1.2]) {
      const s = stage(); Director.next(f); s.kill();
      for (let t = 0; t <= at; t += 1 / 60) s.frame();
      s.director.skip(); s.director.skip();
      expect(s.director.busy).toBe(false); expect(s.director.timeScale).toBe(1);
      expect(s.looks).toEqual({ player: null, enemy: null, back: null });
    }
  });
  it('does not show the same thing twice in a row', () => {
    let last = '';
    const seen = new Set<string>();
    for (let seed = 1; seed < 30; seed++) { const s = stage({ seed }); s.kill(seed % 3 ? 'chest' : 'head'); s.frame(); const now = s.director.playing as string; expect(now).not.toBe(last); last = now; seen.add(now); }
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });
  it('gives guns with a voice of their own their own ending', () => {
    const of = (weapon: string) => { const all = new Set<string>(); for (let seed = 1; seed < 8; seed++) { const s = stage({ seed }, {}, weapon); s.kill(); s.frame(); all.add(s.director.playing as string); } return all; };
    expect(of('undertaker').has('lid')).toBe(true);
    expect(of('showstopper').has('gala')).toBe(true);
    expect(of('frontier').has('lid')).toBe(false);
  });
  it('keeps it short, or leaves it out, for players who asked', () => {
    const short = stage({}, { finishers: 'short' }); short.kill(); let t = 0; short.frame();
    expect(short.director.busy).toBe(true);
    for (; short.director.busy; t += 1 / 60) short.frame();
    expect(t).toBeLessThan(1.1);
    const off = stage({}, { finishers: 'off' }); off.kill();
    for (let i = 0; i < 120; i++) { off.frame(); expect(off.director.busy).toBe(false); expect(off.director.timeScale).toBe(1); }
  });
  it('gives an ordinary hit no more than a bite', () => {
    const s = stage(); s.kill('leg');
    let slow = 0;
    for (let i = 0; i < 180; i++) { s.frame(); expect(s.director.busy).toBe(false); if (s.director.timeScale < 0.9) slow += 1 / 60; }
    expect(slow).toBeGreaterThan(0.08); expect(slow).toBeLessThan(0.6);
  });
  it('is quiet about the player, and lets go of him too', () => {
    const s = stage({ rules: { harmless: false }, brain: brain({ reaction: 0.1, drawTime: 0.2, aimTime: 0.1, error: 0.5 }) });
    s.sim.begin();
    for (let i = 0; i < 1500 && s.sim.player.state !== 'down'; i++) s.frame();
    expect(s.director.playing).toBe('fallen');
    let t = 0; for (; s.director.busy; t += 1 / 60) s.frame();
    expect(t).toBeLessThan(2.4);
  });
  it('leans in before the signal and lets go at it, and the scene keeps the camera', () => {
    const s = stage({ rules: { wait: [3, 3], harmless: true } });
    s.sim.begin();
    const rest = (): void => s.camera.look(0, -119, 1.1, 2);
    s.camera.cut(0, -119, 1.1);
    let most = 0;
    while (s.sim.phase === 'standoff') { s.director.update(1 / 60); s.sim.advance(1 / 60); rest(); s.camera.update(1 / 60); most = Math.max(most, s.camera.zoom); expect(s.director.busy).toBe(false); }
    expect(most).toBeGreaterThan(1.13); expect(most).toBeLessThan(1.18);
    for (let i = 0; i < 60; i++) { s.director.update(1 / 60); rest(); s.camera.update(1 / 60); }
    expect(s.camera.zoom).toBeCloseTo(1.1, 2); expect(s.camera.roll).toBeCloseTo(0, 3);
  });
  it('changes nothing about the duel itself', () => {
    const run = (watched: boolean) => { const d = duel({ seed: 31, distance: 20 }); if (watched) new Director({ sim: d.sim, camera: new Camera(), fx: new Fx(SETTINGS), env: { id: 'town', light: { tint: 0xffffff } }, views: { player: { root: new Container(), setHat() {}, hatSprite: () => new Container(), gunSprite: () => new Container(), silhouette() {} }, enemy: { root: new Container(), setHat() {}, hatSprite: () => new Container(), gunSprite: () => new Container(), silhouette() {} } }, settings: SETTINGS, weapon: weaponById('frontier'), backdrop() {} } as unknown as DirectorDeps); return runBot(d.sim, AVERAGE_THUMB); };
    expect(run(true)).toEqual(run(false));
  });
});
