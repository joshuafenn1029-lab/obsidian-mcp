// CONTRACT: smoke, blood, sparks and flying hats.
// `behind` and `front` are in world space (the scene puts them under and over the duelists); `screen` is in game coordinates.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { approach, clamp, lerp, type Vec } from '../core/math';
import { Rng } from '../core/rng';
import { viewport } from '../stage/viewport';
import type { TrickId } from '../types/duel';
import type { Settings } from '../types/profile';
import type { WeaponDef } from '../types/weapons';
import { atlas, FLASH_LIGHT, type Art, type FlashStyle } from './atlas';
import { Land, Layer, type Bit } from './bits';
import { Tricks } from './tricks';

const INK = 0x140c10;
const SMOKE = 0xe6dccf;
const LASTS: Record<FlashStyle, number> = { standard: 1, heavy: 1.3, light: 0.85, long: 1, firework: 1.6, grave: 1.9, silver: 1.1 };

interface Fire { t: number; life: number; bloom: Sprite; torn: Sprite; hot: Sprite; halo: Sprite; ground: Sprite; at: Vec; angle: number; style: FlashStyle }
interface Slug { t: number; flight: number; from: Vec; to: Vec; bullet: Sprite; wake: Sprite; trail: Sprite; path: Sprite; live: boolean }
interface Thing { g: Container; hat: boolean; vx: number; vy: number; spin: number; t: number; rest: boolean; bounced: boolean; low: number; turn: number }

/** Puts a picture on a sprite, anchored where it was drawn to be held. */
export function show(s: Sprite, art: Art): Sprite { s.texture = art.tex; s.anchor.set(art.ax, art.ay); return s; }

export class Fx {
  readonly behind = new Container();
  readonly front = new Container();
  readonly screen = new Container();
  /** How fast time runs now, so that things on the glass can keep their own time. Set by the director. */
  pace = 1;
  /** Hats keep moving at this many times the speed of everything else. */
  haste = 1;
  /** Colour of the light here, and of what the ground is made of. */
  ambient = 0xffffff;
  soil = 0xd9bd8b;
  /** Exact seconds until the next bullet lands, if somebody knows better than the clock. */
  nextFlight: number | null = null;

  private readonly art = atlas(true);
  private readonly rng = new Rng(20);
  private readonly fine: boolean;
  private readonly air: Layer;
  private readonly glow: Layer;
  private readonly back: Layer;
  private readonly ground: Layer;
  private readonly shots = new Container();
  private readonly things = new Container();
  private readonly fires: Fire[] = [];
  private readonly slugs: Slug[] = [];
  private tossed: Thing[] = [];
  private readonly smoke: Art[]; private readonly dusts: Art[]; private readonly wisps: Art[]; private readonly drops: Art[]; private readonly stains: Art[]; private readonly bursts: Art[]; private readonly inks: Art[];
  private readonly tricks: Tricks;
  private readonly sheet = new Sprite(Texture.WHITE);
  private readonly rim: Sprite;
  private readonly bars = [new Container(), new Container()];
  private sheetT = 0; private sheetFor = 1; private sheetAlpha = 0;
  private bar = 0; private barWant = 0; private barRate = 6;
  private rimNow = 0; private rimWant = 0;
  private readonly plate = new Container();
  private readonly plateFront = new Container();
  private plateT = -1;
  private plateDir = 1;
  /** How far the strokes of the panel reach; the wide look needs more of them. */
  rays = 2.5;

  constructor(private readonly settings: Pick<Settings, 'blood' | 'flashes' | 'quality'>) {
    this.fine = settings.quality !== 'low';
    const k = this.fine ? 1 : 0.5;
    this.air = new Layer(Math.round(190 * k));
    this.glow = new Layer(Math.round(90 * k), 'add');
    this.back = new Layer(Math.round(60 * k));
    this.ground = new Layer(Math.round(70 * k));
    this.air.onStain = (b) => this.stain(b);
    const some = (name: string, n: number): Art[] => Array.from({ length: n }, (_, i) => this.pic(`${name}.${i}`));
    this.smoke = some('smoke', 4); this.dusts = some('dust', 3); this.wisps = some('wisp', 2); this.drops = some('drop', 3); this.stains = some('stain', 4); this.bursts = some('burst', 2); this.inks = some('ink', 2);
    this.behind.addChild(this.plate, this.ground.root, this.back.root);
    this.front.addChild(this.air.root, this.things, this.shots, this.glow.root, this.plateFront);
    for (let i = 0; i < 3; i++) this.fires.push(this.fire());
    for (let i = 0; i < 4; i++) this.slugs.push(this.slug());
    this.rim = show(new Sprite(), this.pic('edges'));
    this.rim.anchor.set(0); this.rim.visible = this.sheet.visible = false;
    this.tricks = new Tricks({ pic: (n) => this.pic(n), air: this.air, glow: this.glow, back: this.back, rng: this.rng, flashes: settings.flashes, front: this.front, screen: this.screen, soil: () => this.soil, puff: (x, y, size, life) => this.puff(this.air, x, y, size, life) });
    this.screen.addChild(this.rim, this.sheet, ...this.bars);
    for (const [i, bar] of this.bars.entries()) {
      const solid = new Sprite(Texture.WHITE);
      solid.tint = INK; solid.label = 'solid';
      const edge = show(new Sprite(), this.pic('brush'));
      edge.tint = INK; edge.label = 'edge';
      if (i === 0) edge.scale.y = -1;
      bar.addChild(solid, edge); bar.visible = false;
    }
    this.buildPlate();
  }
  private pic(name: string): Art { return this.art.get(name) as Art; }
  /** Particles alive right now. */
  get count(): number { return this.air.alive + this.glow.alive + this.back.alive + this.ground.alive; }

  /* ----------------------------------------------------------------- gunfire */

  private fire(): Fire {
    const f: Fire = { t: 9, life: 0, bloom: new Sprite(), torn: new Sprite(), hot: show(new Sprite(), this.pic('glow')), halo: show(new Sprite(), this.pic('glow')), ground: show(new Sprite(), this.pic('glow')), at: { x: 0, y: 0 }, angle: 0, style: 'standard' };
    f.halo.blendMode = f.hot.blendMode = f.ground.blendMode = 'add';
    for (const s of [f.ground, f.halo, f.torn, f.bloom, f.hot]) { s.visible = false; this.shots.addChild(s); }
    return f;
  }
  /** `angle` is the way the barrel points, radians, world space. */
  muzzle(at: Vec, angle: number, style: WeaponDef['flash']): void {
    const f = this.fires.reduce((a, b) => (b.t > a.t ? b : a));
    f.t = 0; f.life = 0.066 * LASTS[style]; f.at = { x: at.x, y: at.y }; f.angle = angle; f.style = style;
    show(f.bloom, this.pic(`flash.${style}.0`)); show(f.torn, this.pic(`flash.${style}.1`));
    const light = FLASH_LIGHT[style];
    const { rng } = this;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const much = (style === 'heavy' ? 1.5 : style === 'light' ? 0.65 : 1) * (this.fine ? 1 : 0.6);
    // The jet: thrown out fast, stopped by the air, and there it hangs.
    for (let i = 0; i < 11 * much; i++) {
      const a = angle + rng.normal(0, 0.15);
      const v = rng.range(130, 560);
      const b = this.puff(i % 4 ? this.air : this.back, at.x + cos * 6, at.y + sin * 6, rng.range(0.42, 0.8) * (0.7 + v / 900), rng.range(1.5, 3));
      b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.drag = 7.5; b.from = 0.1; b.lit = light; b.litFor = 0.16; b.alpha = 0.62;
      if (style === 'grave') { b.gravity = 26; b.tint = 0xb9c9be; }
    }
    // What stays around the hand, and the breath out of the gap behind the cylinder.
    for (let i = 0; i < 4 * much; i++) { const b = this.puff(this.air, at.x - cos * rng.range(0, 20), at.y - sin * 10 - 4, rng.range(0.5, 0.95), rng.range(2.4, 4)); b.vx = cos * rng.range(4, 30); b.vy = rng.range(-20, -5); b.drag = 1.5; b.from = 0.2; b.alpha = 0.42; b.age = -rng.range(0, 0.12); b.lit = light; b.litFor = 0.1; }
    for (const side of [-1, 1]) for (let i = 0; i < 2; i++) { const b = this.puff(this.air, at.x - cos * 27, at.y - sin * 27, 0.24, 0.7); b.vx = -sin * side * rng.range(90, 190); b.vy = cos * side * rng.range(90, 190) - 20; b.drag = 9; b.from = 0.06; b.lit = light; b.litFor = 0.12; }
    for (let i = 0; i < 2; i++) { const b = this.air.spawn(rng.pick(this.wisps), at.x - cos * 3, at.y - 2, rng.range(1.8, 2.6)); b.age = -0.14 - i * 0.24; b.vy = -17; b.vx = rng.range(-3, 5); b.from = 0.35; b.to = 1; b.alpha = 0.55; b.fadeIn = 0.25; b.fadeOut = 0.6; b.air = 0.7; b.tint = SMOKE; }
    // Powder that did not burn in the barrel.
    const showy = style === 'firework';
    const colors = showy ? [0xffe583, 0xf0705a, 0x86d3c0, 0xfff6dc] : [light, 0xffe9b0];
    for (let i = 0; i < (showy ? 38 : 13) * much; i++) {
      const a = angle + rng.normal(0, showy ? 0.75 : 0.26);
      const v = rng.range(160, showy ? 520 : 760);
      const b = this.glow.spawn(this.pic(i % 3 ? 'spark' : 'ember'), at.x + cos * 14, at.y + sin * 14, rng.range(0.16, showy ? 1.1 : 0.42));
      b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v - (showy ? 60 : 0); b.drag = showy ? 2.6 : 4; b.gravity = 360; b.dart = 1 / 420; b.from = 0.8; b.to = 0.35; b.tint = rng.pick(colors); b.floor = rng.range(-2, 8); b.land = Land.die;
    }
  }
  private burn(f: Fire, dt: number): void {
    f.t += dt;
    const u = f.t / f.life;
    const on = u < 1;
    f.bloom.visible = on && u < 0.62; f.torn.visible = on && u > 0.44; f.hot.visible = on && u < 0.5; f.halo.visible = f.ground.visible = u < 1.35;
    if (u >= 1.35) return;
    // Blown forward by its own breath, so it leaves the gun behind when the gun jumps.
    const x = f.at.x + Math.cos(f.angle) * f.t * 170;
    const y = f.at.y + Math.sin(f.angle) * f.t * 170;
    const grow = u < 0.16 ? lerp(0.5, 1, u / 0.16) : 1 + (u - 0.16) * 0.2;
    const unit = this.pic(`flash.${f.style}.0`).unit;
    for (const s of [f.bloom, f.torn, f.hot, f.halo]) s.position.set(x, y);
    f.bloom.rotation = f.torn.rotation = f.angle;
    // Barrels point left too; the drawing is only ever turned, so its top goes with it.
    const flip = Math.cos(f.angle) < 0 ? -1 : 1;
    f.bloom.scale.set(unit * grow, unit * grow * flip); f.torn.scale.set(unit * (0.94 + u * 0.34), unit * (0.94 + u * 0.34) * flip);
    f.bloom.alpha = clamp((0.62 - u) / 0.14); f.torn.alpha = clamp((u - 0.44) / 0.1) * clamp((1 - u) / 0.4);
    const tint = FLASH_LIGHT[f.style];
    const glow = this.pic('glow').unit;
    const soft = this.settings.flashes ? 1 : 0.4;
    const fade = clamp(1 - u / 1.35);
    f.hot.scale.set(glow * 0.7); f.hot.alpha = 0.75 * clamp(1 - u * 2);
    f.halo.tint = f.ground.tint = tint;
    f.halo.scale.set(glow * (3.4 + u * 1.4)); f.halo.alpha = 0.6 * fade * soft;
    f.ground.position.set(x + Math.cos(f.angle) * 46, 3); f.ground.scale.set(glow * 4.6, glow * 0.5); f.ground.alpha = 0.7 * fade * soft;
  }

  private slug(): Slug {
    const s: Slug = { t: 9, flight: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, bullet: show(new Sprite(), this.pic('bullet')), wake: show(new Sprite(), this.pic('wake')), trail: show(new Sprite(), this.pic('trail')), path: show(new Sprite(), this.pic('trail')), live: false };
    s.trail.anchor.set(1, 0.5); s.path.anchor.set(1, 0.5); s.trail.blendMode = 'add'; s.path.tint = SMOKE;
    for (const g of [s.path, s.trail, s.wake, s.bullet]) { g.visible = false; this.shots.addChild(g); }
    return s;
  }
  tracer(from: Vec, to: Vec, flight: number): void {
    const s = this.slugs.reduce((a, b) => (b.t / b.flight > a.t / a.flight ? b : a));
    // The simulation lands bullets on whole steps.
    s.flight = this.nextFlight ?? Math.ceil(flight * 120 - 1e-6) / 120; this.nextFlight = null;
    s.t = 0; s.from = { x: from.x, y: from.y }; s.to = { x: to.x, y: to.y }; s.live = true;
  }
  private fly(s: Slug, dt: number): void {
    if (!s.live) return;
    s.t += dt;
    const p = clamp(s.t / s.flight);
    const after = Math.max(0, s.t - s.flight);
    const [dx, dy] = [s.to.x - s.from.x, s.to.y - s.from.y];
    const far = Math.hypot(dx, dy) || 1;
    const x = s.from.x + dx * p;
    const y = s.from.y + dy * p;
    const turn = Math.atan2(dy, dx);
    const slow = clamp((0.4 - this.pace) / 0.3);
    s.bullet.visible = s.wake.visible = s.trail.visible = p < 1;
    for (const g of [s.bullet, s.wake, s.trail, s.path]) { g.position.set(x, y); g.rotation = turn; }
    const step = (far / s.flight) * Math.max(dt, 0.0003);
    const { unit } = this.pic('bullet');
    s.bullet.scale.set(unit * 1.25); s.bullet.alpha = 0.35 + slow * 0.65; s.bullet.tint = this.ambient;
    s.wake.scale.set(this.pic('wake').unit * (0.7 + p * 0.35)); s.wake.alpha = slow * 0.62;
    const long = Math.min(far * p, clamp(step * 2.4, 46, 240));
    s.trail.scale.set((long / 120) * this.pic('trail').unit, this.pic('trail').unit * lerp(1, 0.55, slow)); s.trail.alpha = lerp(0.95, 0.5, slow); s.trail.tint = 0xffe6b0;
    s.path.visible = after < 0.3; s.path.scale.set((far * p) / 120 * this.pic('trail').unit, this.pic('trail').unit * 0.7); s.path.alpha = 0.2 * (1 - after / 0.3);
    if (after >= 0.3) s.live = false;
  }

  /* ------------------------------------------------------------------ bodies */

  /** `dir` is the way the bullet was travelling. `power` 0-1. */
  blood(at: Vec, dir: number, power: number): void {
    const { rng } = this;
    const { blood } = this.settings;
    if (blood === 'off') { for (let i = 0; i < 4; i++) { const b = this.dusty(this.air, at.x, at.y, 0.3, 0.5); b.tint = 0xcbb99a; b.vx = Math.cos(dir) * rng.range(20, 120); b.vy = rng.range(-50, 20); b.drag = 5; } return; }
    const less = blood === 'less';
    const k = less ? 0.4 : 1;
    const out = { x: at.x + Math.cos(dir) * 9, y: at.y + Math.sin(dir) * 9 };
    const splash = this.air.spawn(rng.pick(this.bursts), out.x, out.y, 0.13);
    splash.rot = dir; splash.from = 0.25; splash.to = (0.62 + power * 0.34) * (less ? 0.6 : 1); splash.grow = 0.055; splash.fadeOut = 0.62;
    for (let i = 0; i < (8 + 24 * power) * k * (this.fine ? 1 : 0.6); i++) {
      const back = i % 7 === 0;
      const a = dir + (back ? Math.PI : 0) + rng.normal(0, back ? 0.6 : 0.3);
      const v = rng.range(70, back ? 160 : 470) * (0.6 + power * 0.4);
      const b = this.air.spawn(this.drops[v > 260 ? 1 : i % 2 ? 0 : 2]!, out.x, out.y, 2.5);
      b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v - rng.range(10, 130); b.gravity = 940; b.drag = 0.7; b.dart = 1 / 330; b.from = b.to = rng.range(0.28, 0.85); b.size = b.to; b.fadeOut = 0; b.floor = rng.range(-3, 13); b.land = Land.stain;
    }
    if (!less) for (let i = 0; i < 5 * power; i++) { const b = this.puff(this.air, out.x, out.y, rng.range(0.3, 0.6), rng.range(0.3, 0.55)); b.vx = Math.cos(dir) * rng.range(60, 260); b.vy = Math.sin(dir) * 100 + rng.range(-40, 30); b.drag = 6; b.from = 0.12; b.tint = 0x4a0a0b; b.alpha = 0.34; b.air = 0.2; }
  }
  private stain(b: Bit): void {
    const s = this.ground.spawn(this.stains[Math.min(3, Math.floor(b.size * 3 + this.rng.next() * 1.6))]!, b.x, b.floor, 1e9);
    s.resting = true; s.fadeOut = 0; s.from = 0.3; s.to = this.rng.range(0.55, 0.95); s.grow = 0.07; s.alpha = 0.92;
    if (b.vx < 0) s.rot = Math.PI;
  }
  /** Spreads slowly under somebody who will not need it any more. */
  pool(x: number, size = 1): void {
    const { blood } = this.settings;
    if (blood === 'off') return;
    const b = this.ground.spawn(this.pic('pool'), x, 5, 1e9);
    b.resting = true; b.fadeOut = 0; b.from = 0.08; b.to = size * (blood === 'less' ? 0.5 : 1); b.grow = 3.4; b.age = -0.25;
  }
  sparks(at: Vec, dir: number): void {
    const { rng } = this;
    const star = this.glow.spawn(this.pic('glint'), at.x, at.y, 0.11); star.rot = rng.range(0, 1); star.from = 0.55; star.to = 0.2; star.tint = 0xffe9b0;
    for (let i = 0; i < (this.fine ? 22 : 12); i++) { const a = dir + Math.PI + rng.normal(0, 0.85); const v = rng.range(110, 520); const b = this.glow.spawn(this.pic('spark'), at.x, at.y, rng.range(0.18, 0.6)); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v - 70; b.gravity = 820; b.drag = 1.4; b.dart = 1 / 330; b.from = 1; b.to = 0.4; b.tint = i % 3 ? 0xffc35a : 0xfff0c4; b.floor = rng.range(-2, 8); b.land = Land.bounce; }
    for (let i = 0; i < 2; i++) { const b = this.puff(this.air, at.x, at.y, 0.3, 0.8); b.vx = rng.range(-30, 30); b.vy = -20; b.from = 0.08; b.alpha = 0.4; }
  }
  /** Scenery that was hit. */
  debris(at: Vec, what: 'dirt' | 'wood' | 'glass' | 'metal' | 'air'): void {
    if (what === 'air') return;
    if (what === 'metal') { this.sparks(at, at.x > 0 ? 0 : Math.PI); return; }
    const { rng } = this;
    const name = what === 'dirt' ? 'clod' : what;
    const low = what === 'dirt' ? at.y : 4;
    for (let i = 0; i < (what === 'glass' ? 14 : 11); i++) {
      const b = this.air.spawn(this.pic(`${name}.${i % 3}`), at.x + rng.range(-4, 4), at.y, rng.range(1.1, 2));
      b.vx = rng.normal(0, 90); b.vy = -rng.range(70, what === 'dirt' ? 330 : 200); b.gravity = 860; b.spin = rng.range(-14, 14); b.rot = rng.range(0, 6); b.from = b.to = rng.range(0.6, 1.25); b.fadeOut = 0.25; b.floor = low + rng.range(0, 9); b.land = Land.bounce;
      if (what === 'dirt') b.tint = this.soil;
    }
    for (let i = 0; i < (what === 'dirt' ? 8 : 4); i++) { const b = this.dusty(this.air, at.x + rng.range(-5, 5), at.y - 3, rng.range(0.35, 0.7), rng.range(0.7, 1.4)); b.vx = rng.normal(0, 26); b.vy = -rng.range(20, what === 'dirt' ? 150 : 50); b.drag = 3; if (what !== 'dirt') b.tint = 0xcdbfa8; }
  }
  /** Throws something that lands and stays. Hats float, revolvers bounce once. */
  toss(thing: Container, at: Vec, vel: Vec, spin: number, kind: 'hat' | 'gun' = 'gun'): void {
    const b = thing.getLocalBounds();
    thing.position.set(at.x, at.y);
    this.things.addChild(thing);
    const hat = kind === 'hat';
    // A hat ends on its brim. A revolver lies on its butt and its muzzle.
    this.tossed.push({ g: thing, hat, vx: vel.x, vy: vel.y, spin, t: 0, rest: false, bounced: false, low: hat ? b.maxY * Math.abs(thing.scale.y) : 5, turn: hat ? 0 : 0.3 * Math.sign(thing.scale.x || 1) });
  }
  private tumble(o: Thing, dt: number): void {
    if (o.rest) return;
    o.t += dt;
    const { g } = o;
    if (o.hat) {
      // Up like a stone, down like a leaf.
      o.vy += (o.vy < 0 ? 520 : 250) * dt;
      if (o.vy > 74) o.vy = approach(o.vy, 74, 7, dt);
      o.vx = approach(o.vx, 0, 0.75, dt);
      const falling = clamp(o.vy / 60);
      g.x += (o.vx + Math.cos(o.t * 3.3) * 34 * falling) * dt;
      o.spin = approach(o.spin, 0, 0.8, dt);
      g.rotation += o.spin * dt;
      const level = Math.round(g.rotation / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(o.spin) < 3.4) g.rotation = approach(g.rotation, level + Math.sin(o.t * 3.3) * 0.36 * falling, 2.6, dt);
    } else { o.vy += 1050 * dt; g.x += o.vx * dt; g.rotation += o.spin * dt; }
    g.y += o.vy * dt;
    const floor = 5 - o.low;
    if (g.y < floor || o.vy < 0) return;
    g.y = floor;
    if (!o.hat && !o.bounced) { o.bounced = true; o.vy = -Math.min(190, o.vy * 0.34); o.vx *= 0.55; o.spin *= -0.35; this.dust({ x: g.x, y: 3 }, 0.4); return; }
    o.rest = true;
    const near = (a: number): number => Math.round((g.rotation - a) / (Math.PI * 2)) * Math.PI * 2 + a;
    g.rotation = near(o.turn);
    this.dust({ x: g.x, y: 3 }, 0.3);
  }
  dust(at: Vec, amount = 1): void {
    const { rng } = this;
    for (let i = 0; i < 9 * amount; i++) {
      const side = i % 2 ? 1 : -1;
      const b = this.dusty(i % 3 ? this.back : this.air, at.x + rng.range(-16, 16) * amount, Math.min(at.y, 4) - rng.range(0, 5), rng.range(0.4, 0.85) * (0.6 + amount * 0.4), rng.range(0.8, 1.9));
      b.vx = side * rng.range(16, 120) * (0.6 + amount * 0.4); b.vy = -rng.range(6, 46); b.drag = 3.2; b.alpha = i % 3 ? 0.6 : 0.36;
    }
    for (let i = 0; i < 4 * amount; i++) { const b = this.air.spawn(this.pic(`clod.${i % 3}`), at.x + rng.range(-14, 14), at.y, 0.9); b.vx = rng.normal(0, 70); b.vy = -rng.range(40, 150); b.gravity = 760; b.spin = 8; b.from = b.to = rng.range(0.3, 0.7); b.tint = this.soil; b.floor = at.y + 6; b.land = Land.bounce; }
  }
  private puff(layer: Layer, x: number, y: number, size: number, life: number): Bit { const b = layer.spawn(this.rng.pick(this.smoke), x, y, life); b.rot = this.rng.range(-0.5, 0.5); b.spin = this.rng.range(-0.25, 0.25); b.from = size * 0.3; b.to = size; b.alpha = 0.55; b.fadeOut = 0.72; b.air = 1; b.tint = SMOKE; return b; }
  private dusty(layer: Layer, x: number, y: number, size: number, life: number): Bit { const b = layer.spawn(this.rng.pick(this.dusts), x, y, life); b.from = size * 0.3; b.to = size; b.alpha = 0.55; b.fadeOut = 0.75; b.air = 0.6; b.tint = this.soil; return b; }

  /* --------------------------------------------------------------- the glass */

  /** Full-screen flash. Skipped when the player asked for none. */
  flash(color: number, alpha: number, seconds: number, w: number, h: number): void {
    if (!this.settings.flashes) return;
    this.sheet.tint = color; this.sheet.width = w; this.sheet.height = h; this.sheet.visible = true;
    this.sheetT = 0; this.sheetFor = seconds; this.sheetAlpha = alpha;
  }
  /** How much of the picture the black bars take, 0-0.5 each. */
  letterbox(share: number, rate = 6): void { this.barWant = share; this.barRate = rate; }
  /** Darkness, or a colour, closing in from the edges. */
  edges(color: number, alpha: number): void { this.rim.tint = color; this.rimWant = alpha; }
  /** What a boss does to the player's eyes. The positions move, so they are functions; world space. */
  trick(trick: TrickId, at: { enemy: () => Vec; player: () => Vec }): void { this.tricks.play(trick, at); }
  /** The card that is turned next: 'Ace', 'King', 'Queen', 'Jack' or 'Two'. */
  deal(name: string): void { this.tricks.deal(name); }
  /** The gun that glittered has been fired, or is on the ground. */
  quench(): void { this.tricks.quench(); }

  /* --------------------------------------------------------------- the panel */

  private readonly inkSprite = new Sprite();
  private readonly raySprite = new Sprite();
  private readonly hole = new Sprite();
  private readonly line = new Sprite();
  private buildPlate(): void {
    show(this.raySprite, this.pic('rays')).tint = 0x7a0d0c;
    show(this.hole, this.pic('glint')).tint = 0xf4ead2;
    show(this.line, this.pic('trail')).tint = 0xf4ead2;
    this.line.anchor.set(1, 0.5);
    const floor = new Graphics().rect(-1500, 20, 3000, 700).fill(INK);
    this.plate.addChild(this.raySprite, this.inkSprite, floor);
    for (let i = -2; i <= 2; i++) { const b = show(new Sprite(), this.pic('brush')); b.tint = INK; b.position.set(i * 520, 4); b.scale.set(this.pic('brush').unit * (i % 2 ? -1 : 1), this.pic('brush').unit); this.plate.addChild(b); }
    this.plateFront.addChild(this.line, this.hole);
    this.plate.visible = this.plateFront.visible = false;
  }
  /** The finishing panel: everything that is not a man becomes ink, and all lines run to the wound. `null` ends it. */
  panel(at: Vec | null, dir = 0, from: Vec | null = null): void {
    const on = at !== null;
    this.plate.visible = this.plateFront.visible = on;
    this.air.root.tint = this.things.tint = this.back.root.tint = on ? INK : 0xffffff;
    this.air.root.alpha = on ? 0.9 : 1;
    this.ground.root.visible = this.glow.root.visible = this.shots.visible = !on;
    this.plateT = on ? 0 : -1;
    this.rays = 2.5;
    if (!at) return;
    show(this.inkSprite, this.rng.pick(this.inks)).tint = INK;
    this.plateDir = Math.cos(dir) < 0 ? -1 : 1;
    this.raySprite.position.set(at.x, at.y); this.inkSprite.position.set(at.x, at.y); this.inkSprite.rotation = dir;
    this.hole.position.set(at.x, at.y); this.hole.rotation = 0.4;
    this.line.position.set(at.x, at.y); this.line.rotation = dir;
    const far = from ? Math.hypot(at.x - from.x, at.y - from.y) : 600;
    this.line.scale.set(((far + 40) / 120) * this.pic('trail').unit, this.pic('trail').unit * 0.95);
  }
  private print(dt: number): void {
    if (this.plateT < 0) return;
    this.plateT += dt;
    const t = this.plateT;
    const quick = 1 - (1 - clamp(t / 0.1)) ** 3;
    const ink = this.pic('ink.0').unit * (0.25 + quick * 0.95 + t * 0.16);
    this.inkSprite.scale.set(ink, ink * this.plateDir);
    this.raySprite.scale.set(this.pic('rays').unit * (this.rays + t * 0.5)); this.raySprite.rotation = t * 0.03;
    this.hole.scale.set(this.pic('glint').unit * (t < 0.07 ? 0.95 : 0.25 + 0.03 * Math.sin(t * 40)));
    this.line.alpha = clamp(1 - t / 0.34);
  }

  /* ---------------------------------------------------------------- the clock */

  /** Between exchanges: everything that floats goes, everything that lies on the ground stays. */
  settle(): void { this.air.thin(); this.back.thin(); this.glow.thin(); this.tricks.end(); }

  /** `dt` is duel time (slow motion slows it). */
  update(dt: number, wind: number): void {
    const real = Math.min(0.05, this.pace > 0.01 ? dt / this.pace : 1 / 60);
    for (const f of this.fires) if (f.t < 9) this.burn(f, dt);
    for (const s of this.slugs) this.fly(s, dt);
    this.tricks.update(dt, real);
    this.air.update(dt, wind, this.ambient);
    this.back.update(dt, wind, this.ambient);
    this.glow.update(dt, wind, 0xffffff);
    this.ground.update(dt, 0, this.ambient);
    for (const o of this.tossed) { this.tumble(o, o.hat ? dt * this.haste : dt); if (this.plateT < 0) o.g.tint = this.ambient; }
    this.print(real);
    this.glass(real);
  }
  private glass(dt: number): void {
    const { w, h } = viewport.get();
    if (this.sheet.visible) { this.sheetT += dt; const k = 1 - this.sheetT / this.sheetFor; this.sheet.alpha = this.sheetAlpha * Math.max(0, k); this.sheet.visible = k > 0; }
    this.rimNow = approach(this.rimNow, this.rimWant, 7, dt);
    this.rim.visible = this.rimNow > 0.01;
    if (this.rim.visible) { this.rim.width = w; this.rim.height = h; this.rim.alpha = this.rimNow; }
    this.bar = approach(this.bar, this.barWant, this.barRate, dt);
    const tall = this.bar * h;
    for (const [i, bar] of this.bars.entries()) {
      bar.visible = tall > 0.7;
      if (!bar.visible) continue;
      const [solid, edge] = bar.children as [Sprite, Sprite];
      solid.width = w; solid.height = tall; solid.y = i === 0 ? 0 : h - tall;
      const k = (w / 600) * this.pic('brush').unit;
      // Torn by hand, like everything printed here.
      edge.scale.set(k, (i === 0 ? -1 : 1) * this.pic('brush').unit * 0.55);
      edge.position.set(w / 2, i === 0 ? tall - 2 : h - tall + 2);
    }
  }
  destroy(): void { this.tricks.end(); for (const c of [this.behind, this.front, this.screen]) c.destroy({ children: true }); this.tossed = []; }
}
