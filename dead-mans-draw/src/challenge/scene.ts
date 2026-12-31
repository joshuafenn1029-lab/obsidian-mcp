/** What both challenges have in common: a place, somebody shooting, the sights, the iron and the thumb. */
import { Container, Graphics, Text } from 'pixi.js';
import { audio } from '../audio';
import { CharacterView } from '../character/view';
import { lookOf, skinById, weaponById } from '../content/weapons';
import { ENVIRONMENTS } from '../content/world';
import { clamp, type Vec } from '../core/math';
import type { Call } from '../duel/hud';
import { Grip, Sights, type GripMode } from '../duel/sights';
import { Fx } from '../fx';
import { Animator, idleIntent } from '../rig/animator';
import { muzzleOffset } from '../rig/hit';
import { bodySpec, fromBone } from '../rig/skeleton';
import { Camera } from '../stage/camera';
import { toGame, viewport } from '../stage/viewport';
import type { EnvironmentId, TimeOfDay } from '../types/common';
import type { WeaponDef } from '../types/weapons';
import { EnvironmentView } from '../world/view';
import { SHOOTER } from './gallery';
import type { Hand } from './hand';
import { challengeHud, type ChallengeHud } from './hud';
import type { ChallengeOptions, ChallengeScene } from './index';

/** A touch shorter and stiller than this is a tap. */
const TAP = { seconds: 0.28, pixels: 9 };
let calls = 0;

export interface Cast { env: EnvironmentView; view: CharacterView }
export async function cast(o: ChallengeOptions<never>, place: EnvironmentId, time: TimeOfDay): Promise<Cast> {
  const look = lookOf(weaponById(o.player.weaponId), skinById(o.player.skinId));
  const [env, view] = await Promise.all([EnvironmentView.load(place, time), CharacterView.create({ appearance: o.player.appearance, look, facing: 1 })]);
  audio.ambience(ENVIRONMENTS[place].ambience as never);
  audio.music(null);
  return { env, view };
}

export abstract class RangeScene<S> implements ChallengeScene {
  readonly root = new Container();
  readonly camera = new Camera();
  paused = false;
  protected readonly env: EnvironmentView;
  protected readonly fx: Fx;
  protected readonly behind = new Container();
  protected readonly targets = new Container();
  protected readonly intent = idleIntent();
  protected readonly weapon: WeaponDef;
  protected thumb: Vec | null = null;
  protected tension = 0;
  /** Whether the iron goes with the thumb, or stays where it can be tapped. */
  protected follow = true;
  private readonly view: CharacterView;
  private readonly animator: Animator;
  private readonly world = new Container();
  private readonly shadow = new Graphics();
  private readonly sights = new Sights();
  private readonly grip = new Grip();
  private readonly offs: (() => void)[] = [];
  private readonly floats: { t: Text; at: Vec; age: number }[] = [];
  private pointer: number | null = null;
  private last: Vec = { x: 0, y: 0 };
  private touched = { t: 0, far: 0, iron: false };
  private leaving: { score: S; t: number } | null = null;
  private dead = false;

  constructor(protected readonly o: ChallengeOptions<S>, { env, view }: Cast, hud: Partial<ChallengeHud>) {
    const { player: p, settings } = o;
    this.env = env;
    this.view = view;
    this.weapon = weaponById(p.weaponId);
    this.fx = new Fx(settings);
    this.animator = new Animator(bodySpec(p.appearance.body, p.appearance.build), 5, 'upright');
    this.camera.shakeAllowed = settings.shake;
    view.root.x = SHOOTER;
    view.light(env.light);
    this.targets.tint = this.behind.tint = env.light.tint;
    this.world.addChild(this.shadow, this.fx.behind, this.behind, this.targets, view.root, this.fx.front);
    this.root.addChild(env.back, this.world, env.front, this.fx.screen, this.sights.root, this.grip.root);
    this.shadow.ellipse(SHOOTER + 2, 1, 36, 6).fill({ color: env.light.shadow, alpha: env.light.shadowAlpha });
    challengeHud.set({ on: true, title: '', seconds: null, points: 0, combo: 0, rounds: 6, cylinder: 6, reloading: false, times: [], call: null, hint: null, paused: false, ...hud });
    this.listen();
  }

  /* What the two games fill in. */
  protected abstract readonly hand: Hand;
  /** 0 hidden, 1 the gun is level. */
  protected abstract get ready(): number;
  protected abstract get hot(): boolean;
  protected abstract get middle(): number;
  protected abstract press(): void;
  protected abstract steer(dx: number, dy: number): void;
  /** `tap`: the thumb hardly moved. `iron`: and it was on the iron. */
  protected abstract lift(tap: boolean, iron: boolean): void;
  protected abstract trigger(): void;
  protected abstract lost(): void;
  protected abstract play(dt: number): void;
  protected abstract iron(): { mode: GripMode; nerve: number; shaking: boolean };

  protected say(kind: Call['kind'], text: string, sub?: string): void { challengeHud.set({ call: { id: ++calls + 100000, kind, text, ...(sub ? { sub } : {}) } }); }
  protected buzz(pattern: number | number[]): void { if (this.o.settings.haptics) try { navigator.vibrate?.(pattern); } catch { /* not here */ } }
  /** The report, the smoke and the kick. */
  protected bang(to: Vec): void {
    const s = this.animator.solved;
    const at = fromBone(s, 'handN', muzzleOffset(this.weapon.look.barrel));
    const from = { x: SHOOTER + at.x, y: at.y };
    this.fx.muzzle(from, Math.atan2(to.y - from.y, to.x - from.x), this.weapon.flash);
    this.fx.tracer(from, to, 0.05);
    this.animator.recoil(this.weapon.stats.power / 50);
    this.camera.shake(0.2 + this.weapon.stats.power / 500);
    audio.play(`shot.${this.weapon.voice}`, { pan: -0.35 });
    this.buzz(35);
  }
  /** A bullet nobody stopped. */
  protected stray(at: Vec): void { const what = this.env.strike(at); this.fx.debris(at, what); audio.play(what === 'air' ? 'whizz' : what === 'glass' ? 'hit.glass' : what === 'metal' ? 'hit.metal' : what === 'wood' ? 'hit.wood' : 'hit.dirt', { pan: 0.4, volume: 0.6 }); }
  protected float(text: string, at: Vec, good = true): void {
    const t = new Text({ text, style: { fontFamily: 'Arbutus Slab, Georgia, serif', fontSize: 22, fill: good ? 0xfff0c4 : 0xc81e17, stroke: { color: 0x1a1216, width: 5, join: 'round' } }, resolution: 2 });
    t.anchor.set(0.5);
    this.fx.screen.addChild(t);
    this.floats.push({ t, at, age: 0 });
  }
  /** The last thing falls, then the score. */
  protected end(score: S): void { this.leaving ??= { score, t: 1.5 }; }

  private get size(): number { return 40 * viewport.get().scale; }
  private get home(): Vec { const v = viewport.get(); const m = this.size + 26 * v.scale; return { x: this.o.settings.handed === 'right' ? v.w - v.safe.right - m : v.safe.left + m, y: v.h - v.safe.bottom - this.size - 22 * v.scale }; }
  private listen(): void {
    const canvas = document.getElementById('stage') as HTMLCanvasElement;
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => { canvas.addEventListener(type, fn, { passive: false }); this.offs.push(() => canvas.removeEventListener(type, fn)); };
    on('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      if (this.paused || this.leaving) return;
      if (this.pointer !== null) { if (this.o.settings.trigger === 'button') this.trigger(); return; }
      this.pointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic events have no pointer to capture */ }
      this.thumb = this.last = toGame(e.clientX, e.clientY);
      this.touched = { t: 0, far: 0, iron: Math.hypot(this.last.x - this.home.x, this.last.y - this.home.y) < this.size * 1.3 };
      this.press();
    });
    on('pointermove', (e) => {
      if (e.pointerId !== this.pointer) return;
      e.preventDefault();
      const samples = e.getCoalescedEvents?.() ?? [];
      const v = viewport.get();
      const k = (1 / (this.camera.zoom * (v.h / 390))) * v.scale ** -0.25;
      for (const s of samples.length ? samples : [e]) {
        const at = toGame(s.clientX, s.clientY);
        const [dx, dy] = [at.x - this.last.x, at.y - this.last.y];
        this.touched.far += Math.hypot(dx, dy);
        this.steer(dx * k, dy * k);
        this.last = at;
      }
      this.thumb = this.last;
    });
    on('pointerup', (e) => { if (e.pointerId !== this.pointer) return; this.pointer = null; this.thumb = null; const tap = this.touched.t < TAP.seconds && this.touched.far < TAP.pixels * viewport.get().scale; this.lift(tap, this.touched.iron); });
    on('pointercancel', (e) => { if (e.pointerId !== this.pointer) return; this.pointer = null; this.thumb = null; this.lost(); });
  }

  /** The camera sits between him and what he shoots at, and backs off as that moves away. */
  protected frame(cut: boolean, push = 1): void {
    const v = viewport.get();
    const far = this.middle - SHOOTER;
    const zoom = clamp(((v.w / v.h) * 390) / (far + 330), 0.5, 1.16) * push;
    const x = SHOOTER + far * 0.55 + (this.o.settings.handed === 'right' ? 10 : -10);
    const y = -(0.335 * 390) / zoom;
    if (cut) this.camera.cut(x, y, zoom); else this.camera.look(x, y, zoom, 3);
  }
  update(dt: number): void {
    if (this.dead) return;
    const real = this.paused ? 0 : dt;
    this.touched.t += real;
    this.play(real);
    const aiming = this.ready > 0;
    const { aim } = this.hand;
    if (aiming) this.intent.aimAt = { x: aim.x - SHOOTER, y: aim.y };
    this.intent.tension = this.tension;
    if (real > 0) this.animator.update(real, this.intent);
    this.view.apply(this.animator.solved, this.animator.pose, real, this.env.wind);
    this.frame(false, 1 + this.tension * 0.05);
    this.camera.update(real);
    this.env.hush(this.tension);
    this.env.update(real, this.camera);
    this.camera.apply(this.world, 1);
    this.fx.update(real, this.env.wind);
    const { mode, nerve, shaking } = this.iron();
    this.sights.update(real, this.camera.toScreen(aim), aim.spread * this.camera.scale, this.leaving ? 0 : this.ready, this.hot);
    this.grip.update(real, this.home, this.follow ? this.thumb : null, mode, nerve, shaking, this.size);
    for (const f of [...this.floats]) {
      f.age += real;
      const p = this.camera.toScreen(f.at);
      f.t.position.set(p.x, p.y - 18 - f.age * 46);
      f.t.scale.set(viewport.get().scale * Math.min(1, 0.6 + f.age * 5));
      f.t.alpha = clamp((0.95 - f.age) * 3);
      if (f.age > 0.95) { f.t.destroy(); this.floats.splice(this.floats.indexOf(f), 1); }
    }
    if (this.leaving && (this.leaving.t -= real) <= 0) { const { score } = this.leaving; this.leaving.t = Infinity; challengeHud.set({ on: false }); audio.setTension(0); this.o.onOver(score); }
  }
  setPaused(on: boolean): void {
    if (this.paused === on || this.leaving) return;
    this.paused = on;
    if (on) { this.pointer = null; this.thumb = null; this.lost(); audio.setTension(0); }
    challengeHud.set({ paused: on });
  }
  destroy(): void {
    if (this.dead) return;
    this.dead = true;
    for (const off of this.offs) off();
    challengeHud.set({ on: false, call: null, hint: null });
    this.view.destroy(); this.env.destroy(); this.fx.destroy();
    this.root.destroy({ children: true });
  }
}
