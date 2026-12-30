import { describe, expect, it } from 'vitest';
import { rotate, type Vec } from '../../src/core/math';
import { Rng } from '../../src/core/rng';
import { hitShapes, muzzleOffset } from '../../src/rig/hit';
import { Animator, idleIntent } from '../../src/rig/animator';
import { bodySpec, BONES, fromBone, PARENT, restPose, solve, toBone, type BodySpec, type BoneId, type Joint } from '../../src/rig/skeleton';

/** The definition: every bone hangs from its parent. Slow and obvious. */
function plainly(pose: ReturnType<typeof restPose>, b: BodySpec): Record<BoneId, Joint> {
  const offset: Record<BoneId, Vec> = {
    pelvis: { x: 0, y: -b.hipHeight }, spine: b.spine, chest: b.chest, neck: b.neck, head: b.head, armN1: b.shoulderN, armF1: b.shoulderF, legN1: b.hipN, legF1: b.hipF,
    armN2: { x: 0, y: b.upperArm }, armF2: { x: 0, y: b.upperArm }, handN: { x: 0, y: b.foreArm }, handF: { x: 0, y: b.foreArm },
    legN2: { x: 0, y: b.thigh }, legF2: { x: 0, y: b.thigh }, footN: { x: 0, y: b.shin }, footF: { x: 0, y: b.shin },
  };
  const out = {} as Record<BoneId, Joint>;
  for (const bone of BONES) {
    const parent = PARENT[bone];
    const at = offset[bone];
    if (!parent) { const p = rotate({ x: at.x + pose.dx, y: at.y + pose.dy }, pose.tilt); out[bone] = { ...p, r: pose.rot[bone] + pose.tilt }; }
    else { const from = out[parent]; const p = rotate(at, from.r); out[bone] = { x: from.x + p.x, y: from.y + p.y, r: from.r + pose.rot[bone] }; }
  }
  return out;
}

describe('the skeleton', () => {
  it('solves the same as the plain definition, for every body', () => {
    const rng = new Rng(11);
    for (let i = 0; i < 400; i++) {
      const body = bodySpec(rng.pick(['male', 'female'] as const), rng.pick(['lean', 'average', 'heavy'] as const));
      const pose = restPose();
      pose.dx = rng.range(-30, 30); pose.dy = rng.range(-10, 70); pose.tilt = rng.range(-1.6, 1.6);
      for (const b of BONES) pose.rot[b] = rng.range(-2, 2);
      const fast = solve(pose, body);
      const slow = plainly(pose, body);
      for (const b of BONES) for (const k of ['x', 'y', 'r'] as const) expect(Math.abs(fast[b][k] - slow[b][k])).toBeLessThan(1e-9);
    }
  });
  it('goes into a bone and back out', () => {
    const s = solve({ ...restPose(), tilt: 0.4 }, bodySpec('female', 'lean'));
    const p = fromBone(s, 'handN', toBone(s, 'handN', { x: 12, y: -80 }));
    expect(p.x).toBeCloseTo(12); expect(p.y).toBeCloseTo(-80);
  });
  it('puts the muzzle above the fist and out in front of it when he aims', () => {
    for (const hand of ['N', 'F'] as const) {
      const a = new Animator(bodySpec('male', 'average'), 1);
      const intent = { ...idleIntent(), stance: 'aim' as const, hand, aimAt: { x: 400, y: -180 } };
      for (let t = 0; t < 1.5; t += 1 / 60) a.update(1 / 60, intent);
      const muzzle = fromBone(a.solved, `hand${hand}`, muzzleOffset(24));
      expect(muzzle.y).toBeLessThan(a.solved[`hand${hand}`].y);
      expect(muzzle.x).toBeGreaterThan(a.solved[`hand${hand}`].x + 25);
    }
  });
  it('gives everybody but the heavy the same body to hit, whatever they wear', () => {
    const area = (body: 'male' | 'female', build: 'lean' | 'average' | 'heavy') => hitShapes(solve(restPose(), bodySpec(body, build)), bodySpec(body, build), { hat: false, gun: 'holster' }).reduce((sum, h) => sum + h.r, 0);
    expect(area('female', 'average')).toBeCloseTo(area('male', 'average'));
    expect(area('male', 'lean')).toBeCloseTo(area('male', 'average'));
    expect(area('male', 'heavy')).toBeGreaterThan(area('male', 'average'));
  });
});
