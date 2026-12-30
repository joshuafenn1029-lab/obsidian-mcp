/** Things that grew or were worn into shape: rock, trees, and the ground itself. */
import { mix, tone } from '../../src/art/color';
import { type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { boards, cover, flat, hash } from './finish';
import { Noise, smooth } from './noise';
import { rgb } from './pixels';
import { add, cross, sub, times, unit, type Finish, type Flat, type Make, type Skin, type V3, type World } from './solid';

const noise = new Noise(303);
const middle = (pts: V3[]): V3 => times(pts.reduce((m, p) => add(m, p), [0, 0, 0] as V3), 1 / pts.length);

export interface Crag { rx: number; rz?: number; h: number; seed: number; sides?: number; rows?: number; rough?: number; /** Radius by height, both 0-1. */ profile?: (t: number) => number; make?: Make }
/** A block of rock with flat broken faces. */
export function crag(world: World, at: V3, skin: Skin, o: Crag): void {
  const { rx, rz = rx, h, seed, sides = 15, rows = 5, rough = 0.26, profile = (t) => 1 - t * 0.25 } = o;
  const spot = (i: number, j: number): V3 => {
    const t = j / rows;
    const a = ((i % sides) / sides) * Math.PI * 2 + hash(i % sides, seed) * 0.25;
    const r = profile(t) * (1 + rough * noise.at(Math.cos(a) * 1.8 + seed * 3.1, Math.sin(a) * 1.8 + t * 1.3) * 1.5 + rough * 0.5 * (hash((i % sides) * 3 + j * 7, seed) - 0.5));
    return [at[0] + Math.cos(a) * rx * r, at[1] + h * (t + (j > 0 && j < rows ? (hash(i % sides, j + seed) - 0.5) * 0.35 / rows : j === rows ? (hash(i % sides, seed + 4) - 0.5) * 0.09 : 0)), at[2] + Math.sin(a) * rz * r];
  };
  world.solid({ creases: false, ...o.make }, () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
      const c = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)];
      const inside: V3 = [at[0], (c[0][1] + c[2][1]) / 2, at[2]];
      for (const tri of [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]) world.face(tri, skin, { o: at }, inside, false, 0.62);
    }
    const top: V3 = [at[0], at[1] + h * 1.01, at[2]];
    for (let i = 0; i < sides; i++) world.face([spot(i, rows), spot(i + 1, rows), top], skin, { o: at }, [at[0], at[1], at[2]]);
  });
}
/** Anything round that bends: arches, trunks, branches, pipes. */
export function tube(world: World, path: V3[], radii: number[], skin: Skin, o: { sides?: number; rough?: number; seed?: number; make?: Make } = {}): void {
  const { sides = 9, rough = 0, seed = 1 } = o;
  const rings: V3[][] = [];
  let side: V3 = [0, 0, 1];
  path.forEach((p, j) => {
    const dir = unit(sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]));
    side = unit(sub(side, times(dir, side[0] * dir[0] + side[1] * dir[1] + side[2] * dir[2])));
    const up = cross(dir, side);
    rings.push(Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; const r = radii[Math.min(radii.length - 1, j)] * (1 + rough * (noise.at(Math.cos(a) * 1.5 + j * 0.9, Math.sin(a) * 1.5 + seed) + (hash(i, j + seed) - 0.5) * 0.5)); return add(p, add(times(side, Math.cos(a) * r), times(up, Math.sin(a) * r))); }));
  });
  world.solid({ creases: false, ...o.make }, () => {
    for (let j = 0; j + 1 < path.length; j++) {
      const inside = middle([path[j], path[j + 1]]);
      const along = unit(sub(path[j + 1], path[j]));
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        const c = [rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]];
        const u = unit(sub(c[1], c[0]));
        // Furrows carry on from one length to the next.
        const grid = rough > 0.12 ? { o: path[0] } : { o: sub(sub(rings[j][i], times(u, i * 42)), times(along, j * 300)), u, v: along };
        for (const tri of [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]) world.face(tri, skin, grid, inside, false, 0.4);
      }
    }
    for (const [ring, p, n] of [[rings[rings.length - 1], path[path.length - 1], path[path.length - 2]]] as [V3[], V3, V3][]) for (let i = 0; i < sides; i++) world.face([ring[i], ring[(i + 1) % sides], p], skin, undefined, n);
  });
}
export const bark = (color: string, seed = 1): Skin => ({ color, finish: boards({ size: 7, gap: 1.5, tall: true, length: 9000, seed, patch: 1.3 }), what: 'wood' });

/** A bare old tree. `arms`: thick branches in the picture's plane, from the trunk at a height, with a direction and a length. */
export function tree(world: World, at: V3, skin: Skin, o: { h: number; r: number; seed: number; lean?: number; arms: { y: number; dx: number; dy: number; len: number; dz?: number }[]; twigs?: number }): (arm: number, t: number) => V3 {
  const rng = new Rng(o.seed);
  const lean = o.lean ?? 0;
  const trunk = Array.from({ length: 8 }, (_, i): V3 => { const t = i / 7; return [at[0] + lean * t * t * o.h + noise.at(t * 2.4, o.seed) * o.r * 1.5 * t, at[1] - 6 + t * o.h, at[2] + noise.at(t * 2, o.seed + 5) * o.r]; });
  tube(world, trunk, [o.r * 1.75, o.r * 1.12, o.r, o.r * 0.92, o.r * 0.82, o.r * 0.68, o.r * 0.5, o.r * 0.26], skin, { rough: 0.1, seed: o.seed, sides: 11 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + rng.next(); tube(world, [[at[0], o.r * 1.1, at[2]], [at[0] + Math.cos(a) * o.r * 1.7, o.r * 0.32, at[2] + Math.sin(a) * o.r * 1.7], [at[0] + Math.cos(a) * o.r * 3, -4, at[2] + Math.sin(a) * o.r * 3]], [o.r * 0.6, o.r * 0.38, o.r * 0.14], skin, { sides: 6, seed: i }); }
  const paths: V3[][] = [];
  const grow = (from: V3, dir: V3, len: number, r: number, level: number): V3[] => {
    const path: V3[] = [from];
    let d = unit(dir);
    const n = 6;
    for (let i = 0; i < n; i++) { d = unit([d[0] + rng.range(-0.28, 0.28) * (level + 0.4), d[1] + rng.range(-0.2, 0.3) * (level + 0.4), d[2] + rng.range(-0.2, 0.2)]); path.push(add(path[path.length - 1], times(d, len / n))); }
    tube(world, path, Array.from({ length: n + 1 }, (_, i) => Math.max(1.2, r * (1 - (i / n) * 0.82))), skin, { sides: level > 1 ? 4 : 7, seed: rng.int(1, 99), make: { ink: level > 1 ? 0.6 : 1 } });
    if (level < 3) { const kids = level === 0 ? o.twigs ?? 6 : 3; for (let i = 0; i < kids; i++) { const t = 0.3 + 0.65 * ((i + rng.next()) / kids); const p = path[Math.min(n, Math.round(t * n))]; const s = i % 2 ? 1 : -1; grow(p, [dir[0] * 0.55 + rng.range(-0.5, 0.5), dir[1] * 0.4 + s * rng.range(0.25, 0.9) + 0.2, rng.range(-0.5, 0.5)], len * rng.range(0.3, 0.52), r * (1 - t * 0.7) * 0.55, level + 1); } }
    return path;
  };
  for (const a of o.arms) { const t = a.y / o.h; const k = Math.min(6, Math.floor(t * 7)); const f = t * 7 - k; const p = trunk[k].map((v, i) => v + (trunk[k + 1][i] - v) * f) as unknown as V3; paths.push(grow(p, [a.dx, a.dy, a.dz ?? 0], a.len, o.r * (0.62 - t * 0.28), 0)); }
  return (arm, t) => { const p = paths[arm]; const x = t * (p.length - 1); const k = Math.min(p.length - 2, Math.floor(x)); return p[k].map((v, i) => v + (p[k + 1][i] - v) * (x - k)) as unknown as V3; };
}

const pines = new Map<string, Flat>();
/** A mountain pine, 220 x 460 units, drawn bough by bough. */
export function pineArt(color: string, seed: number, snow = 0): Flat {
  const key = `${color} ${seed} ${snow}`;
  const old = pines.get(key);
  if (old) return old;
  const art = flat(220, 460, 2, (pen) => {
    const t = tone(color);
    const w = tone('#dfe6ee');
    const r = pen.rng;
    pen.form([[101, 460, 1], [106, 60, 1], [114, 60, 1], [121, 460, 1]], tone('#5b4638'), { depth: 6, outline: 1.8 });
    const rows = 13;
    for (let i = rows - 1; i >= 0; i--) {
      const f = i / (rows - 1);
      const y = 20 + f * 372;
      const half = (12 + f * 88) * r.range(0.82, 1.12);
      const drop = 26 + f * 34;
      const top: P[] = [[110 - 5, y - 12]];
      const low: P[] = [];
      const n = 4 + Math.round(f * 5);
      for (const s of [1, -1]) { const list: P[] = []; for (let k = 0; k <= n; k++) { const q = k / n; const x = 110 + s * half * q; list.push([x, y + drop * q ** 1.25 + r.range(1, 9), 1]); if (k < n) list.push([110 + s * half * (q + 0.55 / n), y + drop * (q + 0.5 / n) ** 1.25 - r.range(3, 10), 1]); } if (s > 0) top.push([110 + half * 0.5, y + drop * 0.24], ...list.reverse()); else low.push(...list, [110 - half * 0.5, y + drop * 0.24]); }
      pen.form([...top, ...low], t, { depth: 9, core: 4, rim: 1.2, outline: 1.6 });
      for (let k = 0; k < 7 + f * 12; k++) { const s = r.sign(); const q = r.range(0.08, 0.92); const x = 110 + s * half * q; const yy = y + drop * q ** 1.25; pen.line([[x, yy - 9], [x + s * r.range(3, 9), yy + r.range(0, 6)]], r.range(1, 2.2), { color: r.chance(0.6) ? t.deep : t.light, alpha: 0.7, taper: [0.8, 0.05] }); }
      if (snow) for (const s of [-1, 1]) if (r.chance(snow)) pen.fill([[110 + s * 3, y - 10], [110 + s * half * 0.45, y + drop * 0.22 - 4], [110 + s * half * 0.88, y + drop * 0.78 - 5], [110 + s * half * 0.7, y + drop * 0.66 + 4], [110 + s * half * 0.4, y + drop * 0.34 + 3], [110 + s * 4, y + 3]], s > 0 ? w.base : w.shade);
    }
  }, undefined, seed);
  pines.set(key, art);
  return art;
}

export interface Ground { ruts?: number[]; width?: number; /** Another stuff lying in patches. */ patch?: string; much?: number; size?: number; /** Dried mud. */ cracks?: number; /** Colour it runs into towards us. */ front?: string; stage?: number; grain?: number }
/** Open ground. The low eye squeezes everything along Z, so patches are long there. */
export function ground(o: Ground = {}): Finish {
  const { ruts = [], width = 60, much = 0, size = 1, cracks = 0, stage = 0.06, grain = 1 } = o;
  const patch = o.patch ? rgb(o.patch) : null;
  const front = o.front ? rgb(o.front) : null;
  return (_u, _v, fp, out, p) => {
    const [x, , z] = p;
    const broad = noise.fbm(x * 0.0045, z * 0.0011, 4);
    out.v += (Math.round(broad * 5) * 0.032 + broad * 0.03) * grain;
    for (const r of ruts) {
      const d = x - (r + noise.at(z * 0.0011 + r, 3.3) * width + noise.at(z * 0.006, r) * 5);
      if (Math.abs(d) > 26) continue;
      const deep = 0.5 + 0.5 * noise.at(z * 0.004, r + 9);
      out.v += (smooth(9, 3, Math.abs(Math.abs(d) - 18)) * 0.08 - smooth(15, 3, Math.abs(d)) * 0.17) * deep;
      if (Math.abs(d) < 10) out.ink = Math.max(out.ink, smooth(3.4, 0.6, Math.abs(d + 9 * Math.sign(-r))) * 0.4 * deep * Math.min(1, 2 / fp));
    }
    const beaten = noise.at(x * 0.021, z * 0.0042) * 0.6 + noise.at(x * 0.06, z * 0.013) * 0.4;
    out.v += (beaten > 0.2 ? 0.045 : beaten < -0.26 ? -0.055 : 0) * (0.35 + 0.65 * smooth(-420, 60, z)) * grain;
    if (fp < 6) { const grit = noise.at(x * 0.17, z * 0.03); if (grit > 0.42) out.v += 0.05 * grain; if (grit < -0.46) out.v -= 0.07 * grain; }
    if (cracks && fp < 9) {
      const w = noise.at(x * 0.01, z * 0.002) * 0.5;
      const cell = noise.cells(x * 0.0125 + w, z * 0.0028 + w);
      const near = smooth(9, 2, fp) * cracks;
      out.ink = Math.max(out.ink, smooth(0.05, 0.012, cell[1] - cell[0]) * 0.5 * near);
      out.v += (((cell[2] % 9) / 9 - 0.5) * 0.09 + smooth(0.12, 0.05, cell[1] - cell[0]) * 0.05) * near;
    }
    let cov = 0;
    if (patch) { const m = noise.fbm(x * 0.0062 / size, z * 0.0015 / size, 4) + noise.at(x * 0.05, z * 0.011) * 0.1; cov = smooth(0.42 - much, 0.5 - much, m); if (cov > 0) { out.mix = cov; out.r = patch[0]; out.g = patch[1]; out.b = patch[2]; if (cov < 0.8) out.v -= 0.05; } }
    out.v += Math.exp(-(((z - 60) / 330) ** 2)) * stage - smooth(-40, -420, z) * 0.16;
    if (front) { const k = smooth(20, -400, z) * 0.7; if (k > 0) { const m = out.mix; out.r = (out.r * m * (1 - k) + front[0] * k) / Math.max(0.001, m * (1 - k) + k); out.g = (out.g * m * (1 - k) + front[1] * k) / Math.max(0.001, m * (1 - k) + k); out.b = (out.b * m * (1 - k) + front[2] * k) / Math.max(0.001, m * (1 - k) + k); out.mix = Math.min(1, m * (1 - k) + k); } }
  };
}
/** The plane everybody stands on. */
export function floor(world: World, color: string, finish: Finish, what: Skin['what'] = 'dirt'): void {
  const E = 16000;
  const layer = world.layer;
  world.layer = 'ground';
  world.solid({ ink: 0, casts: false }, () => world.face([[-E, 0, -760], [E, 0, -760], [E, 0, 40000], [-E, 0, 40000]], { color, finish, what }, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }, [0, -50, 0]));
  world.layer = layer;
}
export { cover, mix };
