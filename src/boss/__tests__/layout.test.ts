import { FOOT, SMALLEST_BOARD, WINDUP_ROW, shareRoom } from '../layout';

/** What the step player adds to its board in a boss fight, measured on a screen 360 wide. */
const EXTRAS = {
  'a puzzle': 38,
  'a puzzle with a two-line prompt': 64,
  'a puzzle with chalk on the floor': 160,
  'a tap round': 126,
  'a quiz with four short answers': 180,
  'a quiz with three full lines': 236,
  'a quiz with three full lines and a long question': 262,
};
const PHONE = { width: 360, height: 640, timed: true };

describe('on the smallest phone, 360 x 640', () => {
  test.each(Object.entries(EXTRAS))('%s fits without scrolling, with a full-size board', (_, extras) => {
    const { board, stage, scrolls } = shareRoom({ ...PHONE, extras });
    expect(scrolls).toBe(false);
    expect(board).toBeGreaterThanOrEqual(SMALLEST_BOARD);
    expect(stage + WINDUP_ROW + board + extras).toBeLessThanOrEqual(640);
  });

  test('the board uses the whole width as long as the boss has room to stand', () => {
    expect(shareRoom({ ...PHONE, extras: 64 })).toMatchObject({ board: 336, narrow: false });
  });

  test('the board gives way before the boss does, and the boss steps aside only when the board cannot', () => {
    expect(shareRoom({ ...PHONE, extras: 126 })).toMatchObject({ board: 304, narrow: false });
    expect(shareRoom({ ...PHONE, extras: 236 })).toMatchObject({ board: 264, narrow: true });
  });

  test('when there is simply too much text, it scrolls and the board keeps its size', () => {
    expect(shareRoom({ ...PHONE, extras: 330 })).toEqual({ board: 264, stage: 88, narrow: true, figure: 78, scrolls: true });
  });
});

test('system bars eat a little more, and a puzzle still fits', () => {
  expect(shareRoom({ width: 360, height: 640 - 24 - 48, extras: 64, timed: true })).toMatchObject({ board: 288, scrolls: false, narrow: false });
});

test('a bigger screen gives the board all the width and the boss the rest', () => {
  const { board, stage, figure } = shareRoom({ width: 390, height: 844, extras: 64, timed: true });
  expect(board).toBe(360);
  expect(stage).toBe(844 - WINDUP_ROW - FOOT - 64 - 360);
  expect(figure).toBeGreaterThan(300);
  expect(figure * 1.16).toBeLessThanOrEqual(390);
});

test('without a wind-up the bar\'s room goes back to the fight', () => {
  const timed = shareRoom({ width: 390, height: 844, extras: 64, timed: true });
  const calm = shareRoom({ width: 390, height: 844, extras: 64, timed: false });
  expect(calm.stage - timed.stage).toBe(WINDUP_ROW - FOOT);
});

test('squares stay whole on every width, and nothing ever sticks out', () => {
  for (let width = 320; width <= 540; width += 7) {
    for (let height = 560; height <= 1200; height += 13) {
      for (const extras of Object.values(EXTRAS)) {
        const { board, stage, figure, scrolls } = shareRoom({ width, height, extras, timed: true });
        expect(board % 8).toBe(0);
        expect(board).toBeLessThanOrEqual(width - 24);
        expect(figure).toBeLessThanOrEqual(stage);
        expect(scrolls || stage + WINDUP_ROW + board + extras <= height).toBe(true);
      }
    }
  }
});
