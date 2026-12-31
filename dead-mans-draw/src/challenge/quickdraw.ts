/** The Quick-Draw Drill, rules only: seven signals, one bottle each. The wait, the nerve, the foul and the draw are the duel's. Pure and seeded. */
import { DRAW_PULL, DRIFT, FOUL_PULL, HIP, NERVE, separation, TREMBLE } from '../combat/duel';
import { Emitter } from '../core/emitter';
import { approach, clamp, lerp, type Vec } from '../core/math';
import { Rng } from '../core/rng';
import { STANDARD_RULES, type AimOptions, type CombatStats } from '../types/duel';
import type { QuickdrawScore } from '../types/modes';
import { RAIL, SHOOTER } from './gallery';
import { Hand } from './hand';

const STEP = 1 / 120;
export const DRAWS = 7;
const PACES = [12, 12, 14, 16, 16, 18, 20] as const;
/** Nobody needs longer than this. Somebody who does has it written down. */
const LIMIT = 4;
const COCK = 0.3;
/** Average seconds for copper, silver and gold, and how many fouls each of them forgives. */
export const MEDALS = [{ average: 1.5, fouls: 3 }, { average: 1.15, fouls: 1 }, { average: 0.92, fouls: 0 }] as const;

export type DrillEvent =
  | { type: 'set'; n: number; paces: number; x: number }
  | { type: 'nerve'; state: 'steady' | 'shaking' } | { type: 'fake'; n: number } | { type: 'signal' } | { type: 'draw' } | { type: 'level' }
  | { type: 'shot'; to: Vec; hit: boolean }
  /** Seconds, or null for a foul. */
  | { type: 'time'; n: number; seconds: number | null }
  | { type: 'over'; score: QuickdrawScore };
export type DrillGun = 'waiting' | 'hover' | 'drawing' | 'aiming' | 'fired';

export class Drill {
  readonly events = new Emitter<DrillEvent>();
  readonly hand: Hand;
  n = -1;
  phase: 'rest' | 'wait' | 'draw' | 'shown' | 'over' = 'rest';
  phaseT = 0;
  gun: DrillGun = 'waiting';
  drawT = 0;
  nerve = 0;
  shaking = false;
  gripping = false;
  /** 0-1, the last moments before the signal. */
  tension = 0;
  /** Foot of the bottle. */
  bottle: Vec & { whole: boolean } = { x: 0, y: RAIL, whole: true };
  times: (number | null)[] = [];
  score: QuickdrawScore | null = null;
  private readonly rng: Rng;
  private acc = 0;
  private wait = 3;
  private fakes: number[] = [];
  private held = 0;
  private drawTime = 0.4;
  private cock = 0;
  private pending = false;
  private thumb: Vec = { x: 0, y: 0 };
  private anchor: Vec = { x: 0, y: 0 };

  constructor(seed: number, private readonly stats: CombatStats, private readonly aim: Pick<AimOptions, 'sensitivity' | 'assist' | 'trigger'>) {
    this.rng = new Rng(seed);
    this.hand = new Hand(stats, aim);
    this.next();
  }
  get over(): boolean { return this.touches(this.hand.aim); }
  private touches(p: Vec): boolean { const { x, y, whole } = this.bottle; return whole && Math.abs(p.x - x) <= (p.y < y - 21 ? 5 : 9) && p.y <= y + 1 && p.y >= y - 38; }

  press(): void {
    if (this.gripping || this.phase === 'over') return;
    this.gripping = true;
    this.held = 0;
    this.shaking = false;
    this.thumb = { x: 0, y: 0 };
    this.anchor = { x: 0, y: 0 };
    if (this.gun === 'waiting') this.gun = 'hover';
    if (this.phase === 'draw' && this.gun === 'hover') this.draw({ x: 0, y: 0 });
  }
  move(dx: number, dy: number): void {
    if (!this.gripping) return;
    this.thumb = { x: this.thumb.x + dx, y: this.thumb.y + dy };
    if (this.gun === 'drawing' || this.gun === 'aiming') { this.hand.steer(dx, dy, this.gun === 'aiming' && this.over); return; }
    if (this.gun !== 'hover') return;
    const pull = { x: this.thumb.x - this.anchor.x, y: this.thumb.y - this.anchor.y };
    const far = Math.hypot(pull.x, pull.y);
    if (this.phase === 'wait' && far > FOUL_PULL) this.record(null);
    else if (this.phase === 'draw' && far > DRAW_PULL) this.draw(pull);
  }
  release(): void {
    if (!this.gripping) return;
    this.cancel();
    if (this.aim.trigger === 'release') this.fire();
  }
  cancel(): void { this.gripping = false; if (this.gun === 'hover') { this.gun = 'waiting'; this.nerve = 0; } }
  fire(): void {
    if (this.gun === 'drawing') { this.pending = true; return; }
    if (this.gun !== 'aiming' || this.cock > 0 || this.phase !== 'draw') return;
    this.hand.takeBack();
    this.shoot();
  }
  /** Nobody was looking: this one starts over. */
  restart(): void { this.cancel(); if (this.phase === 'wait' || this.phase === 'draw') { this.n -= 1; this.next(); } }

  private draw(pull: Vec): void {
    this.gun = 'drawing';
    this.drawT = 0;
    this.pending = false;
    this.hand.nerve = this.nerve;
    this.drawTime = this.stats.drawTime * lerp(...NERVE.draw, this.nerve);
    this.hand.place({ x: this.bottle.x - 22, y: -34 });
    this.hand.level();
    this.hand.steer(pull.x, pull.y, false);
    this.events.emit({ type: 'draw' });
  }
  private shoot(): void {
    const to = this.hand.shoot(this.rng);
    const hit = this.touches(to);
    this.cock = COCK;
    if (hit) { this.bottle.whole = false; this.gun = 'fired'; }
    this.events.emit({ type: 'shot', to, hit });
    if (hit) this.record(this.phaseT);
  }
  private record(seconds: number | null): void {
    this.times.push(seconds);
    this.phase = 'shown';
    this.phaseT = 0;
    this.tension = 0;
    if (seconds === null) { this.gun = 'waiting'; this.nerve = 0; }
    this.events.emit({ type: 'time', n: this.n, seconds });
  }
  private next(): void {
    this.n += 1;
    this.phase = 'rest';
    this.phaseT = 0;
    this.gun = this.gripping ? 'hover' : 'waiting';
    this.nerve = 0; this.held = 0; this.shaking = false; this.tension = 0; this.cock = 0; this.pending = false;
    const paces = PACES[this.n]!;
    this.bottle = { x: SHOOTER + separation(paces), y: RAIL - this.rng.pick([0, 0, 22, 44]), whole: true };
    this.hand.distance = paces;
    this.hand.field = { x0: this.bottle.x - 210, x1: this.bottle.x + 170, y0: -300, y1: 20 };
    this.wait = this.rng.range(...STANDARD_RULES.wait);
    // The first two are honest. After that something may move in the corner of your eye.
    this.fakes = this.n >= 2 && this.rng.chance(0.55) ? [this.rng.range(0.3, 0.75) * this.wait] : [];
    this.events.emit({ type: 'set', n: this.n, paces, x: this.bottle.x });
  }

  advance(dt: number): void { this.acc = Math.min(this.acc + dt, 0.25); while (this.acc >= STEP) { this.acc -= STEP; this.tick(STEP); } }
  private tick(h: number): void {
    this.phaseT += h;
    this.cock = Math.max(0, this.cock - h);
    this.hand.step(h, this.gun === 'aiming');
    if (this.phase === 'rest') { this.anchor = { ...this.thumb }; if (this.phaseT > 0.9) { this.phase = 'wait'; this.phaseT = 0; } } else if (this.phase === 'wait') this.standing(h);
    else if (this.phase === 'draw') this.drawing(h);
    else if (this.phase === 'shown' && this.phaseT > 1.5) { if (this.n + 1 < DRAWS) this.next(); else this.finish(); }
  }
  private standing(h: number): void {
    this.anchor = { x: approach(this.anchor.x, this.thumb.x, DRIFT, h), y: approach(this.anchor.y, this.thumb.y, DRIFT, h) };
    if (this.gripping && this.gun === 'hover') {
      this.held += h;
      const { nerveTime: full, nerveHold } = this.stats;
      const before = this.nerve;
      this.nerve = this.held <= full ? this.held / full : Math.min(1, Math.max(TREMBLE.floor, 1 - (this.held - full - nerveHold) * TREMBLE.rate));
      if (before < 1 && this.nerve >= 1 && !this.shaking) this.events.emit({ type: 'nerve', state: 'steady' });
      if (!this.shaking && this.held > full + nerveHold) { this.shaking = true; this.events.emit({ type: 'nerve', state: 'shaking' }); }
    }
    this.tension = clamp((this.phaseT - (this.wait - 1.35)) / 1.35);
    if (this.fakes.length && this.phaseT >= this.fakes[0]!) { this.fakes.shift(); this.events.emit({ type: 'fake', n: this.n }); }
    if (this.phaseT >= this.wait) { this.phase = 'draw'; this.phaseT = 0; this.tension = 0; this.anchor = { ...this.thumb }; this.events.emit({ type: 'signal' }); }
  }
  private drawing(h: number): void {
    if (this.gun === 'drawing') {
      this.drawT = Math.min(1, this.drawT + h / this.drawTime);
      if (this.pending && this.drawT >= HIP.at) { this.hand.aim.spread *= HIP.open; this.gun = 'aiming'; this.pending = false; this.shoot(); } else if (this.drawT >= 1) { this.gun = 'aiming'; this.events.emit({ type: 'level' }); }
    }
    if (this.phase === 'draw' && this.phaseT >= LIMIT) this.record(LIMIT);
  }
  private finish(): void {
    this.phase = 'over';
    const times = this.times.filter((t): t is number => t !== null);
    const fouls = this.times.length - times.length;
    const average = times.length ? times.reduce((a, b) => a + b, 0) / times.length : null;
    this.score = { times, fouls, best: times.length ? Math.min(...times) : null, average, medal: average === null ? 0 : (MEDALS.filter((m) => average <= m.average && fouls <= m.fouls).length as 0 | 1 | 2 | 3) };
    this.events.emit({ type: 'over', score: this.score });
  }
}
