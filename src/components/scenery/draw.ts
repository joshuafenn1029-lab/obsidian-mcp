/** Building blocks for scenery that is worked out rather than drawn by hand. Everything ends up as one SVG path. */

export type Point = readonly [x: number, y: number];

const at = ([x, y]: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

export const polygon = (points: readonly Point[]): string => `M${points.map(at).join('L')}Z`;

/** Moves a shape drawn around 0, 0: scaled, then turned by `degrees`, then put down at x, y. */
export function place(points: readonly Point[], x: number, y: number, degrees = 0, scale = 1, flip = false): Point[] {
  const a = (degrees * Math.PI) / 180;
  const sin = Math.sin(a) * scale;
  const cos = Math.cos(a) * scale;
  return points.map(([px, py]) => {
    const fx = flip ? -px : px;
    return [x + fx * cos - py * sin, y + fx * sin + py * cos];
  });
}

/** A round thing cheap enough to have hundreds of. */
export const round = (x: number, y: number, r: number, sides = 8): Point[] =>
  Array.from({ length: sides }, (_, i) => [x + Math.cos((i * 2 * Math.PI) / sides) * r, y + Math.sin((i * 2 * Math.PI) / sides) * r]);

/** Passes smoothly through the middle of every side. */
const soft = (points: readonly Point[], first: boolean): string =>
  points
    .map((p, i) => {
      if (i === 0) return `${first ? 'M' : 'L'}${at(p)}`;
      const next = points[i + 1];
      return next ? `Q${at(p)} ${at([(p[0] + next[0]) / 2, (p[1] + next[1]) / 2])}` : `L${at(p)}`;
    })
    .join('');

/** A root: follows `spine` and tapers from one width to another. */
export function ribbon(spine: readonly Point[], from: number, to: number): string {
  const left: Point[] = [];
  const right: Point[] = [];
  spine.forEach(([x, y], i) => {
    const before = spine[Math.max(0, i - 1)]!;
    const after = spine[Math.min(spine.length - 1, i + 1)]!;
    const long = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    const nx = -(after[1] - before[1]) / long;
    const ny = (after[0] - before[0]) / long;
    const half = (from + (to - from) * (i / (spine.length - 1))) / 2;
    left.push([x + nx * half, y + ny * half]);
    right.push([x - nx * half, y - ny * half]);
  });
  return `${soft(left, true)}${soft(right.reverse(), false)}Z`;
}

/** An arched opening standing on y, for cutting out of a wall with the even-odd rule. */
export const archway = (x: number, y: number, width: number, height: number): string =>
  `M${at([x - width / 2, y])}V${(y - height + width / 2).toFixed(1)}A${(width / 2).toFixed(1)} ${(width / 2).toFixed(1)} 0 0 1 ${at([x + width / 2, y - height + width / 2])}V${y.toFixed(1)}Z`;
