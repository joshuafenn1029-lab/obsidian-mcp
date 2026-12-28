import type { Difficulty } from '../../types/lesson';
import { comboMultiplier, levelFor, levelStart, payable, stepXp } from '../xp';

const step = (difficulty: Difficulty, combo = 1, extra: { hintsUsed?: number; critical?: boolean; practice?: boolean } = {}) =>
  stepXp({ difficulty, firstTry: true, hintsUsed: extra.hintsUsed ?? 0, critical: extra.critical }, combo, extra.practice ?? false);

describe('XP for a step', () => {
  test('goes by difficulty', () => {
    expect([step(1), step(2), step(3)]).toEqual([10, 15, 20]);
  });

  test('loses 5 for a hint, however many were read', () => {
    expect([step(1, 1, { hintsUsed: 1 }), step(3, 1, { hintsUsed: 3 })]).toEqual([5, 15]);
  });

  test('is multiplied after the hint is taken off, then rounded', () => {
    expect(step(1, 3, { hintsUsed: 1 })).toBe(8); // 5 x 1.5
    expect(step(2, 3)).toBe(23); // 15 x 1.5
    expect(step(3, 10, { hintsUsed: 1 })).toBe(45);
  });

  test('a critical hit adds 5, and no combo touches those 5', () => {
    expect(step(2, 1, { critical: true })).toBe(20);
    expect(step(2, 10, { critical: true })).toBe(50);
  });

  test('practice pays 40% of all of it', () => {
    expect(step(1, 1, { practice: true })).toBe(4);
    expect(step(2, 3, { practice: true })).toBe(9);
    expect(step(3, 10, { practice: true, critical: true })).toBe(24 + 2);
    expect([payable(20, true), payable(30, true), payable(250, true), payable(250, false)]).toEqual([8, 12, 100, 250]);
  });
});

test('the combo steps up at 3, 6 and 10', () => {
  expect([0, 1, 2, 3, 5, 6, 9, 10, 40].map(comboMultiplier)).toEqual([1, 1, 1, 1.5, 1.5, 2, 2, 3, 3]);
});

describe('levels', () => {
  test('level n starts at 50·n·(n−1) XP, not one point sooner', () => {
    for (let n = 2; n <= 120; n++) {
      const start = 50 * n * (n - 1);
      expect(levelStart(n)).toBe(start);
      expect([levelFor(start - 1).level, levelFor(start).level]).toEqual([n - 1, n]);
    }
  });

  test('counts how far into the level the player is', () => {
    expect(levelFor(0)).toMatchObject({ level: 1, into: 0, needed: 100 });
    expect(levelFor(299)).toMatchObject({ level: 2, into: 199, needed: 200 });
    expect(levelFor(300)).toMatchObject({ level: 3, into: 0, needed: 300 });
  });

  test('brings a new title every few levels, and never takes one away', () => {
    const titles = Array.from({ length: 60 }, (_, i) => levelFor(levelStart(i + 1)).title);
    expect(titles[0]).toBe('Unmoved Pawn');
    const changes = titles.flatMap((title, i) => (i > 0 && title !== titles[i - 1] ? [i + 1] : []));
    expect(new Set(titles).size).toBe(changes.length + 1);
    expect(changes.length).toBeGreaterThanOrEqual(10);
    changes.forEach((level, i) => expect(level - (changes[i - 1] ?? 1)).toBeGreaterThanOrEqual(2));
  });

  test('puts up with nonsense', () => {
    expect([levelFor(-50), levelFor(NaN)].map((l) => [l.level, l.into])).toEqual([[1, 0], [1, 0]]);
  });
});
