/** One duel on the stage: joins the simulation to the people, the place, the camera, the thumb and the HUD. Owner: lead. */
import { Container, Graphics } from 'pixi.js';
import { audio } from '../audio';
import { CharacterView } from '../character/view';
import { DuelSim, separation } from '../combat';
import { lookOf, skinById, weaponById } from '../content/weapons';
import { ENVIRONMENTS, SIGNALS } from '../content/world';
import { approach, clamp, lerp, type Vec } from '../core/math';
import { freshSeed } from '../core/rng';
import { enemySetup, type PlayerShadow } from '../enemies';
import { Fx } from '../fx';
import { muzzleOffset } from '../rig/hit';
import type { Gesture } from '../rig/animator';
import { fromBone } from '../rig/skeleton';
import { Camera } from '../stage/camera';
import type { Scene } from '../stage/stage';
import { toGame, viewport } from '../stage/viewport';
import type { Appearance } from '../types/appearance';
import type { ArchetypeId } from '../types/common';
import type { CombatStats, DuelEvent, DuelResult, ExchangeRecord, TrickId, Zone } from '../types/duel';
import { fullName } from '../types/enemies';
import type { Encounter } from '../types/modes';
import type { Settings } from '../types/profile';
import { EnvironmentView } from '../world/view';
import { Director } from './director';
import { call, gradeReaction, hud } from './hud';
import { Grip, Sights, type GripMode } from './sights';
import { wireSound } from './sound';

/** What somebody does with himself while he waits for you to stop walking. */
const GREETING: Partial<Record<ArchetypeId, Gesture>> = {
  drunk: 'drink', kid: 'flex-fingers', outlaw: 'spit', gunslinger: 'crack-neck', showman: 'bow', heavy: 'crack-neck', bountyhunter: 'flex-fingers',
  trickshooter: 'spin-gun', sheriff: 'tip-hat', gambler: 'roll-coin', preacher: 'pray', veteran: 'flex-fingers', duelist: 'bow', marksman: 'spit',
};

export interface DuelOptions {
  encounter: Encounter;
  player: { name: string; appearance: Appearance; stats: CombatStats; weaponId: string; skinId?: string };
  settings: Settings;
  seed?: number;
  familiarity?: number;
  shadow?: PlayerShadow;
  onOver(result: DuelResult): void;
  onEvent?(e: DuelEvent): void;
}

const blend = (a: number, b: number, t: number): number => [16, 8, 0].reduce((sum, shift) => sum | (Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, t)) << shift), 0);

export class DuelScene implements Scene {
  readonly root = new Container();
  readonly camera = new Camera();
  readonly sim: DuelSim;
  readonly fx: Fx;
  readonly director: Director;
  paused = false;
  private readonly world = new Container();
  private readonly people = new Container();
  private readonly shadows = new Graphics();
  private readonly plate = new Graphics();
  private readonly sights = new Sights();
  private readonly grip = new Grip();
  private readonly offs: (() => void)[] = [];
  private pointer: number | null = null;
  private thumb: Vec | null = null;
  private lastThumb: Vec = { x: 0, y: 0 };
  private overAt: number | null = null;
  private told = false;
  private outcome: DuelResult | null = null;
  private dead = false;
  /** The lamps are out (the Widow). A shot lights everything for a moment. */
  private readonly dark = { now: 0, target: 0, flash: 0 };
  private lastRecord: ExchangeRecord = { n: 0, reaction: null, shotTime: null, zone: null, enemyShotTime: null, enemyZone: null, foul: false, nerve: 0 };
  /** Seconds left of the walk-up before the first exchange; null when it is over. */
  private opening: number | null = null;

  static async create(options: DuelOptions): Promise<DuelScene> {
    const { encounter: e, player: p } = options;
    const weapon = weaponById(p.weaponId);
    const theirs = weaponById(e.enemy.weaponId);
    const [env, player, enemy] = await Promise.all([
      EnvironmentView.load(e.environment, e.time),
      CharacterView.create({ appearance: p.appearance, look: lookOf(weapon, skinById(p.skinId)), facing: 1 }),
      CharacterView.create({ appearance: e.enemy.appearance, look: lookOf(theirs, skinById(e.enemy.skinId)), facing: -1 }),
    ]);
    return new DuelScene(options, env, player, enemy);
  }

  private constructor(private readonly o: DuelOptions, private readonly env: EnvironmentView, private readonly me: CharacterView, private readonly him: CharacterView) {
    const { encounter: e, player: p, settings } = o;
    const weapon = weaponById(p.weaponId);
    this.fx = new Fx(settings);
    this.sim = new DuelSim({
      seed: o.seed ?? freshSeed(), distance: e.distance, signal: ENVIRONMENTS[e.environment].signal, rules: e.rules,
      aim: { sensitivity: 1.35 * settings.sensitivity, assist: settings.assist, trigger: settings.trigger },
      player: { name: p.name, body: p.appearance.body, build: p.appearance.build, hasHat: Boolean(p.appearance.items.hat), style: 'upright', stats: p.stats, traits: e.playerTraits ?? {}, ...(e.playerWounds ? { wounds: e.playerWounds } : {}) },
      enemy: enemySetup(e.enemy, { seed: o.seed ?? freshSeed(), familiarity: o.familiarity ?? 0, ...(o.shadow ? { shadow: o.shadow } : {}) }),
    });
    this.camera.shakeAllowed = settings.shake;
    me.root.x = this.sim.player.x;
    him.root.x = this.sim.enemy.x;
    me.light(env.light);
    him.light(env.light);
    this.people.addChild(him.root, me.root);
    this.world.addChild(this.shadows, this.fx.behind, this.people, this.fx.front);
    this.root.addChild(env.back, this.plate, this.world, env.front, this.fx.screen, this.sights.root, this.grip.root);
    this.director = new Director({ sim: this.sim, camera: this.camera, fx: this.fx, env, views: { player: me, enemy: him }, settings, weapon, backdrop: (c) => this.backdrop(c) });
    this.offs.push(this.sim.events.onAny((ev) => this.hear(ev)), wireSound(this.sim, { player: weapon, enemy: weaponById(e.enemy.weaponId) }));
    hud.set({
      on: true, phase: 'waiting', exchange: 0, exchanges: e.rules.exchanges, bullets: e.rules.bullets, weapon: weapon.name, call: null, hint: null, gun: 'waiting', gripping: false, zone: null, paused: false, quiet: false, handed: settings.handed, trigger: settings.trigger,
      player: { name: p.name, sub: weapon.name, bullets: e.rules.bullets, wounds: this.sim.player.wounds, hand: 'N', hat: true },
      enemy: { name: fullName(e.enemy), sub: weaponById(e.enemy.weaponId).name, bullets: e.rules.bullets, wounds: this.sim.enemy.wounds, hand: 'N', hat: true, stars: e.enemy.stars },
    });
    this.frame(true);
    this.listen();
    this.update(0);
  }

  /** The talking is over: his boots, his hand, his face, then both of them. A touch cuts it short. */
  begin(): void {
    const { enemy } = this.sim;
    const boss = this.o.encounter.enemy.kind === 'boss' || this.o.encounter.enemy.kind === 'legendary';
    if (this.o.settings.finishers === 'off') { this.sim.begin(); return; }
    this.opening = boss ? 3.6 : 2.1;
    for (let i = 0; i < (boss ? 5 : 3); i++) audio.play(i % 2 ? 'step' : 'spur', { pan: 0.35, volume: 0.5 + i * 0.08, delay: 0.1 + i * 0.52 });
    this.camera.cut(enemy.x - 18, -34, 2.3);
    this.camera.look(enemy.x - 14, boss ? -196 : -186, 2.3, boss ? 0.9 : 1.6);
    enemy.animator.gesture(GREETING[this.o.encounter.enemy.archetype] ?? 'crack-neck');
  }
  private open(dt: number): void {
    if (this.opening === null) return;
    this.opening -= dt;
    if (this.opening <= 0) { this.opening = null; this.sim.begin(); return; }
    if (this.opening < 0.95) this.frame(false);
  }

  /* ---------------------------------------------------------------- the thumb */

  private listen(): void {
    const canvas = document.getElementById('stage') as HTMLCanvasElement;
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => { canvas.addEventListener(type, fn, { passive: false }); this.offs.push(() => canvas.removeEventListener(type, fn)); };
    on('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      if (this.paused) return;
      if (this.opening !== null) this.opening = Math.min(this.opening, 0.35);
      // Seen it. The same touch may already be the grip for the next exchange.
      if (this.director.busy) this.director.skip();
      // A second finger is the trigger for those who asked for one.
      if (this.pointer !== null) { if (this.o.settings.trigger === 'button') this.sim.fire(); return; }
      this.pointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic events have no pointer to capture */ }
      this.thumb = this.lastThumb = toGame(e.clientX, e.clientY);
      this.sim.press();
    });
    on('pointermove', (e) => {
      if (e.pointerId !== this.pointer) return;
      e.preventDefault();
      // Every sample the screen took since the last frame, so a fast flick is not cut short.
      const samples = e.getCoalescedEvents?.() ?? [];
      for (const s of samples.length ? samples : [e]) {
        const at = toGame(s.clientX, s.clientY);
        const k = 1 / (this.camera.zoom * (viewport.get().h / 390)) * viewport.get().scale ** -0.25;
        this.sim.move((at.x - this.lastThumb.x) * k, (at.y - this.lastThumb.y) * k);
        this.lastThumb = at;
      }
      this.thumb = this.lastThumb;
    });
    const up = (e: PointerEvent) => { if (e.pointerId !== this.pointer) return; this.pointer = null; this.thumb = null; this.sim.release(); };
    on('pointerup', up);
    // The system took the touch away (a call, a notification): that is not a shot.
    on('pointercancel', (e) => { if (e.pointerId !== this.pointer) return; this.pointer = null; this.thumb = null; this.sim.cancel(); });
  }
  fire(): void { this.sim.fire(); }

  /* ------------------------------------------------------- what happened just now */

  private hear(e: DuelEvent): void {
    const { sim, fx, camera } = this;
    const view = (who: 'player' | 'enemy') => (who === 'player' ? this.me : this.him);
    const person = (who: 'player' | 'enemy') => (who === 'player' ? sim.player : sim.enemy);
    this.o.onEvent?.(e);
    switch (e.type) {
      case 'exchange': fx.settle(); this.env.settle(); this.dark.target = 0; this.lastRecord = { ...this.lastRecord, n: e.n, reaction: null, zone: null }; hud.set({ hint: e.n === 1 ? 'Hold the iron' : null, call: null }); if (e.plan.banner) call('card', e.plan.banner); break;
      case 'grip': if (e.on) hud.set({ hint: null }); break;
      case 'signal': this.env.signal(); call(e.dirty ? 'dirty' : 'draw', e.dirty ? 'He’s drawing!' : 'Draw!', e.dirty ? undefined : SIGNALS[sim.cfg.signal]); camera.shake(0.25); this.buzz(30); break;
      case 'foul': call('foul', 'Too soon', e.forgiven ? 'Forgiven, once' : e.bulletLost ? 'You fumble, and lose a round' : 'You fumble the grip'); this.buzz([20, 40, 20]); break;
      case 'trick': this.trick(e.trick); break;
      case 'draw': if (e.by === 'player') { hud.set({ call: null }); this.lastRecord = { ...this.lastRecord, n: sim.exchange, reaction: e.reaction, zone: null }; } break;
      case 'shot': {
        const d = person(e.by);
        const angle = Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x);
        const setup = weaponById(e.by === 'player' ? this.o.player.weaponId : this.o.encounter.enemy.weaponId);
        const barrel = d.toWorld(fromBone(d.animator.solved, d.hand === 'N' ? 'handN' : 'handF', muzzleOffset(setup.look.barrel)));
        fx.muzzle(barrel, angle, setup.flash);
        fx.tracer(barrel, e.to, e.flight);
        camera.shake(0.32 + setup.stats.power / 400);
        this.dark.flash = 0.11;
        if (e.by === 'player') { this.buzz(45); const r = sim.sinceSignal; if (r !== null && !e.outcome.lethal) hud.set({ zone: null }); }
        break;
      }
      case 'impact': {
        const { hit } = e;
        if (hit.by === 'player') this.lastRecord = { ...this.lastRecord, zone: hit.zone };
        const dir = Math.atan2(hit.at.y - hit.from.y, hit.at.x - hit.from.x);
        if (hit.zone === 'miss') { const what = this.env.strike(hit.at); fx.debris(hit.at, what); }
        else if (hit.armored || hit.zone === 'gun') fx.sparks(hit.at, dir);
        else if (hit.zone !== 'hat') { fx.blood(hit.at, dir, hit.lethal ? 1 : 0.6); if (this.o.settings.blood !== 'off') view(hit.victim).wound(hit, person(hit.victim).animator.solved); }
        if (hit.victim === 'player' && hit.zone !== 'miss') { camera.shake(0.6); fx.flash(0xa3120f, 0.4, 0.5, viewport.get().w, viewport.get().h); this.buzz([60, 30, 60]); }
        break;
      }
      case 'hat-off': { view(e.who).setHat(false); const d = person(e.who); fx.toss(view(e.who).hatSprite(), d.toWorld(fromBone(d.animator.solved, 'head', { x: 3, y: -38 })), e.vel, 7 * Math.sign(e.vel.x), 'hat'); if (e.who === 'enemy') call('grade', 'Hat off'); break; }
      case 'gun-lost': { if (e.why === 'stomach') break; const d = person(e.who); fx.toss(view(e.who).gunSprite(), d.toWorld(fromBone(d.animator.solved, d.hand === 'N' ? 'handN' : 'handF', { x: 0, y: 8 })), { x: -d.face * 60, y: -190 }, -d.face * 9, 'gun'); break; }
      case 'contact': if (e.what === 'body' && e.who === 'player') this.buzz(70); break;
      case 'exchange-over': this.report(); break;
      case 'over':
        this.outcome = e.result;
        this.overAt = 0;
        if (e.result.outcome === 'win') sim.player.animator.gesture(e.result.quality > 0.6 ? 'spin-gun' : 'tip-hat');
        else if (e.result.outcome === 'loss') sim.enemy.animator.gesture('tip-hat');
        break;
    }
    if (e.type !== 'grip' && e.type !== 'nerve' && e.type !== 'contact') this.publish();
  }

  private publish(): void {
    const { sim } = this;
    const h = hud.get();
    hud.set({
      phase: sim.phase, exchange: sim.exchange,
      player: { ...h.player, bullets: sim.player.bullets, wounds: sim.player.wounds, hand: sim.player.hand, hat: sim.player.hat },
      enemy: { ...h.enemy, bullets: sim.enemy.bullets, wounds: sim.enemy.wounds, hand: sim.enemy.hand, hat: sim.enemy.hat },
    });
  }
  /** What the last shot did, in a few words, when the smoke clears and there is another exchange to come. */
  private report(): void {
    const { sim } = this;
    if (sim.player.state === 'down' || sim.enemy.state === 'down') return;
    const r = this.lastRecord;
    // He is lying there. Let the player believe it.
    if (sim.enemy.intent.down) return;
    const words: Partial<Record<Zone, string>> = { miss: 'Wide', gun: 'Out of his hand', hat: 'Hat off', gunArm: 'Gun arm', offArm: 'Winged', leg: 'Leg', stomach: 'Gut shot', chest: 'It rang like a bell', head: 'It rang like a bell' };
    const text = r.zone ? words[r.zone] : null;
    if (text) call('grade', text, r.reaction === null ? undefined : `${gradeReaction(r.reaction)}. ${r.reaction.toFixed(2)} s`);
  }
  private trick(trick: TrickId): void {
    audio.play(trick === 'sand' ? 'trick.sand' : trick === 'glint' ? 'trick.glint' : trick === 'dark' ? 'trick.dark' : trick === 'rope' ? 'trick.rope' : trick === 'card' ? 'trick.card' : 'heartbeat');
    if (trick === 'dark') this.dark.target = 1;
    const hand = (who: 'player' | 'enemy') => () => { const d = who === 'player' ? this.sim.player : this.sim.enemy; return d.toWorld(fromBone(d.animator.solved, d.hand === 'N' ? 'handN' : 'handF', muzzleOffset(18))); };
    this.fx.trick?.(trick, { enemy: hand('enemy'), player: hand('player') });
    if (trick === 'rope') this.camera.shake(0.4);
  }
  private buzz(pattern: number | number[]): void { if (this.o.settings.haptics) try { navigator.vibrate?.(pattern); } catch { /* not here */ } }
  private backdrop(color: number | null): void {
    this.plate.clear();
    this.env.back.visible = this.env.front.visible = color === null;
    const v = viewport.get();
    if (color !== null) this.plate.rect(-50, -50, v.w + 100, v.h + 100).fill(color);
  }

  /* ----------------------------------------------------------------- every frame */

  update(dt: number): void {
    if (this.dead) return;
    const { sim, camera, director } = this;
    const real = this.paused ? 0 : dt;
    director.update(real);
    const slow = real * director.timeScale;
    audio.setTimeScale(director.timeScale);
    const held = sim.phase === 'standoff' ? sim.tension : 0;
    audio.setTension(held);
    this.env.hush(held);
    sim.advance(slow);
    // Between two steps of the simulation, so that slow motion glides.
    this.me.apply(sim.player.animator.between(sim.alpha), sim.player.animator.pose, slow, this.env.wind);
    this.him.apply(sim.enemy.animator.between(sim.alpha), sim.enemy.animator.pose, slow, -this.env.wind);
    this.ground();
    this.lamps(slow);
    this.open(real);
    if (!director.busy && this.opening === null) this.frame(false);
    camera.update(real);
    this.env.update(slow, camera);
    camera.apply(this.world, 1);
    this.fx.update(slow, this.env.wind);
    this.thumbprint(real);
    if (this.overAt !== null && !this.told) { this.overAt += real; if (this.overAt > 1.5 && !director.busy) { this.told = true; hud.set({ on: false }); this.o.onOver(this.outcome as DuelResult); } }
  }

  private lamps(dt: number): void {
    const { dark } = this;
    dark.flash = Math.max(0, dark.flash - dt);
    dark.now = dark.flash > 0 ? Math.min(dark.now, 0.12) : approach(dark.now, dark.target, 5, dt);
    if (dark.now < 0.01 && dark.target === 0) dark.now = 0;
    this.env.dim(dark.now);
    this.people.tint = blend(0xffffff, 0x3a3350, dark.now);
  }
  private ground(): void {
    const { light } = this.env;
    this.shadows.clear();
    for (const d of [this.sim.player, this.sim.enemy]) {
      const s = d.animator.solved;
      const xs = [s.footN.x, s.footF.x, s.pelvis.x, s.head.x * (d.state === 'down' ? 1 : 0)];
      const from = Math.min(...xs) - 20;
      const to = Math.max(...xs) + 26;
      this.shadows.ellipse(d.x + ((from + to) / 2) * d.face, 1, (to - from) / 2, 6).fill({ color: light.shadow, alpha: light.shadowAlpha });
    }
  }

  /** Where the camera rests when nothing special is happening. */
  private frame(cut: boolean): void {
    const { sim, camera } = this;
    const v = viewport.get();
    const wide = (v.w / v.h) * 390;
    const fit = clamp(wide / (separation(sim.cfg.distance) + 310), 0.5, 1.16);
    const aiming = sim.player.state === 'aiming' || sim.player.state === 'drawing';
    const push = sim.phase === 'standoff' ? 1 + sim.tension * 0.05 : aiming ? 1.1 : 1;
    const zoom = fit * push;
    const side = this.o.settings.handed === 'right' ? 14 : -14;
    const x = (aiming ? separation(sim.cfg.distance) * 0.09 : 0) + side;
    const y = -(0.335 * 390) / zoom;
    if (cut) camera.cut(x, y, zoom); else camera.look(x, y, zoom, sim.phase === 'standoff' ? 2 : 5);
  }

  private thumbprint(dt: number): void {
    const { sim, camera } = this;
    const v = viewport.get();
    const { player } = sim;
    this.sights.update(dt, camera.toScreen(sim.aim), sim.aim.spread * camera.scale, player.state === 'aiming' ? 1 : sim.aim.ready, sim.aim.zone !== 'miss');
    const zone = this.o.settings.zoneLabel && player.state === 'aiming' && sim.aim.zone !== 'miss' ? sim.aim.zone : null;
    const h = hud.get();
    const quiet = this.director.busy;
    if (zone !== h.zone || player.state !== h.gun || sim.gripping !== h.gripping || quiet !== h.quiet) hud.set({ zone, gun: player.state, gripping: sim.gripping, quiet });
    const size = 40 * v.scale;
    const x = this.o.settings.handed === 'right' ? v.w - v.safe.right - size - 26 * v.scale : v.safe.left + size + 26 * v.scale;
    const home = { x, y: v.h - v.safe.bottom - size - 22 * v.scale };
    const mode: GripMode = sim.phase === 'over' || sim.phase === 'aftermath' || sim.phase === 'waiting' ? 'spent' : player.state === 'fumble' ? 'fumble' : player.state === 'drawing' || player.state === 'aiming' ? 'up' : player.state === 'fired' || player.state === 'lost' || player.state === 'down' ? 'spent' : sim.phase === 'draw' ? 'go' : sim.gripping ? 'held' : 'idle';
    this.grip.update(dt, home, this.thumb, mode, sim.nerve, sim.nerve < 1 && sim.gripping && player.stateT > 3, size);
  }

  /** Leaving in the middle of it: a loss, and everybody saw. Null once the duel has its own result. */
  quit(): DuelResult | null {
    const { sim } = this;
    if (sim.result) return null;
    return {
      outcome: 'loss', how: 'quit', exchanges: [], shots: 0, hits: 0, zones: [], headshots: 0, bestReaction: null, bestShotTime: null, fouls: 0, hatShot: false, disarmed: false, untouched: false,
      quality: 0, playerWounds: sim.player.wounds, enemyWounds: sim.enemy.wounds, bulletsLeft: sim.player.bullets, distance: sim.cfg.distance, duration: sim.time,
    };
  }
  setPaused(on: boolean): void {
    if (this.paused === on || this.sim.phase === 'over') return;
    this.paused = on;
    if (on) { this.pointer = null; this.thumb = null; this.sim.cancel(); this.sim.restartExchange(); }
    hud.set({ paused: on });
  }
  destroy(): void {
    this.dead = true;
    for (const off of this.offs) off();
    hud.set({ on: false, call: null, hint: null });
    this.me.destroy(); this.him.destroy(); this.env.destroy(); this.fx.destroy();
    this.root.destroy({ children: true });
  }
}
export { gradeReaction };
