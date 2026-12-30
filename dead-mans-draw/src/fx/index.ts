// CONTRACT: smoke, blood, sparks and flying hats. Placeholder until the animation engineer replaces the insides.
// `behind` and `front` are in world space (the scene puts them under and over the duelists); `screen` is in game coordinates.
import { Container, Graphics } from 'pixi.js';
import type { Vec } from '../core/math';
import type { TrickId } from '../types/duel';
import type { Settings } from '../types/profile';
import type { WeaponDef } from '../types/weapons';

interface Bit { g: Container; vx: number; vy: number; gravity: number; life: number; max: number; spin: number; grow: number; floor: boolean }

export class Fx {
  readonly behind = new Container();
  readonly front = new Container();
  readonly screen = new Container();
  private bits: Bit[] = [];
  constructor(private readonly settings: Pick<Settings, 'blood' | 'flashes' | 'quality'>) {}

  private add(g: Container, at: Vec, over: Partial<Bit> = {}): void {
    g.position.set(at.x, at.y);
    this.front.addChild(g);
    this.bits.push({ g, vx: 0, vy: 0, gravity: 0, life: 0.5, max: over.life ?? 0.5, spin: 0, grow: 0, floor: false, ...over });
  }
  /** `angle` is the way the barrel points, radians, world space. */
  muzzle(at: Vec, angle: number, _style: WeaponDef['flash']): void {
    const flash = new Graphics().poly([0, -4, 34, -9, 58, 0, 34, 9, 0, 4]).fill(0xffd27a).circle(8, 0, 10).fill(0xfff3cf);
    flash.rotation = angle;
    this.add(flash, at, { life: 0.07 });
    for (let i = 0; i < 8; i++) this.add(new Graphics().circle(0, 0, 6 + i).fill({ color: 0xe8dcc4, alpha: 0.35 }), at, { vx: Math.cos(angle) * (20 + i * 14), vy: Math.sin(angle) * 40 - 8 * i, life: 0.9 + i * 0.1, grow: 1.6 });
  }
  tracer(from: Vec, to: Vec, flight: number): void { this.add(new Graphics().moveTo(0, 0).lineTo(to.x - from.x, to.y - from.y).stroke({ width: 1.6, color: 0xfff0c4, alpha: 0.8 }), from, { life: flight + 0.05 }); }
  /** `dir` is the way the bullet was travelling. `power` 0-1. */
  blood(at: Vec, dir: number, power: number): void {
    if (this.settings.blood === 'off') return;
    const n = Math.round((this.settings.blood === 'less' ? 5 : 16) * power) + 2;
    for (let i = 0; i < n; i++) { const a = dir + (i / n - 0.5) * 1.5; const v = 90 + ((i * 53) % 170); this.add(new Graphics().circle(0, 0, 1.4 + (i % 4)).fill(0xa3120f), at, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, gravity: 620, life: 0.9, floor: true }); }
  }
  sparks(at: Vec, dir: number): void { for (let i = 0; i < 10; i++) { const a = dir + Math.PI + (i / 10 - 0.5) * 2.4; this.add(new Graphics().rect(0, 0, 6, 1.4).fill(0xffd27a), at, { vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, gravity: 500, life: 0.35, spin: 8 }); } }
  /** Scenery that was hit. */
  debris(at: Vec, what: 'dirt' | 'wood' | 'glass' | 'metal' | 'air'): void { if (what === 'air') return; for (let i = 0; i < 9; i++) this.add(new Graphics().rect(0, 0, 4, 2.4).fill(what === 'dirt' ? 0xa9824f : 0x6b4427), at, { vx: ((i * 37) % 160) - 80, vy: -90 - ((i * 61) % 140), gravity: 640, life: 0.7, spin: 6, floor: true }); }
  /** Throws something that lands and stays. Hats float, revolvers bounce once. */
  toss(thing: Container, at: Vec, vel: Vec, spin: number, kind: 'hat' | 'gun' = 'gun'): void { this.add(thing, at, { vx: vel.x, vy: vel.y, gravity: kind === 'hat' ? 300 : 800, life: 999, spin, floor: true }); }
  dust(at: Vec, amount = 1): void { for (let i = 0; i < 6 * amount; i++) this.add(new Graphics().circle(0, 0, 5 + i).fill({ color: 0xd9bd8b, alpha: 0.3 }), at, { vx: (i - 3) * 22, vy: -14, life: 0.8, grow: 1.4 }); }
  /** Full-screen flash. Skipped when the player asked for none. */
  flash(color: number, alpha: number, seconds: number, w: number, h: number): void {
    if (!this.settings.flashes) return;
    const g = new Graphics().rect(0, 0, w, h).fill(color);
    g.alpha = alpha;
    this.screen.addChild(g);
    this.bits.push({ g, vx: 0, vy: 0, gravity: 0, life: seconds, max: seconds, spin: 0, grow: 0, floor: false });
  }
  /** What a boss does to the player's eyes. The positions move, so they are functions; world space. Optional until drawn. */
  trick?(trick: TrickId, at: { enemy: () => Vec; player: () => Vec }): void;
  /** Between exchanges: everything that floats goes, everything that lies on the ground stays. */
  settle(): void {}
  /** `dt` is duel time (slow motion slows it). */
  update(dt: number, _wind: number): void {
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      if (b.life <= 0) { b.g.destroy({ children: true }); return false; }
      b.vy += b.gravity * dt;
      b.g.x += b.vx * dt;
      b.g.y += b.vy * dt;
      b.g.rotation += b.spin * dt;
      if (b.grow) b.g.scale.set(b.g.scale.x + b.grow * dt);
      if (b.floor && b.g.y > -2 && b.vy > 0) { b.g.y = -2; b.vx = 0; b.vy = 0; b.gravity = 0; b.spin = 0; }
      if (b.max < 100) b.g.alpha = Math.min(1, (b.life / b.max) * 1.6) * (b.g.parent === this.screen ? b.life / b.max : 1);
      return true;
    });
  }
  destroy(): void { for (const c of [this.behind, this.front, this.screen]) c.destroy({ children: true }); this.bits = []; }
}
