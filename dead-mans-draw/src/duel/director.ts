// CONTRACT (constructor, `timeScale`, `busy`, `update`). Owner of the insides: animation.
// Decides how fast time runs and where the camera looks when something worth seeing happens.
//
// A finishing shot is a `Cut`: while the bullet flies it sets camera and time from how far the bullet has got, and after the
// impact from the seconds since. Times are the player's seconds, so a sequence lasts as long at eight paces as at sixty.
import { Sprite } from 'pixi.js';
import { audio } from '../audio';
import type { CharacterView } from '../character/view';
import type { DuelSim } from '../combat';
import { approach, clamp, lerp, type Vec } from '../core/math';
import { Rng } from '../core/rng';
import type { Fx } from '../fx';
import { muzzleOffset } from '../rig/hit';
import { fromBone } from '../rig/skeleton';
import type { Camera } from '../stage/camera';
import { stage } from '../stage/stage';
import { viewport } from '../stage/viewport';
import type { Side } from '../types/common';
import type { DuelEvent, Impact } from '../types/duel';
import type { Settings } from '../types/profile';
import type { WeaponDef } from '../types/weapons';
import type { EnvironmentView } from '../world/view';

export interface DirectorDeps {
  sim: DuelSim; camera: Camera; fx: Fx; env: EnvironmentView;
  views: { player: CharacterView; enemy: CharacterView };
  settings: Settings;
  weapon: WeaponDef;
  /** Replaces the whole painted world with one flat colour behind the figures; null brings it back. */
  backdrop(color: number | null): void;
}

const RED = 0xa3120f;
const INK = 0x140c10;
/** Nothing may hold the player longer than this. */
const LIMIT = 4.6;

interface Shot { hit: Impact; from: Vec; to: Vec; /** Seconds of duel time in the air. */ flight: number }
interface Cut {
  /** Seconds the player watches the bullet fly. */
  air: number;
  fly(s: Shot, p: number, t: number): void;
  /** Speed of time this long after the impact, or null when it is over. */
  after(s: Shot, t: number, first: boolean): number | null;
}
export const FINISHERS = ['ride', 'eyes', 'panel', 'still', 'over', 'beat', 'far', 'stutter', 'lid', 'gala'] as const;
export type Finisher = (typeof FINISHERS)[number];
/** The last ones shown in this session, so that two duels in a row do not end alike either. */
const shown: Finisher[] = [];

const DUST: Partial<Record<string, number>> = { saloon: 0xb09a7c, wilderness: 0xe6e8ee, mine: 0xa99a86, railroad: 0xb8a68c, boothill: 0xa89a94, ghosttown: 0xb3aaa0, badlands: 0xd99a6c };

export class Director {
  /** Multiplies the time the simulation, the effects and the cloth receive. */
  timeScale = 1;
  /** A sequence owns the camera; the scene keeps its hands off. */
  busy = false;
  /** What is being shown, for the lab and the tests. */
  playing: Finisher | 'short' | 'fallen' | 'both' | null = null;
  private want = 1;
  private cut: Cut | null = null;
  private shot: Shot | null = null;
  private air = 0;
  /** Seconds the flight takes on screen: as long as the sequence wants, and never too quick to follow. */
  private long = 1;
  private t = 0;
  private hitT = -1;
  private bite = 0;
  private biteScale = 1;
  private lean = 0;
  private readonly held = { zoom: 0, y: 0, roll: 0 };
  private readonly rng: Rng;
  private readonly pooled = new Set<Side>();
  private readonly bare = new Set<Side>();
  private readonly zones = new Map<Side, string>();
  private panelled = false;
  private big = false;
  private ghost: Sprite | null = null;
  private ghostT = 0;

  constructor(private readonly d: DirectorDeps) {
    this.rng = new Rng(d.sim.cfg.seed).fork('director');
    d.fx.ambient = d.env.light.tint;
    d.fx.soil = DUST[d.env.id] ?? 0xd9bd8b;
    d.sim.events.onAny((e) => this.hear(e));
  }

  /* ----------------------------------------------------------------- events */

  private hear(e: DuelEvent): void {
    const { d } = this;
    const { finishers } = d.settings;
    switch (e.type) {
      case 'exchange': d.fx.ambient = d.env.light.tint; if (e.plan.banner) d.fx.deal(e.plan.banner); break;
      case 'trick': if (e.trick === 'dark') d.fx.ambient = 0x4a4568; if (e.trick === 'mirror') this.mirror(); break;
      case 'shot': {
        if (e.by === 'enemy') d.fx.quench();
        const steps = Math.max(1, Math.ceil(e.flight * 120 - 1e-6));
        const flight = Math.max(1 / 240, (steps - (d.sim.alpha ?? 0)) / 120);
        d.fx.nextFlight = flight;
        if (e.by !== 'player' || !(e.outcome.lethal || e.outcome.undying) || finishers === 'off' || this.playing === 'fallen') break;
        const from = this.muzzle('player', d.weapon.look.barrel);
        this.begin(finishers === 'short' ? 'short' : this.choose(e.outcome), { hit: e.outcome, from, to: e.to, flight });
        break;
      }
      case 'impact': {
        const { hit } = e;
        this.zones.set(hit.victim, hit.zone);
        if (this.cut && this.shot && hit.shot === this.shot.hit.shot) { this.hitT = 0; this.air = 1; break; }
        if (finishers === 'off' || this.busy) break;
        if (hit.zone === 'gun') this.nip(0.16, 0.5);
        else if (hit.zone === 'hat') this.nip(0.24, 0.4);
        else if (hit.zone !== 'miss') this.nip(0.3, hit.victim === 'player' ? 0.24 : 0.16);
        break;
      }
      case 'gun-lost': if (e.who === 'enemy') d.fx.quench(); break;
      case 'down': {
        const other = e.who === 'player' ? d.sim.enemy : d.sim.player;
        if (e.manner === 'yielded') this.drop(e.who);
        if (finishers === 'off') break;
        if (other.state === 'down' && d.sim.phase === 'draw') this.scene('both');
        else if (e.who === 'player' && e.manner !== 'yielded' && !this.cut) this.scene('fallen');
        break;
      }
      case 'rise': if (this.bare.delete(e.who)) d.views[e.who].setHat(d.sim[e.who].hat); this.pooled.delete(e.who); break;
      case 'contact': this.land(e.who, e.what, e.at, e.power); break;
      default: break;
    }
  }
  /** What really hits the ground raises the dust, when and where it does. */
  private land(who: Side, what: string, at: Vec, power: number): void {
    const { d } = this;
    const man = d.sim[who];
    d.fx.dust({ x: at.x, y: 3 }, what === 'body' ? 0.9 + power : what === 'foot' ? 0.35 : 0.5);
    if (what === 'body') d.camera.shake(0.24 * power);
    if (man.state !== 'down' && !man.playingDead) return;
    if ((what === 'body' || what === 'head') && man.state === 'down' && man.down?.manner !== 'yielded') {
      if (!this.bare.has(who) && man.hat) {
        // Nobody keeps his hat on through this.
        this.bare.add(who);
        this.unhat(who, { x: -man.face * this.rng.range(20, 70), y: -this.rng.range(90, 150) }, -man.face * 4);
      }
      if (!this.pooled.has(who)) {
        this.pooled.add(who);
        const zone = this.zones.get(who);
        const s = man.animator.solved;
        const bone = zone === 'head' ? s.head : zone === 'stomach' ? s.pelvis : s.chest;
        d.fx.pool(man.toWorld(bone).x, zone === 'head' ? 0.75 : 1.05);
      }
    }
  }
  private unhat(who: Side, vel: Vec, spin: number): void {
    const { d } = this;
    const man = d.sim[who];
    d.views[who].setHat(false);
    d.fx.toss(d.views[who].hatSprite(), man.toWorld(fromBone(man.animator.solved, 'head', { x: 3, y: -38 })), vel, spin, 'hat');
  }
  private drop(who: Side): void {
    const { d } = this;
    const man = d.sim[who];
    const { gun } = man.animator.pose;
    if (gun !== 'handN' && gun !== 'handF') return;
    d.fx.toss(d.views[who].gunSprite(), man.toWorld(fromBone(man.animator.solved, gun, { x: 0, y: 8 })), { x: man.face * 34, y: -40 }, man.face * 3, 'gun');
  }
  private muzzle(who: Side, barrel: number): Vec { const man = this.d.sim[who]; return man.toWorld(fromBone(man.animator.solved, man.hand === 'N' ? 'handN' : 'handF', muzzleOffset(barrel))); }
  /** A short bite of slow motion, no camera. */
  private nip(scale: number, seconds: number): void { this.biteScale = scale; this.bite = seconds; this.timeScale = scale; }

  /* ----------------------------------------------------------------- choice */

  private choose(hit: Impact): Finisher {
    const { sim, weapon } = this.d;
    const own: Finisher | null = weapon.voice === 'grave' || weapon.flash === 'grave' ? 'lid' : weapon.flash === 'firework' ? 'gala' : null;
    // A gun with a voice of its own is heard at least every other time.
    if (own && !shown.slice(0, 1).includes(own) && this.rng.chance(0.75)) return this.remember(own);
    const far = sim.cfg.distance;
    const last = sim.player.bullets === 0;
    const head = hit.zone === 'head';
    const weight: Record<Finisher, number> = {
      ride: far > 14 ? 3 : 1, eyes: head ? 3 : 1.6, panel: 1 + hit.quality * 4.5, still: head && sim.enemy.hat ? 3.4 : 0, over: 2, beat: head ? 1.4 : 2.4, far: far > 24 ? 3 : 1.2, stutter: last ? 3.4 : 1.6, lid: 0, gala: 0,
    };
    const pool = FINISHERS.filter((f) => weight[f] > 0 && !shown.includes(f));
    return this.remember(this.rng.weighted(pool, (f) => weight[f]));
  }
  private remember(f: Finisher): Finisher { shown.unshift(f); shown.length = Math.min(shown.length, 3); return f; }
  /** For the lab: the next lethal shot is shown this way. */
  static next(f: Finisher): void { shown.length = 0; Director.forced = f; }
  private static forced: Finisher | null = null;

  private begin(name: Finisher | 'short', shot: Shot): void {
    const f = Director.forced && name !== 'short' ? Director.forced : name;
    Director.forced = null;
    this.playing = f;
    this.cut = f === 'short' ? this.short() : this.finisher(f);
    this.shot = shot;
    this.busy = true;
    this.t = this.air = 0; this.hitT = -1; this.bite = 0;
    this.lean = 0; this.held.zoom = this.held.y = this.held.roll = 0;
    audio.play('slowmo-in');
    this.long = Math.max(this.cut.air, shot.flight / 0.3);
    this.cut.fly(shot, 0, 0);
    this.timeScale = this.want = shot.flight / this.long;
  }
  private scene(name: 'fallen' | 'both'): void {
    const { d } = this;
    this.clean();
    const man = d.sim.player;
    this.playing = name;
    this.shot = null;
    this.busy = true;
    this.t = 0; this.hitT = 0; this.air = 1; this.bite = 0;
    const from = { x: d.camera.x, y: d.camera.y, zoom: d.camera.zoom };
    audio.play('slowmo-in');
    if (name === 'fallen') {
      // Short, quiet, and nobody laughs.
      this.cut = { air: 1, fly: () => {}, after: (_s, t) => { d.fx.letterbox(0.1, 3); d.fx.edges(INK, 0.85); d.camera.look(lerp(from.x, man.x + 40, 0.55), -92, from.zoom * 1.16, 1.6, d.settings.shake ? -0.02 : 0); return t < 1.1 ? 0.34 : t < 1.7 ? 0.7 : null; } };
    } else {
      // The dead man's draw: both of them, and nothing else in the world.
      this.cut = { air: 1, fly: () => {}, after: (_s, t, first) => {
        const wide = this.fit(1.02);
        if (first) { d.camera.cut(0, -108, wide * 1.08); this.ink(true, 0xa79bb0); d.fx.panel(null); audio.play('panel'); }
        d.camera.look(0, -96, wide * 0.94, 0.8);
        d.fx.letterbox(0.15, 5);
        if (t > 1.5 && this.panelled) this.ink(false);
        return t < 1.5 ? 0.3 : t < 2.3 ? 0.8 : null;
      } };
    }
  }

  /* -------------------------------------------------------------- sequences */

  /** Zoom at which both men are in the picture. */
  private fit(room = 1): number { const v = viewport.get(); return clamp(((v.w / v.h) * 390) / ((this.d.sim.enemy.x - this.d.sim.player.x + 290) * room), 0.45, 1.3); }
  private ink(on: boolean, color = RED): void {
    const { d } = this;
    this.panelled = on;
    d.backdrop(on ? color : null);
    d.views.player.silhouette(on ? INK : null); d.views.enemy.silhouette(on ? INK : null);
    if (!on) d.fx.panel(null);
  }
  private short(): Cut {
    const { camera } = this.d;
    return { air: 0.3, fly: (s, p) => camera.look(lerp(s.from.x, s.to.x, p * 0.6), -128, this.fit() * 1.12, 6), after: (s, t) => { camera.look(s.to.x - 40, -120, this.fit() * 1.22, 7); return t < 0.3 ? 0.22 : t < 0.55 ? 1 : null; } };
  }
  private finisher(f: Finisher): Cut {
    const { d } = this;
    const { camera, fx } = d;
    const tilt = d.settings.shake ? 1 : 0;
    /** From wherever we are, stay on him while he falls. */
    const fall = (s: Shot, t: number, seconds: number, zoom = 1.42): number | null => { fx.letterbox(0, 3); fx.edges(INK, 0); camera.look(s.to.x - 12, -92, zoom, 3.4); return t < seconds ? 1 : null; };
    switch (f) {
      // Sitting on the bullet.
      case 'ride': return {
        air: 1.25,
        fly: (s, p) => { fx.letterbox(0.09, 9); const e = p * p * (3 - 2 * p) * 0.25 + p * 0.75; camera.cut(lerp(s.from.x, s.to.x, e) + lerp(26, -16, p), lerp(s.from.y, s.to.y, e) + 5, lerp(3.1, 2.3, p), tilt * lerp(0.07, -0.02, p)); },
        after: (s, t, first) => { if (first) { camera.cut(s.to.x - 20, s.to.y + 14, 1.95, tilt * -0.03); camera.shake(0.5); } if (t < 0.42) { camera.look(s.to.x - 8, s.to.y + 20, 1.75, 2); return 0.09; } return fall(s, t, 1.35); },
      };
      // His eyes, then what they saw coming.
      case 'eyes': return {
        air: 1.05,
        fly: (s, p) => {
          fx.letterbox(0.17, 12);
          const h = d.sim.enemy.toWorld(fromBone(d.sim.enemy.animator.solved, 'head', { x: 6, y: -17 }));
          if (p < 0.66) camera.cut(h.x - 4, h.y, 5 + p * 1.5, tilt * 0.03); else camera.cut(s.to.x - 60, s.to.y + 6, 1.7 + p * 0.2, 0);
        },
        after: (s, t, first) => { if (first) camera.shake(0.55); if (t < 0.34) { camera.look(s.to.x - 30, s.to.y + 14, 1.95, 3); return 0.07; } return fall(s, t, 1.25); },
      };
      // One red page.
      case 'panel': return {
        air: 0.5,
        fly: (s, p) => { fx.letterbox(0.06, 9); camera.cut(s.from.x + 14 + p * 40, s.from.y + 12, 2.1 - p * 0.25, tilt * -0.05); },
        after: (s, t, first) => {
          const dir = Math.atan2(s.to.y - s.from.y, s.to.x - s.from.x);
          if (first) { this.ink(true); fx.panel(s.to, dir, s.from); fx.letterbox(0.055, 40); camera.cut(s.to.x - 34, clamp(s.to.y + 14, -146, -126), 1.66, tilt * 0.055); audio.play('panel'); if (d.sim.enemy.hat && !this.bare.has('enemy')) { this.bare.add('enemy'); this.unhat('enemy', { x: 120, y: -230 }, 5); } }
          if (t < 0.46) { camera.look(s.to.x - 26, clamp(s.to.y + 14, -146, -126), 1.78, 1.6, tilt * 0.045); return 0.13; }
          if (t < 1.02) {
            // Second look: both of them, the one who shot and the one who did not.
            if (this.hitT - this.step < 0.46) { const z = Math.max(0.98, this.fit(0.92)); camera.cut(this.fit() > 0.8 ? 8 : s.to.x - 190, -112, z, tilt * -0.03); fx.rays = 7; }
            camera.look(camera.target.x, -110, camera.target.zoom + 0.0012, 2, tilt * -0.02);
            return 0.1;
          }
          if (this.panelled) { this.ink(false); camera.cut(s.to.x - 40, -100, 1.45); camera.shake(0.45); }
          return fall(s, t, 1.95);
        },
      };
      // Everything stands still but the hat.
      case 'still': return {
        air: 0.4,
        fly: (_s, p) => { const z = this.fit(); camera.cut(0, -128, z * (1.02 + p * 0.02)); },
        after: (s, t, first) => {
          const z = this.fit();
          if (first) { if (d.sim.enemy.hat && !this.bare.has('enemy')) { this.bare.add('enemy'); this.unhat('enemy', { x: 74, y: -205 }, 5.4); } fx.letterbox(0.12, 4); camera.shake(0.3); }
          if (t < 1.55) { fx.haste = 14; camera.look(lerp(0, s.to.x * 0.4, clamp(t / 1.5)), -140, z * 1.16, 1.1); return 0.036; }
          fx.haste = 1.5;
          return fall(s, t, 2.5, 1.3);
        },
      };
      // Over the gun: his hand fills the picture, the other man is small and has nowhere to go.
      case 'over': return {
        air: 0.95,
        fly: (s, p) => {
          const me = d.views.player.root;
          if (!this.big) { this.big = true; d.views.player.silhouette(INK); }
          const k = 2.7;
          me.scale.set(k); me.position.set(s.from.x - k * (s.from.x - d.sim.player.x), s.from.y - k * s.from.y);
          fx.letterbox(0.1, 10);
          const z = Math.min(1.25, this.fit(0.8));
          camera.cut(s.from.x + 215 / z - p * 14, s.from.y + 34, z * (1 + p * 0.07), tilt * 0.04);
        },
        after: (s, t, first) => { if (first) { camera.shake(0.35); } if (t < 0.5) return 0.1; if (this.big) { this.small(); camera.cut(s.to.x - 60, -112, 1.36); } return fall(s, t, 1.5); },
      };
      // Impact. Nothing. Then all of it at once.
      case 'beat': return {
        air: 0.3,
        fly: (s, p) => { camera.cut(lerp(s.from.x + 70, s.to.x - 40, p), -132, 1.55); },
        after: (s, t, first) => { if (first) { camera.cut(s.to.x - 14, -132, 1.36, tilt * 0.02); fx.edges(INK, 0.9); fx.letterbox(0.09, 30); } if (t < 0.62) { camera.cut(s.to.x - 14, -132, 1.36 + t * 0.05, tilt * 0.02); return 0; } if (t - this.step < 0.62) camera.shake(0.7); return fall(s, t, 1.7, 1.5); },
      };
      // Two small figures, a small noise.
      case 'far': return {
        air: 0.75,
        fly: (_s, p) => { fx.letterbox(0.16, 6); camera.cut(0, -196, Math.max(0.5, this.fit() * lerp(0.62, 0.6, p))); },
        after: (_s, t) => { const z = Math.max(0.5, this.fit() * 0.6); camera.look(0, -190, z * (1 + t * 0.025), 2); return t < 0.35 ? 0.16 : t < 1.75 ? 0.85 : null; },
      };
      // Three photographs.
      case 'stutter': return {
        air: 0.95,
        fly: (s, p) => { const n = p < 0.34 ? 0 : 1; if (n === 0) camera.cut(s.from.x + 6, s.from.y + 16, 1.9, tilt * -0.06); else camera.cut(lerp(s.from.x, s.to.x, 0.6), s.to.y + 8, 2.5, tilt * 0.04); fx.letterbox(0.08, 14); },
        after: (s, t, first) => { if (first) { camera.cut(s.to.x - 8, s.to.y + 6, 3.3, tilt * -0.05); fx.flash(0xfff3d6, 0.55, 0.12, viewport.get().w, viewport.get().h); } if (t < 0.3) return 0; if (t - this.step < 0.3) { camera.cut(s.to.x - 24, -124, 1.7, tilt * 0.03); camera.shake(0.4); } return t < 0.45 ? 0.2 : fall(s, t, 1.4); },
      };
      // The grave guns: a lid closes over him.
      case 'lid': return {
        air: 1.15,
        fly: (s, p) => { fx.edges(0x241a38, 0.95); fx.letterbox(lerp(0.1, 0.42, p * p), 16); camera.cut(s.to.x - 26, s.to.y + 2, 1.6 + p * 0.7); },
        after: (s, t, first) => { if (first) { fx.letterbox(0.56, 60); audio.play('panel'); } if (t < 0.3) return 0.03; if (t - this.step < 0.3) { camera.cut(s.to.x - 30, -122, 1.3); fx.letterbox(0.09, 7); } fx.edges(0x241a38, t < 1.3 ? 0.8 : 0); if (t < 1.3) { camera.look(s.to.x - 20, -96, 1.42, 1.4); return 0.62; } fx.letterbox(0, 3); return t < 1.7 ? 1 : null; },
      };
      // The Showstopper: he dies in front of the fireworks.
      case 'gala': return {
        air: 0.6,
        fly: (s, p) => { camera.cut(s.from.x + 30 + p * 60, s.from.y + 6, 1.7 - p * 0.2, tilt * -0.04); fx.letterbox(0.07, 9); },
        after: (s, t, first) => {
          if (first) { camera.cut(s.to.x - 30, -160, 1.15, tilt * 0.03); camera.shake(0.5); }
          for (const [i, at] of [0, 0.2, 0.42].entries()) if ((first && i === 0) || (t >= at && t - this.step < at)) fx.muzzle({ x: s.to.x + [30, -70, 90][i]!, y: [-262, -290, -244][i]! }, -Math.PI / 2 + i * 0.3, 'firework');
          if (t < 1.05) { camera.look(s.to.x - 20, -158, 1.24, 1.6); return 0.17; }
          return fall(s, t, 1.9, 1.35);
        },
      };
    }
  }

  /* ------------------------------------------------------------------ clock */

  private step = 0;
  private small(): void { this.big = false; const me = this.d.views.player; me.root.scale.set(1); me.root.position.set(this.d.sim.player.x, 0); if (!this.panelled) me.silhouette(null); }
  /** Puts back whatever a sequence has borrowed. */
  private clean(): void {
    const { fx } = this.d;
    if (this.panelled) this.ink(false);
    if (this.big) this.small();
    fx.haste = 1; fx.letterbox(0, 5); fx.edges(INK, 0);
    this.cut = null; this.shot = null;
  }
  private finish(): void { this.clean(); this.busy = false; this.playing = null; this.want = 1; audio.play('slowmo-out'); }
  /** The player has seen enough: everything back to normal at once. Safe to call at any time. */
  skip(): void { if (!this.busy) return; this.finish(); this.timeScale = 1; this.bite = 0; }

  update(dt: number): void {
    this.step = dt;
    this.mirrored(dt);
    if (this.cut) this.direct(dt);
    else {
      this.bite = Math.max(0, this.bite - dt);
      this.want = this.bite > 0 ? this.biteScale : 1;
      // Out like a slap.
      this.timeScale = this.want < this.timeScale ? this.want : approach(this.timeScale, this.want, 16, dt);
      if (this.timeScale > 0.985) this.timeScale = 1;
    }
    this.tense(dt);
    this.d.fx.pace = this.timeScale;
  }
  private direct(dt: number): void {
    const cut = this.cut as Cut;
    const shot = this.shot as Shot;
    this.t += dt;
    if (this.t > LIMIT) { this.finish(); return; }
    if (this.hitT < 0) {
      this.air += dt / this.long;
      const p = clamp(this.air);
      cut.fly(shot, p, this.t);
      this.timeScale = shot.flight / this.long;
      // The bullet should be there; if the world disagrees, let it catch up.
      if (this.air > 1.15) this.timeScale = 0.5;
      return;
    }
    const first = this.hitT === 0;
    this.hitT += dt;
    const scale = cut.after(shot, this.hitT, first);
    if (scale === null) { this.finish(); return; }
    this.timeScale = scale < this.timeScale ? approach(this.timeScale, scale, 40, dt) : scale === 1 ? approach(this.timeScale, 1, 20, dt) : scale;
    if (scale === 0) this.timeScale = 0;
  }

  /** The last breath before the signal: closer, a little crooked, and the picture narrows. Then let go. */
  private tense(dt: number): void {
    const { sim, camera, fx, settings } = this.d;
    if (this.busy) return;
    const tension = sim.phase === 'standoff' ? sim.tension : 0;
    this.lean = tension > this.lean ? approach(this.lean, tension, 5, dt) : approach(this.lean, tension, 18, dt);
    const l = this.lean * this.lean;
    fx.letterbox(tension > 0 ? 0.062 * l : 0, tension > 0 ? 8 : 22);
    // The scene steers the camera; this rides on top of it. What is left of the last nudge has shrunk with the camera's own pace.
    const keep = Math.exp(-camera.rate * dt);
    const nudge = (key: 'zoom' | 'y' | 'roll', want: number): void => { const left = this.held[key]; camera[key] += want / keep - left; this.held[key] = want; };
    if (l < 0.0005 && !this.held.zoom) return;
    nudge('zoom', l * 0.055); nudge('y', l * -5); nudge('roll', settings.shake ? l * 0.013 : 0);
    if (l < 0.0005) this.held.zoom = this.held.y = this.held.roll = 0;
  }

  /** The last boss borrows the Widow's looking glass: for a moment there are two of him. */
  private mirror(): void {
    const { d } = this;
    const { root } = d.views.enemy;
    if (typeof document === 'undefined' || this.ghost) return;
    const box = root.getLocalBounds();
    this.ghost = new Sprite(stage.app.renderer.generateTexture({ target: root, resolution: 2 }));
    this.ghost.position.set(d.sim.enemy.x + box.minX, box.minY);
    this.ghostT = 0;
    d.fx.behind.addChild(this.ghost);
  }
  private mirrored(dt: number): void {
    const { ghost } = this;
    if (!ghost) return;
    this.ghostT += dt * this.timeScale;
    const t = this.ghostT / 1.5;
    if (t >= 1) { ghost.texture.destroy(true); ghost.destroy(); this.ghost = null; return; }
    ghost.x -= Math.cos(t * Math.PI) * 95 * dt;
    ghost.alpha = 0.62 * Math.sin(t * Math.PI);
  }
}
