// CONTRACT: the skeleton every person shares. Pure maths, no drawing.
//
// CHARACTER SPACE: the figure faces RIGHT (+x). Feet stand at y = 0, up is NEGATIVE y, one unit is one CSS pixel at camera zoom 1.
// The enemy is the same figure mirrored by whoever places it in the world.
// A figure is about 232 units from sole to crown, 6.2 heads tall.
//
// BONES: a limb bone's own +y axis runs along the limb, away from the body, so rotation 0 means "hanging straight down".
// Torso and head are drawn upwards, towards -y. Positive rotation turns clockwise on screen, so an arm raised towards the
// opponent has a rotation of about -90 degrees.
// N is the side nearer the camera (his right arm, the gun arm of a healthy fighter), F the far side.
import { rotate, type Vec } from '../core/math';
import type { BodyType, Build } from '../types/appearance';

export const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'armN1', 'armN2', 'handN', 'armF1', 'armF2', 'handF', 'legN1', 'legN2', 'footN', 'legF1', 'legF2', 'footF'] as const;
export type BoneId = (typeof BONES)[number];

const PARENT: Record<BoneId, BoneId | null> = {
  pelvis: null, spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck',
  armN1: 'chest', armN2: 'armN1', handN: 'armN2', armF1: 'chest', armF2: 'armF1', handF: 'armF2',
  legN1: 'pelvis', legN2: 'legN1', footN: 'legN2', legF1: 'pelvis', legF2: 'legF1', footF: 'legF2',
};

export interface BodySpec {
  /** Height of the pelvis joint when standing straight. */
  hipHeight: number;
  spine: Vec; chest: Vec; neck: Vec; head: Vec;
  shoulderN: Vec; shoulderF: Vec; hipN: Vec; hipF: Vec;
  upperArm: number; foreArm: number; thigh: number; shin: number; ankle: number;
  /** For painters only: how wide the trunk and limbs are drawn. Hit shapes are the same for everybody but the heavy build. */
  girth: number; shoulders: number; limb: number;
}

const base: BodySpec = {
  hipHeight: 110,
  spine: { x: 0, y: -20 }, chest: { x: 0, y: -17 }, neck: { x: 2, y: -41 }, head: { x: 1.5, y: -8 },
  shoulderN: { x: -13, y: -33 }, shoulderF: { x: 15, y: -32 }, hipN: { x: -8, y: 1 }, hipF: { x: 9, y: 0 },
  upperArm: 36, foreArm: 33, thigh: 52, shin: 49, ankle: 9,
  girth: 1, shoulders: 1, limb: 1,
};
const BODIES: Record<`${BodyType}.${Build}`, BodySpec> = {
  'male.lean': { ...base, girth: 0.9, shoulders: 0.94, limb: 0.92 },
  'male.average': base,
  'male.heavy': { ...base, girth: 1.24, shoulders: 1.1, limb: 1.14 },
  'female.lean': { ...base, shoulderN: { x: -11.5, y: -32 }, shoulderF: { x: 13, y: -31 }, girth: 0.82, shoulders: 0.82, limb: 0.82 },
  'female.average': { ...base, shoulderN: { x: -12, y: -32 }, shoulderF: { x: 13.5, y: -31 }, girth: 0.88, shoulders: 0.86, limb: 0.87 },
  'female.heavy': { ...base, girth: 1.12, shoulders: 0.98, limb: 1.02 },
};
export const bodySpec = (body: BodyType, build: Build): BodySpec => BODIES[`${body}.${build}`];

/** `loose` hangs, `ready` hovers spread-fingered over the holster, `grip` holds the gun, `clutch` presses a wound. */
export type HandShape = 'loose' | 'ready' | 'grip' | 'fist' | 'clutch' | 'dead';
export type FaceShape = 'calm' | 'narrow' | 'grit' | 'pain' | 'shout' | 'smirk' | 'wide' | 'dead';

export interface Pose {
  /** Pelvis, measured from standing straight. */
  dx: number;
  dy: number;
  /** Whole figure, turned around the point between the feet. Negative falls backwards. */
  tilt: number;
  rot: Record<BoneId, number>;
  gun: 'holster' | 'handN' | 'handF' | 'gone';
  /** Turn of the revolver around the trigger finger, for spinning it. */
  gunSpin: number;
  handN: HandShape;
  handF: HandShape;
  face: FaceShape;
}

export const restPose = (): Pose => ({
  dx: 0, dy: 0, tilt: 0, rot: Object.fromEntries(BONES.map((b) => [b, 0])) as Record<BoneId, number>,
  gun: 'holster', gunSpin: 0, handN: 'loose', handF: 'loose', face: 'calm',
});

/** Where a bone starts and which way it points, in character space. */
export interface Joint { x: number; y: number; r: number }
export type Solved = Record<BoneId, Joint>;

const offsetOf = (bone: BoneId, body: BodySpec): Vec => {
  switch (bone) {
    case 'pelvis': return { x: 0, y: -body.hipHeight };
    case 'spine': return body.spine;
    case 'chest': return body.chest;
    case 'neck': return body.neck;
    case 'head': return body.head;
    case 'armN1': return body.shoulderN;
    case 'armF1': return body.shoulderF;
    case 'armN2': case 'armF2': return { x: 0, y: body.upperArm };
    case 'handN': case 'handF': return { x: 0, y: body.foreArm };
    case 'legN1': return body.hipN;
    case 'legF1': return body.hipF;
    case 'legN2': case 'legF2': return { x: 0, y: body.thigh };
    case 'footN': case 'footF': return { x: 0, y: body.shin };
  }
};

/** Forward kinematics. BONES is ordered parents first. */
export function solve(pose: Pose, body: BodySpec): Solved {
  const out = {} as Solved;
  for (const bone of BONES) {
    const parent = PARENT[bone];
    const at = offsetOf(bone, body);
    if (!parent) {
      const p = rotate({ x: at.x + pose.dx, y: at.y + pose.dy }, pose.tilt);
      out[bone] = { x: p.x, y: p.y, r: pose.rot[bone] + pose.tilt };
    } else {
      const from = out[parent];
      const p = rotate(at, from.r);
      out[bone] = { x: from.x + p.x, y: from.y + p.y, r: from.r + pose.rot[bone] };
    }
  }
  return out;
}

/** A point given in a bone's own space, in character space. */
export function fromBone(s: Solved, bone: BoneId, p: Vec): Vec {
  const j = s[bone];
  const q = rotate(p, j.r);
  return { x: j.x + q.x, y: j.y + q.y };
}
/** And back: a point in character space, seen from a bone. */
export function toBone(s: Solved, bone: BoneId, p: Vec): Vec {
  const j = s[bone];
  return rotate({ x: p.x - j.x, y: p.y - j.y }, -j.r);
}

/** The rotation that makes a limb's +y axis point along (dx, dy). */
export const limbAngle = (dx: number, dy: number): number => Math.atan2(-dx, dy);

/**
 * Two-bone reach: absolute angles for the upper and lower bone so that the end lands on `to`, or as near as it gets.
 * `bend` +1 puts the joint on the side of the figure's back, -1 on the side of its front.
 */
export function reach(from: Vec, to: Vec, upper: number, lower: number, bend: 1 | -1): { upper: number; lower: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const far = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(upper - lower) + 0.5), upper + lower - 0.2);
  const along = limbAngle(dx, dy);
  const a = Math.acos(Math.max(-1, Math.min(1, (upper * upper + far * far - lower * lower) / (2 * upper * far))));
  const b = Math.acos(Math.max(-1, Math.min(1, (lower * lower + far * far - upper * upper) / (2 * lower * far))));
  return { upper: along + a * bend, lower: along - b * bend };
}
