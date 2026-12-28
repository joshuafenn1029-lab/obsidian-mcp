import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { color } from '../../theme';
import type { BoardScene, MarkColor } from '../../types/lesson';
import { colOf, rowOf, squareIndex } from './geometry';

export type Arrow = NonNullable<BoardScene['arrows']>[number];
type Point = readonly [x: number, y: number];

export const INK: Record<MarkColor, { fill: string; edge: string }> = {
  gold: { fill: color.lantern, edge: color.lanternGlow },
  green: { fill: color.verdigris, edge: color.verdigrisBright },
  red: { fill: color.wax, edge: color.waxBright },
  blue: { fill: '#4C7DC6', edge: '#A9C8FF' },
};

const SHAFT = 0.1;
const HEAD = 0.27;
const HEAD_LENGTH = 0.42;
/** How far from the centre of its square an arrow starts, and how far short of the centre it stops. */
const START = 0.3;
const STOP = 0.06;

/** The corners an arrow passes through, in squares. Knight moves turn a corner, the way they are taught. */
export function arrowPath(from: Point, to: Point): Point[] {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const jump = Math.abs(dx * dy) === 2;
  if (!jump) return [from, to];
  return Math.abs(dx) > Math.abs(dy) ? [from, [to[0], from[1]], to] : [from, [from[0], to[1]], to];
}

/** Outline of an arrow along `points`, as SVG path data. */
export function arrowOutline(points: Point[], scale: number): string {
  const last = points.length - 1;
  const legs = points.slice(1).map((point, i) => {
    const [ax, ay] = points[i]!;
    const length = Math.hypot(point[0] - ax, point[1] - ay);
    return { x: (point[0] - ax) / length, y: (point[1] - ay) / length };
  });
  const first = legs[0]!;
  const final = legs[last - 1]!;
  const tail: Point = [points[0]![0] + first.x * START, points[0]![1] + first.y * START];
  const tip: Point = [points[last]![0] - final.x * STOP, points[last]![1] - final.y * STOP];
  const neck: Point = [tip[0] - final.x * HEAD_LENGTH, tip[1] - final.y * HEAD_LENGTH];
  const beside = ([x, y]: Point, leg: { x: number; y: number }, by: number): Point => [x - leg.y * by, y + leg.x * by];

  const corner = last === 2 ? points[1]! : undefined;
  const turn = (by: number): Point[] => (corner ? [[corner[0] - (first.y + final.y) * by, corner[1] + (first.x + final.x) * by]] : []);
  const outline: Point[] = [
    beside(tail, first, SHAFT), ...turn(SHAFT), beside(neck, final, SHAFT), beside(neck, final, HEAD),
    tip,
    beside(neck, final, -HEAD), beside(neck, final, -SHAFT), ...turn(-SHAFT), beside(tail, first, -SHAFT),
  ];
  return `M${outline.map(([x, y]) => `${(x * scale).toFixed(1)} ${(y * scale).toFixed(1)}`).join('L')}Z`;
}

export const Arrows = memo(function Arrows({ arrows, cell, flipped, faded }: { arrows: Arrow[]; cell: number; flipped: boolean; faded: boolean }) {
  const centre = (square: number): Point => [colOf(square, flipped) + 0.5, rowOf(square, flipped) + 0.5];
  return (
    <Svg width={cell * 8} height={cell * 8} style={[StyleSheet.absoluteFill, { opacity: faded ? 0.25 : 0.9 }]} pointerEvents="none">
      {arrows.map(({ from, to, color: name }) => (
        <Path
          key={`${from}${to}${name}`}
          d={arrowOutline(arrowPath(centre(squareIndex(from)), centre(squareIndex(to))), cell)}
          fill={INK[name].fill}
          stroke={color.lampblack}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
});
