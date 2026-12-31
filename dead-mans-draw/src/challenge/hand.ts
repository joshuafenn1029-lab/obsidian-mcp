/** The hand that aims in both challenges: the duel's own numbers, without an opponent. What a thumb learns here is true out there. */
import { approach, clamp, lerp, wander, type Vec } from '../core/math';
import type { Rng } from '../core/rng';
import { BLOOM, CROWD, DRAG, FINE, LIFT_OFF, NERVE, reach, TAIL, WANDER } from '../combat/duel';
import type { AimOptions, CombatStats } from '../types/duel';

export class Hand {
  readonly aim = { x: 0, y: 0, spread: 40, settled: 0 };
  sights: Vec = { x: 0, y: 0 };
  /** Paces to whatever is being shot at. */
  distance = 14;
  nerve = 1;
  /** 1 as open as it gets, 0 closed. */
  loose = 1;
  /** Sights may not leave this. */
  field = { x0: -400, x1: 400, y0: -330, y1: 20 };
  private speed = 0;
  private up = 0;
  private t = 0;
  private trail: { t: number; x: number; y: number }[] = [];

  constructor(private readonly stats: CombatStats, private readonly o: Pick<AimOptions, 'sensitivity' | 'assist'>) {}

  get open(): number { return this.stats.hipSpread * reach(this.stats, this.distance) * lerp(...NERVE.open, this.nerve); }
  get closed(): number { return this.stats.spread * reach(this.stats, this.distance); }

  place(at: Vec): void { this.sights = { ...at }; this.trail = []; }
  /** The gun has just come up. */
  level(): void { this.loose = 1; this.up = 0; }
  steer(dx: number, dy: number, over: boolean): void {
    const k = this.stats.aimSpeed * this.o.sensitivity * (over ? 1 - DRAG * this.o.assist : 1) * lerp(1, FINE, this.aim.settled);
    this.trail = this.trail.filter((p) => p.t >= this.t - LIFT_OFF.back);
    this.trail.push({ t: this.t, ...this.sights });
    this.sights = { x: clamp(this.sights.x + dx * k, this.field.x0, this.field.x1), y: clamp(this.sights.y + dy * k, this.field.y0, this.field.y1) };
    this.speed = Math.min(1400, this.speed + Math.hypot(dx, dy) * k * 9);
  }
  /** Forgets what the thumb did while it was leaving the glass. */
  takeBack(): void {
    const from = this.trail.find((p) => p.t >= this.t - LIFT_OFF.back);
    if (!from) return;
    const [dx, dy] = [from.x - this.sights.x, from.y - this.sights.y];
    if (Math.hypot(dx, dy) > LIFT_OFF.most) return;
    this.sights = { x: from.x, y: from.y };
    this.aim.x += dx; this.aim.y += dy;
  }
  /** Where this bullet goes, and what it does to the wrist. */
  shoot(rng: Rng): Vec {
    const a = rng.range(0, Math.PI * 2);
    const r = this.aim.spread * rng.next() ** CROWD;
    const to = { x: this.aim.x + Math.cos(a) * r, y: this.aim.y + Math.sin(a) * r };
    this.loose = clamp(this.loose + 0.2 + this.stats.recoil * 0.45);
    this.sights.y = Math.max(this.field.y0, this.sights.y - 6 - this.stats.recoil * 14);
    this.trail = [];
    return to;
  }
  step(h: number, level: boolean): void {
    this.t += h;
    this.speed = approach(this.speed, 0, BLOOM.fade, h);
    if (level) { this.up += h; this.loose = Math.max(0, this.loose - (this.loose + TAIL) * (1 - Math.exp((-Math.log((1 + TAIL) / TAIL) / this.stats.focusTime) * h))); }
    const bloom = Math.min(BLOOM.most, this.speed * BLOOM.per);
    const { closed } = this;
    this.aim.spread = closed + Math.max(0, this.open - closed) * this.loose + bloom;
    this.aim.settled = level ? 1 - clamp(this.loose + bloom / 10) : 0;
    const amp = this.stats.sway * (0.55 + 0.45 * (this.distance / 20)) * lerp(...NERVE.sway, this.nerve) * lerp(WANDER.first, 1, clamp(this.up / WANDER.full));
    this.aim.x = this.sights.x + wander(this.t * 1.55, 3) * amp + wander(this.t * 9, 8) * amp * 0.12;
    this.aim.y = this.sights.y + wander(this.t * 1.9, 11) * amp + wander(this.t * 8, 17) * amp * 0.12;
  }
}
