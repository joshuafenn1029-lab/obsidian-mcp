/** The hundred squares have to lie like a real chessboard, on every screen. */
import { tierOfLesson } from '../../data/curriculum';
import { flightBox } from '../climb/Flight';
import { layClimb } from '../climb/path';
import { extrude } from '../climb/stone';

const screens = [
  [320, 320],
  [360, 360],
  [390, 390],
  [820, 540],
] as const;

describe.each(screens)('on a screen %d wide', (width, column) => {
  const climb = layClimb(width, column);
  const { spots, tile, flat, rise } = climb;

  test('there are a hundred squares, each higher than the last', () => {
    expect(spots.map((spot) => spot.lesson)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    spots.slice(1).forEach((spot, i) => expect(spot.y).toBeLessThan(spots[i]!.y));
    expect(spots[0]!.y).toBeLessThan(climb.height);
    expect(spots[99]!.y).toBeGreaterThan(0);
  });

  test('neighbours share an edge and change colour, as on a chessboard', () => {
    spots.slice(1).forEach((spot, i) => {
      const before = spots[i]!;
      if (spot.world !== before.world) return;
      expect(Math.abs(spot.x - before.x)).toBeCloseTo(tile / 2);
      expect(spot.light).not.toBe(before.light);
      expect(before.next).toBe(spot.x > before.x ? 1 : -1);
      expect(spot.previous).toBe(spot.x > before.x ? -1 : 1);
      if (spot.door !== 'great') expect(before.y - spot.y).toBeCloseTo(flat / 2 + rise);
    });
  });

  test('no square leaves the screen, and every one is big enough for a finger', () => {
    for (const spot of spots) {
      expect(spot.x - (tile * spot.scale) / 2).toBeGreaterThanOrEqual(0);
      expect(spot.x + (tile * spot.scale) / 2).toBeLessThanOrEqual(width);
    }
    expect(tile * 0.84).toBeGreaterThanOrEqual(44);
  });

  test('great doors stand in the middle, elite doors on every fifth square', () => {
    for (const spot of spots) {
      expect(spot.door).toBe({ mini: 'none', elite: 'elite', world: 'great' }[tierOfLesson(spot.lesson)]);
      if (spot.door === 'great') expect(spot.x).toBeCloseTo(width / 2);
    }
  });

  test('every flight has room for what stands on it', () => {
    for (let index = 0; index < 20; index++) {
      const { top, height } = flightBox(climb, index);
      const highest = spots[index * 5 + 4]!;
      const lowest = spots[index * 5]!;
      expect(highest.y - top).toBeGreaterThan(tile * (highest.door === 'great' ? 1.64 : 0.87));
      expect(top + height).toBeGreaterThan(lowest.y + flat / 2 + tile * 0.86);
    }
  });
});

test('the same width always gives the same climb', () => {
  expect(layClimb(390, 390)).toEqual(layClimb(390, 390));
});

test('a stone shows its front sides only', () => {
  const { left, right, top } = extrude([[50, 0], [100, 25], [50, 50], [0, 25]], 30);
  expect(top).toBe('M50.0 0.0L100.0 25.0L50.0 50.0L0.0 25.0Z');
  expect(right).toBe('M100.0 25.0L50.0 50.0V80.0L100.0 55.0Z');
  expect(left).toBe('M50.0 50.0L0.0 25.0V55.0L50.0 80.0Z');
});
