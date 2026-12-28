import { arrowOutline, arrowPath } from '../arrows';

test('a knight move turns a corner, the long side first', () => {
  expect(arrowPath([5.5, 5.5], [4.5, 3.5])).toEqual([[5.5, 5.5], [5.5, 3.5], [4.5, 3.5]]);
  expect(arrowPath([5.5, 5.5], [3.5, 4.5])).toEqual([[5.5, 5.5], [3.5, 5.5], [3.5, 4.5]]);
});

test('every other move is a straight line', () => {
  for (const [dx, dy] of [[0, -3], [4, 0], [2, 2], [-5, 5]] as const) expect(arrowPath([4, 4], [4 + dx, 4 + dy])).toHaveLength(2);
});

test('an arrow ends just short of the middle of its square', () => {
  const [, ...points] = arrowOutline(arrowPath([0.5, 7.5], [0.5, 0.5]), 100).split(/[MLZ]/).filter(Boolean).map((point) => point.split(' ').map(Number));
  const highest = Math.min(...points.map(([, y]) => y!));
  expect(highest).toBeGreaterThan(50);
  expect(highest).toBeLessThan(60);
});

test('outlines are made of real numbers in all directions', () => {
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < 8; y++) {
      if (x === 3 && y === 3) continue;
      expect(arrowOutline(arrowPath([3.5, 3.5], [x + 0.5, y + 0.5]), 44)).toMatch(/^M[-\d. L]+Z$/);
    }
  }
});
