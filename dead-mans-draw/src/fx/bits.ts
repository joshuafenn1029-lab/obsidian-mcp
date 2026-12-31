/** Particles: made once, used for ever. Nothing here allocates while a duel is running. */
import { Container, Sprite, Texture } from 'pixi.js';
import { clamp, wander } from '../core/math';
import type { Art } from './atlas';

export const times = (a: number, b: number): number => ((((a >> 16) & 255) * ((b >> 16) & 255) / 255) << 16) | ((((a >> 8) & 255) * ((b >> 8) & 255) / 255) << 8) | ((a & 255) * (b & 255) / 255);
export const between = (a: number, b: number, t: number): number => {
  const k = clamp(t);
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * k;
  const g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * k;
  const l = (a & 255) + ((b & 255) - (a & 255)) * k;
  return (r << 16) | (g << 8) | l;
};

/** What happens when a falling thing reaches its floor. */
export const Land = { through: 0, die: 1, bounce: 2, stain: 3 } as const;
export type Land = (typeof Land)[keyof typeof Land];

export class Bit {
  alive = false;
  x = 0; y = 0; vx = 0; vy = 0;
  /** Share of the speed lost per second. */
  drag = 0;
  gravity = 0;
  rot = 0; spin = 0;
  /** Below zero: has not begun yet. */
  age = 0;
  life = 1;
  from = 1; to = 1;
  /** Seconds it takes to grow from one to the other. */
  grow = 1;
  /** Height as a fraction of width. */
  flat = 1;
  alpha = 1;
  /** Fractions of its life spent appearing and going. */
  fadeIn = 0; fadeOut = 0.4;
  /** 0-1: how much the wind and the eddies in it carry it about. */
  air = 0;
  floor = 1e9;
  land: Land = Land.through;
  /** Points the way it flies, and stretches with its speed. */
  dart = 0;
  tint = 0xffffff;
  /** Colour of the light that falls on it at first, and for how long. */
  lit = 0xffffff; litFor = 0;
  /** Its own light: the dark does not touch it. */
  bright = false;
  seed = 0;
  size = 1;
  unit = 1;
  resting = false;
  constructor(readonly sprite: Sprite) {}
}

export class Layer {
  readonly root = new Container();
  /** How many are in use. */
  alive = 0;
  private readonly bits: Bit[] = [];
  private next = 0;
  /** Set by the owner: what becomes of a drop that has landed. */
  onStain: ((b: Bit) => void) | null = null;

  constructor(size: number, private readonly blend: 'normal' | 'add' = 'normal') {
    for (let i = 0; i < size; i++) {
      const sprite = new Sprite(Texture.EMPTY);
      sprite.visible = false;
      sprite.blendMode = blend;
      this.root.addChild(sprite);
      this.bits.push(new Bit(sprite));
    }
  }

  /** The oldest one makes room when all are in use. */
  spawn(art: Art, x: number, y: number, life: number): Bit {
    const b = this.bits[this.next] as Bit;
    this.next = (this.next + 1) % this.bits.length;
    if (!b.alive) this.alive += 1;
    b.alive = true;
    b.x = x; b.y = y; b.vx = b.vy = 0;
    b.drag = b.gravity = b.rot = b.spin = b.age = b.air = b.fadeIn = b.litFor = b.dart = 0;
    b.life = b.grow = life;
    b.from = b.to = b.flat = b.alpha = b.size = 1;
    b.fadeOut = 0.4;
    b.floor = 1e9;
    b.land = Land.through;
    b.tint = b.lit = 0xffffff;
    b.bright = this.blend === 'add';
    b.resting = false;
    b.seed = (b.seed * 1.7 + x * 0.13 + 3.1) % 97;
    b.unit = art.unit;
    b.sprite.texture = art.tex;
    b.sprite.anchor.set(art.ax, art.ay);
    b.sprite.visible = false;
    return b;
  }

  /** `ambient` is the colour of the light in this place. */
  update(dt: number, wind: number, ambient: number): void {
    if (!this.alive) return;
    for (const b of this.bits) {
      if (!b.alive) continue;
      b.age += dt;
      if (b.age < 0) continue;
      if (b.age >= b.life) { this.kill(b); continue; }
      if (!b.resting) {
        if (b.drag) { const f = Math.exp(-b.drag * dt); b.vx *= f; b.vy *= f; }
        b.vy += b.gravity * dt;
        let dx = b.vx;
        let dy = b.vy;
        if (b.air) {
          dx += (wind * 30 + wander(b.age * 1.3 + b.seed, b.seed) * 15) * b.air;
          dy += (wander(b.age * 1.1 + b.seed * 2, b.seed + 7) * 10 - 7) * b.air;
        }
        b.x += dx * dt;
        b.y += dy * dt;
        b.rot += b.spin * dt;
        if (b.y >= b.floor && b.vy > 0) this.hit(b);
        if (!b.alive) continue;
      }
      const t = b.grow > 0 ? Math.min(1, b.age / b.grow) : 1;
      const size = b.from + (b.to - b.from) * (1 - (1 - t) * (1 - t));
      const { sprite } = b;
      let long = size;
      if (b.dart && !b.resting) {
        const v = Math.hypot(b.vx, b.vy);
        b.rot = Math.atan2(b.vy, b.vx);
        long = size * clamp(v * b.dart, 0.55, 3);
      }
      const k = b.age / b.life;
      sprite.position.set(b.x, b.y);
      sprite.rotation = b.rot;
      sprite.scale.set(long * b.unit, size * b.flat * b.unit);
      sprite.alpha = b.alpha * (b.fadeIn > 0 && k < b.fadeIn ? k / b.fadeIn : 1) * (b.fadeOut > 0 && k > 1 - b.fadeOut ? (1 - k) / b.fadeOut : 1);
      const own = b.bright ? b.tint : times(b.tint, ambient);
      sprite.tint = b.age < b.litFor ? between(b.lit, own, b.age / b.litFor) : own;
      sprite.visible = true;
    }
  }

  private hit(b: Bit): void {
    switch (b.land) {
      case Land.through: b.floor = 1e9; break;
      case Land.die: this.kill(b); break;
      case Land.stain: this.onStain?.(b); this.kill(b); break;
      case Land.bounce: b.y = b.floor; b.vy *= -0.34; b.vx *= 0.55; b.spin *= -0.5; if (b.vy > -26) { b.resting = true; b.spin = 0; } break;
    }
  }
  private kill(b: Bit): void { b.alive = false; b.sprite.visible = false; this.alive -= 1; }

  /** What floats goes within half a second; what lies on the ground may stay. */
  thin(): void {
    for (const b of this.bits) {
      if (!b.alive || b.resting || b.life - b.age <= 0.5) continue;
      if (b.age < 0) { this.kill(b); continue; }
      b.alpha *= Math.min(1, b.fadeOut > 0 ? (1 - b.age / b.life) / b.fadeOut : 1);
      b.life = b.age + 0.5; b.fadeOut = 0.5 / b.life; b.fadeIn = 0;
    }
  }
  clear(): void { for (const b of this.bits) if (b.alive) this.kill(b); }
}
