/** Everything that blows about: painted once on one small sheet, so that all of it can be drawn in one go. */
import { Rectangle, Texture } from 'pixi.js';
import { INK, tone } from '../art/color';
import { curve, ellipse, Pen, sheet, type P } from '../art/pen';

const FRAMES = {
  puff: [0, 0, 192, 192], glow: [192, 0, 192, 192], ray: [384, 0, 64, 192], weed: [0, 192, 112, 112], leaf: [112, 192, 40, 32], flake: [152, 192, 24, 24], ember: [176, 192, 24, 24], drop: [200, 192, 8, 56],
  moth1: [208, 192, 32, 32], moth2: [240, 192, 32, 32], crow0: [272, 192, 64, 56], crow1: [336, 192, 88, 64], crow2: [424, 192, 88, 64], glass: [112, 232, 28, 40], shard: [144, 232, 20, 16], mist: [0, 312, 512, 160],
} as const;
export type Bit = keyof typeof FRAMES;
let textures: Record<Bit, Texture> | null = null;

export function bits(): Record<Bit, Texture> {
  if (textures) return textures;
  const { canvas, ctx } = sheet(512, 480, 1);
  const on = (name: Bit, fn: (pen: Pen, w: number, h: number) => void): void => { const [x, y, w, h] = FRAMES[name]; ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.rect(1, 1, w - 2, h - 2); ctx.clip(); fn(new Pen(ctx, 11), w, h); ctx.restore(); };
  const soft = (x: number, y: number, r: number, a: number, squash = 1): void => { ctx.save(); ctx.translate(x, y); ctx.scale(1, squash); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.5, `rgba(255,255,255,${a * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); };
  on('puff', (pen) => { for (let i = 0; i < 26; i++) { const a = pen.rng.range(0, 6.28); const d = pen.rng.range(0, 48); soft(96 + Math.cos(a) * d, 96 + Math.sin(a) * d * 0.8, pen.rng.range(22, 44), 0.2); } });
  on('mist', (pen) => { for (let i = 0; i < 46; i++) soft(pen.rng.range(80, 432), pen.rng.range(66, 96), pen.rng.range(40, 78), 0.12, 0.62); });
  on('glow', () => { const g = ctx.createRadialGradient(96, 96, 0, 96, 96, 94); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 192, 192); });
  on('ray', () => { for (let y = 0; y < 192; y++) { const g = ctx.createLinearGradient(0, 0, 64, 0); const a = Math.sin((y / 192) * Math.PI) ** 0.8 * 0.6; g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, `rgba(255,255,255,${a})`); g.addColorStop(0.6, `rgba(255,255,255,${a * 0.7})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, y, 64, 1); } });
  on('weed', (pen) => { const t = tone('#a07c48'); for (let i = 0; i < 74; i++) { const a = pen.rng.range(0, 6.28); const r = 48 * Math.sqrt(pen.rng.next()); const b = a + pen.rng.range(0.7, 2.2); const q = pen.rng.range(26, 50); pen.line([[56 + Math.cos(a) * r * 0.7, 56 + Math.sin(a) * r * 0.7], [56 + Math.cos((a + b) / 2) * q, 56 + Math.sin((a + b) / 2) * q], [56 + Math.cos(b) * q * 0.8, 56 + Math.sin(b) * q * 0.8]], pen.rng.range(1, 2.4), { color: [t.deep, t.shade, t.base, t.light][i % 4] as string, taper: [0.6, 0.1] }); } });
  on('leaf', (pen) => { pen.form([[3, 18, 1], [12, 7], [26, 6], [37, 12, 1], [27, 22], [13, 25]], tone('#c08a3e'), { depth: 4, outline: 1.4 }); pen.line([[3, 18], [20, 15], [36, 12]], 1); });
  on('flake', () => soft(12, 12, 10, 1));
  on('ember', () => { soft(12, 12, 11, 0.7); soft(12, 12, 4, 1); });
  on('drop', () => { const g = ctx.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.85)'); ctx.fillStyle = g; ctx.fillRect(3, 0, 1.8, 56); });
  const moth = (pen: Pen, up: number): void => { const t = tone('#cdb890'); for (const s of [-1, 1]) pen.form([[16, 15, 1], [16 + s * 11, 15 - up], [16 + s * 12, 21 - up * 0.5], [16 + s * 3, 20]], t, { depth: 1.4, outline: 0.9 }); pen.fill(ellipse(16, 17, 1.8, 5), '#5d4a34'); };
  on('moth1', (pen) => moth(pen, 9)); on('moth2', (pen) => moth(pen, -3));
  const ink = INK;
  on('crow0', (pen) => {
    pen.fill([[4, 40, 1], [16, 30], [26, 18], [36, 11], [43, 8], [50, 9], [60, 14, 1], [51, 17], [49, 24], [42, 34], [30, 40], [18, 43]], ink);
    pen.line([[20, 34], [30, 28], [40, 24]], 1.4, { color: '#4a4358' }); pen.line([[33, 38], [34, 52]], 2, { color: ink, taper: [1, 0.8] }); pen.line([[28, 39], [28, 52]], 2, { color: ink, taper: [1, 0.8] }); pen.fill(ellipse(49, 12.4, 1.2, 1.2), '#d8c9a8');
  });
  const fly = (pen: Pen, wing: P[], far: P[]): void => { pen.fill(far, '#2b2130'); pen.fill([[6, 36, 1], [22, 32], [44, 28], [60, 25], [70, 24], [80, 28, 1], [70, 31], [58, 38], [38, 42], [20, 40]], ink); pen.fill(wing, ink); };
  on('crow1', (pen) => fly(pen, [[36, 34, 1], [30, 18], [16, 4, 1], [24, 6, 1], [28, 3, 1], [36, 7, 1], [42, 5, 1], [54, 20], [58, 34, 1]], [[46, 32, 1], [50, 16], [44, 2, 1], [58, 10], [64, 30, 1]]));
  on('crow2', (pen) => fly(pen, [[34, 34, 1], [26, 46], [10, 58, 1], [20, 57, 1], [26, 61, 1], [34, 56, 1], [48, 50], [58, 36, 1]], [[46, 36, 1], [52, 46], [48, 58, 1], [60, 50], [64, 34, 1]]));
  on('glass', (pen) => { pen.form([[3, 3, 1], [25, 3, 1], [22, 37, 1], [6, 37, 1]], tone('#b9c4ba'), { depth: 5, outline: 1.6 }); pen.fill([[5, 18, 1], [23, 18, 1], [21, 35, 1], [7, 35, 1]], '#b9722e', 0.9); pen.line([[20, 6], [18, 32]], 1.6, { color: '#ffffff', alpha: 0.85 }); });
  on('shard', (pen) => pen.form(curve([[2, 13, 1], [9, 2, 1], [18, 9, 1]]), tone('#d5ded2'), { depth: 2, outline: 0.9 }));
  const base = Texture.from(canvas);
  textures = Object.fromEntries(Object.entries(FRAMES).map(([k, [x, y, w, h]]) => [k, new Texture({ source: base.source, frame: new Rectangle(x, y, w, h) })])) as Record<Bit, Texture>;
  return textures;
}
