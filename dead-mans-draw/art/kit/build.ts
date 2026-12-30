/** Carpenters' work: storefronts, porches, fences, barrels. Everything is placed on a spot: `a` along the wall, up, and out of it. */
import { mix } from '../../src/art/color';
import { doorArt, signArt, wheelArt, windowArt, type DoorKind, type WindowStyle } from './drawings';
import { blocks, boards, hash, iron, rough, shingles } from './finish';
import { add, Spot, times, type Skin, type V3, type World } from './solid';

export const wood = (color: string, o: Parameters<typeof boards>[0] = {}): Skin => ({ color, finish: boards(o), what: 'wood' });
export const beamSkin = (color: string, seed = 1): Skin => ({ color, finish: boards({ size: 40, gap: 0, seed, patch: 0.6, length: 900 }), what: 'wood' });
export const metal = (color: string, o: Parameters<typeof iron>[0] = {}): Skin => ({ color, finish: iron(o), what: 'metal' });
export const stone = (color: string, o: Parameters<typeof blocks>[0] = {}): Skin => ({ color, finish: blocks(o), what: 'dirt' });
export const shakes = (color: string, o: Parameters<typeof shingles>[0] = {}): Skin => ({ color, finish: shingles(o), what: 'wood' });
export const plain = (color: string, what: Skin['what'] = 'wood', amount = 1): Skin => ({ color, finish: rough({ amount }), what });

export interface Opening { kind: 'window' | DoorKind; at: number; w?: number; h?: number; y?: number; style?: WindowStyle; color?: string }
/** A hole in a wall: the drawing, and a frame that stands out far enough to catch the light. */
export function opening(world: World, s: Spot, o: Opening, trim: string, n = 0, casts = true): void {
  const door = o.kind !== 'window';
  const w = o.w ?? (door ? 96 : 74);
  const h = o.h ?? (door ? 236 : 128);
  const y = o.y ?? (door ? 0 : 92);
  const art = door ? doorArt(w, h, o.kind as DoorKind, o.color, trim) : windowArt(w, h, { trim, ...o.style });
  const a = o.at - w / 2;
  world.solid({ ink: 0, casts: false }, () => world.face([s.at(a, y, n + 1), s.at(a + w, y, n + 1), s.at(a + w, y + h, n + 1), s.at(a, y + h, n + 1)], { color: trim, art, what: door ? 'wood' : 'glass' }, { o: s.at(a, y, n + 1), u: s.a, v: [0, 1, 0] }, s.at(a, y, n - 40)));
  const t = beamSkin(mix(trim, '#241527', 0.12), 3);
  world.box(s, a - 9, a + w + 9, y + h - 2, y + h + 12, n, n + 9, t, { ink: 0.8, casts });
  if (!door) world.box(s, a - 8, a + w + 8, y - 8, y + 1, n, n + 11, t, { ink: 0.8, casts });
  for (const x of [a - 5, a + w - 2]) world.box(s, x, x + 7, y, y + h, n, n + 5, t, { ink: 0.5, casts });
}

export interface Porch { out?: number; h?: number; step?: number; roof?: Skin | null; post?: string; deck?: string; /** A walk on top with a railing. */ gallery?: boolean; walk?: number; /** Leave the posts out (awning on chains). */ hung?: boolean; from?: number; to?: number; sag?: number }
export function porch(world: World, s: Spot, len: number, p: Porch): void {
  const { out = 138, h = 268, step = 170, post = '#6d5138', deck = '#84684a', gallery = false, walk = 22, hung = false, from = 0, to = len, sag = 0 } = p;
  if (walk) {
    world.box(s, from - 6, to + 6, 0, walk, 0, out + 16, { top: { color: deck, finish: (u, v, fp, t, q) => boards({ size: 17, tall: true, seed: 4, length: 400 })(u, v, fp, t, q), what: 'wood' }, rest: wood(mix(deck, '#241527', 0.2), { size: 12, seed: 3 }) });
  }
  const roof = p.roof === undefined ? shakes('#6b5644') : p.roof;
  const skin = beamSkin(post, 2);
  const drop = gallery ? 0 : 34;
  if (!hung) {
    const n = Math.max(1, Math.round((to - from) / step));
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      const x = i === 0 ? a + 2 : i === n ? a - 2 : a;
      world.box(s, x - 6, x + 6, walk, h, out - 6, out + 6, skin);
      world.box(s, x - 9, x + 9, walk, walk + 14, out - 9, out + 9, skin, { ink: 0.7 });
      for (const side of [-1, 1]) { if ((i === 0 && side < 0) || (i === n && side > 0)) continue; world.beam(s.at(x + side * 4, h - 46, out), s.at(x + side * 40, h - 8, out), 7, 7, skin, { ink: 0.7 }); }
    }
  }
  world.box(s, from - 4, to + 4, h - 8, h + 6, out - 7, out + 7, skin);
  if (gallery) {
    world.box(s, from - 8, to + 8, h + 6, h + 18, 0, out + 14, { top: wood(deck, { size: 17, tall: true, seed: 5 }), bottom: wood(mix(deck, '#241527', 0.3), { size: 17, tall: true }), rest: beamSkin(post, 6) });
    railing(world, s, from, to, h + 18, out + 4, post);
    railing(world, s.at(from, 0) && new Spot(s.at(from, 0, 0), s.n, times(s.a, -1)), 0, out, h + 18, 0, post);
    railing(world, new Spot(s.at(to, 0, 0), s.n, s.a), 0, out, h + 18, 0, post);
  } else if (roof) {
    const y0 = h + drop + 16;
    const y1 = h + 4;
    const slope = (a: number, y: number, n: number): V3 => s.at(a, y - sag * Math.sin(((a - from) / (to - from)) * Math.PI), n);
    const cuts = sag ? 6 : 1;
    for (let i = 0; i < cuts; i++) {
      const a0 = from - 12 + ((to - from + 24) * i) / cuts;
      const a1 = from - 12 + ((to - from + 24) * (i + 1)) / cuts;
      const c = [slope(a0, y0, 0), slope(a1, y0, 0), slope(a1, y1, out + 22), slope(a0, y1, out + 22)];
      const low = c.map((q): V3 => [q[0], q[1] - 8, q[2]]);
      const mid = times([...c, ...low].reduce((m, q) => add(m, q), [0, 0, 0] as V3), 1 / 8);
      world.solid({ creases: true }, () => {
        world.face(c, roof, { o: c[3], u: s.a, v: times(s.n, -1) }, mid);
        world.face(low, wood(mix(roof.color, '#241527', 0.35), { size: 20, tall: true }), { o: low[0], u: s.a, v: s.n }, mid);
        for (const [x, y] of [[0, 1], [1, 2], [2, 3], [3, 0]]) world.face([c[x], c[y], low[y], low[x]], beamSkin(mix(roof.color, '#241527', 0.2)), undefined, mid);
      });
    }
  }
}
export function railing(world: World, s: Spot, from: number, to: number, y: number, n: number, color: string, o: { h?: number; gap?: number; cross?: boolean; broken?: number } = {}): void {
  const { h = 62, gap = 17, broken = 0 } = o;
  const skin = beamSkin(color, 8);
  world.box(s, from, to, y + h - 7, y + h, n - 4, n + 4, skin);
  world.box(s, from, to, y + 8, y + 14, n - 3, n + 3, skin, { ink: 0.6 });
  const count = Math.max(1, Math.round((to - from) / gap));
  for (let i = 0; i <= count; i++) {
    if (broken && hash(i, from + y) < broken) continue;
    const a = from + ((to - from) * i) / count;
    const thick = i % 6 === 0 ? 5 : 2.6;
    world.box(s, a - thick, a + thick, y, y + h - (thick > 4 ? -8 : 7), n - thick * 0.8, n + thick * 0.8, skin, { ink: thick > 4 ? 0.8 : 0.45 });
  }
}

export interface House {
  len: number; depth: number;
  /** Height of the walls behind, and of the false front (0: none). */
  wall: number; front?: number; top?: 'flat' | 'step' | 'arch' | 'gable' | 'dip';
  color: string; finish?: Parameters<typeof boards>[0]; trim?: string; roof?: Skin; ridge?: number;
  skin?: Skin;
  floors?: Opening[][]; floor?: number;
  porch?: Porch | null;
  /** Words on the false front: text, width, height, and how high. */
  sign?: { text: string; w: number; h: number; y: number; ink?: string; ground?: string; small?: string };
  /** Openings in the wall that faces us. */
  end?: Opening[];
  chimney?: number;
}
/** One building of a street. `near` says which end of it is nearer to us: the end at a = 0 or the one at a = len. */
export function house(world: World, s: Spot, h: House, near: 'start' | 'end' = 'start'): void {
  const { len, depth, wall, front = 0, top = 'flat', color, trim = '#a08a68', ridge = 84 } = h;
  const skin = h.skin ?? wood(color, { size: 21, lap: true, ...h.finish });
  const roof = h.roof ?? shakes('#5e4c40');
  const edge = beamSkin(mix(trim, '#241527', 0.1), 5);
  const back = front ? -8 : 0;
  world.box(s, 4, len - 4, 0, wall, -depth, back, { rest: skin, top: roof });
  // The roof runs back from the street; its gable is hidden behind the false front.
  const mid = len / 2;
  world.slab(s, [[0, wall - 6], [len, wall - 6], [mid, wall + ridge]], -depth - 10, back, { front: skin, edge: roof, back: skin });
  if (front) {
    const c = front - wall;
    const shape: [number, number][] = top === 'step' ? [[0, 0], [len, 0], [len, front - c * 0.42], [len * 0.78, front - c * 0.42], [len * 0.78, front], [len * 0.22, front], [len * 0.22, front - c * 0.42], [0, front - c * 0.42]]
      : top === 'arch' ? [[0, 0], [len, 0], [len, front - 62], ...[0.86, 0.68, 0.5, 0.32, 0.14].map((t): [number, number] => [len * t, front - 62 + 62 * Math.sin(Math.PI * t)]), [0, front - 62]]
      : top === 'gable' ? [[0, 0], [len, 0], [len, front - 70], [mid, front], [0, front - 70]] : [[0, 0], [len, 0], [len, front], [0, front]];
    if (top === 'step') { world.slab(s, [[0, 0], [len, 0], [len, front - c * 0.42], [0, front - c * 0.42]], -8, 0, { front: skin, edge }); world.slab(s, [[len * 0.22, front - c * 0.42 - 2], [len * 0.78, front - c * 0.42 - 2], [len * 0.78, front], [len * 0.22, front]], -8, 0, { front: skin, edge }); } else world.slab(s, shape, -8, 0, { front: skin, edge });
    const cornice = (a: number, b: number, y: number): void => {
      world.box(s, a - 10, b + 10, y - 4, y + 9, -14, 22, edge);
      world.box(s, a - 5, b + 5, y - 17, y - 4, -8, 13, edge, { ink: 0.7 });
      for (let x = a + 12; x < b; x += 46) world.box(s, x - 4, x + 4, y - 40, y - 15, 0, 15, edge, { ink: 0.5 });
    };
    if (top === 'step') { cornice(len * 0.22, len * 0.78, front); cornice(0, len * 0.22 - 12, front - c * 0.42); cornice(len * 0.78 + 12, len, front - c * 0.42); } else if (top === 'flat' || top === 'dip') cornice(0, len, front);
    else for (let i = 2; i + 1 < shape.length + 1 && i < shape.length; i++) { const p = shape[i]; const q = shape[(i + 1) % shape.length]; if (q[1] === 0) break; world.beam(s.at(p[0], p[1] + 3, 4), s.at(q[0], q[1] + 3, 4), 34, 12, edge); }
  }
  for (const a of [2, len - 2]) world.box(s, a - 7, a + 7, 0, front && top === 'step' ? front - (front - wall) * 0.42 : front ? front - (top === 'flat' ? 0 : 66) : wall, -8, 5, edge, { ink: 0.7 });
  (h.floors ?? []).forEach((list, i) => list.forEach((o) => opening(world, s, { ...o, y: (o.y ?? (o.kind === 'window' ? 92 : 0)) + i * (h.floor ?? 300) + (i === 0 ? h.porch?.walk ?? (h.porch ? 22 : 0) : 26) }, trim)));
  if (h.end) { const e = near === 'start' ? new Spot(s.at(4, 0, back), times(s.n, -1), times(s.a, -1)) : new Spot(s.at(len - 4, 0, back - depth), s.n, s.a); h.end.forEach((o) => opening(world, e, o, trim)); }
  if (h.porch) porch(world, s, len, h.porch);
  if (h.sign) { const g = h.sign; const a = mid - g.w / 2; world.solid({ ink: 0, casts: false }, () => world.face([s.at(a, g.y, 2), s.at(a + g.w, g.y, 2), s.at(a + g.w, g.y + g.h, 2), s.at(a, g.y + g.h, 2)], { ...skin, art: signArt(g.text, g.w, g.h, { ink: g.ink, ground: g.ground, small: g.small }) }, { o: s.at(a, g.y, 2), u: s.a, v: [0, 1, 0] }, s.at(a, g.y, -40))); }
  if (h.chimney) world.box(s, len * 0.7 - 16, len * 0.7 + 16, wall - 20, wall + h.chimney, -depth * 0.6 - 16, -depth * 0.6 + 16, stone('#7a5a4a', { w: 16, h: 9, gap: 1.4 }));
}

export function rail(world: World, s: Spot, from: number, to: number, n: number, color = '#5d4633'): void {
  const skin = beamSkin(color, 3);
  const count = Math.max(1, Math.round((to - from) / 130));
  for (let i = 0; i <= count; i++) { const a = from + ((to - from) * i) / count; world.box(s, a - 6, a + 6, 0, 108, n - 6, n + 6, skin); }
  world.beam(s.at(from - 14, 100, n), s.at(to + 14, 97, n), 11, 11, skin);
}
export function barrel(world: World, at: V3, h = 92, color = '#7d5a3a'): void {
  const r = h * 0.36;
  const stave: Skin = { color, finish: boards({ size: 9, tall: true, gap: 1.3, length: 900, seed: at[0] }), what: 'wood' };
  const hoop = plain('#3b3436', 'metal');
  world.lathe(at, [[r * 0.84, 0], [r * 0.93, h * 0.16], [r * 0.99, h * 0.17], [r, h * 0.25], [r * 0.99, h * 0.26], [r * 1.02, h * 0.5], [r * 1.0, h * 0.73], [r * 1.02, h * 0.74], [r * 0.97, h * 0.83], [r * 0.91, h * 0.84], [r * 0.84, h]], (i) => (i === 1 || i === 2 || i === 6 || i === 7 ? hoop : i === 10 ? { color: mix(color, '#241527', 0.15), finish: boards({ size: 11 }), what: 'wood' } : stave), { sides: 14, ink: 1 });
}
export function crate(world: World, s: Spot, w = 70, h = 60, d = 56, color = '#9a7a50'): void {
  const skin = wood(color, { size: 15, seed: w });
  const e = beamSkin(mix(color, '#241527', 0.12), 4);
  world.box(s, 0, w, 0, h, 0, d, skin);
  for (const a of [0, w - 9]) world.box(s, a, a + 9, 0, h, d, d + 3, e, { ink: 0.7 });
  for (const y of [0, h - 9]) world.box(s, 9, w - 9, y, y + 9, d, d + 3, e, { ink: 0.7 });
}
export function trough(world: World, s: Spot, len = 190, n = 0): void {
  const skin = wood('#6f5640', { size: 19, seed: 6 });
  world.box(s, 0, len, 6, 48, n, n + 8, skin); world.box(s, 0, len, 6, 48, n + 48, n + 56, skin);
  world.box(s, 0, 8, 6, 48, n + 8, n + 48, skin); world.box(s, len - 8, len, 6, 48, n + 8, n + 48, skin);
  world.box(s, 8, len - 8, 6, 38, n + 8, n + 48, { color: '#6e7f82', what: 'dirt', lift: 0.12 }, { ink: 0 });
  for (const a of [20, len - 32]) world.box(s, a, a + 12, 0, 8, n - 5, n + 61, skin);
}
/** A wheel standing upright, facing along `n` of the spot. */
export function wheel(world: World, s: Spot, r: number, o: { color?: string; lean?: number } = {}): void {
  const lean = o.lean ?? 0;
  const p = (a: number, y: number): V3 => s.at(a, y * Math.cos(lean), -y * Math.sin(lean));
  world.solid({ ink: 0 }, () => world.face([p(-r, 0), p(r, 0), p(r, r * 2), p(-r, r * 2)], { color: '#ffffff', art: scaled(wheelArt(o.color), r * 2), what: 'wood' }, { o: p(-r, 0), u: s.a, v: [0, Math.cos(lean), 0].map((v, i) => v - s.n[i] * Math.sin(lean)) as unknown as V3 }, undefined, true));
}
/** The same drawing hung at another size. */
export const scaled = <T extends { w: number; h: number }>(art: T, w: number): T => ({ ...art, w, h: (art.h * w) / art.w });

/** An open farm wagon, `a` along its length. */
export function wagon(world: World, s: Spot, color = '#7a6a4c'): void {
  const side = wood(color, { size: 18, seed: 9 });
  const frame = beamSkin('#5a4433', 3);
  for (const a of [30, 220]) { world.beam(s.at(a, a === 30 ? 40 : 46, -66), s.at(a, a === 30 ? 40 : 46, 66), 9, 9, frame); for (const n of [-66, 66]) wheel(world, new Spot(s.at(a, 0, n), s.a, s.n), a === 30 ? 40 : 47, { color: '#7a4f34' }); }
  world.box(s, 0, 262, 66, 74, -52, 52, side);
  for (const n of [-52, 47]) world.box(s, 0, 262, 74, 116, n, n + 5, side);
  for (const a of [0, 257]) world.box(s, a, a + 5, 74, 110, -47, 47, side);
  world.box(s, 196, 232, 128, 134, -46, 46, side); world.box(s, 230, 234, 134, 156, -46, 46, side);
  for (const n of [-34, 34]) world.beam(s.at(212, 110, n), s.at(212, 130, n), 5, 5, frame);
  world.beam(s.at(262, 52, 0), s.at(400, 24, 0), 9, 9, frame);
}
