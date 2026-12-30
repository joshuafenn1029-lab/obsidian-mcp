import { describe, expect, it } from 'vitest';
import { ITEMS } from '../../src/content/items';
import { Chain, grid, limb, trunk } from '../../src/character/bend';
import { measure } from '../../src/character/body';
import { BUCKLE_DRAWINGS } from '../../src/character/belts';
import { boxOf, FACE_SHAPES, skinTone } from '../../src/character/costume';
import { PAINTERS } from '../../src/character/dress';
import { BITES, EYEWEAR, GLASSES, MOUTHS } from '../../src/character/facewear';
import { FACE_DEFS } from '../../src/character/faces';
import { Figure } from '../../src/character/figure';
import { BEARDS, HAIR } from '../../src/character/hair';
import { TRINKETS } from '../../src/character/hats';
import { FACES, HAIR_COLORS, SKIN_TONES } from '../../src/character/palette';
import { PENDANT, PINS } from '../../src/character/trims';
import { lightness } from '../../src/art/color';
import { Animator, idleIntent } from '../../src/rig/animator';
import type { Slot } from '../../src/types/appearance';

const TABLES: Record<Slot, Record<string, unknown>> = {
  hat: PAINTERS.hat!, shirt: PAINTERS.shirt!, vest: PAINTERS.vest!, coat: PAINTERS.coat!, strap: PAINTERS.strap!, gloves: PAINTERS.gloves!, belt: PAINTERS.belt!, pants: PAINTERS.pants!, boots: PAINTERS.boots!, neck: PAINTERS.neck!, bandana: PAINTERS.bandana!, chest: PAINTERS.chest!,
  hair: HAIR, facialHair: BEARDS, trinket: TRINKETS, buckle: BUCKLE_DRAWINGS, eyewear: EYEWEAR, mouth: MOUTHS,
};

describe('the wardrobe', () => {
  it('has a painter for every item, worn', () => { expect(ITEMS.filter((i) => !(i.shape in TABLES[i.slot])).map((i) => i.id)).toEqual([]); });
  it('has a drawing of its own for the small things', () => { const alone: Partial<Record<Slot, object>> = { buckle: BUCKLE_DRAWINGS, trinket: TRINKETS, chest: PINS, eyewear: GLASSES, mouth: BITES, neck: PENDANT }; expect(ITEMS.filter((i) => alone[i.slot] && !(i.shape in alone[i.slot]!)).map((i) => i.id)).toEqual([]); });
  it('has no painter nobody can wear', () => { for (const [slot, table] of Object.entries(TABLES)) expect(Object.keys(table).filter((shape) => !ITEMS.some((i) => i.slot === slot && i.shape === shape)), slot).toEqual([]); });
});

describe('the people', () => {
  it('keeps the lists saves depend on', () => {
    expect([SKIN_TONES.length, HAIR_COLORS.length, FACES.male.length, FACES.female.length]).toEqual([8, 8, 10, 10]);
    for (const body of ['male', 'female'] as const) { expect(FACE_DEFS[body].length).toBe(10); expect(FACES[body].map((f) => f.age)).toEqual(['young', 'young', 'young', 'weathered', 'weathered', 'weathered', 'weathered', 'old', 'old', 'old']); }
  });
  it('shades every skin darker and lights it brighter', () => { SKIN_TONES.forEach((s, i) => { const t = skinTone(i); expect(lightness(t.shade)).toBeLessThan(lightness(t.base) - 0.03); expect(lightness(t.deep)).toBeLessThan(lightness(t.shade)); expect(lightness(t.light)).toBeGreaterThan(lightness(t.base)); if (i) expect(lightness(s.color)).toBeLessThan(lightness(SKIN_TONES[i - 1]!.color)); }); });
});

describe('the figure', () => {
  const all = ['male', 'female'].flatMap((t) => ['lean', 'average', 'heavy'].map((b) => measure(t as 'male', b as 'lean')));
  it('cuts every body with a front in front of its back and the middle between them', () => { for (const b of all) { for (let y = -90; y < 16; y += 2) { expect(b.trunk.front(y)).toBeGreaterThan(b.trunk.back(y) + 8); const [x] = b.trunk.middle(y); expect(x).toBeGreaterThan(b.trunk.back(y)); expect(x).toBeLessThan(b.trunk.front(y)); } } });
  it('puts wrist and ankle where the skeleton has them, in every stance', () => {
    const body = all[1]!; const a = new Animator(body.spec, 3);
    for (const over of [{}, { stance: 'aim' as const, aimAt: { x: 400, y: -160 } }, { kneeling: true }, { doubled: true }]) {
      for (let i = 0; i < 90; i++) a.update(1 / 60, { ...idleIntent(), ...over });
      const g = grid({ x: -10, y: 0, w: 20, h: 69 }, 3, 24); const out = new Float32Array(g.cols * g.rows * 2);
      limb(out, g, a.solved.armN1, a.solved.armN2, 36, 33); const end = (g.cols * g.rows - 2) * 2;
      expect(Math.hypot(out[end]! - a.solved.handN.x, out[end + 1]! - a.solved.handN.y)).toBeLessThan(0.05);
      const t = grid(boxOf('trunk'), 3, 30); const o2 = new Float32Array(t.cols * t.rows * 2); trunk(o2, t, a.solved, body.spec); expect([...o2].every(Number.isFinite)).toBe(true);
    }
  });
  it('shows one face, one near hand and one revolver at a time, and the far hand over the stomach when he holds it', () => {
    const body = all[1]!; const f = new Figure(body, { hatLine: { back: -26, front: -29 }, tucked: true, coat: 80, tails: [{ region: 'sash', bone: 'pelvis', at: { x: 4, y: -6 }, length: 58, rest: 0, stiff: 0.3, behind: false }] }, () => true); const a = new Animator(body.spec, 3);
    for (const over of [{}, { stance: 'hover' as const }, { stance: 'aim' as const, aimAt: { x: 400, y: -160 } }, { doubled: true }]) {
      for (let i = 0; i < 90; i++) { a.update(1 / 60, { ...idleIntent(), ...over }); f.apply(a.solved, a.pose, 1 / 60, 0.3); }
      const on = (k: string) => f.parts.filter((p) => p.on && p.id.split('.')[0] === k);
      expect(on('head').length).toBe(1); expect(on('handN').length).toBe(1); expect(on('handF').length).toBe(1); expect(on('gun').length).toBe(1);
      expect(f.parts.every((p) => !p.on || p.pos.every(Number.isFinite))).toBe(true);
      const trunkAt = f.parts.findIndex((p) => p.id === 'trunk'); expect(f.parts.indexOf(on('handF')[0]!) > trunkAt).toBe(a.pose.handF === 'clutch');
    }
    expect(FACE_SHAPES.length).toBe(8);
  });
  it('keeps cloth near the body and above the ground, whatever happens', () => { const c = new Chain(-20, -6, 84, 6, { stiff: 0.4, limit: 0.42, phase: 1 }); for (let i = 0; i < 600; i++) { c.step({ x: Math.sin(i * 0.3) * 30, y: -110 + (i % 200) * 0.45, r: -(i % 200) * 0.0073 }, i % 7 ? 1 / 60 : 1 / 20, Math.sin(i)); for (let y = -6; y < 80; y += 9) { const p = c.at(y); expect(p.y).toBeLessThan(0.5); expect(Math.abs(p.x)).toBeLessThan(170); } } });
});
