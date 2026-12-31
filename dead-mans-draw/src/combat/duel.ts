// CONTRACT: DuelSim's public surface. Pure and deterministic: the same config, inputs and steps give the same duel.
import { Emitter } from '../core/emitter';
import { approach, clamp, lerp, wander, type Vec } from '../core/math';
import { Rng } from '../core/rng';
import { Animator, idleIntent, RISE_TIME, type Contact, type Intent } from '../rig/animator';
import { centerOf, distanceTo, hitShapes, hitTest, muzzleOffset, type HitShape } from '../rig/hit';
import { bodySpec, fromBone, type Pose } from '../rig/skeleton';
import { other, type Side } from '../types/common';
import { NO_WOUNDS, type CombatStats, type DownManner, type DuelConfig, type DuelEvent, type DuelistSetup, type DuelPhase, type DuelResult, type ExchangePlan, type ExchangeRecord, type GunState, type HitPart, type Impact, type Wounds, type Zone } from '../types/duel';
import { COLD_STEEL, HAIR_TRIGGER, HEAVY_SLUG, LONG_EYE, LUCKY_CIRCLE, LUCKY_ODDS, MARKED_CARD, RECKONING, SECOND_WIND, TILL_DEATH, TILL_DEATH_WINDOW, WHIP_HAND, WHIP_SPEED } from './passives';
import { announced, FALSE_SIGNAL, GLINT, MIRROR, ROPE, SAND } from './tricks';
import { finished, handFor, handicap, isLethal, TRAUMA, wound, zoneOf, type Handicap } from './wounds';

const STEP = 1 / 120;

/* --------------------------------------------------------------- how it feels
 * Every number a thumb can feel, from the grip to the shot. Seconds, fractions, or world units: a head is 31 wide, a chest 40,
 * and at normal sensitivity the sights travel 1.35 units for every pixel of thumb. */

/** A sudden pull this long before the signal is a foul; the slow drift of a resting thumb is not. */
export const FOUL_PULL = 24;
/** And this much after it means business. */
export const DRAW_PULL = 7;
/** How readily the resting point follows a thumb that slides while it waits. */
export const DRIFT = 2.2;
/** Seconds of fumbling, the first time and every time after that. */
const FUMBLE = [0.55, 0.8] as const;
/** What the nerve is worth, from a cold hand to a steady one: time to draw, first circle, wander. */
export const NERVE = { draw: [1.3, 0.88], open: [1.35, 0.85], sway: [1.35, 0.85] } as const;
/** Seconds the trembling costs: how fast the nerve sinks once the hand has been up too long, and how far. */
export const TREMBLE = { rate: 0.3, floor: 0.3 };
/** Where the sights first show, measured from between his boots: at his shins, a little in front of him. */
const START: Vec = { x: -24, y: -36 };
/** While the gun is on its way up: how much of a sideways thumb counts (thumbs move in arcs), and how the assist finds the man. */
const RISE = { aside: 0.7, home: 3 };
/** Thumb lifted while the gun is still coming up: it goes off this far through the draw, this much wider than the open circle. */
export const HIP = { at: 0.78, open: 1.25 };
/** The circle closes quickly, then slowly, and is done after exactly the revolver's focus time. A longer tail makes it more even. */
export const TAIL = 0.16;
/** Moving opens it: units per unit of thumb speed, at most this many, gone again at this rate. */
export const BLOOM = { per: 0.022, most: 16, fade: 14 };
/** Sight travel once the circle has closed: a settled hand works finer. */
export const FINE = 0.75;
/** Assist: how much the sights drag while they are on him; how near they must rest to be drawn in, and how fast. */
export const DRAG = 0.38;
const MAGNET = { reach: 16, pull: 22, rest: 60 };
/** The barrel hardly wanders when it comes level, fully after a moment, and more and more once the arm tires. */
export const WANDER = { first: 0.45, full: 0.8, tired: 2.2, weary: 0.5 };
/** Bullets crowd the middle of the circle: 0.5 would spread them evenly, 1 pulls them in hard. */
export const CROWD = 0.72;
/** Lifting a thumb rolls it. Movement this recent and this small is the finger leaving the glass, not an opinion about where to shoot. */
export const LIFT_OFF = { back: 0.045, most: 16 };
/** Whoever fires first wins: a bullet fired by somebody with his own death already in the air only wounds. Two shots closer together
 *  than this many seconds count as one moment, and then both can die of it. That is the dead man's draw. */
const SAME_MOMENT = 0.04;
/** Recoil: how much wider the first circle is after a shot in the exchange before, for a revolver that kicks as hard as they come. */
const KICK = 0.35;
/** Reload: the share of the time to a steady nerve that depends on it from the second exchange on, and the reload that changes nothing. */
const RELOAD = { share: 0.4, plain: 2.1 };
/** The most one wound can take out of a body. Dying of it takes two. */
const WORST_WOUND = 92;

/** Seconds from the end of an exchange to the next one. */
const AFTERMATH = 1.7;
/** Seconds a man who gets back up lies there first. Long enough to believe it. */
const LIE_STILL = 1.1;
const STANCE: Record<GunState, Intent['stance']> = { waiting: 'idle', hover: 'hover', fumble: 'idle', drawing: 'draw', aiming: 'aim', fired: 'fired', lost: 'lost', holstering: 'holster', down: 'down' };

/** World distance between the two for a number of paces. */
export const separation = (paces: number): number => 330 + (clamp(paces, 5, 80) - 8) * 10.8;

/** Distance opens the circle: gently inside the revolver's range, quickly beyond it. */
export function reach(stats: Pick<CombatStats, 'range' | 'passive'>, paces: number, beyond = true): number {
  const open = (paces / 20) ** 0.55 * (beyond ? 1 + Math.max(0, paces - stats.range) / stats.range : 1);
  return stats.passive === 'long-eye' && open > 1 ? 1 + (open - 1) * LONG_EYE : open;
}

const NOTHING: readonly Contact[] = [];

export class Duelist {
  state: GunState = 'waiting';
  stateT = 0;
  hand: 'N' | 'F' = 'N';
  wounds: Wounds;
  /** What he was carrying when this exchange began. */
  before: Wounds;
  bullets: number;
  hat: boolean;
  drawT = 0;
  drawTime = 0.4;
  shotThisExchange = false;
  armor: Partial<Record<Zone, number>>;
  undying: number;
  down: { manner: DownManner; zone: Zone } | null = null;
  /** Extra error and delay from being hit, shot at, or losing a hat. Fades between exchanges. */
  rattled = 0;
  readonly animator: Animator;
  readonly intent: Intent = idleIntent();
  private cached: { shapes: HitShape[]; hat: boolean; gun: Pose['gun'] } | null = null;
  private heard = 0;

  constructor(readonly side: Side, readonly setup: DuelistSetup, readonly x: number, bullets: number, seed: number) {
    this.wounds = { ...NO_WOUNDS, ...setup.wounds };
    this.before = this.wounds;
    this.hand = handFor(this.wounds) ?? 'N';
    this.bullets = bullets;
    this.hat = setup.hasHat;
    this.armor = { ...setup.traits.armor };
    this.undying = setup.traits.undying ?? 0;
    this.animator = new Animator(bodySpec(setup.body, setup.build), seed, setup.style);
    // Somebody who walks in hurt is already on his knee or bent over when the curtain goes up.
    if (this.wounds.stomach + this.wounds.legN + this.wounds.legF > 0) {
      this.carry();
      for (let i = 0; i < 30; i++) this.move(1 / 30);
      this.heard = this.animator.contacts.length;
    }
  }
  /** What his wounds do to the way he stands. */
  carry(): void {
    const { intent, wounds: w } = this;
    intent.hand = this.hand;
    intent.hurtN = w.armN > 0;
    intent.hurtF = w.armF > 0;
    if (w.stomach > 0) intent.doubled = true;
    if (w.legN + w.legF > 0) intent.kneeling = true;
  }
  /** +1 looks right, -1 looks left. */
  get face(): 1 | -1 { return this.side === 'player' ? 1 : -1; }
  toLocal(p: Vec): Vec { return { x: (p.x - this.x) * this.face, y: p.y }; }
  toWorld(p: Vec): Vec { return { x: this.x + p.x * this.face, y: p.y }; }
  /** Where he can be hit in the pose he is in now. Worked out once per pose, however often it is asked for. */
  shapes(): HitShape[] {
    const { hat, animator: { solved, body, pose: { gun } } } = this;
    if (!this.cached || this.cached.hat !== hat || this.cached.gun !== gun) this.cached = { shapes: hitShapes(solved, body, { hat, gun }), hat, gun };
    return this.cached.shapes;
  }
  /** Steps the body. The only place that may, because the hit shapes go stale with it. */
  move(h: number): void { this.animator.update(h, this.intent); this.cached = null; }
  /** What met the ground since the last time somebody asked. */
  landed(): readonly Contact[] {
    const { contacts } = this.animator;
    if (contacts.length < this.heard) this.heard = 0;
    if (contacts.length === this.heard) return NOTHING;
    const news = contacts.slice(this.heard);
    this.heard = contacts.length;
    return news;
  }
  /** Shot dead to all appearances, but he is not done. */
  get playingDead(): boolean { return this.intent.down !== null && this.down === null; }
  getUp(): void { this.animator.revive(); this.intent.down = null; this.heard = this.animator.contacts.length; }
  set(state: GunState): void { this.state = state; this.stateT = 0; }
  get active(): boolean { return this.state !== 'fired' && this.state !== 'lost' && this.state !== 'down' && this.state !== 'holstering'; }
}

export interface AimView {
  /** Where the sights are right now, wander included, world space. */
  x: number; y: number;
  /** Radius of the circle the shot will land in. */
  spread: number;
  /** 0 hidden, 1 the gun is level. */
  ready: number;
  /** What the sights are resting on. */
  zone: Zone;
  /** 0-1: how far the circle has closed. At 1 it will not get any smaller: that is the moment. */
  settled: number;
}

interface Flight { hit: Impact; left: number; fired: number }

export class DuelSim {
  readonly events = new Emitter<DuelEvent>();
  readonly player: Duelist;
  readonly enemy: Duelist;
  readonly aim: AimView = { x: 0, y: 0, spread: 40, ready: 0, zone: 'miss', settled: 0 };
  phase: DuelPhase = 'waiting';
  phaseT = 0;
  time = 0;
  exchange = 0;
  /** 0-1, rises in the last moments before an honest signal. */
  tension = 0;
  /** 0-1, how near the enemy is to pulling the trigger. */
  danger = 0;
  nerve = 0;
  /** The hand has been up too long. */
  shaking = false;
  /** Seconds since the signal, or null before it. */
  sinceSignal: number | null = null;
  gripping = false;
  plan: ExchangePlan;
  result: DuelResult | null = null;

  private readonly rng: Rng;
  private readonly aimRng: Rng;
  private acc = 0;
  /** Time the bodies have not lived through yet. Always one step, except headless. */
  private owed = 0;
  private wait = 3;
  private held = 0;
  /** Multiplies the time until the nerve is steady: reload and second wind, from the second exchange on. */
  private pace = 1;
  /** 0-1: the kick of the last shot, still in the wrist. */
  private kick = 0;
  private anchor: Vec = { x: 0, y: 0 };
  private thumb: Vec = { x: 0, y: 0 };
  private sights: Vec = { x: 0, y: 0 };
  /** Where the sights were before each movement of the last few hundredths. */
  private trail: { t: number; x: number; y: number }[] = [];
  private speed = 0;
  /** 1 as open as it gets, 0 closed. */
  private loose = 1;
  private hipPending = false;
  private fumbleLeft = 0;
  private fouls = 0;
  private fakes: ExchangePlan['fakes'] = [];
  private flights: Flight[] = [];
  private shotId = 0;
  private spentT = 0;
  /** Earliest moment of the aftermath at which the next exchange may start: somebody is still getting to his feet. */
  private notBefore = 0;
  private ropeAt = -1;
  private enemyShots = 0;
  private enemyAim = { left: 0, target: 'chest' as Zone };
  private records: ExchangeRecord[] = [];
  private tally = { shots: 0, hits: 0, zones: [] as Zone[], hat: false, disarmed: false, quality: 0 };
  private lastEnemyZone: Zone | null = null;

  /* What the player's passive has in store for this duel. */
  private readonly lucky: boolean;
  private readonly marked: number;
  private pardons: number;
  private whipped = false;
  private avenging = false;

  /**
   * `headless`: nobody is watching. The rules and the clock stay exactly the same, but while no bullet can fly the bodies are only
   * brought up to date ten times a second, which makes a duel several times cheaper. For bots and balancing.
   */
  constructor(readonly cfg: DuelConfig, private readonly headless = false) {
    this.rng = new Rng(cfg.seed);
    this.aimRng = this.rng.fork('aim');
    const { rules } = cfg;
    const half = separation(cfg.distance) / 2;
    this.player = new Duelist('player', cfg.player, -half, rules.bullets, this.rng.int(0, 1e6));
    // The player's rounds may be counted (survival); his never run out before the duel does.
    this.enemy = new Duelist('enemy', cfg.enemy, half, Math.max(rules.bullets, rules.exchanges), this.rng.int(0, 1e6));
    this.enemy.intent.sway = cfg.enemy.traits.sway ?? 0;
    this.plan = { reaction: 1, drawTime: 0.5, aimTime: 1, target: 'chest', error: 20, fakes: [], tricks: [] };
    const { passive } = cfg.player.stats;
    const fate = this.rng.fork('passive');
    this.lucky = passive === 'lucky-seven' && fate.chance(LUCKY_ODDS);
    this.marked = passive === 'marked-card' ? fate.int(1, rules.exchanges) : 0;
    this.pardons = passive === 'last-word' ? 1 : 0;
  }

  /* ------------------------------------------------------------- the clock */

  /** Starts the first exchange. Until then both just stand there. */
  begin(): void { if (this.phase === 'waiting') this.startExchange(false); }

  /** Moves the duel on by dt seconds of duel time. The scene slows time by passing less. */
  advance(dt: number): void {
    this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= STEP) { this.acc -= STEP; this.tick(STEP); }
  }

  /** 0-1: how far the clock stands between the last step and the next. Pictures are drawn between the two, so slow motion stays smooth. */
  get alpha(): number { return this.acc / STEP; }

  /** 1 to 0 while he is spent and you are not: how much of your free moment is left. Null: there is none. */
  get grace(): number | null {
    if (this.phase !== 'draw' || this.enemy.active || !this.player.active) return null;
    return clamp(1 - this.spentT / this.cfg.rules.grace);
  }

  /** For interruptions (phone call, app switch): the current exchange starts over with a new wait. Once a shot has been fired it is too late for that. */
  restartExchange(): void {
    if (this.phase === 'standoff' || (this.phase === 'draw' && !this.player.shotThisExchange && !this.enemy.shotThisExchange && !this.flights.length)) {
      this.exchange -= 1;
      this.records.pop();
      this.startExchange(true);
    }
  }

  private tick(h: number): void {
    this.time += h;
    this.phaseT += h;
    this.player.stateT += h;
    this.enemy.stateT += h;
    if (this.phase === 'standoff') this.standoff(h);
    else if (this.phase === 'draw') this.drawPhase(h);
    else if (this.phase === 'aftermath') this.aftermath();
    this.fly(h);
    this.bodies(h);
    this.speed = approach(this.speed, 0, BLOOM.fade, h);
  }
  private bodies(h: number): void {
    this.owed += h;
    if (this.headless && this.phase !== 'draw' && this.owed < 0.1) return;
    this.pose(this.player, this.owed);
    this.pose(this.enemy, this.owed);
    this.owed = 0;
  }

  /* --------------------------------------------------------------- input */

  /** Thumb down on the iron. */
  press(): void {
    if (this.gripping || this.phase === 'over') return;
    this.gripping = true;
    this.held = 0;
    this.shaking = false;
    this.thumb = { x: 0, y: 0 };
    this.anchor = { x: 0, y: 0 };
    if (this.player.state === 'waiting') this.player.set('hover');
    this.events.emit({ type: 'grip', on: true });
    // Nobody gripping at the signal can still grab for it, cold.
    if (this.phase === 'draw' && this.player.state === 'hover' && this.fumbleLeft <= 0) this.startDraw({ x: 0, y: 0 });
  }

  /** Thumb moved, in world units (CSS pixels / camera zoom). */
  move(dx: number, dy: number): void {
    if (!this.gripping) return;
    this.thumb = { x: this.thumb.x + dx, y: this.thumb.y + dy };
    const { state } = this.player;
    if (state === 'drawing' || state === 'aiming') {
      this.steer(dx, dy);
      return;
    }
    if (state !== 'hover') return;
    const pull = { x: this.thumb.x - this.anchor.x, y: this.thumb.y - this.anchor.y };
    const far = Math.hypot(pull.x, pull.y);
    if (this.phase === 'standoff' && far > FOUL_PULL) this.foul();
    else if (this.phase === 'draw' && far > DRAW_PULL) this.startDraw(pull);
  }

  /** Thumb up. */
  release(): void {
    if (!this.gripping) return;
    this.letGo();
    if (this.cfg.aim.trigger !== 'release') return;
    if (this.player.state === 'drawing') this.hipPending = true;
    else if (this.player.state === 'aiming') { this.takeBack(); this.playerShoots(false); }
  }

  /** The system took the touch away (a call, a notification, the pause button). Never a shot: a raised gun stays up and the next touch takes it over. */
  cancel(): void { if (this.gripping) this.letGo(); }

  /** The separate trigger, for players who prefer one. */
  fire(): void {
    if (this.player.state === 'aiming') this.playerShoots(false);
    else if (this.player.state === 'drawing') this.hipPending = true;
  }

  private letGo(): void {
    this.gripping = false;
    this.events.emit({ type: 'grip', on: false });
    if (this.player.state === 'hover') { this.player.set('waiting'); this.nerve = 0; }
  }

  /** Puts the sights back where they were before the thumb rolled off the glass. */
  private takeBack(): void {
    const from = this.trail.find((p) => p.t >= this.time - LIFT_OFF.back);
    if (!from) return;
    const dx = from.x - this.sights.x;
    const dy = from.y - this.sights.y;
    if (Math.hypot(dx, dy) > LIFT_OFF.most) return;
    this.sights = { x: from.x, y: from.y };
    this.aim.x += dx;
    this.aim.y += dy;
  }

  /* ----------------------------------------------------------- an exchange */

  private startExchange(again: boolean): void {
    this.exchange += 1;
    this.phase = 'standoff';
    this.phaseT = 0;
    this.sinceSignal = null;
    this.tension = 0;
    this.danger = 0;
    this.spentT = 0;
    this.enemyShots = 0;
    this.hipPending = false;
    this.fumbleLeft = 0;
    this.nerve = 0;
    this.held = 0;
    this.shaking = false;
    this.aim.ready = 0;
    this.aim.settled = 0;
    const { rules, enemy, player: { stats } } = this.cfg;
    const last = this.records[this.records.length - 1];
    this.kick = last && last.shotTime !== null ? stats.recoil : 0;
    this.pace = this.exchange === 1 ? 1 : (1 - RELOAD.share + (RELOAD.share * stats.reloadTime) / RELOAD.plain) * (stats.passive === 'second-wind' ? SECOND_WIND : 1);
    this.wait = this.rng.range(rules.wait[0], rules.wait[1]);
    for (const d of [this.player, this.enemy]) {
      d.shotThisExchange = false;
      d.before = d.wounds;
      d.drawT = 0;
      if (!again) d.rattled *= 0.45;
      const hand = handFor(d.wounds) ?? d.hand;
      if (hand !== d.hand) { d.hand = hand; this.events.emit({ type: 'hands-switched', who: d.side, hand }); }
      d.animator.pose.gun = 'holster';
      d.set('waiting');
    }
    if (this.gripping) { this.player.set('hover'); this.anchor = { ...this.thumb }; }
    const plan = enemy.brain.plan({
      exchange: this.exchange, exchanges: rules.exchanges, distance: this.cfg.distance,
      own: this.enemy.wounds, foe: this.player.wounds, hand: this.enemy.hand,
      playerTimes: this.records.map((r) => r.shotTime).filter((t): t is number => t !== null),
      playerFouls: this.fouls, lastEnemyZone: this.lastEnemyZone,
    });
    const lies = plan.tricks.includes('fake-signal') && !plan.fakes.some((f) => f.kind === 'signal') ? [{ at: this.rng.fork(`lie ${this.exchange}`).range(...FALSE_SIGNAL), kind: 'signal' as const }] : [];
    this.plan = { ...plan, fakes: [...plan.fakes, ...lies].sort((a, b) => a.at - b.at) };
    this.fakes = [...this.plan.fakes];
    this.records.push({ n: this.exchange, reaction: null, shotTime: null, zone: null, enemyShotTime: null, enemyZone: null, foul: false, nerve: 0 });
    this.events.emit({ type: 'exchange', n: this.exchange, plan: this.plan });
    for (const trick of plan.tricks) if (announced(trick)) this.events.emit({ type: 'trick', trick });
  }

  private get record(): ExchangeRecord { return this.records[this.records.length - 1] as ExchangeRecord; }

  private standoff(h: number): void {
    const { plan } = this;
    // A thumb that slowly slides is forgiven: the anchor follows it.
    this.anchor.x = approach(this.anchor.x, this.thumb.x, DRIFT, h);
    this.anchor.y = approach(this.anchor.y, this.thumb.y, DRIFT, h);
    if (this.fumbleLeft > 0 && this.player.state === 'fumble') {
      this.fumbleLeft -= h;
      if (this.fumbleLeft <= 0) this.player.set(this.gripping ? 'hover' : 'waiting');
    } else if (this.gripping && this.player.state === 'hover') this.steady(h);
    this.tension = plan.dirtyAt === undefined ? clamp((this.phaseT - (this.wait - 1.35)) / 1.35) : 0;

    const next = this.fakes[0];
    if (next && this.phaseT >= next.at * this.wait) {
      this.fakes.shift();
      this.enemy.animator.fake(next.kind);
      this.events.emit({ type: 'fake', kind: next.kind });
    }
    if (plan.dirtyAt !== undefined && this.phaseT >= plan.dirtyAt * this.wait) this.signal(true);
    else if (this.phaseT >= this.wait) this.signal(false);
  }

  private steady(h: number): void {
    const { stats } = this.cfg.player;
    this.held += h;
    const full = stats.nerveTime * this.playerHandicap().nerve * this.pace;
    const tired = full + stats.nerveHold;
    const before = this.nerve;
    this.nerve = this.held <= full ? this.held / full : this.held <= tired ? 1 : Math.max(TREMBLE.floor, 1 - (this.held - tired) * TREMBLE.rate);
    if (before < 1 && this.nerve >= 1) this.events.emit({ type: 'nerve', state: 'steady' });
    if (!this.shaking && this.held > tired) { this.shaking = true; this.events.emit({ type: 'nerve', state: 'shaking' }); }
  }

  /** Too soon. The hand slips, and from the second time on a round goes into the dust with it. */
  private foul(): void {
    this.anchor = { ...this.thumb };
    if (this.pardons > 0) {
      this.pardons -= 1;
      this.events.emit({ type: 'foul', count: this.fouls, bulletLost: false, forgiven: true });
      return;
    }
    this.fouls += 1;
    this.record.foul = true;
    this.nerve = 0;
    this.held = 0;
    this.shaking = false;
    const bulletLost = this.fouls >= 2 && this.player.bullets > 0;
    if (bulletLost) this.player.bullets -= 1;
    this.fumbleLeft = this.fouls === 1 ? FUMBLE[0] : FUMBLE[1];
    this.player.set('fumble');
    this.events.emit({ type: 'foul', count: this.fouls, bulletLost });
  }

  private signal(dirty: boolean): void {
    this.phase = 'draw';
    this.phaseT = 0;
    this.sinceSignal = 0;
    this.tension = 1;
    this.anchor = { ...this.thumb };
    this.record.nerve = this.nerve;
    const { plan } = this;
    this.enemyAim = { left: plan.aimTime, target: plan.target };
    this.ropeAt = plan.tricks.includes('rope') ? this.rng.range(...ROPE.after) : -1;
    this.events.emit({ type: 'signal', dirty });
    if (plan.tricks.includes('sand')) this.events.emit({ type: 'trick', trick: 'sand' });
  }

  private startDraw(pull: Vec): void {
    const { player } = this;
    const { stats } = this.cfg.player;
    if (player.bullets <= 0) { this.events.emit({ type: 'click', by: 'player' }); player.set('lost'); return; }
    player.drawTime = stats.drawTime * this.playerHandicap().draw * lerp(...NERVE.draw, this.nerve) * (this.marked === this.exchange ? MARKED_CARD : 1);
    player.drawT = 0;
    player.set('drawing');
    this.sights = { x: this.enemy.x + START.x, y: START.y };
    this.trail = [];
    this.loose = 1;
    this.whipped = false;
    this.steer(pull.x, pull.y);
    this.record.reaction = this.sinceSignal;
    this.events.emit({ type: 'draw', by: 'player', reaction: this.sinceSignal ?? 0 });
  }

  /* ------------------------------------------------------------------ aim */

  private playerHandicap(): Handicap { return handicap(this.player.wounds, this.player.hand); }
  private far(stats: CombatStats, beyond = true): number { return reach(stats, this.cfg.distance, beyond); }
  private get luck(): number { return this.lucky && this.tally.shots === 0 ? LUCKY_CIRCLE : 1; }
  /** Radius the instant the gun comes level. */
  private openSpread(): number {
    const { stats } = this.cfg.player;
    return stats.hipSpread * this.far(stats) * this.playerHandicap().spread * lerp(...NERVE.open, this.nerve) * (this.plan.tricks.includes('sand') ? SAND.open : 1) * (1 + KICK * this.kick) * this.luck;
  }
  /** Radius once the hand has settled. */
  private closedSpread(): number {
    const { stats } = this.cfg.player;
    return stats.spread * this.far(stats) * this.playerHandicap().spread * (this.plan.tricks.includes('glint') ? GLINT : 1) * this.luck;
  }

  private steer(dx: number, dy: number): void {
    const { sensitivity, assist } = this.cfg.aim;
    const aiming = this.player.state === 'aiming';
    const drag = aiming ? (this.aim.zone !== 'miss' ? 1 - DRAG * assist : 1) * lerp(1, FINE, this.aim.settled) : 1;
    const k = this.cfg.player.stats.aimSpeed * sensitivity * drag;
    this.trail = this.trail.filter((p) => p.t >= this.time - LIFT_OFF.back);
    this.trail.push({ t: this.time, x: this.sights.x, y: this.sights.y });
    this.sights.x = clamp(this.sights.x + dx * k * (aiming ? 1 : RISE.aside), this.enemy.x - 230, this.enemy.x + 170);
    this.sights.y = clamp(this.sights.y + dy * k, -330, 34);
    this.speed = Math.min(1400, this.speed + Math.hypot(dx, dy) * k * 9);
    if (this.speed > WHIP_SPEED) this.whipped = true;
  }
  /** Something other than the thumb moves the sights: there is nothing to take back to. */
  private shove(dx: number, dy: number, open: number): void {
    this.sights.x += dx;
    this.sights.y += dy;
    this.trail = [];
    this.loose = Math.min(1, this.loose + open);
  }

  private drawPhase(h: number): void {
    this.sinceSignal = (this.sinceSignal ?? 0) + h;
    this.enemyTurn(h);
    this.playerTurn(h);
    this.sight(h);

    if (this.flights.length) { this.spentT = 0; return; }
    if (this.player.state === 'down' || this.enemy.state === 'down') { if ((this.spentT += h) > 0.25) this.endExchange(); return; }
    if (!this.enemy.active) {
      // The free moment does not run while the gun is still on its way up.
      if (this.player.state !== 'drawing') this.spentT += h;
      if (this.spentT > (this.player.active ? this.cfg.rules.grace : 0.35)) this.endExchange();
    } else if (this.cfg.rules.harmless && !this.player.active) {
      if ((this.spentT += h) > 0.35) this.endExchange();
    } else if (this.sinceSignal > 9) this.endExchange();
  }

  private playerTurn(h: number): void {
    const { player } = this;
    if (player.state === 'fumble') {
      this.fumbleLeft -= h;
      if (this.fumbleLeft <= 0) { player.set(this.gripping ? 'hover' : 'waiting'); this.anchor = { ...this.thumb }; }
    } else if (player.state === 'drawing') {
      player.drawT = Math.min(1, player.drawT + h / player.drawTime);
      if (this.hipPending && player.drawT >= HIP.at) this.playerShoots(true);
      else if (player.drawT >= 1) { player.set('aiming'); this.events.emit({ type: 'level', by: 'player' }); }
    } else if (player.state === 'aiming' && this.ropeAt > 0 && player.stateT > this.ropeAt) {
      this.ropeAt = -1;
      const pull = this.rng.range(...ROPE.drag);
      this.shove(-pull * ROPE.aside, pull, ROPE.open);
      this.events.emit({ type: 'trick', trick: 'rope' });
    }
  }

  /** The circle closes by itself, opens while the thumb moves, and the barrel wanders all the while. What is shown is what the bullet gets. */
  private sight(h: number): void {
    const { player, aim } = this;
    const { stats } = this.cfg.player;
    const { assist } = this.cfg.aim;
    const aiming = player.state === 'aiming';
    aim.ready = player.state === 'drawing' ? player.drawT * 0.6 : aiming ? 1 : 0;
    if (!aim.ready) { aim.zone = 'miss'; aim.settled = 0; return; }
    const hc = this.playerHandicap();
    const open = this.openSpread();
    if (aiming) {
      const quick = (this.avenging ? RECKONING : 1) * (this.whipped ? WHIP_HAND : 1) / (this.plan.tricks.includes('sand') ? SAND.close : 1);
      const rate = (Math.log((1 + TAIL) / TAIL) * quick) / stats.focusTime;
      this.loose = Math.max(0, this.loose - (this.loose + TAIL) * (1 - Math.exp(-rate * h)));
      const bloom = Math.min(BLOOM.most, this.speed * BLOOM.per);
      const closed = this.closedSpread();
      aim.spread = closed + Math.max(0, open - closed) * this.loose + bloom;
      aim.settled = 1 - clamp(this.loose + bloom / 10);
    } else {
      aim.spread = open * (this.hipPending ? HIP.open * (stats.passive === 'hair-trigger' ? HAIR_TRIGGER : 1) : 1);
      aim.settled = 0;
      // As the gun comes up it finds the man, if the player wants help with that.
      this.sights.x = approach(this.sights.x, this.enemy.x, RISE.home * assist, h);
    }
    const up = aiming ? player.stateT : 0;
    const amp = stats.sway * hc.sway * (0.55 + 0.45 * (this.cfg.distance / 20)) * lerp(...NERVE.sway, this.nerve) * (1 + player.rattled * 0.5)
      * lerp(WANDER.first, 1, clamp(up / WANDER.full)) * (1 + Math.max(0, up - WANDER.tired) * WANDER.weary);
    aim.x = this.sights.x + wander(this.time * 1.55, 3) * amp + wander(this.time * 9, 8) * amp * 0.12;
    aim.y = this.sights.y + wander(this.time * 1.9, 11) * amp + wander(this.time * 8, 17) * amp * 0.12;
    const local = this.enemy.toLocal(aim);
    const part = hitTest(this.enemy.shapes(), local);
    aim.zone = part ? zoneOf(part, this.enemy.hand) : 'miss';
    if (assist > 0 && aiming && !part && this.speed < MAGNET.rest) this.magnet(assist, local, h);
  }

  /** Nudges resting sights towards the nearest body, never towards a better part of it. */
  private magnet(assist: number, local: Vec, h: number): void {
    let best: HitShape | null = null;
    let gap = MAGNET.reach;
    for (const shape of this.enemy.shapes()) {
      const d = distanceTo(shape, local);
      if (shape.part !== 'hat' && shape.part !== 'gun' && d < gap) { best = shape; gap = d; }
    }
    if (!best) return;
    const mid = this.enemy.toWorld({ x: (best.a.x + best.b.x) / 2, y: (best.a.y + best.b.y) / 2 });
    const dx = mid.x - this.sights.x;
    const dy = mid.y - this.sights.y;
    const len = Math.hypot(dx, dy) || 1;
    this.sights.x += (dx / len) * MAGNET.pull * assist * h;
    this.sights.y += (dy / len) * MAGNET.pull * assist * h;
  }

  private enemyTurn(h: number): void {
    const { enemy, plan } = this;
    const since = this.sinceSignal ?? 0;
    if (this.cfg.rules.harmless) return;
    const hc = handicap(enemy.wounds, enemy.hand);
    const moved = this.record.reaction;
    const due = moved !== null && plan.tricks.includes('mirror') ? Math.min(plan.reaction, moved + MIRROR) : plan.reaction;
    if ((enemy.state === 'waiting' || enemy.state === 'hover') && since >= due) {
      enemy.drawTime = plan.drawTime * hc.draw;
      enemy.drawT = 0;
      enemy.set('drawing');
      this.events.emit({ type: 'draw', by: 'enemy', reaction: due });
    } else if (enemy.state === 'drawing') {
      enemy.drawT = Math.min(1, enemy.drawT + h / enemy.drawTime);
      if (enemy.drawT >= 1) { enemy.set('aiming'); this.events.emit({ type: 'level', by: 'enemy' }); }
    } else if (enemy.state === 'aiming') {
      this.enemyAim.left -= h;
      if (this.enemyAim.left <= 0) {
        if (plan.misfire) { this.events.emit({ type: 'click', by: 'enemy' }); enemy.set('fired'); }
        else this.enemyShoots(hc);
      }
    }
    const total = due + plan.drawTime * hc.draw + plan.aimTime;
    this.danger = enemy.active && since > 0 ? clamp(since / Math.max(0.2, total)) : 0;
  }

  /* --------------------------------------------------------------- bullets */

  private muzzle(d: Duelist): Vec {
    const hand = d.hand === 'N' ? 'handN' : 'handF';
    return d.toWorld(fromBone(d.animator.solved, hand, muzzleOffset(24)));
  }

  private playerShoots(hip: boolean): void {
    const { player, aim } = this;
    if (player.bullets <= 0 || player.shotThisExchange) return;
    const angle = this.aimRng.range(0, Math.PI * 2);
    const r = aim.spread * this.aimRng.next() ** CROWD;
    const to = { x: aim.x + Math.cos(angle) * r, y: aim.y + Math.sin(angle) * r };
    this.record.shotTime = this.sinceSignal;
    this.tally.shots += 1;
    this.shoot(player, to, hip);
    this.avenging = false;
  }

  /** Where on the player he points. A gun still in its holster is the arm that reaches for it; a hat that is gone is the air where it was. */
  private mark(target: Zone): Vec {
    const { player } = this;
    const gunArm: HitPart = player.hand === 'N' ? 'armN' : 'armF';
    const parts: Partial<Record<Zone, HitPart>> = {
      head: 'head', chest: 'chest', stomach: 'stomach', hat: 'hat', gun: 'gun', leg: this.rng.chance(0.5) ? 'legN' : 'legF',
      gunArm, offArm: player.hand === 'N' ? 'armF' : 'armN',
    };
    const shapes = player.shapes();
    const at = centerOf(shapes, parts[target] ?? 'chest');
    if (at) return at;
    if (target === 'hat') return fromBone(player.animator.solved, 'head', { x: 2, y: -44 });
    return centerOf(shapes, target === 'gun' ? gunArm : 'chest') ?? { x: 0, y: -160 };
  }

  private enemyShoots(hc: Handicap): void {
    const { enemy, player, plan } = this;
    const center = this.mark(this.enemyAim.target);
    const calm = 1 - (enemy.setup.traits.composure ?? 0);
    const error = plan.error * this.far(enemy.setup.stats, false) * hc.sway * hc.spread * (1 + enemy.rattled * calm);
    const at = player.toWorld({ x: center.x + this.rng.normal(0, error), y: center.y + this.rng.normal(0, error) });
    this.record.enemyShotTime ??= this.sinceSignal;
    this.enemyShots += 1;
    this.shoot(enemy, at, false);
    if (this.enemyShots <= (enemy.setup.traits.secondGun ?? 0)) {
      enemy.set('aiming');
      this.enemyAim.left = 0.42;
    }
  }

  private shoot(by: Duelist, to: Vec, hip: boolean): void {
    const id = ++this.shotId;
    const from = this.muzzle(by);
    const flight = clamp(this.cfg.distance * 0.0042, 0.05, 0.24);
    let hit = this.judge(id, by, from, to);
    if (hit.lethal && this.doomed(by)) hit = this.judge(id, by, from, this.spoiled(hit));
    by.shotThisExchange = true;
    if (by.side === 'player' || this.enemyShots <= 1) by.bullets = Math.max(0, by.bullets - 1);
    by.set('fired');
    by.animator.recoil(by.setup.stats.power);
    this.flights.push({ hit, left: flight, fired: this.time });
    this.events.emit({ type: 'shot', id, by: by.side, from, to: hit.at, flight, hip, outcome: hit });
  }

  /** His own death was fired before this shot, by more than a moment. Some men shoot straight all the same. */
  private doomed(who: Duelist): boolean {
    return this.flights.some((f) => f.hit.lethal && f.hit.victim === who.side && this.time - f.fired >= SAME_MOMENT - 1e-9) && !this.rng.chance(who.setup.traits.lastBreath ?? 0);
  }
  /** Where a mortal shot goes when the hand behind it is already falling: over the head, or into the arm in front of the heart. */
  private spoiled(hit: Impact): Vec {
    const victim = hit.victim === 'player' ? this.player : this.enemy;
    const { solved } = victim.animator;
    if (hit.zone === 'head') return victim.toWorld(fromBone(solved, 'head', { x: 2, y: -44 }));
    const arm = victim.hand === 'N' ? 'armF' : 'armN';
    return victim.toWorld({ x: (solved[`${arm}1`].x + solved[`${arm}2`].x) / 2, y: (solved[`${arm}1`].y + solved[`${arm}2`].y) / 2 });
  }

  /** Decided when the trigger breaks, delivered when the bullet arrives. */
  private judge(shot: number, by: Duelist, from: Vec, at: Vec): Impact {
    const victim = by.side === 'player' ? this.enemy : this.player;
    const local = victim.toLocal(at);
    const part = victim.state === 'down' ? null : hitTest(victim.shapes(), local);
    const zone: Zone = part ? zoneOf(part, victim.hand) : 'miss';
    const armored = (victim.armor[zone] ?? 0) > 0;
    const mortal = isLethal(zone) && !armored;
    // Without another exchange there is nothing to get up for.
    const undying = mortal && zone !== 'head' && victim.undying > 0 && this.exchange < this.cfg.rules.exchanges;
    const { power, passive } = by.setup.stats;
    const tight = by.side === 'player' && passive === 'widowmaker' && (this.sinceSignal ?? 9) <= TILL_DEATH_WINDOW ? 1 + TILL_DEATH * this.aim.settled : 1;
    const hard = power * (passive === 'heavy-slug' ? HEAVY_SLUG : 1) * tight * (1 - clamp(victim.setup.stats.toughness) * 0.6);
    const trauma = armored ? 8 : mortal ? 100 : Math.min(WORST_WOUND, Math.round((TRAUMA[zone] ?? 0) * hard));
    return { shot, by: by.side, victim: victim.side, zone, part, at, local, from, armored, lethal: mortal && !undying, undying, trauma: undying ? 45 : trauma, quality: this.grade(by, zone, armored) };
  }

  private grade(by: Duelist, zone: Zone, armored: boolean): number {
    if (zone === 'miss' || armored) return 0;
    const where = { head: 1, chest: 0.7, gun: 0.95, hat: 0.6, gunArm: 0.65, offArm: 0.4, stomach: 0.45, leg: 0.4 }[zone];
    const speed = by.side === 'player' ? clamp(1.35 - (this.sinceSignal ?? 2) * 0.62) : 0.5;
    const reach01 = clamp((this.cfg.distance - 8) / 45);
    return clamp(where * 0.5 + speed * 0.32 + reach01 * 0.12 + (by.side === 'player' ? this.record.nerve : 0.5) * 0.06);
  }

  private fly(h: number): void {
    if (!this.flights.length) return;
    for (const f of this.flights) f.left -= h;
    const landed = this.flights.filter((f) => f.left <= 0);
    this.flights = this.flights.filter((f) => f.left > 0);
    for (const f of landed) this.land(f.hit);
  }

  private land(hit: Impact): void {
    const victim = hit.victim === 'player' ? this.player : this.enemy;
    const mine = hit.by === 'player';
    if (mine) {
      this.record.zone = hit.zone;
      this.lastEnemyZone = hit.zone;
      if (hit.zone !== 'miss') { this.tally.hits += 1; this.tally.zones.push(hit.zone); }
      this.tally.quality = Math.max(this.tally.quality, hit.quality);
    } else this.record.enemyZone = hit.zone;

    const calm = 1 - (victim.setup.traits.composure ?? 0) * 0.8;
    if (hit.zone === 'miss' || !hit.part) {
      victim.rattled = Math.min(1.5, victim.rattled + 0.18 * calm);
      victim.animator.flinch('miss', 0.6);
      this.events.emit({ type: 'impact', hit });
      return;
    }
    if (!mine && victim.setup.stats.passive === 'reckoning') this.avenging = true;
    if (hit.armored) victim.armor[hit.zone] = (victim.armor[hit.zone] ?? 1) - 1;
    else victim.wounds = wound(victim.wounds, hit.part, hit.lethal ? 0 : hit.trauma);
    victim.animator.flinch(hit.zone, hit.armored ? 0.7 : 1);
    this.events.emit({ type: 'impact', hit });

    if (hit.zone === 'hat') {
      victim.hat = false;
      if (mine) this.tally.hat = true;
      victim.rattled += 0.5 * calm;
      this.events.emit({ type: 'hat-off', who: victim.side, vel: { x: (mine ? 1 : -1) * 190, y: -260 } });
      return;
    }
    if (hit.lethal) { this.fall(victim, 'killed', hit.zone); return; }
    if (hit.undying) {
      victim.undying -= 1;
      victim.intent.down = { manner: 'killed', zone: hit.zone };
      victim.set('lost');
      return;
    }
    if (hit.armored) { this.jolt(victim, 0.5 * calm); return; }

    const armed = victim.state === 'drawing' || victim.state === 'aiming';
    if (hit.zone === 'gun' || hit.zone === 'gunArm') {
      if (armed || victim.state === 'waiting' || victim.state === 'hover' || victim.state === 'fumble') {
        victim.set('lost');
        if (mine) this.tally.disarmed = true;
        this.events.emit({ type: 'gun-lost', who: victim.side, why: hit.zone === 'gun' ? 'gun' : 'arm' });
      }
    } else if (hit.zone === 'stomach') {
      victim.intent.doubled = true;
      this.events.emit({ type: 'doubled', who: victim.side });
      const gutsy = victim.side === 'player' ? 0.5 + victim.setup.stats.toughness * 0.4 : 0.1 + (victim.setup.traits.composure ?? 0) * 0.45;
      if (armed && !this.rng.chance(gutsy)) { victim.set('lost'); this.events.emit({ type: 'gun-lost', who: victim.side, why: 'stomach' }); }
    } else if (hit.zone === 'leg') {
      victim.intent.kneeling = true;
      this.events.emit({ type: 'kneel', who: victim.side });
    }
    this.jolt(victim, calm);
  }

  /** Being hit spoils the aim of whoever is still aiming. */
  private jolt(victim: Duelist, hard: number): void {
    const much = hard * (victim.setup.stats.passive === 'cold-steel' ? COLD_STEEL : 1);
    victim.rattled = Math.min(1.5, victim.rattled + 0.6 * much);
    if (victim.side === 'enemy') { if (victim.active) this.enemyAim.left += 0.45 * much; return; }
    if (victim.state === 'aiming' || victim.state === 'drawing') {
      const a = this.rng.range(0, Math.PI * 2);
      this.shove(Math.cos(a) * 46 * much, Math.sin(a) * 46 * much, much);
    }
  }

  private fall(who: Duelist, manner: DownManner, zone: Zone): void {
    if (who.down) return;
    // A few do it even after the bullet has arrived.
    if (who.side === 'enemy' && who.state === 'aiming' && !who.shotThisExchange && manner === 'killed' && zone !== 'head' && this.rng.chance(who.setup.traits.lastBreath ?? 0)) { who.rattled += 1.2; this.enemyShoots(handicap(who.wounds, who.hand)); }
    this.drop(who, manner, zone);
  }
  private drop(who: Duelist, manner: DownManner, zone: Zone): void {
    who.down = { manner, zone };
    who.intent.down = who.down;
    who.set('down');
    this.events.emit({ type: 'down', who: who.side, manner, zone });
  }

  /* -------------------------------------------------------------- the end */

  private endExchange(): void {
    this.phase = 'aftermath';
    this.phaseT = 0;
    this.notBefore = 0;
    this.danger = 0;
    this.aim.ready = 0;
    this.aim.settled = 0;
    for (const d of [this.player, this.enemy]) {
      const over = finished(d.wounds);
      if (d.state === 'down' || d.playingDead || !over) continue;
      // Nobody yields to a dead man, however much it hurts. The last thing he was given hurts less by the time the smoke clears.
      if ((d.side === 'player' ? this.enemy : this.player).down?.manner === 'killed') d.wounds = { ...d.before, trauma: Math.min(WORST_WOUND, d.before.trauma + 12) };
      else this.drop(d, over, d.wounds.stomach ? 'stomach' : d.wounds.legN && d.wounds.legF ? 'leg' : 'gunArm');
    }
    this.events.emit({ type: 'exchange-over', n: this.exchange });
  }

  private aftermath(): void {
    for (const d of [this.player, this.enemy]) {
      if (d.playingDead) {
        if (this.phaseT <= LIE_STILL) continue;
        d.getUp();
        this.notBefore = this.phaseT + RISE_TIME;
        this.events.emit({ type: 'rise', who: d.side });
      } else if (d.state !== 'down' && d.state !== 'holstering' && d.stateT > 0.5 && this.phaseT > 0.5) d.set('holstering');
    }
    if (this.phaseT < AFTERMATH) return;
    if (this.player.state === 'down' || this.enemy.state === 'down' || this.exchange >= this.cfg.rules.exchanges) this.finish();
    else if (this.phaseT >= this.notBefore) this.startExchange(false);
  }

  private finish(): void {
    if (this.result) return;
    const { player, enemy, tally } = this;
    let outcome: DuelResult['outcome'];
    let how: DuelResult['how'];
    if (player.down && enemy.down) { outcome = 'draw'; how = 'dead-mans-draw'; }
    else if (enemy.down) { outcome = 'win'; how = enemy.down.manner; }
    else if (player.down) { outcome = 'loss'; how = player.down.manner; }
    else {
      const gap = enemy.wounds.trauma - player.wounds.trauma;
      outcome = gap >= 12 ? 'win' : gap <= -12 ? 'loss' : 'draw';
      how = outcome === 'draw' ? 'stalemate' : 'outlasted';
      if (outcome !== 'draw') this.drop(outcome === 'win' ? enemy : player, 'yielded', 'stomach');
    }
    const min = (xs: (number | null)[]): number | null => { const n = xs.filter((x): x is number => x !== null); return n.length ? Math.min(...n) : null; };
    this.result = {
      outcome, how, exchanges: this.records, shots: tally.shots, hits: tally.hits, zones: tally.zones,
      headshots: tally.zones.filter((z) => z === 'head').length,
      bestReaction: min(this.records.map((r) => r.reaction)), bestShotTime: min(this.records.map((r) => r.shotTime)),
      fouls: this.fouls, hatShot: tally.hat, disarmed: tally.disarmed,
      untouched: outcome === 'win' && player.wounds.trauma === (this.cfg.player.wounds?.trauma ?? 0) && this.records.every((r) => r.enemyZone === null || r.enemyZone === 'miss'),
      quality: tally.quality, playerWounds: player.wounds, enemyWounds: enemy.wounds, bulletsLeft: player.bullets,
      distance: this.cfg.distance, duration: this.time,
    };
    this.phase = 'over';
    this.phaseT = 0;
    this.events.emit({ type: 'over', result: this.result });
  }

  /* ----------------------------------------------------------------- poses */

  private pose(d: Duelist, h: number): void {
    const { intent } = d;
    const mine = d.side === 'player';
    const foe = mine ? this.enemy : this.player;
    d.carry();
    intent.drawT = d.drawT;
    intent.tension = this.tension;
    intent.hip = mine && this.hipPending;
    intent.nerve = mine ? this.nerve : 1;
    intent.shake = (mine && this.shaking && d.state === 'hover' ? 1 - this.nerve : 0) + d.wounds.trauma / 220;
    if (d.state === 'drawing' || d.state === 'aiming') intent.aimAt = d.toLocal(mine ? this.aim : foe.toWorld(centerOf(foe.shapes(), 'chest') ?? { x: 0, y: -160 }));
    intent.stance = STANCE[d.state];
    // The enemy's hand drifts to his iron while the wait runs down.
    if (!mine && d.state === 'waiting' && this.phase === 'standoff' && this.phaseT > 0.6) intent.stance = 'hover';
    d.move(h);
    for (const c of d.landed()) this.events.emit({ type: 'contact', who: d.side, what: c.what, at: d.toWorld({ x: c.x, y: 0 }), power: c.power });
  }
}

export { other };
