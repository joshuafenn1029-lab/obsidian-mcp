// CONTRACT (class name, constructor, `update`, one-shot methods and Intent). Owner of the insides: animation.
//
// Turns what a duelist is doing into a pose. The duel simulation owns and steps it, and hit shapes come from its pose,
// so it has to stay pure: no DOM, no Pixi, no Math.random, the same inputs always give the same pose.
//
// HOW IT WORKS. Every motion says where the body should be right now (`want`). Whatever separates the body from that when a
// motion begins is kept as an offset that dies away, so motions can be written exactly and still never snap. A bullet pushes
// the offsets. Feet are pinned to the ground by reach(), and whatever would sink into it is lifted out at the end.
import { approach, clamp, ease, lerp, wander, type Vec } from '../core/math';
import type { DownManner, FakeKind, Zone } from '../types/duel';
import { AF1, AF2, AN1, AN2, CHE, COUNT, DX, DY, FALLS, fallFor, FFA, FFX, FFY, FNA, FNX, FNY, HEA, HF, HN, NEC, PEL, sample, SPI, type Fall, type Track } from './falls';
import { BONES, limbAngle, reach, restPose, solve, type BodySpec, type Pose, type Solved } from './skeleton';

/** How somebody carries himself. Left out, he gets one that suits his seed. */
export type Style = 'upright' | 'slouched' | 'coiled' | 'swaggering' | 'stiff' | 'drunk';
/** Something hit the ground: `x` in character space, `t` in seconds of this animator's own clock. For dust, thuds and the camera. */
export interface Contact { t: number; what: 'foot' | 'knee' | 'hand' | 'body' | 'head'; x: number; power: number }
/** Seconds from `revive()` until he stands again. */
export const RISE_TIME = 2.8;

export type Stance = 'idle' | 'hover' | 'draw' | 'aim' | 'fired' | 'holster' | 'lost' | 'down';
export type Gesture = 'tip-hat' | 'spin-gun' | 'crack-neck' | 'spit' | 'beckon' | 'bow' | 'roll-coin' | 'pray' | 'drink' | 'flex-fingers';

export interface Intent {
  stance: Stance;
  /** 0 hand at rest, 1 gun level. Only with stance 'draw'. */
  drawT: number;
  /** Where the gun points, character space. */
  aimAt: Vec | null;
  hand: 'N' | 'F';
  kneeling: boolean;
  doubled: boolean;
  hurtN: boolean;
  hurtF: boolean;
  /** 0-1: the hand trembles. */
  shake: number;
  /** Sideways rocking in units (drunks). */
  sway: number;
  down: { manner: DownManner; zone: Zone } | null;
  /** The thumb is already up: the shot will come from the hip. */
  hip?: boolean;
  /** 0-1: how steady the nerve is while he hovers. */
  nerve?: number;
  /** 0-1: the last moments before the signal. Bodies go quiet. */
  tension?: number;
}
export const idleIntent = (): Intent => ({ stance: 'idle', drawT: 0, aimAt: null, hand: 'N', kneeling: false, doubled: false, hurtN: false, hurtF: false, shake: 0, sway: 0, down: null });

/** Point on the near hip where the grip of a holstered revolver sits, pelvis space. */
export const HOLSTER: Vec = { x: -13, y: -3 };

const STYLES: readonly Style[] = ['upright', 'slouched', 'coiled', 'swaggering', 'stiff'];
/** Pelvis, back, chest, neck, head, crouch, breath, how far the hands hang from the body. */
const POSTURE: Record<Style, readonly [number, number, number, number, number, number, number, number]> = {
  upright: [0, 0.02, -0.05, 0.02, 0, 0, 1, 0],
  slouched: [0, 0.06, 0.05, 0.05, -0.05, 1, 1.1, 2],
  coiled: [0.02, 0.06, 0.02, 0.02, -0.02, 2.5, 0.8, 4],
  swaggering: [-0.03, 0, -0.07, 0, -0.05, 0, 1.2, 5],
  stiff: [0, 0, -0.02, 0, 0.03, -0.5, 0.35, -1],
  drunk: [0.01, 0.05, 0.03, 0.06, 0.05, 1.5, 1.3, 3],
};
const LENGTH: Record<Gesture, number> = { 'tip-hat': 1.5, 'spin-gun': 2.1, 'crack-neck': 1.8, spit: 1.3, beckon: 1.7, bow: 2, 'roll-coin': 2, pray: 2.4, drink: 2.3, 'flex-fingers': 1.6 };
const FAKE: Record<FakeKind, number> = { twitch: 0.3, reach: 0.62, shout: 0.7, step: 0.5, signal: 0.6 };
/** Where he plants himself: wide, legs nearly straight, weight in the ground. */
const FOOT_N = -32;
const FOOT_F = 30;
const HALF = Math.PI / 2;
const BUSY: ReadonlySet<string> = new Set(['draw', 'aim', 'fired', 'lost']);
const smooth = (t: number): number => { const u = clamp(t); return u * u * (3 - 2 * u); };
/** Up and down again between two moments. */
const bump = (t: number, from: number, to: number): number => (t <= from || t >= to ? 0 : Math.sin(((t - from) / (to - from)) * Math.PI));
const near = (d: number): number => d - Math.round(d / (Math.PI * 2)) * Math.PI * 2;

export class Animator {
  pose: Pose = restPose();
  solved: Solved;
  /** What hit the ground since he last stood up, oldest first. Only ever grows during one fall. */
  readonly contacts: Contact[] = [];
  private before: Solved;
  private readonly mid = {} as Solved;
  private readonly out = new Float64Array(COUNT);
  private readonly want = new Float64Array(COUNT);
  private readonly off = new Float64Array(COUNT);
  private readonly push = new Float64Array(COUNT);
  private readonly start = new Float64Array(COUNT);
  private t: number;
  private stance: Stance | 'none' = 'none';
  private hand: 'N' | 'F' = 'N';
  private since = 0;
  private drawWas = 0;
  private pace = 60;
  private kickT = 9;
  private kickPower = 1;
  private flinchT = 9;
  private flinchZone: Zone = 'miss';
  private flinchPower = 0;
  private fakeT = 9;
  private fakeKind: FakeKind = 'twitch';
  private gestureT = 99;
  private gestureKind: Gesture = 'tip-hat';
  private kneelT = -1;
  private kneel = 0;
  private bend = 0;
  private hurtN = 0;
  private hurtF = 0;
  /** How far the arm has gone from the hip to the eye, and whether it ever will. */
  private reachOut = 0;
  private hip = 0;
  private fall: Fall | null = null;
  private fallT = 0;
  private fallPace = 1;
  private falls = 0;
  private rising = false;
  private way: 'risen' | 'hoisted' = 'risen';
  private touched = 0;
  private spins = false;
  /** The gun is out for show only. */
  private showing = false;
  /** A motion began or was cut short since the last step. */
  private cut = false;

  constructor(readonly body: BodySpec, private readonly seed = 0, public style?: Style) {
    this.t = seed % 97;
    this.style ??= STYLES[Math.abs(Math.floor(seed / 7)) % STYLES.length] as Style;
    this.solved = this.before = solve(this.pose, body);
    for (const b of BONES) this.mid[b] = { ...this.solved[b] };
  }

  /** The skeleton between the last two steps, for drawing slow motion smoothly. One object, reused: draw it, do not keep it. */
  between(alpha: number): Solved {
    if (alpha >= 1 || this.before === this.solved) return this.solved;
    for (const b of BONES) {
      const from = this.before[b];
      const to = this.solved[b];
      const out = this.mid[b];
      out.x = lerp(from.x, to.x, alpha);
      out.y = lerp(from.y, to.y, alpha);
      out.r = from.r + near(to.r - from.r) * alpha;
    }
    return this.mid;
  }

  /** How he is going down, or null. The director chooses his shot by it. */
  get falling(): Fall | null { return this.rising ? null : this.fall; }

  /** `power` is the revolver's: 1 is ordinary. */
  recoil(power = 1): void { this.kickT = 0; this.kickPower = clamp(power, 0.6, 1.7); }
  flinch(zone: Zone, power: number): void {
    this.flinchT = 0; this.flinchZone = zone; this.flinchPower = power;
    this.gestureT = 99; this.cut = true;
    const { push } = this;
    const p = power;
    switch (zone) {
      case 'head': push[NEC]! -= 9 * p; push[HEA]! -= 14 * p; push[CHE]! -= 3 * p; break;
      case 'chest': push[CHE]! -= 9 * p; push[SPI]! -= 4 * p; push[NEC]! += 6 * p; push[HEA]! += 6 * p; push[DX]! -= 130 * p; push[AF1]! -= 10 * p; push[AF2]! -= 14 * p; break;
      case 'stomach': push[SPI]! += 7 * p; push[CHE]! += 5 * p; push[DX]! -= 120 * p; push[HEA]! += 5 * p; break;
      case 'gunArm': case 'gun': { const [a, b] = this.hand === 'N' ? [AN1, AN2] : [AF1, AF2]; push[a]! += (zone === 'gun' ? 12 : 22) * p; push[b]! += 26 * p; push[CHE]! -= 5 * p; push[HEA]! += 3 * p; break; }
      case 'offArm': { const [a, b] = this.hand === 'N' ? [AF1, AF2] : [AN1, AN2]; push[a]! += 20 * p; push[b]! += 24 * p; push[CHE]! -= 4 * p; break; }
      case 'leg': push[SPI]! += 4 * p; push[HEA]! += 5 * p; push[DX]! -= 40 * p; break;
      case 'hat': push[NEC]! += 4 * p; push[HEA]! += 5 * p; push[DY]! += 90 * p; break;
      case 'miss': push[HEA]! -= 4 * p; push[CHE]! += 2.4 * p; push[DY]! += 60 * p; break;
    }
  }
  fake(kind: FakeKind): void { this.fakeT = 0; this.fakeKind = kind; this.cut = true; }
  /** Ignored while he has better things to do with his hands. */
  gesture(name: Gesture): void {
    if (this.fall || BUSY.has(this.stance) || this.pose.gun === 'handN' || this.pose.gun === 'handF') return;
    this.gestureT = 0; this.gestureKind = name; this.cut = true;
  }
  /** Gets up from wherever he fell. Takes RISE_TIME. */
  revive(): void {
    if (!this.fall || this.rising) return;
    this.start.set(this.out); this.off.fill(0); this.push.fill(0);
    this.way = this.out[PEL]! > 0.5 ? 'hoisted' : 'risen';
    // On his back the arms come round over the top, never through the ground.
    for (const c of [AN1, AF1]) for (let i = 0; i < 3; i++) { const v = near(this.start[c + i]!); this.start[c + i] = this.way === 'risen' && v > 0.2 ? v - Math.PI * 2 : v; }
    this.rising = true; this.fallT = 0; this.fallPace = 1;
  }

  update(dt: number, intent: Intent): Pose {
    this.dt = dt;
    this.t += dt; this.since += dt; this.kickT += dt; this.flinchT += dt; this.fakeT += dt; this.gestureT += dt;
    const { want, pose } = this;
    if (intent.down && (!this.fall || this.rising)) this.collapse(intent);
    else if (!intent.down && this.fall && !this.rising) this.revive();
    this.kneeling(intent, dt);
    this.bend = approach(this.bend, intent.doubled ? 1 : 0, intent.doubled ? 11 : 3, dt);
    this.hurtN = approach(this.hurtN, intent.hurtN ? 1 : 0, 7, dt);
    this.hurtF = approach(this.hurtF, intent.hurtF ? 1 : 0, 7, dt);
    if (this.hand !== intent.hand) { this.hand = intent.hand; this.cut = true; }

    const track: Track | null = this.fall ? (this.rising ? FALLS[this.way] : FALLS[this.fall]) : null;
    if (!track && this.stance !== intent.stance) { this.enter(intent); this.cut = true; }
    const changed = this.cut;
    this.cut = false;
    if (track) {
      this.fallT += dt / this.fallPace;
      for (let c = 0; c < COUNT; c++) want[c] = sample(track, c, this.fallT, this.start[c]!);
      if (this.fall === 'surrendered' || this.fall === 'spent') { const alive = smooth(this.fallT - 0.8); want[CHE]! += Math.sin(this.t * 2.6) * 0.022 * alive; want[AN2]! += wander(this.t * 9, 3) * 0.03 * alive; want[AF2]! += wander(this.t * 9, 8) * 0.03 * alive; }
      this.settle(0, COUNT, 11, dt);
      if (this.rising && this.fallT >= RISE_TIME) { this.fall = null; this.rising = false; this.contacts.length = 0; }
    } else {
      this.trunk(intent, dt);
      if (changed) this.carry(0, AN1);
      this.settle(0, FNX, 11, dt);
      this.settle(FNX, AN1, 14, dt);
      if (this.stance === 'none') this.off.fill(0, 0, AN1);
    }
    this.lift(track !== null);
    const s = this.frame();
    if (!track) {
      this.arms(s, intent, dt);
      if (changed) this.carry(AN1, COUNT);
      this.settle(AN1, COUNT, intent.stance === 'draw' ? this.pace : intent.stance === 'aim' ? 26 : 12, dt);
      if (this.stance === 'none') { this.off.fill(0); }
      this.point(s, intent);
    }
    this.stance = track ? 'down' : intent.stance;
    this.write(s, track !== null);
    this.face(intent);
    this.before = this.solved;
    this.solved = solve(pose, this.body);
    return pose;
  }

  /* ---------------------------------------------------------------- continuity */

  private readonly lag = new Float64Array(COUNT);
  /** Remembers how far the body is from the new motion, to let it die away. */
  private carry(from: number, to: number): void {
    if (this.stance === 'none') return;
    for (let c = from; c < to; c++) { const d = this.out[c]! - this.want[c]!; this.off[c] = c >= AN1 || c === FNA || c === FFA ? near(d) : d; }
  }
  /** Critically damped: the offsets go as fast as they can without swinging through. */
  private settle(from: number, to: number, rate: number, dt: number): void {
    const e = Math.exp(-rate * dt);
    const { off, push, out, want } = this;
    for (let c = from; c < to; c++) {
      const x = off[c]!;
      const v = push[c]!;
      const k = v + rate * x;
      off[c] = (x + k * dt) * e;
      push[c] = (v - rate * k * dt) * e;
      out[c] = want[c]! + off[c]!;
    }
  }
  private enter(intent: Intent): void {
    const next = intent.stance;
    this.since = 0;
    if (BUSY.has(next)) this.gestureT = 99;
    if (next === 'draw') { this.reachOut = 0; this.hip = 0; this.drawWas = 0; this.pace = 60; }
    // Fired in the same breath the gun came level: he never raised it to his eye.
    if (next === 'fired' && this.stance === 'draw') this.hip = 1;
    if (next === 'holster') { this.spins = this.pose.gun !== 'holster' && !intent.doubled && !intent.kneeling && (this.style === 'swaggering' || (this.seed + this.falls) % 4 === 0); }
    // Only a bullet in the hand or the gun takes it away. A fumble leaves it where it was.
    if (next === 'lost' && this.flinchT < 0.1 && (this.flinchZone === 'gun' || this.flinchZone === 'gunArm')) this.pose.gun = 'gone';
  }
  private kneeling(intent: Intent, dt: number): void {
    if (intent.kneeling && this.kneelT < 0) this.kneelT = 0;
    if (!intent.kneeling) { this.kneelT = -1; this.kneel = approach(this.kneel, 0, 5, dt); return; }
    const was = this.kneelT;
    this.kneelT += dt;
    // The leg is gone from under him: he drops, he does not kneel down.
    this.kneel = Math.max(this.kneel, Math.min(1, (this.kneelT / 0.3) ** 2));
    if (was < 0.3 && this.kneelT >= 0.3 && !this.fall) { this.touch('knee', this.out[DX]! + 4, 0.6); this.push[SPI]! += 4; this.push[HEA]! += 5; }
  }
  private collapse(intent: Intent): void {
    const { down } = intent;
    if (!down) return;
    this.fall = fallFor(down.manner, down.zone, this.kneel > 0.5, !intent.hurtN && !intent.hurtF && down.zone !== 'stomach', Math.abs(Math.floor(this.seed)) + this.falls * 3);
    this.falls += 1;
    this.rising = false;
    this.fallT = 0;
    this.fallPace = 0.94 + ((Math.abs(this.seed) * 0.37) % 1) * 0.12;
    this.start.set(this.out);
    this.off.fill(0);
    this.touched = 0;
    this.contacts.length = 0;
    this.gestureT = 99; this.fakeT = 9;
    // Which way round an arm goes depends on where it was.
    for (const c of [AN1, AF1]) for (let i = 0; i < 3; i++) { const v = near(this.start[c + i]!); this.start[c + i] = v > 1.4 ? v - Math.PI * 2 : v; }
  }
  private touch(what: Contact['what'], x: number, power: number): void { if (this.contacts.length > 40) this.contacts.length = 0; this.contacts.push({ t: this.t, what, x, power }); }

  /* --------------------------------------------------------------------- trunk */

  private trunk(intent: Intent, dt: number): void {
    const { want, seed, kneel: k, bend: b, t } = this;
    const [pel, spi, che, nec, hea, low, breathe] = POSTURE[this.style as Style];
    const { stance } = intent;
    const ready = stance === 'hover' || stance === 'draw' || stance === 'aim';
    const quiet = 1 - 0.8 * Math.max(intent.tension ?? 0, stance === 'aim' ? 0.7 : 0);
    const breath = Math.sin(t * 1.6 + seed) * breathe * quiet * (1 + b * 1.2);
    // Weight goes from one leg to the other, and stays a while.
    const shift = Math.tanh(Math.sin(t * 0.31 + seed) * 3) * (ready || k > 0.2 ? 0 : 1);
    const rock = wander(t * 0.9, seed) * intent.sway + wander(t * 0.7, seed + 3) * 0.5 * quiet;
    this.lag[0] = approach(this.lag[0]!, ready ? 1 : 0, 9, dt);
    this.lag[1] = approach(this.lag[1]!, shift, 2.4, dt);
    const set = this.lag[0]!;
    const w = this.lag[1]!;
    want[DX] = rock + w * 2 - k * 4 - b * 2;
    want[DY] = 2.9 + low * 0.5 + set * 1.7 + breath * 0.35 + Math.abs(w) * 0.7 + k * 45 + b * 6 * (1 - k * 0.6);
    want[PEL] = pel + w * 0.03 - rock * 0.004;
    want[SPI] = spi - w * 0.03 + set * 0.02 + b * 0.36 - rock * 0.004 + k * 0.03;
    want[CHE] = che + breath * 0.012 + w * 0.012 + set * 0.03 + b * 0.36 - rock * 0.003;
    want[NEC] = nec - b * 0.16;
    // Every so often he looks at something else.
    const glance = ready ? 0 : Math.max(0, Math.sin(t * 0.43 + seed * 2.1) - 0.86) * 5;
    want[HEA] = hea + set * 0.04 - b * 0.06 - glance * 0.1 + wander(t * 0.5, seed + 9) * 0.02 * quiet - (want[SPI]! + want[CHE]!) * 0.35 * (1 - b);
    want[FNX] = lerp(FOOT_N, -46, k); want[FNY] = lerp(-9, -22, k) - Math.sin(k * Math.PI) * 15; want[FNA] = k * 0.7;
    want[FFX] = lerp(FOOT_F, 28, k); want[FFY] = -9; want[FFA] = 0;

    if (stance === 'draw') {
      // The hip goes first, the hand goes with it, the shoulders follow.
      const d = clamp(intent.drawT);
      const dip = bump(d, 0, 0.5);
      const rise = smooth((d - 0.4) / 0.6);
      want[DY]! += dip * 3.4; want[PEL]! -= dip * 0.03; want[CHE]! += dip * 0.07 - rise * 0.07; want[SPI]! -= rise * 0.03; want[HEA]! += rise * 0.05 - dip * 0.03; want[DX]! -= rise * 1.5;
      this.pace = 60;
    } else if (stance === 'aim' || stance === 'fired') {
      const lean = this.hip;
      want[CHE]! -= 0.05 + lean * 0.06; want[SPI]! -= 0.02 + lean * 0.06; want[DX]! -= 0.4 + lean * 2; want[HEA]! += 0.06 + this.reachOut * 0.04; want[NEC]! += this.reachOut * 0.06;
    }
    const kick = this.kick();
    want[DX]! -= kick * 2.6; want[SPI]! -= kick * 0.035; want[CHE]! -= kick * 0.085; want[NEC]! += kick * 0.05; want[HEA]! -= kick * 0.05;

    const f = this.fakeT / FAKE[this.fakeKind];
    if (f < 1) {
      const u = Math.sin(clamp(f * 1.15) * Math.PI);
      switch (this.fakeKind) {
        case 'twitch': want[CHE]! += u * 0.05; want[HEA]! += u * 0.05; break;
        case 'reach': want[CHE]! += u * 0.05; want[DY]! += u * 1.4; break;
        case 'shout': want[SPI]! += u * 0.08; want[CHE]! += u * 0.06; want[NEC]! += u * 0.12; want[HEA]! -= u * 0.2; want[DX]! += u * 3; break;
        case 'step': { const up = bump(f, 0, 0.72); want[FFY]! -= up * 16; want[FFX]! += bump(f, 0.1, 0.72) * 7; want[FFA]! -= up * 0.35; want[DX]! += u * 4; want[DY]! -= up * 1; if (f >= 0.72 && f - dt / FAKE.step < 0.72) this.touch('foot', FOOT_F + 6, 0.5); break; }
        case 'signal': want[NEC]! -= u * 0.06; want[HEA]! -= u * 0.16; break;
      }
    }
    const g = this.gestured();
    if (g > 0) {
      const at = this.gestureT;
      switch (this.gestureKind) {
        case 'tip-hat': want[NEC]! += bump(at, 0.45, 1.15) * 0.1; want[HEA]! += bump(at, 0.45, 1.15) * 0.18; break;
        case 'spin-gun': want[HEA]! += g * 0.08; want[CHE]! -= g * 0.03; break;
        case 'crack-neck': { const side = bump(at, 0.15, 0.75) - bump(at, 0.85, 1.55); want[NEC]! += side * 0.2; want[HEA]! += side * 0.34; want[CHE]! -= Math.abs(side) * 0.05; want[DY]! -= Math.abs(side) * 1; break; }
        case 'spit': { const load = bump(at, 0.1, 0.62); const go = bump(at, 0.5, 0.85); want[NEC]! += go * 0.2 - load * 0.1; want[HEA]! += go * 0.34 - load * 0.2; want[CHE]! += go * 0.08 - load * 0.05; break; }
        case 'beckon': want[HEA]! -= g * 0.1; want[CHE]! -= g * 0.05; break;
        case 'bow': { const d = smooth(at / 0.6) * smooth((2 - at) / 0.6); want[SPI]! += d * 0.34; want[CHE]! += d * 0.26; want[HEA]! += d * 0.1; want[DX]! -= d * 7; want[DY]! += d * 2; break; }
        case 'roll-coin': want[HEA]! += g * 0.2 - bump(at, 0.7, 1.35) * 0.42; break;
        case 'pray': want[NEC]! += g * 0.14; want[HEA]! += g * 0.3; want[CHE]! += g * 0.05; break;
        case 'drink': { const up = smooth((at - 0.6) / 0.35) * smooth((1.75 - at) / 0.3); want[NEC]! -= up * 0.16; want[HEA]! -= up * 0.42; want[CHE]! -= up * 0.08; break; }
        case 'flex-fingers': want[HEA]! += g * 0.12; break;
      }
    }
  }
  /** 0-1: the gun jumps in three hundredths of a second and takes ten times as long to come back. */
  private kick(): number { const t = this.kickT; return t > 0.5 ? 0 : this.kickPower * (t < 0.03 ? t / 0.03 : (1 - (t - 0.03) / 0.47) ** 3); }
  private gestured(): number { const len = LENGTH[this.gestureKind]; return this.gestureT >= len ? 0 : smooth(this.gestureT / 0.28) * smooth((len - this.gestureT) / 0.34); }

  /* ---------------------------------------------------------------------- arms */

  /** Points of the trunk the limbs hang from. Reused. */
  private readonly j = { pr: 0, px: 0, py: 0, hnx: 0, hny: 0, hfx: 0, hfy: 0, sx: 0, sy: 0, cr: 0, cx: 0, cy: 0, nx: 0, ny: 0, fx: 0, fy: 0, kx: 0, ky: 0, kr: 0, dx: 0, dy: 0, dr: 0 };
  private frame(): typeof this.j {
    const { j, out, body } = this;
    j.pr = out[PEL]!; j.px = out[DX]!; j.py = -body.hipHeight + out[DY]!;
    let c = Math.cos(j.pr);
    let s = Math.sin(j.pr);
    j.hnx = j.px + body.hipN.x * c - body.hipN.y * s; j.hny = j.py + body.hipN.x * s + body.hipN.y * c;
    j.hfx = j.px + body.hipF.x * c - body.hipF.y * s; j.hfy = j.py + body.hipF.x * s + body.hipF.y * c;
    j.sx = j.px - body.spine.y * s; j.sy = j.py + body.spine.y * c;
    const sr = j.pr + out[SPI]!;
    c = Math.cos(sr); s = Math.sin(sr);
    j.cx = j.sx - body.chest.y * s; j.cy = j.sy + body.chest.y * c; j.cr = sr + out[CHE]!;
    c = Math.cos(j.cr); s = Math.sin(j.cr);
    j.nx = j.cx + body.shoulderN.x * c - body.shoulderN.y * s; j.ny = j.cy + body.shoulderN.x * s + body.shoulderN.y * c;
    j.fx = j.cx + body.shoulderF.x * c - body.shoulderF.y * s; j.fy = j.cy + body.shoulderF.x * s + body.shoulderF.y * c;
    j.kx = j.cx + body.neck.x * c - body.neck.y * s; j.ky = j.cy + body.neck.x * s + body.neck.y * c; j.kr = j.cr + out[NEC]!;
    c = Math.cos(j.kr); s = Math.sin(j.kr);
    j.dx = j.kx + body.head.x * c - body.head.y * s; j.dy = j.ky + body.head.x * s + body.head.y * c; j.dr = j.kr + out[HEA]!;
    return j;
  }
  /** Puts a wrist at a point, blended with where the arm would otherwise be. */
  private put(side: 'N' | 'F', x: number, y: number, hand: number, w = 1, bend: 1 | -1 = 1): void {
    const { j, body, want } = this;
    const c = side === 'N' ? AN1 : AF1;
    const r = side === 'N' ? reach({ x: j.nx, y: j.ny }, { x, y }, body.upperArm, body.foreArm, bend) : reach({ x: j.fx, y: j.fy }, { x, y }, body.upperArm, body.foreArm, bend);
    if (w >= 1) { want[c] = near(r.upper); want[c + 1] = near(r.lower); want[c + 2] = hand; return; }
    want[c]! += near(r.upper - want[c]!) * w; want[c + 1]! += near(r.lower - want[c + 1]!) * w; want[c + 2]! += near(hand - want[c + 2]!) * w;
  }
  private hang(side: 'N' | 'F', intent: Intent): void {
    const { want, j, t, seed } = this;
    const out = POSTURE[this.style as Style][7];
    const c = side === 'N' ? AN1 : AF1;
    const hurt = side === 'N' ? this.hurtN : this.hurtF;
    const swing = Math.sin(t * 1.3 + seed + c) * 0.02 - wander(t * 0.9 - 0.3, seed) * intent.sway * 0.012;
    // A sound arm carries itself a little bent. A shot one just hangs.
    const lean = side === 'N' ? 0.17 + out * 0.012 : -0.05 - out * 0.006;
    want[c] = lerp(lean, side === 'N' ? 0.05 : 0.02, hurt) + swing * (1 + hurt * 2) + j.cr * 0.25 * (1 - hurt);
    want[c + 1] = lerp(side === 'N' ? 0 : -0.2, 0.02, hurt) + swing * (0.6 + hurt * 3);
    want[c + 2] = want[c + 1]! + (hurt ? 0.1 : -0.06);
  }

  private arms(j: typeof this.j, intent: Intent, dt: number): void {
    const { pose, seed, t } = this;
    const main = intent.hand;
    const spare = main === 'N' ? 'F' : 'N';
    const { stance } = intent;
    this.hang('N', intent);
    this.hang('F', intent);
    pose.handN = this.hurtN > 0.5 ? 'dead' : 'loose';
    pose.handF = this.hurtF > 0.5 ? 'dead' : 'loose';
    pose.gunSpin = 0;
    if (this.showing) { pose.gun = 'holster'; this.showing = false; }

    const cp = Math.cos(j.pr);
    const sp = Math.sin(j.pr);
    const hx = main === 'N' ? HOLSTER.x : 9;
    const hy = main === 'N' ? HOLSTER.y : -6;
    const holster = { x: j.px + hx * cp - hy * sp, y: j.py + hx * sp + hy * cp };
    const over = main === 'N' ? { x: holster.x - 8, y: holster.y - 6 } : { x: j.px + 25, y: j.py - 12 };
    const jx = wander(t * 21, seed + 5) * intent.shake * 2.6;
    const jy = wander(t * 25, seed + 6) * intent.shake * 1.7;
    const sx = main === 'N' ? j.nx : j.fx;
    const sy = main === 'N' ? j.ny : j.fy;
    const aim = intent.aimAt ?? { x: sx + 300, y: sy };
    const d = Math.hypot(aim.x - sx, aim.y - sy) || 1;
    const ax = (aim.x - sx) / d;
    const ay = (aim.y - sy) / d;
    const arm = this.body.upperArm + this.body.foreArm;
    if (stance === 'aim') this.reachOut = approach(this.reachOut, 1, 20, dt);
    if (intent.hip) this.hip = approach(this.hip, 1, 16, dt);
    // From the hip the elbow stays at the ribs; at the eye the arm is nearly straight.
    const long = arm * lerp(0.86, 0.95, this.reachOut);
    const level = { x: lerp(sx + ax * long, j.sx + 33, this.hip), y: lerp(sy + ay * long + (1 - this.reachOut) * 4, j.sy - 7, this.hip) };
    const held = main === 'N' ? 'handN' : 'handF';
    const inHand = pose.gun === held;
    const straight = limbAngle(ax, ay);

    switch (stance) {
      case 'hover': {
        const calm = intent.nerve ?? 1;
        this.put(main, over.x + jx + wander(t * 1.1, seed) * 0.7 * (1 - (intent.tension ?? 0)), over.y + jy + (1 - calm) * -4, 0.16 + jx * 0.03);
        pose[held] = 'ready';
        if (pose.gun !== 'gone') pose.gun = 'holster';
        break;
      }
      case 'draw': {
        const k = clamp(intent.drawT);
        this.pace = clamp(((k - this.drawWas) / Math.max(dt, 1e-4)) * 16, 26, 120);
        this.drawWas = k;
        if (k < 0.27) {
          const u = ease.in(k / 0.27);
          this.put(main, lerp(over.x, holster.x, u), lerp(over.y, holster.y, u), 0.1 * (1 - u));
          pose.gun = 'holster';
          pose[held] = k > 0.16 ? 'grip' : 'ready';
        } else {
          // Up out of the leather with the elbow behind him, then around and out: one curve, quick in the middle.
          const u = 1 - (1 - (k - 0.27) / 0.73) ** 1.7;
          const v = 1 - u;
          const back = main === 'N' ? -12 : 4;
          const px = v * v * v * holster.x + 3 * v * v * u * (holster.x + back) + 3 * v * u * u * (j.sx + 26) + u * u * u * level.x;
          const py = v * v * v * holster.y + 3 * v * v * u * (holster.y - 34) + 3 * v * u * u * (sy + 36) + u * u * u * level.y;
          const turn = smooth((u - 0.2) / 0.68);
          // It swings a hair too high before it comes to rest on him.
          this.put(main, px, py, straight * turn - bump(k, 0.78, 1) * 0.14);
          pose.gun = held; pose[held] = 'grip';
        }
        break;
      }
      case 'aim': case 'fired': {
        const kick = this.kick();
        const after = stance === 'fired' ? this.since : 0;
        // Watches, thumbs the hammer, and lets the arm come down: at his side, not across a chest somebody may still be aiming at.
        const cock = bump(after, 0.42, 0.72);
        const rest = smooth((after - 0.95) / 0.7) * (pose.gun === held || pose.gun === 'holster' ? 1 : 0);
        const x = level.x + jx * 0.5 - ax * kick * 9 - cock * 5;
        const y = level.y + jy * 0.5 - kick * 10 - cock * 3;
        this.put(main, lerp(x, main === 'N' ? j.px - 9 : j.px + 24, rest), lerp(y, j.py - 1, rest), lerp(straight, -0.3, rest) - kick * 0.6 - cock * 0.3);
        pose.gun = held; pose[held] = 'grip';
        break;
      }
      case 'holster': {
        const h = this.since;
        if (inHand) {
          const ready = this.spins ? 0.72 : 0.3;
          const home = smooth((h - ready) / 0.26);
          this.put(main, lerp(holster.x + (this.spins ? 14 : -6), holster.x, home), lerp(holster.y - (this.spins ? 26 : 24), holster.y, home), this.spins && h < 0.6 ? -1.1 * smooth((0.62 - h) / 0.2) : 0);
          if (this.spins) pose.gunSpin = -smooth((h - 0.18) / 0.44) * Math.PI * 4;
          pose[held] = 'grip';
          if (h > ready + 0.3) { pose.gun = 'holster'; this.since = 10; }
        } else if (h > 9.99 && h < 10.25) { this.put(main, holster.x, holster.y, 0, 1 - smooth((h - 10) / 0.24)); pose[held] = 'loose'; }
        break;
      }
      case 'lost':
        if (pose.gun === 'gone' && !(main === 'N' ? intent.hurtN : intent.hurtF)) { // Nothing broken, everything ringing.
          const w = smooth(this.since / 0.2) * (1 - smooth((this.since - 1.5) / 0.6));
          const shake = Math.sin(this.since * 26) * Math.max(0, 1 - this.since / 0.9);
          this.put(main, j.sx + 17 + shake * 5, j.sy - 12 + Math.abs(shake) * 5, -1.3 + shake * 0.4, w, 1);
          pose[held] = 'clutch';
        } else if (inHand) { this.put(main, j.px - 8, j.py + 2, 0.12); pose[held] = 'grip'; }
        break;
      default: if (pose.gun !== 'gone') pose.gun = 'holster';
    }

    // A hand on the wound, for as long as there is a hand to spare.
    const tight = this.bend * (1 - (spare === 'N' ? this.hurtN : this.hurtF));
    if (tight > 0.02) {
      const cr = Math.cos(j.pr + this.out[SPI]!);
      const sr = Math.sin(j.pr + this.out[SPI]!);
      const at = { x: j.sx + 12 * cr + 5 * sr, y: j.sy + 12 * sr - 5 * cr };
      this.put(spare, at.x, at.y, spare === 'F' ? 0.9 : -1.45, tight, spare === 'N' ? 1 : 1);
      if (tight > 0.4) pose[spare === 'N' ? 'handN' : 'handF'] = 'clutch';
      if (stance === 'idle' && !inHand) this.put(main, j.px + (main === 'N' ? -10 : 22), j.py + 8, -0.2, this.bend * 0.8);
    }
    this.fakeArms(j, over, holster, main);
    this.gestureArms(j, main);
  }

  private fakeArms(j: typeof this.j, over: Vec, holster: Vec, main: 'N' | 'F'): void {
    const f = this.fakeT / FAKE[this.fakeKind];
    if (f >= 1) return;
    const held = main === 'N' ? 'handN' : 'handF';
    const other = main === 'N' ? 'F' : 'N';
    switch (this.fakeKind) {
      // The hand jumps but the shoulder stays: that is how you know.
      case 'twitch': { const u = bump(f, 0, 1); this.put(main, over.x - 3, over.y - 11, 0.5, u); break; }
      case 'reach': { const u = smooth(f / 0.3) * (1 - smooth((f - 0.55) / 0.45)); this.put(main, holster.x - 1, holster.y - 1, 0, u * 0.96); if (f > 0.22 && f < 0.6) this.pose[held] = 'grip'; break; }
      case 'shout': { const u = smooth(f / 0.2) * (1 - smooth((f - 0.6) / 0.4)); this.put(other, j.cx + (other === 'F' ? 52 : -40), j.cy - 8, other === 'F' ? -1.9 : 1.9, u); break; }
      case 'step': { const u = bump(f, 0.1, 0.9); this.put(other, j.px + (other === 'F' ? 40 : -34), j.py - 6, other === 'F' ? -0.8 : 0.8, u * 0.8); break; }
      case 'signal': { const u = smooth(f / 0.3) * (1 - smooth((f - 0.62) / 0.38)); this.put(other, j.cx + (other === 'F' ? 34 : -34), j.cy - 24, -2.4, u); this.pose[other === 'N' ? 'handN' : 'handF'] = f > 0.34 ? 'fist' : 'ready'; break; }
    }
  }
  private gestureArms(j: typeof this.j, main: 'N' | 'F'): void {
    const g = this.gestured();
    if (g <= 0) return;
    const { pose } = this;
    const t = this.gestureT;
    // A shot arm does not wave.
    const N = this.hurtN < 0.5;
    const F = this.hurtF < 0.5;
    const cr = Math.cos(j.dr);
    const sr = Math.sin(j.dr);
    const face = (x: number, y: number): Vec => ({ x: j.dx + x * cr - y * sr, y: j.dy + x * sr + y * cr });
    switch (this.gestureKind) {
      case 'tip-hat': { if (!N) break; const at = face(25, -28 + bump(t, 0.45, 1.1) * 5); this.put('N', at.x - 2, at.y + 9, -2.7, g); pose.handN = g > 0.7 ? 'fist' : 'loose'; break; }
      case 'spin-gun': {
        if (!(main === 'N' ? N : F) || pose.gun === 'gone') break;
        const held = main === 'N' ? 'handN' : 'handF';
        const out = smooth((t - 0.2) / 0.3) * smooth((1.9 - t) / 0.3);
        this.put(main, lerp(j.px + HOLSTER.x, j.sx + 30, out), lerp(j.py + HOLSTER.y, j.sy - 16, out), -1.5 * out, g);
        if (t > 0.2 && t < 1.84) { this.showing = true; pose.gun = held; pose.gunSpin = -smooth((t - 0.5) / 0.95) * Math.PI * 6; } else pose.gun = 'holster';
        pose[held] = 'grip';
        break;
      }
      case 'beckon': { if (!F) break; const curl = Math.sin(clamp((t - 0.4) / 0.9) * Math.PI * 4 - HALF) * 0.5 + 0.5; this.put('F', j.cx + 50, j.cy - 6, lerp(-1.7, -2.9, curl), g); pose.handF = curl > 0.55 ? 'fist' : 'loose'; break; }
      case 'bow': if (F) { this.put('F', j.sx + 15, j.sy - 12, 1.1, g); pose.handF = 'loose'; } if (N) this.put('N', j.cx - 50, j.cy + 12, 1.5, g); break;
      case 'roll-coin': { if (!N) break; const toss = bump(t, 0.6, 0.78) * 9; this.put('N', j.sx + 25, j.sy - 24 - toss, -1.9 - toss * 0.05, g); pose.handN = t > 0.62 && t < 1.3 ? 'loose' : 'fist'; break; }
      case 'pray': if (N) { this.put('N', j.cx + 20, j.cy - 4, -2.6, g); pose.handN = 'loose'; } if (F) { this.put('F', j.cx + 23, j.cy - 4, -2.6, g); pose.handF = 'loose'; } break;
      case 'drink': { if (!F) break; const up = smooth((t - 0.5) / 0.35) * smooth((1.85 - t) / 0.3); const at = face(19, -3); this.put('F', lerp(j.px + 22, at.x + 3, up), lerp(j.py - 4, at.y + 6, up), lerp(-0.4, -2.2, up), g); pose.handF = 'fist'; break; }
      case 'flex-fingers': { if (!N) break; const open = Math.sin(t * 9) > 0; this.put('N', j.sx + 10, j.sy + 2, -1.1 + Math.sin(t * 9) * 0.2, g); pose.handN = open ? 'ready' : 'fist'; break; }
      case 'crack-neck': case 'spit': break;
    }
  }
  /** Turns the hand so that the line of the barrel runs through the target, from wherever the wrist has got to. */
  private point(j: typeof this.j, intent: Intent): void {
    const { stance, aimAt } = intent;
    if (!aimAt || (stance !== 'aim' && stance !== 'draw' && !(stance === 'fired' && this.since < 0.95))) return;
    const w = stance === 'draw' ? smooth((intent.drawT - 0.8) / 0.2) : 1;
    if (w <= 0) return;
    const { out, body } = this;
    const c = intent.hand === 'N' ? AN1 : AF1;
    const x = (intent.hand === 'N' ? j.nx : j.fx) - Math.sin(out[c]!) * body.upperArm - Math.sin(out[c + 1]!) * body.foreArm;
    const y = (intent.hand === 'N' ? j.ny : j.fy) + Math.cos(out[c]!) * body.upperArm + Math.cos(out[c + 1]!) * body.foreArm;
    const dx = aimAt.x - x;
    const dy = aimAt.y - y;
    const d = Math.hypot(dx, dy);
    if (d < 40) return;
    // The barrel lies 5.5 units above the middle of the fist.
    const exact = limbAngle(dx, dy) + Math.asin(5.5 / d) - this.kick() * 0.6 - (stance === 'fired' ? bump(this.since, 0.42, 0.72) * 0.3 : 0);
    out[c + 2]! += near(exact - out[c + 2]!) * w;
    if (w >= 1) this.off[c + 2] = near(out[c + 2]! - this.want[c + 2]!);
  }

  /* -------------------------------------------------------------------- ground */

  /** Nothing sinks into the ground, and what falls comes to rest on it. */
  private lift(lying: boolean): void {
    const { out } = this;
    if (!lying) return;
    const j = this.frame();
    const down = (y: number, r: number, ox: number, oy: number, radius: number): number => y + ox * Math.sin(r) + oy * Math.cos(r) + radius;
    const wide = this.body.girth > 1.15 ? 1.12 : 1;
    const hip = down(j.py, j.pr, 1, -8, 15.5 * wide);
    const chest = down(j.cy, j.cr, 1.5, -16, 18.5 * wide);
    const head = down(j.dy, j.dr, 3.5, -17, 13.5);
    const deep = Math.max(hip, chest, head);
    if (deep > 0) out[DY]! -= deep;
    if (this.rising) return;
    const mark = (bit: number, low: number, what: Contact['what'], x: number, power: number): void => { if (this.touched & bit || low - Math.max(0, deep) < -2) return; this.touched |= bit; this.touch(what, x, power); };
    mark(1, hip, 'body', j.px, 0.8);
    mark(2, chest, 'body', j.cx, 1);
    mark(4, head, 'head', j.dx, 0.6);
  }
  private readonly lay = new Float64Array(COUNT);
  private dt = 0;
  /** Steepest angle a bone may have before its end goes through the floor. */
  private floor(slot: number, y: number, len: number, angle: number, end: number, fast = 34): number {
    const c = clamp((-end - y) / len, -1, 1);
    // Coming off the ground takes a moment, even when the arithmetic would let go at once.
    const from = this.lay[slot]!;
    const turn = near(angle - from);
    const most = fast * this.dt;
    let to = Math.abs(turn) > most ? from + Math.sign(turn) * most : angle;
    // It stays on the side it came from, or an arm would flip over while it is being pulled upright.
    if (Math.cos(to) > c) to = to - near(to) + (near(from) >= 0 ? 1 : -1) * Math.acos(c);
    this.lay[slot] = to;
    return to;
  }
  private write(j: typeof this.j, lying: boolean): void {
    const { out, body, pose, pose: { rot } } = this;
    this.frame();
    pose.tilt = 0;
    pose.dx = out[DX]!; pose.dy = out[DY]!;
    rot.pelvis = out[PEL]!; rot.spine = out[SPI]!; rot.chest = out[CHE]!; rot.neck = out[NEC]!; rot.head = out[HEA]!;
    const leg = (x: number, y: number, c: number): [number, number, number] => {
      const a = out[c + 2]!;
      // Boots are longer than the shape that is hit.
      const low = Math.max(8 * Math.cos(a) - 8 * Math.sin(a), 27 * Math.sin(a) + 6 * Math.cos(a));
      const ty = Math.min(out[c + 1]!, -low);
      const r = reach({ x, y }, { x: out[c]!, y: ty }, body.thigh, body.shin, -1);
      let { upper, lower } = r;
      if (lying) {
        upper = this.floor(c, y, body.thigh, upper, 8, 24);
        const kx = x - Math.sin(upper) * body.thigh;
        const ky = y + Math.cos(upper) * body.thigh;
        if (upper !== r.upper) lower = limbAngle(out[c]! - kx, ty - ky);
        lower = this.floor(c + 1, ky, body.shin, lower, Math.min(low, 28), 24);
        const bit = c === FNX ? 8 : 16;
        if (!this.rising && !(this.touched & bit) && ky > -12 && y > -80) { this.touched |= bit; if (this.kneel < 0.5) this.touch('knee', kx, 0.5); }
      }
      else { this.lay[c] = upper; this.lay[c + 1] = lower; }
      return [upper, lower, a];
    };
    const n = leg(j.hnx, j.hny, FNX);
    const f = leg(j.hfx, j.hfy, FFX);
    rot.legN1 = n[0] - j.pr; rot.legN2 = n[1] - n[0]; rot.footN = n[2] - n[1];
    rot.legF1 = f[0] - j.pr; rot.legF2 = f[1] - f[0]; rot.footF = f[2] - f[1];
    if (lying) {
      this.dropArm(AN1, j.ny, pose.gun === 'handN');
      this.dropArm(AF1, j.fy, pose.gun === 'handF');
    } else for (let c = AN1; c < COUNT; c++) this.lay[c] = out[c]!;
    rot.armN1 = out[AN1]! - j.cr; rot.armN2 = out[AN2]! - out[AN1]!; rot.handN = out[HN]! - out[AN2]!;
    rot.armF1 = out[AF1]! - j.cr; rot.armF2 = out[AF2]! - out[AF1]!; rot.handF = out[HF]! - out[AF2]!;
  }
  private dropArm(c: number, y: number, armed: boolean): void {
    const { out, body } = this;
    out[c] = this.floor(c, y, body.upperArm, out[c]!, 6);
    const ey = y + Math.cos(out[c]!) * body.upperArm;
    out[c + 1] = this.floor(c + 1, ey, body.foreArm, out[c + 1]!, 5);
    const wy = ey + Math.cos(out[c + 1]!) * body.foreArm;
    out[c + 2] = this.floor(c + 2, wy, armed ? 34 : 9, out[c + 2]!, 3);
  }

  private face(intent: Intent): void {
    const { pose } = this;
    const hit = this.flinchT < 0.5 && this.flinchZone !== 'miss' && this.flinchPower > 0.3;
    const g = this.gestured();
    if (this.fall) {
      const spent = this.fall === 'surrendered' || this.fall === 'spent';
      pose.face = this.rising ? (this.fallT > 2.66 ? 'narrow' : 'dead') : spent ? 'pain' : this.fallT < 0.16 ? 'wide' : 'dead';
      if (!this.rising || this.fallT < 0.5) {
        pose.handN = pose.gun === 'handN' && !spent ? 'grip' : this.fall === 'surrendered' && this.fallT > 0.5 ? 'ready' : 'dead';
        pose.handF = pose.gun === 'handF' && !spent ? 'grip' : this.fall === 'surrendered' && this.fallT > 0.5 ? 'ready' : 'dead';
      }
      if (spent && pose.gun !== 'holster') pose.gun = 'gone';
      if (this.rising) { pose.gun = 'holster'; pose.gunSpin = 0; }
      return;
    }
    if (hit) pose.face = this.flinchZone === 'hat' ? 'wide' : 'pain';
    else if (this.flinchT < 0.35 && this.flinchZone === 'miss') pose.face = 'wide';
    else if (this.fakeT < FAKE.shout && this.fakeKind === 'shout') pose.face = 'shout';
    else if (this.fakeT < FAKE.reach && this.fakeKind !== 'step') pose.face = 'smirk';
    else if (this.bend > 0.5) pose.face = intent.stance === 'aim' ? 'grit' : 'pain';
    else if (g > 0.3) pose.face = this.gestureKind === 'drink' || this.gestureKind === 'pray' ? 'calm' : this.gestureKind === 'crack-neck' ? 'grit' : this.gestureKind === 'flex-fingers' || this.gestureKind === 'spit' ? 'narrow' : 'smirk';
    else if (intent.stance === 'draw' || (intent.stance === 'fired' && this.kickT < 0.3)) pose.face = 'grit';
    else if (intent.stance === 'hover' || intent.stance === 'aim') pose.face = intent.kneeling || intent.hurtN || intent.hurtF ? 'grit' : 'narrow';
    else pose.face = intent.kneeling || intent.hurtN || intent.hurtF ? 'grit' : 'calm';
  }
}
export { BONES };
