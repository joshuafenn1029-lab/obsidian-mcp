/** What bosses do to the player's eyes. Only pictures: the simulation has already decided what it costs. */
import { Container, Sprite } from 'pixi.js';
import { clamp, lerp, TAU, wander, type Vec } from '../core/math';
import type { Rng } from '../core/rng';
import { viewport } from '../stage/viewport';
import type { TrickId } from '../types/duel';
import type { Art } from './atlas';
import { Land, type Bit, type Layer } from './bits';

export interface Kit { pic(name: string): Art; air: Layer; glow: Layer; back: Layer; rng: Rng; flashes: boolean; front: Container; screen: Container; soil(): number; puff(x: number, y: number, size: number, life: number): Bit }
type Hands = { enemy: () => Vec; player: () => Vec };
const GRITS = 12;
const LINKS = 40;

export class Tricks {
  private readonly on = new Map<TrickId, number>();
  private hands: Hands | null = null;
  private readonly grit: { s: Sprite; x: number; y: number; k: number; r: number }[] = [];
  private readonly star = new Container();
  private readonly rope = new Container();
  private readonly links: Sprite[] = [];
  private readonly loop: Sprite;
  private readonly card = new Sprite();
  private readonly bird = new Sprite();
  private readonly pulse: Sprite;
  private face = 'A';
  private lit = 0;
  private quenched = false;
  private clock = 0;

  constructor(private readonly kit: Kit) {
    const { rng } = kit;
    const put = (s: Sprite, name: string): Sprite => { const a = kit.pic(name); s.texture = a.tex; s.anchor.set(a.ax, a.ay); s.scale.set(a.unit); return s; };
    // Round the edge of the glass, thickest in the corners, never in the middle.
    for (let i = 0; i < GRITS; i++) { const a = (i / GRITS) * TAU + rng.range(-0.16, 0.16); const s = put(new Sprite(), `grit.${i % 2}`); s.visible = false; kit.screen.addChild(s); this.grit.push({ s, x: 0.5 + Math.cos(a) * rng.range(0.47, 0.54), y: 0.5 + Math.sin(a) * rng.range(0.44, 0.54), k: rng.range(1, 1.7), r: rng.range(-0.5, 0.5) }); }
    const beam = put(new Sprite(), 'beam');
    this.star.addChild(beam, put(new Sprite(), 'glint'), put(new Sprite(), 'glow'));
    for (const c of this.star.children) (c as Sprite).blendMode = 'add';
    for (let i = 0; i < LINKS; i++) { const s = put(new Sprite(), 'rope'); this.links.push(s); this.rope.addChild(s); }
    this.loop = put(new Sprite(), 'loop');
    this.rope.addChild(this.loop);
    put(this.card, 'card.back'); put(this.bird, 'crow.0');
    this.pulse = put(new Sprite(), 'edges'); this.pulse.anchor.set(0); this.pulse.tint = 0x2a0d12;
    kit.screen.addChild(this.pulse);
    kit.front.addChild(this.star, this.rope, this.card, this.bird);
    this.end();
  }
  private dress(s: Sprite, name: string): void { const a = this.kit.pic(name); if (s.texture !== a.tex) { s.texture = a.tex; s.anchor.set(a.ax, a.ay); } }

  deal(name: string): void { this.face = ({ ace: 'A', king: 'K', queen: 'Q', jack: 'J', two: '2' } as Record<string, string>)[/ace|king|queen|jack|two/i.exec(name)?.[0].toLowerCase() ?? 'ace'] as string; }
  quench(): void { this.quenched = true; }
  end(): void { this.on.clear(); this.star.visible = this.rope.visible = this.card.visible = this.bird.visible = this.pulse.visible = false; for (const g of this.grit) g.s.visible = false; }

  play(trick: TrickId, hands: Hands): void {
    this.hands = hands;
    this.on.set(trick, 0);
    const { kit } = this;
    const { rng } = kit;
    const him = hands.enemy();
    if (trick === 'glint') { this.quenched = false; this.lit = 0; }
    if (trick === 'sand') {
      for (let i = 0; i < 34; i++) { const b = kit.air.spawn(kit.pic('grain'), him.x, him.y + 10, rng.range(0.4, 0.8)); const a = Math.PI + rng.normal(0.12, 0.3); const v = rng.range(300, 1150); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v - 90; b.gravity = 420; b.drag = 1.2; b.from = 0.5; b.to = rng.range(1, 2.6); b.spin = 9; b.tint = kit.soil(); b.floor = 8; b.land = Land.die; }
      for (let i = 0; i < 10; i++) { const b = kit.puff(him.x - i * 9, him.y + 6, rng.range(0.6, 1.3), rng.range(0.6, 1.1)); b.tint = kit.soil(); b.vx = -rng.range(120, 620); b.vy = rng.range(-60, 20); b.drag = 3; b.alpha = 0.6; }
    }
    if (trick === 'smoke') for (let i = 0; i < 34; i++) { const b = kit.puff(rng.range(-150, 170), rng.range(-165, 0), rng.range(1.8, 3.2), rng.range(4, 8)); b.age = -i * 0.03; b.vx = rng.range(-16, 16); b.alpha = 0.62; b.fadeIn = 0.16; b.fadeOut = 0.5; b.from = 0.6; }
    if (trick === 'fake-signal') for (let i = 0; i < 4; i++) { const b = kit.air.spawn(kit.pic('feather'), 30 + i * 7, -236, 2.6); b.age = -0.1 * i; b.gravity = 60; b.drag = 1.4; b.spin = rng.range(-3, 3); b.air = 1.4; b.vx = rng.range(-40, 40); }
  }

  /** `dt` duel time, `real` the player's. */
  update(dt: number, real: number): void {
    this.clock += dt;
    for (const [trick, t] of this.on) {
      const now = t + (trick === 'heartbeat' ? real : dt);
      this.on.set(trick, now);
      if (trick === 'sand') this.sand(now);
      else if (trick === 'glint') this.glint(dt);
      else if (trick === 'rope') this.lasso(now);
      else if (trick === 'card') this.turn(now);
      else if (trick === 'heartbeat') this.beat(now);
      else if (trick === 'fake-signal') this.crow(now);
      if (now > 9 && trick !== 'glint') this.on.delete(trick);
    }
  }
  private sand(t: number): void {
    const { w, h, scale } = viewport.get();
    const show = clamp((t - 0.12) / 0.08) * clamp((1.75 - t) / 0.7);
    for (const g of this.grit) { g.s.visible = show > 0.01; if (!g.s.visible) continue; g.s.position.set(g.x * w, g.y * h + t * 9); g.s.rotation = g.r; g.s.scale.set(this.kit.pic('grit.0').unit * g.k * 1.35 * scale); g.s.tint = this.kit.soil(); g.s.alpha = show * 0.85; }
  }
  /** Shines while the gun is up, and goes out with the shot. */
  private glint(dt: number): void {
    const p = this.hands!.enemy();
    const up = !this.quenched && p.y < -122 ? 1 : 0;
    this.lit = clamp(this.lit + (up ? dt * 7 : -dt * 9));
    this.star.visible = this.lit > 0.01;
    if (!this.star.visible) return;
    const flicker = this.kit.flashes ? 0.85 + 0.15 * wander(this.clock * 17, 3) + 0.12 * Math.sin(this.clock * 31) : 0.8;
    const k = this.lit * flicker;
    this.star.position.set(p.x, p.y);
    const [beam, star, halo] = this.star.children as [Sprite, Sprite, Sprite];
    beam.visible = this.kit.flashes;
    beam.scale.set(this.kit.pic('beam').unit * 5.2 * k, this.kit.pic('beam').unit * 1.5); beam.alpha = 0.7 * k;
    star.scale.set(this.kit.pic('glint').unit * (this.kit.flashes ? 1.7 : 0.7) * k); star.rotation = wander(this.clock * 0.8, 5) * 0.25;
    halo.scale.set(this.kit.pic('glow').unit * (this.kit.flashes ? 3.4 : 1.2) * k); halo.alpha = 0.55; halo.tint = 0xfff0c8;
  }
  /** In over the shoulder, tight on the wrist, a jerk, and off again. */
  private lasso(t: number): void {
    const hand = this.hands!.player();
    this.rope.visible = t < 0.72;
    if (!this.rope.visible) return;
    const arrive = clamp(t / 0.07);
    const leave = clamp((t - 0.46) / 0.24);
    const from = { x: hand.x + 560, y: hand.y - 330 };
    const end = { x: lerp(lerp(from.x, hand.x, arrive), hand.x + 260, leave * leave), y: lerp(lerp(from.y, hand.y - 1, arrive), hand.y - 190, leave) };
    // Slack at first, then a plucked string.
    const pull = clamp((t - 0.06) / 0.05);
    const slack = lerp(90, 5, pull) * (1 - leave) + leave * 70;
    const hum = Math.sin(t * 95) * 7 * Math.exp(-Math.max(0, t - 0.09) * 7) * pull;
    let px = end.x; let py = end.y;
    for (const [i, s] of this.links.entries()) {
      const u = (i + 1) / LINKS;
      const x = lerp(end.x, from.x, u);
      const y = lerp(end.y, from.y, u) + Math.sin(u * Math.PI) * (slack + hum * Math.cos(u * 9));
      const long = Math.hypot(x - px, y - py);
      s.position.set((x + px) / 2, (y + py) / 2); s.rotation = Math.atan2(y - py, x - px); s.scale.set((long / 15) * 1.06 * (this.kit.pic('rope').unit), this.kit.pic('rope').unit);
      px = x; py = y;
    }
    const k = this.kit.pic('loop').unit;
    this.loop.position.set(end.x, end.y); this.loop.rotation = -0.55 + (1 - arrive) * 2; this.loop.scale.set(k * lerp(1.1, 0.5, pull), k * lerp(1.1, 0.72, pull));
  }
  private turn(t: number): void {
    const hand = this.hands!.enemy();
    this.card.visible = t < 2.5;
    if (!this.card.visible) return;
    const flip = clamp((t - 0.45) / 0.3);
    const shown = flip > 0.5;
    this.dress(this.card, shown ? `card.${this.face}` : 'card.back');
    const fall = Math.max(0, t - 1.7);
    const up = clamp(t / 0.3);
    const k = this.kit.pic('card.back').unit * lerp(0.5, 1.7, up);
    this.card.position.set(hand.x - 46 + Math.sin(fall * 6) * 14, lerp(hand.y, -168, 1 - (1 - up) ** 2) + fall * fall * 210);
    this.card.scale.set(k * Math.max(0.06, Math.abs(Math.cos(flip * Math.PI))), k);
    this.card.rotation = -0.08 + fall * 2; this.card.alpha = clamp((2.5 - t) / 0.3);
  }
  private beat(t: number): void {
    const { w, h } = viewport.get();
    // Two thuds and a rest, a little faster every time.
    const u = (t * (1.05 + t * 0.05)) % 1;
    const thud = Math.exp(-((u - 0.1) ** 2) / 0.0024) + 0.7 * Math.exp(-((u - 0.32) ** 2) / 0.003);
    this.pulse.visible = t < 8;
    this.pulse.width = w; this.pulse.height = h;
    this.pulse.alpha = clamp(0.18 + thud * 0.8) * clamp((8 - t) / 1.5);
  }
  private crow(t: number): void {
    this.bird.visible = t < 1.7;
    if (!this.bird.visible) return;
    const beat = Math.floor(t * 13) % 4;
    this.dress(this.bird, `crow.${beat === 3 ? 1 : beat}`);
    const k = this.kit.pic('crow.0').unit * 0.95;
    this.bird.position.set(34 + t * 92 + t * t * 60, -232 - Math.sin(Math.min(1, t * 1.1) * 1.6) * 92); this.bird.scale.set(k); this.bird.rotation = -0.3 + t * 0.2; this.bird.alpha = clamp((1.7 - t) / 0.4);
  }
}
