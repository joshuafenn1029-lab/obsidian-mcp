/**
 * Ways to go down, and one way to get up again. Each is a few drawings on a timeline; the animator starts from wherever the
 * body was when it was hit, keeps it above the ground, and lets it come to rest there.
 *
 * Angles are absolute for the pelvis, feet and arms (0 hangs down, -1.57 points at the opponent, 1.57 behind him) and
 * relative for the back, neck and head. x and y move the pelvis from where it is when he stands.
 */
import type { DownManner, Zone } from '../types/duel';

export const DX = 0, DY = 1, PEL = 2, SPI = 3, CHE = 4, NEC = 5, HEA = 6, FNX = 7, FNY = 8, FNA = 9, FFX = 10, FFY = 11, FFA = 12, AN1 = 13, AN2 = 14, HN = 15, AF1 = 16, AF2 = 17, HF = 18, COUNT = 19;

/** One drawing. Trunk: x y pelvis back chest neck head. n, f: foot x, y, angle. a, b: near and far arm, upper, lower, hand. */
interface Key { t: number; /** How he gets here: falling, thrown, or easing. */ by?: 'fall' | 'fling'; m?: (number | null)[]; n?: [number, number, number]; f?: [number, number, number]; a?: [number, number, number]; b?: [number, number, number] }
export interface Track { len: number; times: Float64Array[]; values: Float64Array[]; how: Uint8Array[] }

function track(keys: Key[]): Track {
  const times: number[][] = [], values: number[][] = [], how: number[][] = [];
  for (let c = 0; c < COUNT; c++) { times.push([]); values.push([]); how.push([]); }
  for (const k of keys) {
    const put = (c: number, v: number | null | undefined) => { if (v === null || v === undefined) return; times[c]!.push(k.t); values[c]!.push(v); how[c]!.push(k.by === 'fall' ? 1 : k.by === 'fling' ? 2 : 0); };
    k.m?.forEach((v, i) => put(DX + i, v));
    k.n?.forEach((v, i) => put(FNX + i, v));
    k.f?.forEach((v, i) => put(FFX + i, v));
    k.a?.forEach((v, i) => put(AN1 + i, v));
    k.b?.forEach((v, i) => put(AF1 + i, v));
  }
  return { len: keys[keys.length - 1]!.t, times: times.map((x) => Float64Array.from(x)), values: values.map((x) => Float64Array.from(x)), how: how.map((x) => Uint8Array.from(x)) };
}
/** Where a channel is at a moment, coming from `start`. */
export function sample(tr: Track, c: number, t: number, start: number): number {
  const times = tr.times[c]!;
  const values = tr.values[c]!;
  let from = start;
  let at = 0;
  for (let i = 0; i < times.length; i++) {
    const end = times[i]!;
    const to = values[i]!;
    if (t < end) {
      const u = (t - at) / (end - at);
      const how = tr.how[c]![i]!;
      return from + (to - from) * (how === 1 ? u * u : how === 2 ? 1 - (1 - u) * (1 - u) * (1 - u) : u * u * (3 - 2 * u));
    }
    from = to; at = end;
  }
  return from;
}

export const FALLS = {
  /** Punched off his feet: arms left behind, heels up, flat on his back. */
  thrown: track([
    { t: 0.1, by: 'fling', m: [-9, 1, -0.14, -0.1, -0.24, 0.28, 0.3], a: [-0.75, -1.35, -1.4], b: [-0.85, -1.5, -1.5] },
    { t: 0.36, by: 'fall', m: [-24, 24, -0.55, -0.08, -0.12, 0.12, 0.1], n: [-16, -16, 0.35], f: [40, -30, -0.5], a: [-1.7, -2.3, -2.2], b: [-1.9, -2.5, -2.5] },
    { t: 0.6, by: 'fall', m: [-30, 98, -1.5, 0.02, 0.04, 0.16, 0.12], n: [34, -30, -0.7], f: [62, -46, -1.3], a: [-2.7, -3.1, -3], b: [-2.8, -3.2, -3.2] },
    { t: 0.76, by: 'fling', m: [-31, 98, -1.55, 0, 0.02, -0.16, -0.22], n: [40, -20, -1], f: [66, -26, -1.4], a: [-3.6, -4.1, -4], b: [-2.2, -2.5, -2.4] },
    { t: 1.08, by: 'fall', m: [-31, 98, -1.57, 0, 0, -0.06, -0.16], n: [22, -9, -0.15], f: [66, -8, -1.35], a: [-4.25, -4.6, -4.5], b: [-1.5, -1.75, -1.7] },
  ]),
  /** Dead before he knows it: stands a moment, then goes down on his face like a felled tree. */
  felled: track([
    { t: 0.06, by: 'fling', m: [-3, 0, -0.03, -0.05, -0.1, -0.3, -0.45] },
    { t: 0.3, m: [2, 3, 0.05, 0, 0.02, 0.1, 0.2], a: [0.1, 0, 0], b: [0, -0.1, 0] },
    { t: 0.56, by: 'fall', m: [36, 14, 0.52, 0.02, 0.05, 0.05, 0.1], n: [-30, -22, 0.8], f: [-10, -24, 0.8], a: [0.5, 0.35, 0.3], b: [0.3, 0.1, 0] },
    { t: 0.86, by: 'fall', m: [62, 98, 1.52, 0, 0, -0.1, -0.12], n: [-32, -20, 1.35], f: [-24, -19, 1.3], a: [1.2, 1.35, 1.4], b: [0.6, -0.2, -0.4] },
    { t: 1, by: 'fling', m: [63, 95, 1.5, -0.04, -0.05, 0.08, 0.06], n: [-33, -26, 1.4], f: [-22, -20, 1.3] },
    { t: 1.2, by: 'fall', m: [63, 98, 1.57, 0, 0, 0.04, 0.02], n: [-34, -19, 1.5], f: [-26, -19, 1.35], a: [1.55, 1.68, 1.7], b: [-1.35, -1.75, -1.7] },
  ]),
  /** Every string cut at once: straight down, then over. */
  crumpled: track([
    { t: 0.05, by: 'fling', m: [-4, 2, -0.04, -0.06, -0.08, -0.32, -0.4] },
    { t: 0.4, by: 'fall', m: [-10, 74, -0.2, 0.3, 0.34, 0.3, 0.42], n: [-26, -14, 0.45], f: [27, -9, 0], a: [0.2, -0.15, 0], b: [-0.2, -0.5, -0.4] },
    { t: 0.56, by: 'fling', m: [-15, 84, -0.4, 0.42, 0.42, 0.36, 0.45], a: [0.05, -0.4, -0.3], b: [-0.3, -0.7, -0.6] },
    { t: 0.94, by: 'fall', m: [-30, 98, -1.44, 0.04, 0.05, -0.12, -0.1], n: [16, -9, -0.1], f: [32, -9, -0.05], a: [1, 1.25, 1.2], b: [-2.3, -2.6, -2.5] },
    { t: 1.06, by: 'fling', m: [-31, 97, -1.5, 0.03, 0.03, -0.02, 0.02] },
    { t: 1.3, by: 'fall', m: [-31, 98, -1.57, 0, 0, -0.08, -0.2], n: [30, -9, -0.6], f: [42, -9, -0.3], a: [1.5, 1.62, 1.5], b: [-1.2, -2.05, -2.1] },
  ]),
  /** To his knees, a breath, and forward. */
  knelt: track([
    { t: 0.09, by: 'fling', m: [-6, 1, -0.06, -0.08, -0.16, 0.2, 0.24], a: [-0.3, -0.8, -0.7], b: [-0.4, -1, -0.9] },
    { t: 0.38, by: 'fall', m: [-2, 58, 0.04, 0.1, 0.12, 0.2, 0.3], n: [-46, -22, 0.75], f: [-38, -22, 0.75], a: [0.1, -0.05, 0], b: [-0.1, -0.35, -0.2] },
    { t: 0.5, by: 'fling', m: [-6, 62, 0, 0.18, 0.2, 0.24, 0.36], a: [0.25, 0.1, 0.1], b: [-0.05, -0.2, -0.1] },
    // Up once more, so that his knees are behind him when he goes.
    { t: 0.84, m: [17, 44, 0.1, 0.04, 0.02, -0.04, -0.06], n: [-50, -22, 0.75], f: [-42, -22, 0.75], a: [0.05, -0.02, 0], b: [0, -0.1, 0] },
    { t: 1.18, by: 'fall', m: [30, 96, 1.42, 0.05, 0.04, 0.02, -0.02], n: [-70, -20, 1.45], f: [-62, -19, 1.4], a: [0.9, 1.1, 1.2], b: [-0.4, -1, -0.9] },
    { t: 1.44, by: 'fall', m: [32, 98, 1.57, 0, 0, 0.06, 0.04], n: [-72, -19, 1.5], f: [-63, -19, 1.42], a: [1.5, 1.7, 1.7], b: [-1.7, -2, -1.9] },
  ]),
  /** Around what is left of his stomach, forehead in the dirt, and there he stays. */
  folded: track([
    { t: 0.12, by: 'fling', m: [-7, 6, 0.06, 0.34, 0.4, 0.05, 0], a: [-0.35, -1.35, -1.2], b: [-0.2, -1.4, -1.3] },
    { t: 0.52, by: 'fall', m: [-6, 60, 0.18, 0.48, 0.5, 0.2, 0.2], n: [-48, -22, 0.75], f: [-40, -22, 0.75], a: [0, -1.3, -1.2], b: [-0.05, -1.35, -1.3] },
    { t: 0.9, m: [-8, 60, 0.3, 0.5, 0.52, 0.24, 0.25], a: [0.05, -1.2, -1.2], b: [0, -1.3, -1.3] },
    { t: 1.32, by: 'fall', m: [-12, 66, 1.02, 0.46, 0.42, 0.24, 0.2], n: [-56, -19, 1.35], f: [-48, -19, 1.35], a: [0.7, -0.35, -0.3], b: [0.2, -0.9, -0.9] },
    { t: 1.5, by: 'fall', m: [-13, 68, 1.1, 0.46, 0.44, 0.3, 0.3], a: [1.1, 0.7, 0.9], b: [-0.3, -1.4, -1.4] },
  ]),
  /** One knee, a hand on the ground that does not hold, and over. */
  sunk: track([
    { t: 0.12, by: 'fling', m: [-6, 4, -0.05, 0.02, -0.08, 0.1, 0.12], b: [-0.4, -1.5, -1.4] },
    { t: 0.55, by: 'fall', m: [-8, 47, 0.02, 0.2, 0.18, 0.1, 0.2], n: [-46, -22, 0.75], f: [27, -9, 0], a: [0.35, 0.15, 0.1], b: [-0.1, -1.4, -1.4] },
    { t: 0.95, m: [-16, 58, -0.28, 0.22, 0.16, 0.16, 0.3], n: [-44, -22, 0.75], f: [30, -9, -0.05], a: [0.62, 0.3, 0.5], b: [0, -1.35, -1.4] },
    { t: 1.34, by: 'fall', m: [-32, 98, -1.46, 0.04, 0.02, -0.02, 0], n: [10, -9, 0], f: [46, -9, -0.6], a: [1.3, 1.5, 1.5], b: [-1.1, -2.3, -2.4] },
    { t: 1.6, by: 'fall', m: [-32, 98, -1.57, 0, 0, -0.1, -0.24], n: [16, -9, -0.1], f: [62, -8, -1.2], a: [1.6, 1.75, 1.7], b: [-1.3, -2.7, -2.7] },
  ]),
  /** Two steps back looking for his feet, then the seat of his trousers, then the sky. */
  reeled: track([
    { t: 0.1, by: 'fling', m: [-10, 2, -0.12, -0.08, -0.2, 0.24, 0.26], a: [-0.6, -1.1, -1], b: [-0.7, -1.4, -1.3] },
    { t: 0.24, m: [-18, 5, -0.1, 0.02, -0.04, 0.1, 0.1], f: [-10, -24, 0.3], a: [0.4, 0.1, 0.1], b: [-0.9, -1.3, -1.2] },
    { t: 0.38, by: 'fall', m: [-30, 9, -0.16, 0.06, 0.04, 0, 0.1], f: [-46, -9, 0], a: [0.8, 0.5, 0.4], b: [-0.5, -1.1, -1] },
    { t: 0.52, m: [-40, 11, -0.18, 0.1, 0.06, 0.05, 0.12], n: [-58, -20, 0.3], a: [-0.3, -0.8, -0.7], b: [0.1, -0.7, -0.6] },
    { t: 0.66, by: 'fall', m: [-48, 18, -0.2, 0.16, 0.12, 0.1, 0.16], n: [-72, -9, 0], a: [-0.7, -1.4, -1.3], b: [-0.6, -1.2, -1.1] },
    { t: 1.04, by: 'fall', m: [-62, 95, -0.62, 0.3, 0.24, 0.1, 0.1], n: [-16, -14, -0.4], f: [22, -9, -0.5], a: [0.8, 0.5, 0.5], b: [0.2, -0.4, -0.3] },
    { t: 1.14, by: 'fling', m: [-63, 94, -0.7, 0.34, 0.26, 0.2, 0.3] },
    { t: 1.46, by: 'fall', m: [-65, 98, -1.5, 0.02, 0.02, -0.02, -0.04], n: [-12, -9, -0.1], f: [30, -8, -1.1], a: [1.2, 1.5, 1.5], b: [-1, -1.6, -1.5] },
    { t: 1.68, by: 'fall', m: [-65, 98, -1.57, 0, 0, -0.08, -0.2], f: [32, -8, -1.3], a: [1.4, 1.95, 1.8], b: [-1.45, -1.7, -1.7] },
  ]),
  /** The bullet takes a shoulder with it: legs cross, arms swing wide, and he lands on what he was looking at. */
  spun: track([
    { t: 0.08, by: 'fling', m: [-7, 1, -0.1, -0.12, -0.26, 0.1, -0.1], a: [0.9, 0.5, 0.3], b: [-1.1, -1.6, -1.6] },
    { t: 0.3, m: [-6, 12, 0.02, 0.05, 0.1, -0.1, -0.3], n: [6, -16, 0.2], f: [4, -9, 0], a: [1.7, 1.9, 1.8], b: [0.7, 0.2, 0.1] },
    { t: 0.48, by: 'fall', m: [6, 14, 0.34, 0.12, 0.16, 0.05, 0], n: [-58, -22, 0.7], f: [-60, -26, 0.8], a: [1.1, 1.5, 1.6], b: [1.2, 0.8, 0.6] },
    { t: 0.8, by: 'fall', m: [26, 97, 1.46, 0.03, 0.03, -0.05, -0.1], n: [-26, -22, 0.75], f: [-44, -24, 1.4], a: [-0.6, -1, -1], b: [0.8, 1.1, 1.2] },
    { t: 0.92, by: 'fling', m: [27, 95, 1.44, -0.03, -0.02, 0.08, 0.06], f: [-68, -34, 1.6] },
    { t: 1.18, by: 'fall', m: [27, 98, 1.57, 0, 0, 0.05, 0.02], n: [-60, -22, 1.3], f: [-70, -19, 1.5], a: [-1.5, -2, -1.9], b: [1.5, 1.7, 1.7] },
  ]),
  /** Enough. Both knees, both hands where you can see them. */
  surrendered: track([
    { t: 0.3, m: [-2, 14, 0.04, 0.12, 0.1, 0.1, 0.16], a: [-0.3, -0.7, -0.6], b: [-0.3, -0.8, -0.7] },
    { t: 0.62, by: 'fall', m: [-3, 56, 0.05, 0.06, 0.06, 0.12, 0.2], n: [-46, -22, 0.75], f: [-37, -22, 0.75], a: [-0.7, -1.9, -2.2], b: [-0.8, -2.1, -2.3] },
    { t: 1.1, m: [-5, 57, 0, 0.02, 0, 0.06, 0.06], a: [0.95, 2.75, 3.05], b: [-1.05, -2.85, -3.1] },
  ]),
  /** Enough. He sits back on his heels and looks at the ground. */
  spent: track([
    { t: 0.3, m: [-3, 12, 0.04, 0.16, 0.14, 0.1, 0.2] },
    { t: 0.66, by: 'fall', m: [-4, 57, 0.04, 0.2, 0.2, 0.22, 0.34], n: [-46, -22, 0.75], f: [-38, -22, 0.75], a: [0.05, -0.15, 0], b: [-0.05, -0.3, -0.1] },
    { t: 1.25, m: [-10, 64, -0.04, 0.26, 0.26, 0.26, 0.42], a: [0.12, -0.3, -0.1], b: [-0.12, -0.55, -0.3] },
  ]),
  /** Pulled up by the breastbone. The head comes last. */
  risen: track([
    { t: 0.55, m: [null, null, -1.57, 0, 0, 0, 0] },
    { t: 0.62, by: 'fling', m: [null, null, null, null, null, null, 0.3], a: [-1.2, -1.9, -1.8] },
    { t: 0.95, a: [-1.5, -1.6, -1.5], b: [-1.5, -1.6, -1.5], n: [30, -9, -0.2], f: [50, -9, -0.2] },
    { t: 1.5, m: [-30, 84, -1.24, -0.2, -0.3, -0.32, -0.6], a: [0.2, 0.2, 0.1], b: [0.1, 0.1, 0.1] },
    { t: 2, m: [-22, 52, -0.86, -0.16, -0.3, -0.36, -0.75], n: [-4, -9, 0], f: [36, -9, 0], a: [0.05, 0.02, 0], b: [0, -0.02, 0] },
    { t: 2.42, m: [-6, 8, -0.22, -0.1, -0.2, -0.36, -0.78], n: [-32, -9, 0], f: [30, -9, 0], a: [0.04, 0, 0], b: [0, 0, 0] },
    { t: 2.62, m: [-2, 3, 0, 0, -0.04, -0.34, -0.74] },
    { t: 2.72, by: 'fling', m: [0, 3, 0, 0.02, 0, 0.1, 0.16] },
    { t: 2.8, m: [0, 3, 0, 0.02, -0.02, 0.03, 0.02] },
  ]),
  /** The same from his face: hauled up by the belt, arms and head hanging, then straightened one bone at a time. */
  hoisted: track([
    { t: 0.5, by: 'fling', m: [null, null, null, 0, 0, 0.1, 0.1] },
    { t: 1.2, m: [14, 66, 1.32, 0.3, 0.34, 0.3, 0.3], a: [0.5, 0.2, 0.1], b: [0.3, 0, 0], n: [-52, -22, 0.75], f: [-34, -22, 0.75] },
    { t: 1.75, m: [4, 22, 0.86, 0.46, 0.5, 0.36, 0.4], n: [-34, -11, 0.3], f: [4, -12, 0.2], a: [0.05, 0, 0], b: [0, 0, 0] },
    { t: 2.1, m: [0, 6, 0.24, 0.5, 0.56, 0.4, 0.45], n: [-32, -9, 0], f: [30, -9, 0] },
    { t: 2.4, m: [0, 3, 0, 0.1, 0.5, 0.42, 0.5], a: [0.05, 0, 0], b: [0, 0, 0] },
    { t: 2.62, m: [0, 3, 0, 0.02, 0.02, 0.44, 0.56] },
    { t: 2.72, by: 'fling', m: [0, 3, 0, 0.02, -0.02, -0.08, -0.12] },
    { t: 2.8, m: [0, 3, 0, 0.02, -0.02, 0.03, 0.02] },
  ]),
} as const;
export type Fall = keyof typeof FALLS;

const WAYS: Record<'head' | 'chest' | 'belly' | 'side' | 'low', readonly Fall[]> = {
  head: ['felled', 'crumpled', 'thrown', 'crumpled', 'felled'],
  chest: ['thrown', 'knelt', 'reeled', 'spun', 'thrown', 'sunk', 'crumpled'],
  belly: ['folded', 'sunk', 'knelt'],
  side: ['spun', 'reeled', 'sunk'],
  /** Already on a knee: no room to stagger. */
  low: ['folded', 'crumpled', 'sunk', 'knelt'],
};
/** Which one it will be. The same man, hit the same way, falls the same way. */
export function fallFor(manner: DownManner, zone: Zone, low: boolean, handsUp: boolean, seed: number): Fall {
  if (manner === 'yielded') return handsUp && seed % 3 !== 0 ? 'surrendered' : 'spent';
  const ways = low ? WAYS.low : zone === 'head' ? WAYS.head : zone === 'stomach' || manner === 'bled-out' ? WAYS.belly : zone === 'chest' ? WAYS.chest : WAYS.side;
  return ways[seed % ways.length] as Fall;
}
