/** Turns outlines into chunks of stone: a top face, and the sides a viewer in front would see. */
import { dice } from '../../components/kit/dice';

export type Point = readonly [number, number];

export interface Chunk {
  top: string;
  /** Sides turned to the left and to the right. */
  left: string;
  right: string;
  /** The front edge of the top, where it catches the light. */
  lip: string;
}

const n = (value: number): string => value.toFixed(1);
const move = ([x, y]: Point): string => `${n(x)} ${n(y)}`;

export const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** `outline` runs clockwise. Every edge heading left faces the viewer, so it gets a side. */
export function extrude(outline: Point[], depth: number): Chunk {
  let left = '';
  let right = '';
  let lip = '';
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length]!;
    if (to[0] >= from[0] - 0.01) return;
    const side = `M${move(from)}L${move(to)}V${n(to[1] + depth)}L${n(from[0])} ${n(from[1] + depth)}Z`;
    if (to[1] >= from[1]) right += side;
    else left += side;
    lip += `M${move(from)}L${move(to)}`;
  });
  return { top: `M${outline.map(move).join('L')}Z`, left, right, lip };
}

/** The four corners of a square seen from a corner: back, right, front, left. */
const corners = (x: number, y: number, width: number, flat: number): [Point, Point, Point, Point] => [
  [x, y - flat / 2],
  [x + width / 2, y],
  [x, y + flat / 2],
  [x - width / 2, y],
];

export interface Slab extends Chunk {
  /** The engraved border just inside the edge, and whatever cracks run through it. */
  carving: string;
}

/** A square of the path. A thousand years have taken a corner here and there. */
export function pathSlab(seed: number, x: number, y: number, width: number, flat: number, depth: number): Slab {
  const roll = dice(seed * 17 + 5);
  const all = corners(x, y, width, flat);
  const outline: Point[] = [];
  all.forEach((corner, i) => {
    const before = all[(i + 3) % 4]!;
    const after = all[(i + 1) % 4]!;
    if (roll() < 0.36) {
      const cut = roll(0.06, 0.15);
      const inward = lerp(corner, [x, y], roll(0.1, 0.2));
      outline.push(lerp(corner, before, cut), inward, lerp(corner, after, roll(0.05, 0.13)));
    } else outline.push(corner);
  });
  const inner = corners(x, y, width * 0.8, flat * 0.8);
  let cracks = '';
  if (roll() < 0.55) {
    const side = Math.floor(roll(0, 4));
    let at = lerp(all[side]!, all[(side + 1) % 4]!, roll(0.25, 0.75));
    cracks = `M${move(at)}`;
    for (let i = 0; i < 3; i++) {
      at = [at[0] + (x - at[0]) * roll(0.2, 0.45) + roll(-5, 5), at[1] + (y - at[1]) * roll(0.2, 0.45) + roll(-3, 3)];
      cracks += `L${move(at)}`;
    }
  }
  return { ...extrude(outline, depth), carving: `M${inner.map(move).join('L')}Z${cracks}` };
}

/** What is left of a square beside the path. `open` is the side it has broken off on: 1 right, -1 left. */
export function brokenSlab(seed: number, x: number, y: number, width: number, flat: number, depth: number, open: 1 | -1): Chunk {
  const roll = dice(seed * 23 + 11);
  const [back, right, front, left] = corners(x, y, width, flat);
  const far = open > 0 ? right : left;
  const keepBack = roll(0.2, 0.75);
  const keepFront = roll(0.15, 0.7);
  const a = lerp(back, far, keepBack);
  const b = lerp(front, far, keepFront);
  const jag = (t: number): Point => {
    const [px, py] = lerp(a, b, t);
    return [px + open * roll(-width * 0.07, width * 0.09), py + roll(-3, 3)];
  };
  const outline = open > 0 ? [back, a, jag(0.3), jag(0.68), b, front, left] : [back, right, front, b, jag(0.68), jag(0.3), a];
  return extrude(outline, depth);
}
