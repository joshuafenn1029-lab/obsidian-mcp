/** The Shooting Gallery, rules only: sixty seconds, six rounds and a reload, five kinds of target, further away every time. Pure and seeded. */
import { separation } from '../combat/duel';
import { Emitter } from '../core/emitter';
import { clamp, type Vec } from '../core/math';
import { Rng } from '../core/rng';
import type { AimOptions, CombatStats } from '../types/duel';
import type { GalleryScore } from '../types/modes';
import { Hand } from './hand';

const STEP = 1 / 120;
export const SECONDS = 60;
export const CYLINDER = 6;
/** Height of the rail the bottles and cans stand on, and of the bar the pans hang from. */
export const RAIL = -92;
export const BAR = -224;
export const ROPE = 82;
/** Where the shooter stands. The targets move away from him, never he from them. */
export const SHOOTER = -210;
/** Seconds between two shots: the thumb on the hammer. */
const COCK = 0.24;
/** A board, a rail of bottles, whatever it is: nobody waits longer than this for the next one. */
const PATIENCE = 13;
const GRAVITY = 620;
/** Points for copper, silver and gold. A tireless average bot makes about 7000, a good one 8500. */
export const MEDALS = [2000, 4500, 7500] as const;

export type TargetKind = 'bottle' | 'can' | 'card' | 'pan' | 'board';
export type Part = 'head' | 'chest' | 'arm' | 'leg';

export interface Target {
  id: number; kind: TargetKind;
  /** Foot of a bottle, can or board; middle of a card or pan. */
  x: number; y: number; vx: number; vy: number; turn: number; spin: number;
  /** Seconds until it appears, then counts on below zero. */
  wait: number;
  hits: number; gone: boolean;
  /** Only boards: what counts. */
  ask: Part | null;
  /** Only pans: angle and speed on the rope, and where the rope is tied. */
  a: number; v: number; px: number;
  /** Which of the paintings. */
  look: number;
}
export type GalleryEvent =
  | { type: 'wave'; n: number; title: string; paces: number; x: number }
  | { type: 'shot'; to: Vec; target: Target | null }
  | { type: 'hit'; target: Target; at: Vec; points: number; combo: number; broken: boolean }
  | { type: 'wrong'; target: Target; at: Vec; points: number }
  | { type: 'click' } | { type: 'reload' } | { type: 'round'; n: number } | { type: 'reloaded' }
  | { type: 'over'; score: GalleryScore };

const WORDS: Record<number, string> = { 12: 'twelve', 15: 'fifteen', 18: 'eighteen', 20: 'twenty', 22: 'twenty-two', 26: 'twenty-six', 30: 'thirty', 34: 'thirty-four', 38: 'thirty-eight', 42: 'forty-two' };
const WAVES: { paces: number; name: string; what: Partial<Record<TargetKind, number>> }[] = [
  { paces: 12, name: 'Bottles', what: { bottle: 5 } },
  { paces: 15, name: 'Cans', what: { can: 3 } },
  { paces: 18, name: 'Men', what: { board: 2 } },
  { paces: 20, name: 'Cards', what: { card: 5 } },
  { paces: 22, name: 'Pans', what: { pan: 3 } },
  { paces: 26, name: 'Mixed', what: { bottle: 3, board: 1 } },
  { paces: 30, name: 'Mixed', what: { can: 2, pan: 2 } },
  { paces: 34, name: 'Men', what: { board: 3 } },
  { paces: 38, name: 'All', what: { bottle: 2, card: 3, board: 1 } },
  { paces: 42, name: 'All', what: { bottle: 3, can: 1, pan: 1, board: 1 } },
];
const WORTH: Record<TargetKind, number> = { bottle: 100, can: 80, card: 200, pan: 70, board: 220 };

const near = (p: Vec, ax: number, ay: number, bx: number, by: number, r: number): boolean => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t) <= r;
};
/** What of a target is at this point. Boards face the shooter: their gun is on the left. */
export function struck(t: Target, p: Vec): Part | 'body' | null {
  if (t.gone || t.wait > 0) return null;
  const q = { x: p.x - t.x, y: p.y - t.y };
  if (t.kind === 'bottle') return near(q, 0, -6, 0, -17, 7.5) || near(q, 0, -17, 0, -34, 4) ? 'body' : null;
  if (t.kind === 'can') return Math.hypot(q.x, q.y + 10) <= 13 ? 'body' : null;
  if (t.kind === 'card') return Math.hypot(q.x, q.y) <= 13.5 ? 'body' : null;
  if (t.kind === 'pan') return Math.hypot(q.x, q.y) <= 18 ? 'body' : null;
  if (near(q, -20, -141, -47, -128, 7.5)) return 'arm';
  if (near(q, 0, -166, 0, -175, 14)) return 'head';
  if (near(q, 0, -132, 0, -146, 19)) return 'chest';
  if (near(q, -9, -82, -13, -8, 9) || near(q, 9, -82, 13, -8, 9)) return 'leg';
  return near(q, 0, -98, 0, -112, 18) || near(q, -20, -186, 20, -186, 8) ? 'body' : null;
}

export class Gallery {
  readonly events = new Emitter<GalleryEvent>();
  readonly hand: Hand;
  targets: Target[] = [];
  left = SECONDS;
  points = 0;
  combo = 0;
  rounds = CYLINDER;
  /** Seconds until the cylinder is full again; 0 while the gun is up. */
  reloading = 0;
  wave = -1;
  /** World x of the middle of the stand. */
  stand = 0;
  score: GalleryScore | null = null;
  private readonly rng: Rng;
  private acc = 0;
  private age = 0;
  private cock = 0;
  /** Before the clock starts, and between one stand and the next. */
  private ready = 0.9;
  private pause = 0;
  private ids = 0;
  private tally = { shots: 0, hits: 0, best: 0 };
  /** Rounds that were in the cylinder when the reload began. */
  private had = 0;

  constructor(seed: number, private readonly stats: CombatStats, aim: Pick<AimOptions, 'sensitivity' | 'assist'>) {
    this.rng = new Rng(seed);
    this.hand = new Hand(stats, aim);
    this.next();
  }
  /** The board that wants something, for the painted ring and the hint. */
  get asking(): Target | null { return this.targets.find((t) => t.ask && !t.gone && t.wait <= 0) ?? null; }
  /** Whatever the sights rest on. */
  under(p: Vec = this.hand.aim): Target | null { return [...this.targets].reverse().find((t) => struck(t, p)) ?? null; }

  steer(dx: number, dy: number): void { if (!this.score) this.hand.steer(dx, dy, this.under() !== null); }
  fire(): void {
    if (this.score || this.reloading > 0 || this.cock > 0) return;
    if (this.rounds <= 0) { this.events.emit({ type: 'click' }); this.reload(); return; }
    this.cock = COCK;
    this.rounds -= 1;
    this.tally.shots += 1;
    const to = this.hand.shoot(this.rng);
    const target = this.under(to);
    this.events.emit({ type: 'shot', to, target });
    if (target) this.strike(target, to); else this.combo = 0;
    if (this.rounds === 0) this.reload();
  }
  reload(): void {
    if (this.score || this.reloading > 0 || this.rounds === CYLINDER) return;
    this.had = this.rounds;
    this.reloading = this.stats.reloadTime * (0.35 + 0.65 * (1 - this.rounds / CYLINDER));
    this.events.emit({ type: 'reload' });
  }

  private strike(t: Target, at: Vec): void {
    const part = struck(t, at);
    t.hits += 1;
    if (t.ask && part !== t.ask) {
      const loss = Math.min(this.points, 100);
      this.points -= loss;
      this.combo = 0;
      this.events.emit({ type: 'wrong', target: t, at, points: -loss });
      return;
    }
    this.combo += 1;
    this.tally.hits += 1;
    this.tally.best = Math.max(this.tally.best, this.combo);
    let worth = WORTH[t.kind];
    if (t.kind === 'can') {
      // Kept in the air it is worth more every time.
      worth *= Math.min(6, t.hits);
      t.vy = -330 - this.rng.range(0, 60);
      t.vx = clamp((t.x - at.x) * 5, -50, 50) + 24;
      t.spin = this.rng.range(5, 11) * this.rng.sign();
    } else if (t.kind === 'pan') { worth *= t.hits; t.v += 3.4; if (t.hits >= 3) t.gone = true; } else t.gone = true;
    const points = Math.round((worth * (1 + 0.1 * Math.min(10, this.combo - 1))) / 5) * 5;
    this.points += points;
    this.events.emit({ type: 'hit', target: t, at, points, combo: this.combo, broken: t.gone });
  }

  private next(): void {
    this.wave += 1;
    this.age = 0;
    const w = WAVES[Math.min(this.wave, WAVES.length - 1)]!;
    const before = this.stand;
    this.stand = SHOOTER + separation(w.paces);
    this.hand.distance = w.paces;
    this.hand.field = { x0: this.stand - 210, x1: this.stand + 170, y0: -300, y1: 20 };
    this.hand.place(this.wave === 0 ? { x: this.stand - 40, y: -50 } : { x: this.hand.sights.x + this.stand - before, y: this.hand.sights.y });
    const kinds = (Object.entries(w.what) as [TargetKind, number][]).flatMap(([kind, n]) => Array.from({ length: n }, () => kind));
    // Boards stand where nothing hangs or stands in front of them.
    const row = [...this.rng.shuffle(kinds.filter((k) => k !== 'board' && k !== 'card')), ...kinds.filter((k) => k === 'board')];
    const wide = Math.min(50, 230 / Math.max(1, row.length - 1));
    const parts = this.rng.shuffle(['head', 'chest', 'arm', 'leg'] as const);
    let boards = 0;
    let cards = 0;
    this.targets = [...row, ...kinds.filter((k) => k === 'card')].map((kind, i): Target => {
      const spot = this.stand + (i - (row.length - 1) / 2) * (row.every((k) => k === 'board') ? 104 : row.every((k) => k === 'pan') ? 76 : row.includes('board') ? 58 : wide) + (kind === 'board' && row.some((k) => k !== 'board') ? 30 : 0);
      const base: Target = { id: ++this.ids, kind, x: spot, y: RAIL, vx: 0, vy: 0, turn: 0, spin: 0, wait: 0.25 + i * 0.07, hits: 0, gone: false, ask: null, a: 0, v: 0, px: spot, look: this.rng.int(0, 2) };
      if (kind === 'board') return { ...base, y: 0, ask: parts[boards % 4]!, wait: 0.3 + boards++ * 0.12 };
      if (kind === 'card') { const from = this.rng.sign(); return { ...base, x: this.stand - from * this.rng.range(70, 110), y: -30, vx: from * this.rng.range(55, 85), vy: -this.rng.range(330, 370), spin: this.rng.range(3, 6), wait: 0.5 + cards++ * 1.05 }; }
      if (kind === 'pan') { const a = this.rng.range(0.4, 0.75) * this.rng.sign(); return { ...base, a, x: spot + Math.sin(a) * ROPE, y: BAR + Math.cos(a) * ROPE }; }
      return base;
    });
    this.events.emit({ type: 'wave', n: this.wave, title: `${w.name} at ${WORDS[w.paces]} paces`, paces: w.paces, x: this.stand });
  }

  advance(dt: number): void { this.acc = Math.min(this.acc + dt, 0.25); while (this.acc >= STEP) { this.acc -= STEP; this.tick(STEP); } }
  private tick(h: number): void {
    if (this.score) return;
    this.hand.step(h, this.reloading <= 0);
    if (this.ready > 0) { this.ready -= h; return; }
    this.left = Math.max(0, this.left - h);
    this.cock = Math.max(0, this.cock - h);
    this.age += h;
    if (this.reloading > 0) {
      const whole = this.stats.reloadTime * (0.35 + 0.65 * (1 - this.had / CYLINDER));
      this.reloading = Math.max(0, this.reloading - h);
      const n = Math.min(CYLINDER, this.had + Math.floor((1 - this.reloading / whole) * (CYLINDER - this.had) + 1e-6));
      if (n > this.rounds) { this.rounds = n; this.events.emit({ type: 'round', n }); }
      if (this.reloading === 0) { this.rounds = CYLINDER; this.hand.loose = 1; this.events.emit({ type: 'reloaded' }); }
    }
    for (const t of this.targets) this.live(t, h);
    if (this.left <= 0) { this.finish(); return; }
    if (this.targets.every((t) => t.gone) || this.age > PATIENCE) { if ((this.pause += h) > 0.45) { this.pause = 0; this.next(); } } else this.pause = 0;
  }
  private live(t: Target, h: number): void {
    t.wait -= h;
    if (t.gone || t.wait > 0) return;
    if (t.kind === 'pan') { t.v += (-9.5 * Math.sin(t.a) - t.v * 0.12) * h; t.a += t.v * h; t.x = t.px + Math.sin(t.a) * ROPE; t.y = BAR + Math.cos(t.a) * ROPE; return; }
    if (t.kind !== 'card' && !(t.kind === 'can' && t.hits > 0)) return;
    t.vy += (t.kind === 'card' ? 300 : GRAVITY) * h;
    t.x += t.vx * h; t.y += t.vy * h; t.turn += t.spin * h;
    if (t.y > -4 && t.vy > 0) { t.y = -4; t.gone = true; }
  }
  private finish(): void {
    const { shots, hits, best } = this.tally;
    this.score = { points: this.points, hits, shots, bestCombo: best, seconds: SECONDS, medal: MEDALS.filter((m) => this.points >= m).length as 0 | 1 | 2 | 3 };
    this.events.emit({ type: 'over', score: this.score });
  }
}
