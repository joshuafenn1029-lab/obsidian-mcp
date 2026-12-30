/** Dust, snow, rain, smoke: a few dozen sprites that are never thrown away, only sent round again. */
import { Container, Sprite, type Texture } from 'pixi.js';
import { clamp, wander, type Vec } from '../core/math';
import { Rng } from '../core/rng';
import type { Camera } from '../stage/camera';
import { viewport } from '../stage/viewport';
import type { WeatherId } from '../types/common';
import { bits } from './bits';
import type { PlaceData } from './format';

interface Grain { s: Sprite; x: number; y: number; vx: number; vy: number; size: number; a: number; spin: number; seed: number; wind: number; fade: boolean }
/** One sheet of air at its own distance. */
class Air {
  readonly root = new Container();
  readonly grains: Grain[] = [];
  constructor(readonly depth: number, readonly top: number, readonly bottom: number) {}
  add(t: Texture, tint: number, size: number, a: number, over: Partial<Grain> & { glow?: boolean; squash?: number } = {}): Grain {
    const s = new Sprite(t);
    s.anchor.set(0.5);
    s.tint = tint;
    s.alpha = a;
    s.scale.set(size / t.width, (size / t.width) * (over.squash ?? 1));
    if (over.glow) s.blendMode = 'add';
    this.root.addChild(s);
    const g: Grain = { s, x: 0, y: 0, vx: 0, vy: 0, size, a, spin: 0, seed: 0, wind: 0, fade: false, ...over };
    this.grains.push(g);
    return g;
  }
  update(dt: number, t: number, wind: number, camera: Camera): void {
    camera.apply(this.root, this.depth);
    const half = viewport.get().w / 2 / this.root.scale.x + 130;
    const mid = camera.x * this.depth;
    const h = this.bottom - this.top;
    for (const g of this.grains) {
      g.x += (g.vx + g.wind * wind) * dt;
      g.y += g.vy * dt;
      // Out on one side, in on the other.
      if (g.x < mid - half) g.x += half * 2; else if (g.x > mid + half) g.x -= half * 2;
      if (g.y > this.bottom) g.y -= h; else if (g.y < this.top) g.y += h;
      g.s.position.set(g.x, g.y);
      if (g.spin) g.s.rotation += g.spin * dt * (0.4 + Math.abs(wind));
      if (g.fade) g.s.alpha = g.a * (0.65 + 0.35 * wander(t * 0.7, g.seed)) * clamp(Math.min(g.y - this.top, this.bottom - g.y) / (h * 0.22));
    }
  }
}

export class Weather {
  /** Behind the duelists, in front of them, and what lies over everything like light. */
  readonly behind = new Container();
  readonly front = new Container();
  private readonly airs: { air: Air; tick?: (g: Grain, t: number, dt: number) => void }[] = [];
  private readonly rays: Sprite[] = [];
  private weed: { s: Sprite; wait: number; x: number; hop: number; root: Container } | null = null;
  private crows: { s: Sprite; seed: number; root: Container }[] = [];
  private readonly rng = new Rng(17);
  private t = 0;
  constructor(ids: readonly WeatherId[], private readonly data: Pick<PlaceData, 'dust' | 'sun' | 'horizon'>, lamps: Vec[]) {
    const b = bits();
    const { rng } = this;
    const sheet = (front: boolean, depth: number, top: number, bottom: number, tick?: (g: Grain, t: number, dt: number) => void): Air => { const air = new Air(depth, top, bottom); (front ? this.front : this.behind).addChild(air.root); this.airs.push({ air, ...(tick ? { tick } : {}) }); return air; };
    const fill = (air: Air, n: number, make: (i: number) => Grain): void => { for (let i = 0; i < n; i++) { const g = make(i); g.x = rng.range(-620, 620); g.y = rng.range(air.top, air.bottom); g.seed = rng.range(0, 90); } };
    const { dust } = data;
    for (const id of ids) {
      if (id === 'dust') {
        const low = sheet(false, 0.7, -118, 26);
        fill(low, 9, () => low.add(b.mist, dust, rng.range(300, 560), rng.range(0.16, 0.34), { wind: rng.range(26, 60), squash: rng.range(0.5, 0.9), fade: true }));
        const motes = sheet(false, 0.9, -300, 10);
        fill(motes, 24, () => motes.add(b.flake, dust, rng.range(2, 4.4), rng.range(0.3, 0.8), { wind: rng.range(16, 60), vy: rng.range(-7, 7), fade: true, glow: true }));
        const near = sheet(true, 1.2, -40, 90);
        fill(near, 3, () => near.add(b.mist, dust, rng.range(420, 640), 0.15, { wind: rng.range(50, 90), squash: 0.6, fade: true }));
      }
      if (id === 'tumbleweed') { const root = new Container(); const s = new Sprite(b.weed); s.anchor.set(0.5); s.visible = false; root.addChild(s); this.behind.addChild(root); this.weed = { s, wait: rng.range(3, 9), x: 0, hop: 0, root }; }
      if (id === 'embers') { const up = sheet(false, 0.9, -360, 20); fill(up, 26, () => up.add(b.ember, rng.pick([0xffa04a, 0xff7a2e, 0xffc46a]), rng.range(3, 8), rng.range(0.4, 1), { vy: rng.range(-46, -16), wind: rng.range(10, 44), glow: true, fade: true })); const near = sheet(true, 1.15, -300, 60); fill(near, 6, () => near.add(b.ember, 0xffa04a, rng.range(6, 11), 0.7, { vy: rng.range(-60, -26), wind: 50, glow: true, fade: true })); }
      if (id === 'snow') for (const [front, depth, n, lo, hi, a] of [[false, 0.4, 44, 2, 4, 0.75], [false, 0.85, 40, 3.4, 6, 0.9], [true, 1.25, 16, 6, 11, 0.75]] as const) { const air = sheet(front, depth, -420, front ? 90 : 8, (g, t) => { g.s.x += Math.sin(t * 1.3 + g.seed) * 7; }); fill(air, n, () => air.add(b.flake, 0xf4f7ff, rng.range(lo, hi), a, { vy: rng.range(26, 52) * depth + 12, wind: rng.range(26, 66) })); }
      if (id === 'rain') for (const [front, depth, n, a] of [[false, 0.6, 46, 0.3], [true, 1.2, 26, 0.38]] as const) { const air = sheet(front, depth, -440, front ? 100 : 10); fill(air, n, () => { const g = air.add(b.drop, 0xc4d2e6, 8, a, { vy: rng.range(720, 900), vx: -120 }); g.s.scale.set(1, rng.range(0.7, 1.4)); g.s.rotation = 0.14; return g; }); }
      if (id === 'fog') { for (const [front, depth, n, a] of [[false, 0.5, 6, 0.5], [false, 0.85, 5, 0.42], [true, 1.2, 3, 0.2]] as const) { const air = sheet(front, depth, front ? -30 : -128, front ? 100 : 30); fill(air, n, () => air.add(b.mist, dust, rng.range(480, 780), a, { wind: rng.range(10, 26), vx: rng.range(3, 9), squash: 0.8, fade: true })); } }
      if (id === 'leaves') { const air = sheet(false, 0.95, -330, 6, (g, t) => { g.s.scale.y = (g.size / 40) * Math.cos(t * 2.4 + g.seed); }); fill(air, 11, () => air.add(b.leaf, rng.pick([0xffffff, 0xe8c08a, 0xd8d08a]), rng.range(7, 12), 1, { vy: rng.range(18, 40), wind: rng.range(40, 90), spin: rng.range(-2.4, 2.4) })); }
      if (id === 'steam') { const air = sheet(false, 0.75, -210, 24); fill(air, 9, () => air.add(b.puff, dust, rng.range(110, 230), rng.range(0.16, 0.34), { vy: rng.range(-22, -8), wind: rng.range(20, 50), spin: rng.range(-0.2, 0.2), fade: true })); }
      if (id === 'smoke') { const air = sheet(false, 0.8, -330, -120); fill(air, 7, () => air.add(b.mist, dust, rng.range(360, 620), rng.range(0.14, 0.26), { vx: rng.range(-9, 9), wind: 8, squash: 0.55, fade: true })); }
      if (id === 'moths') { const homes = lamps.length ? lamps : [{ x: -330, y: -230 }, { x: 330, y: -230 }]; const air = sheet(false, 1, -420, 40, (g, t) => { const h = homes[Math.floor(g.seed) % homes.length] as Vec; g.s.position.set(h.x + wander(t * 1.6, g.seed) * 44, h.y + wander(t * 1.9, g.seed + 7) * 34); g.s.texture = Math.sin(t * 34 + g.seed) > 0 ? b.moth1 : b.moth2; }); fill(air, 4, () => air.add(b.moth1, 0xffffff, 9, 0.95)); }
      if (id === 'crows') for (let i = 0; i < 3; i++) { const root = new Container(); const s = new Sprite(b.crow1); s.anchor.set(0.5); root.addChild(s); this.behind.addChildAt(root, 0); this.crows.push({ s, seed: i * 2.3 + 1, root }); }
      if (id === 'rays' && data.sun) for (let i = 0; i < 6; i++) { const s = new Sprite(b.ray); s.anchor.set(0.5, 0); s.blendMode = 'add'; s.tint = data.sun.color; this.behind.addChild(s); this.rays.push(s); }
    }
  }
  update(dt: number, wind: number, camera: Camera): void {
    this.t += dt;
    const { t } = this;
    const b = bits();
    for (const { air, tick } of this.airs) { air.update(dt, t, wind, camera); if (tick) for (const g of air.grains) tick(g, t, dt); }
    const { sun } = this.data;
    if (sun && this.rays.length) {
      const probe = this.probe(camera, sun.depth);
      const x = probe.x + sun.x * probe.s;
      const y = probe.y + sun.y * probe.s;
      this.rays.forEach((s, i) => { s.position.set(x, y); s.rotation = ((i + 0.5) / this.rays.length - 0.5) * 2.7 + wander(t * 0.05, i) * 0.09; s.scale.set((1.4 + 0.7 * Math.sin(i * 2.1)) * probe.s, 3.1 * probe.s); s.alpha = clamp(0.1 + 0.075 * wander(t * 0.23, i * 3.1), 0.015, 0.2) * sun.strength; });
    }
    const w = this.weed;
    if (w) {
      camera.apply(w.root, 0.72);
      if (w.wait > 0) { w.wait -= dt * (0.4 + Math.abs(wind)); if (w.wait <= 0) { w.s.visible = true; w.x = -Math.sign(wind || 1) * 760; w.hop = 0; } } else {
        const v = 120 + 260 * Math.abs(wind);
        w.x += Math.sign(wind || 1) * v * dt;
        w.hop += dt * 3.4;
        w.s.rotation += Math.sign(wind || 1) * dt * v * 0.036;
        w.s.position.set(w.x, -54 - Math.abs(Math.sin(w.hop)) * 26 * (0.5 + 0.5 * Math.sin(w.hop * 0.37)));
        w.s.scale.set(0.42);
        w.s.tint = 0xe8d2b8;
        if (Math.abs(w.x) > 800) { w.s.visible = false; w.wait = this.rng.range(9, 24); }
      }
    }
    for (const c of this.crows) {
      camera.apply(c.root, 0.12);
      const a = t * 0.16 + c.seed * 2;
      c.s.position.set(Math.cos(a) * (190 + c.seed * 40), -300 + Math.sin(a) * 34 - c.seed * 12);
      const s = 0.2 + 0.05 * Math.sin(a);
      c.s.scale.set(Math.sin(a) > 0 ? -s : s, s);
      c.s.texture = Math.sin(t * 9 + c.seed * 5) > 0.1 || Math.sin(t * 0.7 + c.seed) > 0.2 ? b.crow1 : b.crow2;
    }
  }
  private readonly dummy = new Container();
  private probe(camera: Camera, depth: number): { x: number; y: number; s: number } { camera.apply(this.dummy, depth); return { x: this.dummy.x, y: this.dummy.y, s: this.dummy.scale.x }; }
  destroy(): void { this.behind.destroy({ children: true }); this.front.destroy({ children: true }); this.dummy.destroy(); }
}
