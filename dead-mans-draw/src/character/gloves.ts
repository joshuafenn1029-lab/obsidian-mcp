// Gloves: the same hands in leather, and cuffs that lie on the sleeve.
import { mix, SHADOW, tone, type Tone } from '../art/color';
import { crease, fringe, stud } from './brush';
import { HANDS, type Costume, type Painter } from './costume';
import { drawHand } from './skin';

function gloves(c: Costume, colors: string[], o: { gloss: number; fat: number; tips?: boolean; cuff: number; flare: number; seams?: boolean; after?: (side: 'N' | 'F', t: Tone, trim: Tone) => void }): void {
  const t = tone(colors[0]!, o.gloss); const trim = tone(colors[1]!, 0.5);
  for (const side of ['F', 'N'] as const) {
    const far = side === 'F' ? { ...t, base: mix(t.base, SHADOW, 0.07) } : t;
    for (const shape of HANDS) drawHand(c, side, shape, { t: far, line: t.line, fat: o.fat, seams: o.seams ?? true, ...(o.tips ? { tips: c.skin } : {}) });
    if (o.cuff > 0) {
      const pen = c.pen(`arm${side}`, 'gloves'); const { arm: a } = c.body; const y = 69 - o.cuff; const e = o.flare;
      const s = pen.curve([[a.back(y) - e, y + 0.6, 1], [a.at(0.5, y)[0], y + 2.2], [a.front(y) + e, y, 1], [a.front(66) + 1.6, 65], [a.front(70) + 1, 71, 1], [a.back(70) - 1, 71, 1], [a.back(66) - 1.6, 65]]);
      pen.form(s, far, { depth: 2.4, core: 1, outline: 1.6 }); pen.inside(s, () => { crease(pen, [[a.back(66) - 1, 66], [0, 67.4], [a.front(66), 66]], far, 1.5, -1, { line: 0.6 }); pen.stitch([[a.back(y) - e + 0.8, y + 2.4], [0, y + 4], [a.front(y) + e - 0.8, y + 1.8]], trim.light, 1, 0.9, 0.45); });
    }
    o.after?.(side, far, trim);
  }
}
export const GLOVES: Record<string, Painter> = {
  work: (c, i) => gloves(c, i.colors, { gloss: 0.1, fat: 0.7, cuff: 9, flare: 2.6 }),
  riding: (c, i) => gloves(c, i.colors, { gloss: 0.8, fat: 0.25, cuff: 7, flare: 1.6 }),
  fingerless: (c, i) => gloves(c, i.colors, { gloss: 0, fat: 0.35, tips: true, cuff: 5, flare: 1.2, seams: false }),
  gauntlet: (c, i) => gloves(c, i.colors, { gloss: 0.2, fat: 0.6, cuff: 27, flare: 5.6, after: (side, t) => { const pen = c.pen(`arm${side}`, 'gauntlet'); const a = c.body.arm; fringe(pen, [[a.back(43) - 5.6, 43], [a.back(56) - 4, 56], [a.back(66) - 2, 66]], 10, t, { gap: 1.4, dx: -3 }); pen.line([[-3, 55], [0, 52], [3, 55], [0, 59], [-3, 55]], 0.9, { color: tone(i.colors[1]!).base }); } }),
  lace: (c, i) => {
    gloves(c, i.colors, { gloss: 0.2, fat: 0, cuff: 16, flare: 1, seams: false });
    // Skin shows through the mesh.
    for (const side of ['N', 'F'] as const) for (const id of [...HANDS.map((h) => `hand${side}.${h}` as const), `arm${side}` as const]) { const pen = c.pen(id, 'lace'); const arm = id.startsWith('arm'); pen.ctx.save(); pen.ctx.globalCompositeOperation = 'source-atop'; if (arm) { pen.ctx.beginPath(); pen.ctx.rect(-20, 55, 40, 18); pen.ctx.clip(); } for (let y = arm ? 55 : -12; y < (arm ? 72 : 22); y += 2) for (let x = -13; x < 14; x += 2) pen.fill([[x - 0.5, y], [x, y - 0.55], [x + 0.5, y], [x, y + 0.55]], c.skin.base, 0.62); pen.ctx.restore(); }
  },
  stud: (c, i) => gloves(c, i.colors, { gloss: 0.6, fat: 0.6, cuff: 12, flare: 2.6, after: (side, _t, trim) => { const pen = c.pen(`arm${side}`, 'studs'); for (const [x, y] of [[-4.4, 61], [0, 62], [4.4, 60.6], [-4, 66], [0, 67], [4, 65.6]] as const) stud(pen, x, y, 1.05, trim, 0.4); for (const h of HANDS) { const p = c.pen(`hand${side}.${h}`, 'studs'); const y = h === 'grip' ? -2 : 5; for (const x of h === 'grip' ? [-7, -4, -1] : [-3, -0.4, 2.2]) stud(p, x, y, 0.95, trim, 0.4); } } }),
};
