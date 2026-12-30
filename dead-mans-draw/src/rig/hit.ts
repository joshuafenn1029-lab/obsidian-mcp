// CONTRACT: where bullets land. Derived from the solved skeleton, so a kneeling man is hit where he kneels and clothes never matter.
import type { Vec } from '../core/math';
import type { HitPart } from '../types/duel';
import { fromBone, type BodySpec, type BoneId, type Pose, type Solved } from './skeleton';

/** A capsule: every point within `r` of the line a-b. */
export interface HitShape { part: HitPart; a: Vec; b: Vec; r: number }

/** Muzzle of a held revolver in the hand's own space: +y runs out of the fist, +x is the thumb side, which is up when he aims. */
export const muzzleOffset = (barrel: number): Vec => ({ x: 5.5, y: 9 + barrel });

/** Front to back: the first shape that contains the point is the one that was hit. */
export function hitShapes(s: Solved, body: BodySpec, opts: { hat: boolean; gun: Pose['gun']; barrel?: number }): HitShape[] {
  const wide = body.girth > 1.15 ? 1.16 : 1;
  const cap = (part: HitPart, bone: BoneId, a: Vec, b: Vec, r: number): HitShape => ({ part, a: fromBone(s, bone, a), b: fromBone(s, bone, b), r });
  const limb = (part: HitPart, one: BoneId, two: BoneId, three: BoneId, r1: number, r2: number): HitShape[] => [
    { part, a: s[one], b: s[two], r: r1 },
    { part, a: s[two], b: s[three], r: r2 },
  ];
  const shapes: HitShape[] = [cap('head', 'head', { x: 3, y: -13 }, { x: 4, y: -21 }, 14.5)];
  if (opts.hat) shapes.push(cap('hat', 'head', { x: -10, y: -40 }, { x: 14, y: -40 }, 10));
  if (opts.gun === 'handN' || opts.gun === 'handF') shapes.push(cap('gun', opts.gun, { x: 3, y: 9 }, muzzleOffset(opts.barrel ?? 24), 4.5));
  shapes.push(cap('armN', 'handN', { x: 0, y: 0 }, { x: 0, y: 8 }, 6), ...limb('armN', 'armN1', 'armN2', 'handN', 7.5, 6));
  shapes.push(cap('chest', 'chest', { x: 1, y: -2 }, { x: 2, y: -26 }, 20 * wide));
  shapes.push(cap('stomach', 'pelvis', { x: 1, y: 3 }, { x: 1, y: -24 }, 17.5 * wide));
  shapes.push(...limb('legN', 'legN1', 'legN2', 'footN', 10.5, 8.5), cap('legN', 'footN', { x: 0, y: 4 }, { x: 14, y: 6 }, 5));
  shapes.push(...limb('legF', 'legF1', 'legF2', 'footF', 10.5, 8.5), cap('legF', 'footF', { x: 0, y: 4 }, { x: 14, y: 6 }, 5));
  shapes.push(cap('armF', 'handF', { x: 0, y: 0 }, { x: 0, y: 8 }, 6), ...limb('armF', 'armF1', 'armF2', 'handF', 7.5, 6));
  return shapes;
}

export function distanceTo(shape: HitShape, p: Vec): number {
  const dx = shape.b.x - shape.a.x;
  const dy = shape.b.y - shape.a.y;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - shape.a.x) * dx + (p.y - shape.a.y) * dy) / len));
  return Math.hypot(p.x - shape.a.x - dx * t, p.y - shape.a.y - dy * t) - shape.r;
}

export function hitTest(shapes: readonly HitShape[], p: Vec): HitPart | null {
  for (const shape of shapes) if (distanceTo(shape, p) <= 0) return shape.part;
  return null;
}

/** Middle of a body part, for enemies choosing where to shoot. */
export function centerOf(shapes: readonly HitShape[], part: HitPart): Vec | null {
  const mine = shapes.filter((s) => s.part === part);
  if (!mine.length) return null;
  const sum = mine.reduce((t, s) => ({ x: t.x + s.a.x + s.b.x, y: t.y + s.a.y + s.b.y }), { x: 0, y: 0 });
  return { x: sum.x / (mine.length * 2), y: sum.y / (mine.length * 2) };
}
