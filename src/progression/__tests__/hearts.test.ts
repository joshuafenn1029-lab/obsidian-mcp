import { FULL_HEARTS, gainHeart, heartsAt, loseHeart, settleHearts, type HeartState } from '../hearts';

const MIN = 60_000;
const NOW = Date.UTC(2026, 11, 28, 12);
const at = (hearts: number, minutesAgo: number | null): HeartState => ({ hearts, heartsSince: minutesAgo === null ? null : NOW - minutesAgo * MIN });

describe('hearts by the clock', () => {
  test.each<[string, HeartState, number, number | null]>([
    ['nothing yet after 19 minutes', at(2, 19), 2, 1],
    ['one at exactly 20', at(2, 20), 3, 20],
    ['two after 45, with 5 minutes already served', at(2, 45), 4, 15],
    ['full after an hour, and then no countdown', at(2, 60), 5, null],
    ['never more than five after days away', at(0, 60 * 24 * 9), 5, null],
    ['full stays full', at(5, null), 5, null],
    ['a full set with a forgotten timestamp is still just full', at(5, 300), 5, null],
    ['no timestamp at all: the wait starts now', at(3, null), 3, 20],
  ])('%s', (_, game, hearts, nextIn) => {
    expect(heartsAt(game, NOW)).toEqual({ hearts, nextIn: nextIn === null ? null : nextIn * MIN });
  });

  test('a clock set back never means a longer wait than one refill', () => {
    const early = NOW - 3 * 24 * 60 * MIN;
    const game = at(1, 5);
    expect(heartsAt(game, early)).toEqual({ hearts: 1, nextIn: 20 * MIN });
    const settled = settleHearts(game, early);
    expect(settled).toEqual({ hearts: 1, heartsSince: early });
    expect(heartsAt(settled, early + 20 * MIN).hearts).toBe(2);
  });
});

describe('writing the hearts down', () => {
  test('keeps the minutes already waited', () => {
    expect(settleHearts(at(2, 45), NOW)).toEqual({ hearts: 4, heartsSince: NOW - 5 * MIN });
  });

  test('ends the same way however often it happens', () => {
    let often = at(0, 0);
    for (let minute = 1; minute <= 90; minute++) often = settleHearts(often, NOW + minute * MIN);
    expect(often).toEqual(settleHearts(at(0, 0), NOW + 90 * MIN));
    expect(often.hearts).toBe(4);
  });
});

describe('losing and gaining', () => {
  test('the first loss starts the clock, the next ones do not restart it', () => {
    const first = loseHeart(FULL_HEARTS, NOW);
    expect(first).toEqual({ hearts: 4, heartsSince: NOW });
    expect(loseHeart(first, NOW + 7 * MIN)).toEqual({ hearts: 3, heartsSince: NOW });
  });

  test('a heart that came back in the meantime is counted before one is taken', () => {
    expect(loseHeart(at(1, 25), NOW)).toEqual({ hearts: 1, heartsSince: NOW - 5 * MIN });
  });

  test('there is no such thing as minus one heart', () => {
    expect(loseHeart(at(0, 3), NOW)).toEqual({ hearts: 0, heartsSince: NOW - 3 * MIN });
  });

  test('a gift keeps the countdown going, unless it fills the last one', () => {
    expect(gainHeart(at(2, 8), NOW)).toEqual({ hearts: 3, heartsSince: NOW - 8 * MIN });
    expect(gainHeart(at(4, 8), NOW)).toEqual(FULL_HEARTS);
    expect(gainHeart(FULL_HEARTS, NOW)).toEqual(FULL_HEARTS);
  });
});
