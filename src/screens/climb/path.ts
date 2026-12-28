/**
 * Where the hundred squares lie. The board is seen from a corner, so neighbouring squares share an edge on the
 * diagonal: climbing right and climbing left are the two directions of a real chessboard, and colours alternate.
 */
import { CURRICULUM } from '../../data/curriculum';
import { dice } from '../../components/kit/dice';

export interface Spot {
  lesson: number;
  /** 0 to 3, bottom to top. */
  world: number;
  /** Middle of the top face, in points from the left of the screen and the top of the map. */
  x: number;
  y: number;
  /** Where the next square lies: 1 up and right, -1 up and left. */
  next: 1 | -1;
  /** Where the previous square lies: -1 down and left, 1 down and right. */
  previous: 1 | -1;
  light: boolean;
  door: 'none' | 'elite' | 'great';
  /** How much bigger than an ordinary square. */
  scale: number;
}

export interface Climb {
  spots: Spot[];
  width: number;
  height: number;
  /** Width and height of a square's top face. */
  tile: number;
  flat: number;
  /** How much higher each square lies than the one before. */
  rise: number;
}

const PER_WORLD = 25;
/** How far the path may wander from the middle, in half squares. */
const REACH = 2;

/** 24 steps left and right that start and end in the middle, in runs of two to four. */
function wander(seed: number): (1 | -1)[] {
  for (let attempt = 0; ; attempt++) {
    const roll = dice(seed * 131 + attempt);
    const steps: (1 | -1)[] = [];
    let at = 0;
    let way: 1 | -1 = roll() < 0.5 ? 1 : -1;
    while (steps.length < PER_WORLD - 1) {
      const space = way > 0 ? REACH - at : REACH + at;
      const run = Math.min(space, Math.floor(roll(2, 4.99)), PER_WORLD - 1 - steps.length);
      if (run < 1) break;
      for (let i = 0; i < run; i++) steps.push(way);
      at += way * run;
      way = way > 0 ? -1 : 1;
    }
    if (steps.length === PER_WORLD - 1 && at === 0) return steps;
  }
}

const WAYS = [3, 8, 21, 40].map(wander);

export const GREAT_SCALE = 1.85;

/** Room below the first square, above the last, and between two worlds, in square widths. */
const BELOW = 2.1;
const ABOVE = 4.2;
const BETWEEN = 3.5;

export function layClimb(width: number, column: number): Climb {
  const tile = Math.min(168, Math.max(104, column * 0.315));
  const flat = tile * 0.5;
  const rise = tile * 0.27;
  const step = flat / 2 + rise;
  const middle = width / 2;

  const up: number[] = [];
  let at = BELOW * tile;
  for (const { number } of CURRICULUM) {
    if (number > 1) at += step;
    if (number % PER_WORLD === 0) at += step * 0.62;
    if (number > 1 && number % PER_WORLD === 1) at += BETWEEN * tile;
    up.push(at);
  }
  const height = at + ABOVE * tile;

  const spots = CURRICULUM.map(({ number, tier }, i): Spot => {
    const world = Math.floor(i / PER_WORLD);
    const within = i % PER_WORLD;
    const way = WAYS[world]!;
    const across = way.slice(0, within).reduce((sum, d) => sum + d, 0);
    const came = way[within - 1];
    const goes = way[within];
    const great = tier === 'world';
    return {
      lesson: number,
      world,
      x: middle + (across * tile) / 2,
      y: height - up[i]!,
      next: goes ?? (came === 1 ? 1 : -1),
      previous: came === undefined ? (goes === 1 ? -1 : 1) : came === 1 ? -1 : 1,
      light: i % 2 === 0,
      door: great ? 'great' : tier === 'elite' ? 'elite' : 'none',
      scale: great ? GREAT_SCALE : 1,
    };
  });
  return { spots, width, height, tile, flat, rise };
}
