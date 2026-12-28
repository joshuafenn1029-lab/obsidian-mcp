import { BOARD_THEMES, PIECE_SETS } from '../../progression';
import type { LessonRecord, Stars } from '../../types/progress';
import { bestPractice } from '../lesson/NoHearts';
import { earnText } from '../shop/ShopScreen';

const done = (stars: Stars): LessonRecord => ({ stars, clears: 1, atDoor: false, doorStars: 0, falls: 0 });

test('practice goes to the square with the most left to win, then to the latest', () => {
  expect(bestPractice({})).toBeNull();
  expect(bestPractice({ 1: done(3), 2: done(1), 3: done(2) })).toBe(2);
  expect(bestPractice({ 1: done(3), 2: done(3), 3: done(3) })).toBe(3);
  expect(bestPractice({ 0: done(1), 1: done(3), 2: { ...done(0), atDoor: true } })).toBe(1);
});

test('everything on a shelf says how to get it', () => {
  for (const { unlock } of [...BOARD_THEMES, ...PIECE_SETS]) expect(earnText(unlock)).toMatch(/^(Yours|\d+ tempi|Keep the lantern lit for \d+ nights|Topple .+ on square \d+)/);
  expect(earnText({ kind: 'boss', lesson: 25 })).toBe('Topple Murrow on square 25');
});
