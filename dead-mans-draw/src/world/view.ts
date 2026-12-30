// CONTRACT: a place to fight in. The pictures are painted by art/ and baked into public/art/env; this moves them.
import { Container, Graphics, Mesh, MeshGeometry, Sprite, type Texture } from 'pixi.js';
import { approach, clamp, wander, type Vec } from '../core/math';
import type { EnvironmentId, SignalId, TimeOfDay } from '../types/common';
import { ENVIRONMENTS } from '../content/world';
import type { Camera } from '../stage/camera';
import { viewport } from '../stage/viewport';
import { DAYLIGHT, type SceneLight } from '../character/view';
import { bits } from './bits';
import type { Mover, PlaceData, PlacePicture, StuffMap } from './format';
import { borrow, giveBack, type Loaded } from './store';
import { Weather } from './weather';

type Struck = 'dirt' | 'wood' | 'glass' | 'metal' | 'air';
const LETTERS: Record<string, Struck> = { w: 'wood', d: 'dirt', g: 'glass', m: 'metal' };
interface Actor { m: Mover; s: Sprite; home: Vec; angle: number; v: number; t: number; seed: number; going: boolean; frame: number }
interface Puff { s: Sprite; vx: number; vy: number; life: number; max: number; grow: number; a: number }

/** The floor. Each row of it moves at its own distance, so ruts and rails keep pointing at the vanishing point. */
class Floor {
  readonly mesh: Mesh<MeshGeometry>;
  private readonly rows: { y: number; depth: number }[] = [];
  private readonly xs: number[] = [];
  private readonly data: Float32Array;
  constructor(texture: Texture, p: PlacePicture, horizon: number) {
    const cols = 7;
    const steps = [0, 0.05, 0.12, 0.2, 0.3, 0.42, 0.55, 0.7, 0.85, 1];
    const uvs: number[] = [];
    const index: number[] = [];
    const ys = [...steps.map((k) => p.y + (0 - p.y) * k), ...[0.25, 0.5, 0.75, 1].map((k) => (p.y + p.h) * k)];
    for (let i = 0; i < cols; i++) this.xs.push(p.x + (p.w * i) / (cols - 1));
    ys.forEach((y, j) => {
      // What lies nearer than the duelists moves faster than they do, but not so fast that its edge comes into view.
      const depth = y <= 0 ? clamp(1 - y / horizon, 0.04, 1) : 1 + (y / -horizon) * 0.4;
      this.rows.push({ y, depth });
      for (let i = 0; i < cols; i++) { uvs.push(i / (cols - 1), (y - p.y) / p.h); if (j && i) { const a = j * cols + i; index.push(a - cols - 1, a - cols, a, a - cols - 1, a, a - 1); } }
    });
    this.data = new Float32Array(ys.length * cols * 2);
    this.mesh = new Mesh({ geometry: new MeshGeometry({ positions: this.data, uvs: new Float32Array(uvs), indices: new Uint32Array(index) }), texture });
  }
  update(camera: Camera, probe: Container): void {
    let i = 0;
    for (const r of this.rows) {
      camera.apply(probe, r.depth);
      const c = Math.cos(probe.rotation) * probe.scale.x;
      const s = Math.sin(probe.rotation) * probe.scale.x;
      for (const x of this.xs) { this.data[i++] = probe.x + x * c - r.y * s; this.data[i++] = probe.y + x * s + r.y * c; }
    }
    const buffer = this.mesh.geometry.getBuffer('aPosition');
    buffer.data = this.data;
    buffer.update();
  }
}

export class EnvironmentView {
  /** Behind the duelists, placed by itself every frame through `update`. */
  readonly back = new Container();
  /** In front of them. */
  readonly front = new Container();
  light: SceneLight = { ...DAYLIGHT };
  /** -1 to 1, for cloth, smoke and dust. */
  wind = 0.3;
  private readonly data: PlaceData | null;
  private readonly layers: { root: Container; depth: number }[] = [];
  private readonly actors: Actor[] = [];
  private readonly puffs: Puff[] = [];
  private readonly air = new Container();
  private readonly frames: { s: Sprite; side: -1 | 1; x: number; y: number; w: number }[] = [];
  private readonly probe = new Container();
  private readonly dark = new Graphics();
  private readonly weather: Weather | null;
  private readonly bloom: Sprite | null = null;
  private floor: Floor | null = null;
  private camera: Camera | null = null;
  private rest = 0;
  private t = 0;
  private dimmed = 0;
  private hushed = 0;
  private calm = 0;
  private gone = false;

  static async load(id: EnvironmentId, time: TimeOfDay, progress?: (done: number) => void): Promise<EnvironmentView> { return new EnvironmentView(id, time, await borrow(id, time, progress)); }
  private constructor(readonly id: EnvironmentId, readonly time: TimeOfDay, private readonly loaded: Loaded) {
    const { data, textures } = loaded;
    this.data = data;
    if (data) { this.light = data.light; this.wind = data.wind; }
    // A place that could not be loaded is still a place: sky, hills, dirt.
    if (!data || !textures.has(data.pictures[0]?.file ?? '')) this.plainSky();
    for (const p of data?.pictures ?? []) {
      const t = textures.get(p.file);
      if (p.floor) { if (t) { this.floor = new Floor(t, p, (data as PlaceData).horizon); this.back.addChild(this.floor.mesh); } else this.plainFloor(); continue; }
      const root = this.layer(p.depth);
      if (!t) continue;
      const s = new Sprite(t);
      s.position.set(p.x, p.y);
      s.setSize(p.w, p.h);
      root.addChild(s);
    }
    if (!data) this.plainFloor();
    const lamps: Vec[] = [];
    (data?.movers ?? []).forEach((m, i) => {
      const t = m.file ? textures.get(m.file) : m.motion === 'glow' || m.motion === 'flash' ? bits().glow : m.motion === 'bird' ? bits().crow0 : m.motion === 'fall' ? bits().glass : bits().puff;
      if (!t) return;
      const s = new Sprite(t);
      s.anchor.set(m.ax, m.ay);
      s.setSize(m.w, m.h);
      s.position.set(m.x, m.y);
      s.alpha = m.alpha ?? 1;
      if (m.color !== undefined) s.tint = m.color;
      if (m.motion === 'glow') { s.blendMode = 'add'; if (m.lamp) lamps.push({ x: m.x, y: m.y }); }
      if (m.motion === 'flash') { s.blendMode = 'add'; s.alpha = 0; }
      if (m.motion === 'smoke' || m.motion === 'puff') s.visible = false;
      const root = this.layer(m.depth);
      if (m.behind) root.addChildAt(s, 0); else root.addChild(s);
      this.actors.push({ m, s, home: { x: s.scale.x, y: s.scale.y }, angle: 0, v: 0, t: 0, seed: i * 3.7 + 1, going: false, frame: 0 });
    });
    this.back.addChild(this.air);
    if (data?.sun) { const s = new Sprite(bits().glow); s.anchor.set(0.5); s.blendMode = 'add'; s.tint = data.sun.color; this.back.addChild(s); this.bloom = s; }
    this.weather = data ? new Weather(data.weather, data, lamps) : null;
    if (this.weather) { this.back.addChild(this.weather.behind); this.front.addChild(this.weather.front); }
    for (const f of data?.frame ?? []) { const t = textures.get(f.file); if (!t) continue; const s = new Sprite(t); s.setSize(f.w, f.h); if (f.side > 0) s.scale.x *= -1; this.front.addChild(s); this.frames.push({ s, side: f.side, x: f.x, y: f.y, w: f.w }); }
    this.dark.alpha = 0;
    this.back.addChild(this.dark);
  }
  /** Things at the same distance share one container, in the order they were painted. */
  private layer(depth: number): Container {
    const last = [...this.layers].reverse().find((l) => l.depth === depth);
    if (last) return last.root;
    const root = new Container();
    this.back.addChild(root);
    this.layers.push({ root, depth });
    return root;
  }
  private plainSky(): void {
    const night = this.time === 'night';
    const c = night ? [0x16203a, 0x22304f, 0x3a4766, 0x25304a] : [0xc9713a, 0xe09a4f, 0xf1c677, 0xa4583a];
    this.layer(0.05).addChild(new Graphics().rect(-1600, -900, 3200, 560).fill(c[0] as number).rect(-1600, -340, 3200, 150).fill(c[1] as number).rect(-1600, -190, 3200, 500).fill(c[2] as number).circle(0, -150, 46).fill(night ? 0xe8ecf2 : 0xfff0c4));
    this.layer(0.35).addChild(new Graphics().poly([-1600, 0, -900, -60, -520, -170, -360, -170, -300, -60, 200, -46, 300, -130, 520, -130, 600, -40, 1600, 0]).fill(c[3] as number));
  }
  private plainFloor(): void { const night = this.time === 'night'; this.layer(1).addChild(new Graphics().rect(-2000, -60, 4000, 760).fill(night ? 0x4b4a58 : 0xb98a55)); }

  update(dt: number, camera: Camera): void {
    this.camera = camera;
    this.t += dt;
    this.calm = approach(this.calm, this.hushed, 3, dt);
    const { t, data } = this;
    const v = viewport.get();
    if (data) this.wind = data.wind * (1 - this.calm * 0.9) * (0.72 + 0.5 * wander(t * 0.33, 2) + 0.18 * wander(t * 1.1, 5));
    for (const l of this.layers) camera.apply(l.root, l.depth);
    this.floor?.update(camera, this.probe);
    for (const a of this.actors) this.act(a, dt);
    this.blow(dt);
    this.weather?.update(dt * (1 - this.calm * 0.55), this.wind * 1.6, camera);
    if (this.bloom && data?.sun) { camera.apply(this.probe, data.sun.depth); const s = this.probe.scale.x; this.bloom.position.set(this.probe.x + data.sun.x * s, this.probe.y + data.sun.y * s); this.bloom.setSize(720 * s); this.bloom.alpha = 0.3 * data.sun.strength * (0.94 + 0.06 * wander(t * 0.8, 1)); }
    if (!this.rest) this.rest = camera.zoom;
    const k = v.h / 390;
    // The frame stays at the edges of the screen and gets out of the way when the camera goes in.
    const away = Math.max(0, camera.zoom / this.rest - 1.12) * 260 * k;
    for (const f of this.frames) { f.s.x = f.side < 0 ? f.x * k - away - camera.x * 0.16 * k : v.w - f.x * k + away - camera.x * 0.16 * k; f.s.y = f.y * k - away * 0.5; const s = f.w * k / f.s.texture.width; f.s.scale.set(s * -f.side, s); }
    if (this.dark.alpha !== this.dimmed || this.dimmed) { this.dark.clear().rect(-40, -40, v.w + 80, v.h + 80).fill(data?.dark ?? 0x0c0a16); this.dark.alpha = this.dimmed * 0.88; }
  }

  private act(a: Actor, dt: number): void {
    const { m, s } = a;
    const { t, wind } = this;
    a.t += dt;
    switch (m.motion) {
      case 'hang': {
        const pull = (m.amount ?? 0.05) * (wind * 1.6 + wander(t * (m.speed ?? 1), a.seed));
        a.v += ((pull - a.angle) * 26 - a.v * 1.15) * dt;
        a.angle += a.v * dt;
        s.rotation = a.angle;
        break;
      }
      case 'spin': a.v = approach(a.v, (m.speed ?? 1) * (0.25 + Math.abs(wind) * 1.6), 0.8, dt); s.rotation += a.v * dt; break;
      case 'glow': { const f = 1 + (m.amount ?? 0.1) * (wander(t * 7.3, a.seed) * 0.6 + wander(t * 2.1, a.seed + 4) * 0.4); s.alpha = (m.alpha ?? 0.5) * f * (m.lamp ? 1 - this.dimmed : 1) * (a.going ? 1 + 1.6 * Math.exp(-a.t * 2.2) : 1); break; }
      case 'flash': s.alpha = a.going ? (m.alpha ?? 1) * Math.exp(-a.t * 3.4) * (a.t < 0.09 || a.t > 0.16 ? 1 : 0.25) : 0; break;
      case 'smoke': { a.v += dt * (m.speed ?? 1); if (a.v > 0.42) { a.v = 0; this.puff(m, (m.amount ?? 1) * 11, -20 - 9 * (m.amount ?? 1), 3.4); } break; }
      case 'puff': if (a.going && a.t < 1.5) { a.v += dt; if (a.v > 0.045) { a.v = 0; this.puff(m, 40, -150 * (m.amount ?? 1), 1.6); } } break;
      case 'bird': if (a.going) {
        const b = bits();
        s.texture = a.t < 0.07 ? b.crow0 : Math.sin(a.t * 30) > 0 ? b.crow1 : b.crow2;
        const up = Math.max(0, a.t - 0.06);
        s.position.set(m.x + up * (m.speed ?? 1) * 150 + up * up * 30 * (m.speed ?? 1), m.y - up * 240 + up * up * 30 - Math.abs(Math.sin(a.t * 15)) * 4);
        s.visible = a.t < 3.4;
      } else if (Math.sin(t * 0.9 + a.seed) > 0.96) s.rotation = 0.08; else s.rotation = approach(s.rotation, 0, 8, dt);
        break;
      case 'fall': if (a.going) {
        const y = m.y + 0.5 * 900 * a.t * a.t;
        const floor = m.amount ?? -30;
        if (y < floor) { s.y = y; s.rotation = a.t * 7; } else if (s.visible) { s.visible = false; for (let i = 0; i < 9; i++) this.shard(m, floor, i); }
      }
        break;
      case 'slam': { const want = a.going ? 0 : 0.62 + 0.3 * wander(t * 0.8, a.seed) * (0.4 + Math.abs(wind)); a.v += ((want - a.angle) * (a.going ? 460 : 12) - a.v * (a.going ? 16 : 2.4)) * dt; a.angle = clamp(a.angle + a.v * dt, 0, 1.3); if (a.angle === 0 && a.v < 0) a.v *= -0.35; s.scale.x = a.home.x * Math.cos(a.angle); s.skew.y = Math.sin(a.angle) * 0.16; break; }
      case 'drift': { const w = 1400; s.x = ((((m.x + t * (m.speed ?? 4) + w) % (w * 2)) + w * 2) % (w * 2)) - w; break; }
    }
  }
  private free(): Puff { let p = this.puffs.find((q) => q.life <= 0); if (!p) { const s = new Sprite(bits().puff); s.anchor.set(0.5); this.air.addChild(s); p = { s, vx: 0, vy: 0, life: 0, max: 1, grow: 0, a: 1 }; this.puffs.push(p); } return p; }
  private puff(m: Mover, vx: number, vy: number, life: number): void {
    const p = this.free();
    const k = 0.7 + 0.6 * Math.abs(wander(this.t * 9.1, 3));
    Object.assign(p, { vx: vx * wander(this.t * 5, 8), vy: vy * k, life, max: life, grow: (m.h / 192) * k, a: m.alpha ?? 0.5 });
    p.s.texture = bits().puff; p.s.tint = m.color ?? 0xffffff; p.s.visible = true; p.s.scale.set((m.w / 192) * k); p.s.position.set(m.x, m.y); p.s.rotation = this.t;
    (this.layer(m.depth)).addChild(p.s);
  }
  private shard(m: Mover, floor: number, i: number): void { const p = this.free(); Object.assign(p, { vx: (i - 4) * 26, vy: -60 - ((i * 37) % 60), life: 0.7, max: 0.7, grow: 0, a: 1 }); p.s.texture = bits().shard; p.s.tint = 0xffffff; p.s.visible = true; p.s.scale.set(0.3); p.s.position.set(m.x, floor); p.s.rotation = i; this.layer(m.depth).addChild(p.s); }
  private blow(dt: number): void {
    for (const p of this.puffs) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; continue; }
      if (p.grow) p.vx += this.wind * 26 * dt; else p.vy += 420 * dt;
      p.s.x += p.vx * dt; p.s.y += p.vy * dt;
      p.s.scale.set(p.s.scale.x + p.grow * dt);
      p.s.rotation += dt * 0.3;
      p.s.alpha = p.a * Math.min(1, (p.life / p.max) * 1.5) * Math.min(1, (p.max - p.life) * 6);
    }
  }

  /** The world reacts to the signal: the bell swings, the crow goes up. */
  signal(which: SignalId = ENVIRONMENTS[this.id].signal): void {
    for (const a of this.actors) {
      if (a.m.on !== which) continue;
      a.going = true;
      a.t = 0;
      if (a.m.motion === 'hang') a.v += 5.2;
    }
  }
  /** Between exchanges: what flew away, fell or slammed is ready for the next signal. */
  settle(): void { for (const a of this.actors) if (a.going) { a.going = false; a.t = 0; a.s.visible = a.m.motion !== 'puff' && a.m.motion !== 'smoke'; a.s.position.set(a.m.x, a.m.y); a.s.rotation = 0; if (a.m.motion === 'bird') a.s.texture = bits().crow0; } }
  /** 0-1: the wind drops and the dust hangs, in the last moment before the signal. */
  hush(amount: number): void { this.hushed = clamp(amount); }
  /** A bullet that missed hits the scenery here. Returns what it struck, for the sound and the splinters. */
  strike(at: Vec): Struck {
    const { data, camera } = this;
    const floor: Struck = ENVIRONMENTS[this.id].indoors ? 'wood' : 'dirt';
    if (at.y > -8 || !data || !camera) return at.y > -8 ? floor : 'air';
    const p = camera.toScreen(at);
    for (const m of [...data.stuff].reverse()) { const what = this.found(m, p, camera); if (what !== 'air') return what; }
    return at.y > data.horizon + 12 ? floor : 'air';
  }
  private found(m: StuffMap, p: Vec, camera: Camera): Struck {
    camera.apply(this.probe, m.depth);
    const x = Math.floor(((p.x - this.probe.x) / this.probe.scale.x - m.x) / m.cell);
    const y = Math.floor(((p.y - this.probe.y) / this.probe.scale.y - m.y) / m.cell);
    return x < 0 || y < 0 || x >= m.w || y >= m.h ? 'air' : LETTERS[m.map[y * m.w + x] as string] ?? 'air';
  }
  /** 0-1: how far the lamps have gone out. */
  dim(amount: number): void { this.dimmed = clamp(amount); }
  destroy(): void {
    if (this.gone) return;
    this.gone = true;
    this.weather?.destroy();
    this.probe.destroy();
    this.back.destroy({ children: true });
    this.front.destroy({ children: true });
    giveBack(this.loaded.key);
  }
}
