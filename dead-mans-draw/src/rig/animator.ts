// CONTRACT (class name, constructor, `update`, one-shot methods and Intent). Owner of the insides: animation.
//
// Turns what a duelist is doing into a pose. The duel simulation owns and steps it, and hit shapes come from its pose,
// so it has to stay pure: no DOM, no Pixi, no Math.random, the same inputs always give the same pose.
import { approach, clamp, ease, lerp, wander, type Vec } from '../core/math';
import type { DownManner, FakeKind, Zone } from '../types/duel';
import { BONES, limbAngle, reach, restPose, solve, type BodySpec, type BoneId, type Pose, type Solved } from './skeleton';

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

export class Animator {
  pose: Pose = restPose();
  solved: Solved;
  /** What hit the ground since he last stood up, oldest first. Only ever grows during one fall. */
  readonly contacts: Contact[] = [];
  private before: Solved;
  private readonly mid = {} as Solved;
  private t: number;
  private kickT = 9;
  private flinchT = 9;
  private flinchZone: Zone = 'chest';
  private flinchPower = 0;
  private fakeT = 9;
  private fakeKind: FakeKind = 'twitch';
  private downT = 0;
  private kneel = 0;
  private bend = 0;
  private readonly soft: Record<string, number> = {};

  constructor(readonly body: BodySpec, private readonly seed = 0, public style?: Style) {
    this.t = seed % 97;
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
      out.r = lerp(from.r, to.r, alpha);
    }
    return this.mid;
  }

  /** `power` is the revolver's: 1 is ordinary. */
  recoil(_power = 1): void { this.kickT = 0; }
  flinch(zone: Zone, power: number): void { this.flinchT = 0; this.flinchZone = zone; this.flinchPower = power; }
  fake(kind: FakeKind): void { this.fakeT = 0; this.fakeKind = kind; }
  gesture(_name: Gesture): void { /* animation owner */ }
  /** Back on his feet after going down. */
  revive(): void { this.downT = 0; }

  private ease(key: string, to: number, rate: number, dt: number): number {
    const from = this.soft[key] ?? to;
    return (this.soft[key] = approach(from, to, rate, dt));
  }

  update(dt: number, intent: Intent): Pose {
    this.t += dt;
    this.kickT += dt;
    this.flinchT += dt;
    this.fakeT += dt;
    this.kneel = approach(this.kneel, intent.kneeling ? 1 : 0, 7, dt);
    this.bend = approach(this.bend, intent.doubled ? 1 : 0, 6, dt);
    const { body } = this;
    const pose = this.pose;
    const rot = pose.rot;
    const breath = Math.sin(this.t * 1.7);
    const ready = intent.stance === 'hover' || intent.stance === 'draw' || intent.stance === 'aim';
    const crouch = this.ease('crouch', ready ? 7 : 3, 9, dt);
    const flinch = Math.max(0, 1 - this.flinchT / 0.45) * this.flinchPower;
    const kick = Math.max(0, 1 - this.kickT / 0.32) ** 2;
    const fake = Math.sin(clamp(this.fakeT / 0.34) * Math.PI) * (this.fakeKind === 'reach' ? 1 : 0.5);

    pose.tilt = 0;
    pose.dx = wander(this.t * 0.9, this.seed) * (0.8 + intent.sway) - this.kneel * 4;
    pose.dy = crouch + breath * 0.6 + this.kneel * 45 + this.bend * 8;
    rot.pelvis = 0;
    rot.spine = 0.04 + this.bend * 0.42 - kick * 0.03 - flinch * 0.12;
    rot.chest = -0.03 + breath * 0.012 + this.bend * 0.4 - kick * 0.05 - flinch * (this.flinchZone === 'stomach' ? -0.4 : 0.22);
    rot.neck = 0.02 - this.bend * 0.2;
    rot.head = (ready ? 0.06 : 0) + this.bend * 0.05 - flinch * 0.2;
    pose.face = flinch > 0.2 || this.bend > 0.5 ? 'pain' : ready ? 'narrow' : 'calm';

    let s = solve(pose, body);
    this.legs(s);
    this.arms(s, intent, dt, { kick, fake });

    if (intent.down) {
      this.downT += dt;
      const t = clamp(this.downT / 0.75);
      const back = intent.down.zone === 'head' || intent.down.zone === 'chest';
      pose.tilt = (back ? -1 : 1) * ease.in(t) * 1.45;
      pose.dy += Math.sin(t * Math.PI) * 14;
      rot.head += back ? -0.3 * t : 0.4 * t;
      pose.face = intent.down.manner === 'yielded' ? 'pain' : 'dead';
      pose.handN = pose.handF = 'dead';
    }
    s = solve(pose, body);
    this.before = this.solved;
    this.solved = s;
    return pose;
  }

  private legs(s: Solved): void {
    const { body, pose: { rot } } = this;
    const k = this.kneel;
    const plant = (thigh: BoneId, shin: BoneId, foot: BoneId, at: Vec, flat: number) => {
      const r = reach(s[thigh], at, body.thigh, body.shin, -1);
      rot[thigh] = r.upper - s.pelvis.r;
      rot[shin] = r.lower - r.upper;
      rot[foot] = flat - r.lower;
    };
    plant('legF1', 'legF2', 'footF', { x: lerp(19, 27, k), y: -body.ankle }, 0);
    plant('legN1', 'legN2', 'footN', { x: lerp(-20, -46, k), y: lerp(-body.ankle, -body.ankle - 4, k) }, k * 1.1);
  }

  private arms(s: Solved, intent: Intent, dt: number, extra: { kick: number; fake: number }): void {
    const { body, pose, pose: { rot } } = this;
    const main = intent.hand;
    const off = main === 'N' ? 'F' : 'N';
    const shoulder = { N: s.armN1, F: s.armF1 };
    const holster = { x: s.pelvis.x + HOLSTER.x, y: s.pelvis.y + HOLSTER.y };
    const arm = body.upperArm + body.foreArm;
    const jitter = wander(this.t * 23, this.seed + 5) * intent.shake * 2.2;

    const rest = { N: { x: -24, y: s.pelvis.y + 6 }, F: { x: 27, y: s.pelvis.y + 5 } };
    const hover = main === 'N' ? { x: holster.x - 7, y: holster.y - 7 } : { x: 22, y: s.pelvis.y - 8 };
    const aimDir = (() => {
      const from = shoulder[main];
      const to = intent.aimAt ?? { x: from.x + 100, y: from.y };
      const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      return { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
    })();
    const level = { x: shoulder[main].x + aimDir.x * arm * 0.95, y: shoulder[main].y + aimDir.y * arm * 0.95 };

    let hand: Vec = rest[main];
    let barrel = 0;
    let rate = 12;
    switch (intent.stance) {
      case 'hover': hand = hover; pose.gun = 'holster'; break;
      case 'draw': {
        const t = clamp(intent.drawT);
        rate = 60;
        if (t < 0.3) { hand = { x: lerp(hover.x, holster.x, t / 0.3), y: lerp(hover.y, holster.y, t / 0.3) }; pose.gun = 'holster'; }
        else {
          const u = ease.inOut((t - 0.3) / 0.7);
          const mid = { x: s.chest.x + 6, y: s.pelvis.y - 26 };
          hand = { x: (1 - u) ** 2 * holster.x + 2 * u * (1 - u) * mid.x + u * u * level.x, y: (1 - u) ** 2 * holster.y + 2 * u * (1 - u) * mid.y + u * u * level.y };
          barrel = u;
          pose.gun = main === 'N' ? 'handN' : 'handF';
        }
        break;
      }
      case 'aim': case 'fired': hand = level; barrel = 1; rate = 40; pose.gun = main === 'N' ? 'handN' : 'handF'; break;
      case 'holster': hand = holster; rate = 7; break;
      case 'lost': pose.gun = 'gone'; break;
      default: if (pose.gun !== 'gone') pose.gun = 'holster';
    }
    hand = { x: hand.x + jitter - extra.kick * 9 * aimDir.x + extra.fake * 9, y: hand.y + jitter * 0.6 - extra.kick * 13 - extra.fake * 6 };
    const at = { x: this.ease(`${main}x`, hand.x, rate, dt), y: this.ease(`${main}y`, hand.y, rate, dt) };
    this.place(main, s, at, barrel > 0.6 ? 1 : 1);
    const lower = s.chest.r + rot[`arm${main}1`] + rot[`arm${main}2`];
    const pointing = limbAngle(aimDir.x, aimDir.y) - extra.kick * 0.5;
    rot[`hand${main}`] = barrel > 0 ? lerp(0, pointing - lower, barrel) : 0;
    pose[`hand${main}`] = barrel > 0 ? 'grip' : intent.stance === 'hover' ? 'ready' : 'loose';

    const hurt = off === 'N' ? intent.hurtN : intent.hurtF;
    const stomach = { x: s.spine.x + 14, y: s.spine.y + 4 };
    const spare = this.bend > 0.4 ? stomach : hurt ? { x: rest[off].x * 0.8, y: rest[off].y + 8 } : rest[off];
    this.place(off, s, { x: this.ease(`${off}x`, spare.x, 9, dt), y: this.ease(`${off}y`, spare.y, 9, dt) }, 1);
    rot[`hand${off}`] = 0;
    pose[`hand${off}`] = this.bend > 0.4 ? 'clutch' : hurt ? 'dead' : 'loose';
  }

  private place(side: 'N' | 'F', s: Solved, at: Vec, bend: 1 | -1): void {
    const { body, pose: { rot } } = this;
    const r = reach(s[`arm${side}1`], at, body.upperArm, body.foreArm, bend);
    rot[`arm${side}1`] = r.upper - s.chest.r;
    rot[`arm${side}2`] = r.lower - r.upper;
  }
}
export { BONES };
