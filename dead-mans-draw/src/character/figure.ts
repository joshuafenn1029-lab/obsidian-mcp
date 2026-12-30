// The person assembled: which painting goes where, in which order, for a pose. No Pixi and no canvas calls, so the stage, the posters and the tests share it.
import { approach } from '../core/math';
import { HOLSTER } from '../rig/animator';
import type { HandShape, Pose, Solved } from '../rig/skeleton';
import type { Hanging, RegionId } from './costume';
import { boxOf, FACE_SHAPES, HANDS } from './costume';
import type { Body } from './body';
import { along, Chain, drape, grid, limb, rigid, trunk, type Grid } from './bend';

export interface Part {
  id: RegionId;
  grid: Grid;
  pos: Float32Array;
  on: boolean;
  /** Per vertex 0-1: where the rim of light may fall. Not where two regions run into each other. */
  rim: Float32Array;
  /** The far limbs stand a little in the shade. */
  dim: number;
}
type Place = (s: Solved, pose: Pose) => void;

export class Figure {
  /** Back to front. */
  readonly parts: Part[] = [];
  hatOn: boolean;
  private readonly places: Place[] = [];
  private readonly chains: { chain: Chain; bone: 'pelvis' | 'head' | 'neck' | 'chest' }[] = [];
  private readonly short = { N: 0, F: 0 };
  private dt = 0;

  constructor(readonly body: Body, hang: Hanging, has: (id: RegionId) => boolean) {
    this.hatOn = has('hat');
    const { spec } = body;
    const fade = (y0: number, y1: number) => (_x: number, y: number): number => Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    const add = (id: RegionId, g: Grid, place: (out: Float32Array, s: Solved, pose: Pose, part: Part) => void, o: { rim?: (x: number, y: number) => number; dim?: number } = {}): void => {
      if (!has(id)) return;
      const n = g.cols * g.rows;
      const rim = new Float32Array(n).fill(1);
      if (o.rim) for (let i = 0; i < n; i++) rim[i] = o.rim(g.rest[i * 2]!, g.rest[i * 2 + 1]!);
      const part: Part = { id, grid: g, pos: new Float32Array(n * 2), on: true, rim, dim: o.dim ?? 1 };
      this.parts.push(part);
      this.places.push((s, pose) => { if (part.on) place(part.pos, s, pose, part); });
    };
    const quad = (id: RegionId): Grid => grid(boxOf(id), 2, 2);

    const skirt = (id: 'skirtB' | 'skirtN' | 'skirtF', xl: number, xr: number, stiff: number): void => {
      if (!has(id)) return;
      const len = hang.coat + 4;
      const left = new Chain(xl, -6, len, 6, { stiff, limit: 0.42, phase: xl * 0.13 });
      const right = new Chain(xr, -6, len, 6, { stiff, limit: 0.42, phase: xl * 0.13 + 0.7 });
      this.chains.push({ chain: left, bone: 'pelvis' }, { chain: right, bone: 'pelvis' });
      add(id, grid(boxOf(id), 5, 15), (out, s) => drape(out, this.at(id), s.pelvis, left, right), { rim: fade(0, 16), dim: id === 'skirtB' ? 0.9 : 1 });
    };
    const tail = (behind: boolean): void => {
      for (const t of hang.tails) if (t.behind === behind && has(t.region)) {
        const chain = new Chain(t.at.x, t.at.y, t.length, 6, { stiff: t.stiff, limit: 0.9, phase: t.at.x, lean: t.rest });
        this.chains.push({ chain, bone: t.bone });
        add(t.region, grid(boxOf(t.region), 3, 13), (out) => along(out, this.at(t.region), shift(chain, t.at.y)));
      }
    };
    const hands = (side: 'N' | 'F', when: (shape: HandShape) => boolean, dim: number): void => {
      for (const shape of HANDS) if (when(shape)) add(`hand${side}.${shape}`, quad(`hand${side}.${shape}`), (out, s) => { const j = s[`hand${side}`]; rigid(out, this.at(`hand${side}.${shape}`), j.x, j.y, j.r); }, { rim: fade(-9, 0), dim });
    };
    const gun = (where: 'handN' | 'handF' | 'holster'): void => add('gun', quad('gun'), (out, s, pose, part) => {
      part.on = pose.gun === where;
      if (where === 'holster') { const h = this.holster(s); rigid(out, part.grid, h.x, h.y, h.r + Math.PI / 2 + 0.06); return; }
      const j = s[where];
      rigid(out, part.grid, j.x, j.y, j.r + Math.PI / 2 + pose.gunSpin);
    });
    const arm = (side: 'N' | 'F', dim: number): void => add(`arm${side}`, grid(boxOf('armN'), 5, 27), (out, s) => limb(out, this.at(`arm${side}`), s[`arm${side}1`], s[`arm${side}2`], spec.upperArm, spec.foreArm, this.short[side]), { rim: (x, y) => (x > 0 ? fade(8, 18)(x, y) : fade(4, 14)(x, y)), dim });
    const leg = (side: 'N' | 'F', dim: number): void => {
      const foot = (): void => add(`foot${side}`, quad(`foot${side}`), (out, s) => { const j = s[`foot${side}`]; rigid(out, this.at(`foot${side}`), j.x, j.y, j.r); }, { rim: fade(-6, 0), dim });
      if (!hang.tucked) foot();
      add(`leg${side}`, grid(boxOf('legN'), 5, 29), (out, s) => limb(out, this.at(`leg${side}`), s[`leg${side}1`], s[`leg${side}2`], spec.thigh, spec.shin), { rim: fade(12, 22), dim });
      if (hang.tucked) foot();
    };

    skirt('skirtB', -22, 22, 0.35);
    tail(true);
    add('hairBack', quad('hairBack'), (out, s) => { const { head: h, neck: n } = s; rigid(out, this.at('hairBack'), h.x, h.y, h.r * 0.5 + n.r * 0.5); }, { rim: () => 0.4 });
    gun('handF');
    hands('F', () => true, 0.93);
    arm('F', 0.93);
    leg('F', 0.93);
    skirt('skirtF', 10, 26, 0.5);
    leg('N', 1);
    add('trunk', grid(boxOf('trunk'), 5, 23), (out, s) => trunk(out, this.at('trunk'), s, spec), { rim: (x, y) => (y > 4 ? 0 : y < -78 ? 0 : x > 6 ? 1 : 0.3) });
    skirt('skirtN', -28, -2, 0.5);
    // Holding his stomach: this part of the far arm comes round in front.
    const half = grid(boxOf('armF'), 5, 13, 36, boxOf('armF').y + boxOf('armF').h);
    hands('F', (h) => h === 'clutch', 0.97);
    add('armF', half, (out, s) => limb(out, half, s.armF1, s.armF2, spec.upperArm, spec.foreArm), { dim: 0.97 });
    for (const f of FACE_SHAPES) add(`head.${f}`, quad(`head.${f}`), (out, s) => rigid(out, this.at(`head.${f}`), s.head.x, s.head.y, s.head.r), { rim: (x, y) => (x > 0 && y < 8 ? 1 : 0) });
    add('shade', quad('shade'), (out, s) => rigid(out, this.at('shade'), s.head.x, s.head.y, s.head.r), { rim: () => 0 });
    add('collar', grid(boxOf('collar'), 5, 13), (out, s) => trunk(out, this.at('collar'), s, spec));
    add('hat', quad('hat'), (out, s) => rigid(out, this.at('hat'), s.head.x, s.head.y, s.head.r));
    tail(false);
    add('holsterB', quad('holsterB'), (out, s) => { const h = this.holster(s); rigid(out, this.at('holsterB'), h.x, h.y, h.r); }, { rim: () => 0.5 });
    gun('holster');
    add('holster', quad('holster'), (out, s) => { const h = this.holster(s); rigid(out, this.at('holster'), h.x, h.y, h.r); });
    gun('handN');
    hands('N', () => true, 1);
    arm('N', 1);
  }

  private readonly grids = new Map<RegionId, Grid>();
  private at(id: RegionId): Grid { let g = this.grids.get(id); if (!g) { g = this.parts.find((p) => p.id === id)!.grid; this.grids.set(id, g); } return g; }
  private holster(s: Solved): { x: number; y: number; r: number } {
    const { pelvis: p, legN1: l } = s;
    const c = Math.cos(p.r); const q = Math.sin(p.r);
    // Tied to the thigh, hung from the belt: it follows both.
    return { x: p.x + HOLSTER.x * c - HOLSTER.y * q, y: p.y + HOLSTER.x * q + HOLSTER.y * c, r: p.r + Math.max(-0.5, Math.min(0.5, (l.r - p.r) * 0.4)) + 0.05 };
  }

  /** Puts every part where the bones say. `dt` moves the cloth. */
  apply(s: Solved, pose: Pose, dt: number, wind: number): void {
    this.dt = dt;
    for (const side of ['N', 'F'] as const) this.short[side] = approach(this.short[side], pose.gun === `hand${side}` && pose[`hand${side}`] === 'grip' ? 7 : 0, 26, dt || 1);
    for (const { chain, bone } of this.chains) chain.step(s[bone], this.dt, wind);
    const clutch = pose.handF === 'clutch';
    let seenClutch = 0; let seenArm = 0;
    for (const p of this.parts) {
      const [kind, shape] = p.id.split('.') as [string, string | undefined];
      if (kind === 'handN') p.on = pose.handN === shape;
      else if (kind === 'handF') { p.on = pose.handF === shape; if (shape === 'clutch') p.on = clutch && ++seenClutch === 2; }
      else if (kind === 'head') p.on = pose.face === shape;
      else if (p.id === 'hat' || p.id === 'shade') p.on = this.hatOn;
      else if (p.id === 'gun') p.on = true;
      else if (p.id === 'armF') p.on = ++seenArm === 1 || clutch;
    }
    for (const place of this.places) place(s, pose);
  }
  /** Lets the cloth come to rest, for a portrait. */
  settle(s: Solved, pose: Pose, wind = 0): void { for (let i = 0; i < 40; i++) for (const { chain, bone } of this.chains) chain.step(s[bone], 0.03, wind); this.apply(s, pose, 0, wind); }
}
/** Tails are painted from their own root; the chain measures from where it is tied on. */
const shift = (chain: Chain, by: number): Chain => ({ at: (y: number) => chain.at(y + by) }) as Chain;
