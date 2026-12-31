import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { Animator, idleIntent, RISE_TIME, type Gesture, type Intent, type Style } from '../../src/rig/animator';
import { centerOf, hitShapes, muzzleOffset } from '../../src/rig/hit';
import { bodySpec, BONES, fromBone, type Solved } from '../../src/rig/skeleton';
import type { DownManner, HitPart, Zone } from '../../src/types/duel';

const H = 1 / 120;
const man = bodySpec('male', 'average');
const run = (a: Animator, i: Intent, seconds: number, each?: (t: number) => void): void => { for (let t = 0; t < seconds; t += H) { a.update(H, i); each?.(t); } };
const shapes = (a: Animator, hat = false) => hitShapes(a.solved, a.body, { hat, gun: a.pose.gun });
const lowest = (a: Animator): number => Math.max(...shapes(a).flatMap((s) => [s.a.y + s.r, s.b.y + s.r]));
const highest = (a: Animator): number => Math.min(...shapes(a).flatMap((s) => [s.a.y - s.r, s.b.y - s.r]));
const with_ = (over: Partial<Intent>): Intent => ({ ...idleIntent(), ...over });
const travel = (from: Solved, to: Solved): number => Math.max(...BONES.map((b) => Math.hypot(from[b].x - to[b].x, from[b].y - to[b].y)));

/** Middles of the parts, measured over ten seconds and six seeds in the first, simplest animator. The game was balanced on these. */
const FIRST: Record<string, Partial<Record<HitPart, [number, number]>>> = {
  idle: { head: [8.8, -209.8], hat: [8, -232.8], chest: [2.3, -158], stomach: [1, -117.5], armN: [-20.2, -130.1], armF: [22.3, -128.6] },
  hover: { head: [9.8, -205.5], hat: [10.4, -228.6], chest: [2.3, -154], stomach: [1, -113.5], armN: [-18.3, -125.8], armF: [22.3, -124.6] },
  aim: { head: [9.8, -205.5], hat: [10.4, -228.6], chest: [2.3, -154], stomach: [1, -113.5], armN: [33.4, -168], gun: [74.6, -174.5] },
};

describe('the body', () => {
  it('gives the same motion for the same inputs', () => {
    const play = () => {
      const a = new Animator(man, 41);
      const i = idleIntent();
      const seen: number[] = [];
      run(a, i, 9, (t) => {
        if (Math.abs(t - 1) < H / 2) a.gesture('bow');
        if (t > 3) i.stance = 'hover';
        if (Math.abs(t - 3.5) < H / 2) a.fake('reach');
        if (t > 4) { i.stance = 'draw'; i.drawT = Math.min(1, (t - 4) / 0.3); i.aimAt = { x: 400, y: -150 }; }
        if (t > 4.3) i.stance = 'aim';
        if (Math.abs(t - 5) < H / 2) { a.flinch('leg', 1); i.kneeling = true; }
        if (Math.abs(t - 6) < H / 2) { a.flinch('chest', 1); i.stance = 'down'; i.down = { manner: 'killed', zone: 'chest' }; }
        seen.push(a.solved.head.x, a.solved.handN.y, a.solved.footF.x);
      });
      return seen;
    };
    expect(play()).toEqual(play());
  });
  it('stays where it can be hit as before, in every style', () => {
    for (const style of ['upright', 'slouched', 'coiled', 'swaggering', 'stiff'] as Style[]) for (const [stance, parts] of Object.entries(FIRST)) {
      const a = new Animator(man, 5, style);
      const i = with_({ stance: stance as Intent['stance'], aimAt: { x: 440, y: -158 } });
      const sum: Partial<Record<HitPart, [number, number, number]>> = {};
      run(a, i, 1);
      run(a, i, 8, () => { const s = shapes(a, true); for (const p of Object.keys(parts) as HitPart[]) { const c = centerOf(s, p)!; const t = (sum[p] ??= [0, 0, 0]); t[0] += c.x; t[1] += c.y; t[2] += 1; } });
      for (const [p, [x, y]] of Object.entries(parts) as [HitPart, [number, number]][]) { const t = sum[p]!; expect(Math.hypot(t[0] / t[2] - x, t[1] / t[2] - y), `${style} ${stance} ${p}`).toBeLessThan(p === 'chest' || p === 'stomach' ? 6 : 11); }
    }
  });
  it('keeps both feet planted while it stands, breathes, sways and shoots', () => {
    const a = new Animator(man, 9);
    const i = with_({ sway: 8 });
    run(a, i, 1);
    const at = a.solved;
    run(a, i, 20, (t) => {
      if (t > 8) i.stance = 'hover';
      if (t > 12) { i.stance = 'aim'; i.aimAt = { x: 400, y: -120 }; }
      if (Math.abs(t - 14) < H / 2) { i.stance = 'fired'; a.recoil(1.6); }
      for (const f of ['footN', 'footF'] as const) expect(Math.hypot(a.solved[f].x - at[f].x, a.solved[f].y - at[f].y)).toBeLessThan(0.6);
    });
  });
  it('never snaps, whatever it is asked to do next', () => {
    const rng = new Rng(77);
    for (let n = 0; n < 40; n++) {
      const a = new Animator(man, n);
      const i = with_({ aimAt: { x: 400, y: -160 } });
      let was = a.solved;
      let draw = 9;
      run(a, i, 6, (t) => {
        // Leaves out the draw itself and bullets: those are allowed to be sudden.
        if (t > 0.2 && draw > 0.5) expect(travel(was, a.solved)).toBeLessThan(16);
        was = a.solved; draw += H;
        if (rng.chance(0.02)) { i.stance = rng.pick(['idle', 'hover', 'aim', 'fired', 'holster', 'lost'] as const); }
        if (rng.chance(0.005)) i.doubled = !i.doubled;
        if (rng.chance(0.01)) { a.gesture(rng.pick(['tip-hat', 'bow', 'drink', 'pray', 'spin-gun'] as Gesture[])); }
        if (rng.chance(0.004)) { i.stance = 'draw'; i.drawT = 0; draw = 0; }
        if (i.stance === 'draw') i.drawT = Math.min(1, i.drawT + H / 0.35);
      });
    }
  });
  it('is still a body after ten minutes of everything', () => {
    const rng = new Rng(3);
    const a = new Animator(man, 13);
    const i = with_({ aimAt: { x: 300, y: -100 }, shake: 0.4, sway: 5 });
    run(a, i, 600, () => {
      if (rng.chance(0.01)) { i.stance = rng.pick(['idle', 'hover', 'draw', 'aim', 'fired', 'holster', 'lost'] as const); i.drawT = rng.next(); i.hand = rng.pick(['N', 'F'] as const); }
      if (rng.chance(0.004)) a.flinch(rng.pick(['head', 'chest', 'stomach', 'gunArm', 'offArm', 'leg', 'hat', 'gun', 'miss'] as const), rng.next());
      if (rng.chance(0.003)) { i.kneeling = rng.chance(0.5); i.doubled = rng.chance(0.4); i.hurtN = rng.chance(0.3); }
      if (rng.chance(0.002)) i.down = i.down ? null : { manner: 'killed', zone: rng.pick(['head', 'chest', 'stomach'] as const) };
    });
    for (const b of BONES) for (const k of ['x', 'y', 'r'] as const) { expect(Number.isFinite(a.solved[b][k])).toBe(true); expect(Math.abs(a.solved[b][k])).toBeLessThan(500); }
    expect(a.contacts.length).toBeLessThan(45);
  });
});

describe('the gun', () => {
  it('points exactly at what he aims at: either hand, on a knee, hurt, whatever the target', () => {
    const rng = new Rng(8);
    for (let n = 0; n < 160; n++) {
      const hand = rng.pick(['N', 'F'] as const);
      const a = new Animator(bodySpec(rng.pick(['male', 'female'] as const), rng.pick(['lean', 'average', 'heavy'] as const)), n);
      const aimAt = { x: rng.range(170, 1000), y: rng.range(-330, 30) };
      const i = with_({ stance: 'hover', hand, kneeling: rng.chance(0.4), doubled: rng.chance(0.3), hurtN: hand === 'F', hurtF: hand === 'N' && rng.chance(0.3), shake: rng.next() * 0.4, sway: rng.range(0, 8) });
      run(a, i, 0.8);
      const time = rng.range(0.15, 0.9);
      const miss = () => {
        const s = a.solved;
        const bone = hand === 'N' ? 'handN' : 'handF';
        const m = fromBone(s, bone, muzzleOffset(24));
        const b = fromBone(s, bone, muzzleOffset(0));
        const [dx, dy] = [(m.x - b.x) / 24, (m.y - b.y) / 24];
        expect((aimAt.x - m.x) * dx + (aimAt.y - m.y) * dy).toBeGreaterThan(0);
        return Math.abs((aimAt.x - b.x) * dy - (aimAt.y - b.y) * dx);
      };
      i.stance = 'draw'; i.aimAt = aimAt; i.drawT = 0;
      run(a, i, time, () => { i.drawT = Math.min(1, i.drawT + H / time); });
      i.drawT = 1; i.stance = 'aim';
      a.update(H, i);
      expect(miss()).toBeLessThan(0.5);
      run(a, i, 1.2, () => { expect(miss()).toBeLessThan(0.5); });
      expect(a.pose.gun).toBe(hand === 'N' ? 'handN' : 'handF');
    }
  });
  it('goes back into the leather after the shot', () => {
    for (let seed = 0; seed < 12; seed++) {
      const a = new Animator(man, seed);
      const i = with_({ stance: 'aim', aimAt: { x: 400, y: -150 } });
      run(a, i, 0.6); a.recoil(); i.stance = 'fired'; run(a, i, 0.9); i.stance = 'holster'; run(a, i, 1.2);
      expect(a.pose.gun).toBe('holster');
    }
  });
  it('is only gone when a bullet took it', () => {
    for (const [zone, gun] of [['gun', 'gone'], ['gunArm', 'gone'], ['stomach', 'handN']] as [Zone, string][]) {
      const a = new Animator(man, 2);
      const i = with_({ stance: 'aim', aimAt: { x: 400, y: -150 } });
      run(a, i, 0.5); a.flinch(zone, 1); i.stance = 'lost'; run(a, i, 0.4);
      expect(a.pose.gun).toBe(gun);
    }
    const fumbled = new Animator(man, 2);
    const i = with_({ stance: 'hover' });
    run(fumbled, i, 0.5); i.stance = 'lost'; run(fumbled, i, 0.3);
    expect(fumbled.pose.gun).toBe('holster');
  });
});

describe('going down', () => {
  const cases: { manner: DownManner; zone: Zone; before: Partial<Intent> }[] = [];
  for (const zone of ['head', 'chest', 'stomach', 'leg'] as Zone[]) for (const before of [{ stance: 'aim' }, { stance: 'hover' }, { stance: 'fired', kneeling: true }, { stance: 'draw', drawT: 0.6, hand: 'F', hurtN: true }, { stance: 'idle', doubled: true }] as Partial<Intent>[]) for (const manner of ['killed', 'bled-out', 'yielded'] as DownManner[]) cases.push({ manner, zone, before });
  it('ends within two seconds, on the ground, with nothing in it and nothing above it', () => {
    const ways = new Set<string>();
    for (const c of cases) for (let seed = 0; seed < 9; seed++) {
      const a = new Animator(bodySpec(seed % 2 ? 'female' : 'male', (['lean', 'average', 'heavy'] as const)[seed % 3]!), seed);
      const i = with_({ aimAt: { x: 420, y: -150 }, ...c.before });
      run(a, i, 1);
      a.flinch(c.zone, 1); i.stance = 'down'; i.down = { manner: c.manner, zone: c.zone };
      run(a, i, 2, () => { expect(lowest(a), `${a.falling} ${seed}`).toBeLessThan(8); });
      ways.add(a.falling!);
      const still = a.solved;
      expect(Math.abs(lowest(a))).toBeLessThan(8);
      expect(highest(a), a.falling!).toBeGreaterThan(c.manner === 'yielded' ? -190 : -92);
      // Legs lie out from under him, except when he goes down kneeling.
      if (c.manner !== 'yielded' && a.falling !== 'folded') for (const f of ['footN', 'footF'] as const) expect(Math.abs(a.solved[f].x - a.solved.pelvis.x), `${a.falling} ${f}`).toBeGreaterThan(30);
      run(a, i, 1);
      expect(travel(still, a.solved)).toBeLessThan(c.manner === 'yielded' ? 4 : 0.5);
      if (c.manner !== 'yielded') expect(a.contacts.some((k) => k.what === 'body' || k.what === 'head' || k.what === 'knee')).toBe(true);
    }
    expect(ways.size).toBeGreaterThanOrEqual(9);
  });
  it('and up again, all the way, for the one who does', () => {
    for (let seed = 0; seed < 9; seed++) {
      const a = new Animator(man, seed);
      const i = with_({ stance: 'fired', aimAt: { x: 400, y: -150 } });
      run(a, i, 0.5); a.flinch('chest', 1); i.down = { manner: 'killed', zone: 'chest' }; run(a, i, 1.9);
      a.revive(); i.down = null; i.stance = 'idle';
      let was = a.solved;
      run(a, i, RISE_TIME + 0.1, () => { expect(travel(was, a.solved)).toBeLessThan(16); was = a.solved; });
      expect(a.solved.head.y).toBeLessThan(-175);
      expect(a.falling).toBeNull();
      run(a, i, 0.5);
      expect(Math.abs(a.solved.footN.x + 32)).toBeLessThan(1);
    }
  });
});
