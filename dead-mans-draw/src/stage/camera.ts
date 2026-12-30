// CONTRACT: looks at a world point. One world unit is one CSS pixel on a 390px high screen at zoom 1.
import type { Container } from 'pixi.js';
import { approach, clamp, wander, type Vec } from '../core/math';
import { viewport } from './viewport';

export class Camera {
  /** World point in the middle of the screen. */
  x = 0;
  y = -128;
  zoom = 1;
  roll = 0;
  target = { x: 0, y: -128, zoom: 1, roll: 0 };
  /** How fast it gets there; higher is snappier. */
  rate = 4;
  shakeAllowed = true;
  private trauma = 0;
  private t = 0;
  private off = { x: 0, y: 0, roll: 0 };

  look(x: number, y: number, zoom: number, rate = 4, roll = 0): void { this.target = { x, y, zoom, roll }; this.rate = rate; }
  cut(x: number, y: number, zoom: number, roll = 0): void { this.look(x, y, zoom, this.rate, roll); this.x = x; this.y = y; this.zoom = zoom; this.roll = roll; }
  /** 0-1. Adds up, fades by itself. */
  shake(amount: number): void { if (this.shakeAllowed) this.trauma = clamp(this.trauma + amount); }

  update(dt: number): void {
    this.t += dt;
    this.x = approach(this.x, this.target.x, this.rate, dt);
    this.y = approach(this.y, this.target.y, this.rate, dt);
    this.zoom = approach(this.zoom, this.target.zoom, this.rate, dt);
    this.roll = approach(this.roll, this.target.roll, this.rate, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    const k = this.trauma ** 2;
    this.off = { x: wander(this.t * 31, 1) * 15 * k, y: wander(this.t * 29, 2) * 12 * k, roll: wander(this.t * 27, 3) * 0.03 * k };
  }
  /** Pixels per world unit. */
  get scale(): number { return this.zoom * (viewport.get().h / 390); }
  /** How much of the world is visible. */
  get view(): { w: number; h: number } { const v = viewport.get(); return { w: v.w / this.scale, h: v.h / this.scale }; }

  /** Puts a layer where the camera sees it. `depth` 1 moves with the world, 0 stays put like the sky, above 1 passes in front. */
  apply(layer: Container, depth = 1): void {
    const v = viewport.get();
    const s = (1 + (this.zoom - 1) * (depth >= 1 ? 1 : 0.35 + 0.65 * depth)) * (v.h / 390);
    layer.scale.set(s);
    layer.rotation = (this.roll + this.off.roll) * Math.min(1, depth);
    layer.position.set(v.w / 2 - (this.x + this.off.x) * depth * s, v.h / 2 - (this.y * (depth >= 1 ? 1 : 1) + this.off.y * depth) * s - (depth < 1 ? (1 - depth) * (this.y + 128) * -s * 0.6 : 0));
  }
  toWorld(p: Vec): Vec { const v = viewport.get(); return { x: (p.x - v.w / 2) / this.scale + this.x, y: (p.y - v.h / 2) / this.scale + this.y }; }
  toScreen(p: Vec): Vec { const v = viewport.get(); return { x: (p.x - this.x) * this.scale + v.w / 2, y: (p.y - this.y) * this.scale + v.h / 2 }; }
}
