import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import type { Streak } from '../../types/progress';
import { burnOil, dayOf, daysBetween, lightLantern } from '../streak';

const streak = (nights: number, lastDay: string | null, oil = 0, best = nights): Streak => ({ nights, best, lastDay, oil });
/** "2026-12-10" plus a number of days, without asking the code under test. */
const day = (offset: number): string => new Date(Date.UTC(2026, 11, 10 + offset)).toISOString().slice(0, 10);

describe('lighting the lantern', () => {
  test('the first night', () => {
    expect(lightLantern(streak(0, null), day(0))).toEqual({ streak: streak(1, day(0)), lit: true });
  });

  test('once a day, however much is finished', () => {
    const once = lightLantern(streak(3, day(-1)), day(0));
    expect(once).toEqual({ streak: streak(4, day(0)), lit: true });
    expect(lightLantern(once.streak, day(0))).toEqual({ streak: once.streak, lit: false });
  });

  test('a missed night without oil starts again at one, and the record stands', () => {
    expect(lightLantern(streak(9, day(-2)), day(0))).toEqual({ streak: streak(1, day(0), 0, 9), lit: true });
  });

  test('works across a new year and a leap day', () => {
    expect(lightLantern(streak(3, '2027-12-31'), '2028-01-01').streak.nights).toBe(4);
    expect(lightLantern(streak(3, '2028-02-28'), '2028-02-29').streak.nights).toBe(4);
    expect(lightLantern(streak(3, '2028-02-28'), '2028-03-01').streak.nights).toBe(1);
    expect(lightLantern(streak(3, '2027-02-28'), '2027-03-01').streak.nights).toBe(4);
  });
});

describe('spare oil', () => {
  test('covers one missed day each, without adding nights for them', () => {
    expect(lightLantern(streak(5, day(-2), 1), day(0))).toEqual({ streak: streak(6, day(0), 0), lit: true });
    expect(lightLantern(streak(5, day(-3), 2), day(0))).toEqual({ streak: streak(6, day(0), 0), lit: true });
    expect(lightLantern(streak(5, day(-2), 2), day(0)).streak.oil).toBe(1);
  });

  test('is not enough for more days than there is oil', () => {
    expect(burnOil(streak(5, day(-3), 1), day(0))).toEqual({ ...streak(0, day(-3)), best: 5 });
    expect(burnOil(streak(5, day(-4), 2), day(0))).toMatchObject({ nights: 0, oil: 0, best: 5 });
  });

  test('is not burnt while today can still be saved, nor for a lantern that is already out', () => {
    expect(burnOil(streak(5, day(-1), 2), day(0))).toEqual(streak(5, day(-1), 2));
    expect(burnOil(streak(0, day(-9), 2, 5), day(0))).toEqual(streak(0, day(-9), 2, 5));
  });

  test('opening the app every day or once a week ends the same way', () => {
    for (const oil of [0, 1, 2]) {
      for (let away = 1; away <= 6; away++) {
        let daily = streak(5, day(0), oil);
        for (let d = 1; d <= away; d++) daily = burnOil(burnOil(daily, day(d)), day(d));
        const once = burnOil(streak(5, day(0), oil), day(away));
        expect([away, oil, daily.nights, daily.oil]).toEqual([away, oil, once.nights, once.oil]);
        expect(once.nights).toBe(away - 1 <= oil ? 5 : 0);
      }
    }
  });
});

describe('a clock that is wrong', () => {
  test('set back a day or two, it neither pays nor costs anything', () => {
    const before = streak(12, day(0), 1);
    for (const back of [-1, -2, -7]) {
      expect(burnOil(before, day(back))).toEqual(before);
      expect(lightLantern(before, day(back))).toEqual({ streak: before, lit: false });
    }
    expect(lightLantern(before, day(1)).streak.nights).toBe(13);
  });

  test('a phone that woke up in 1970 cannot blow the lantern out', () => {
    const before = streak(80, day(0));
    const { streak: after, lit } = lightLantern(before, '1970-01-01');
    expect([after, lit]).toEqual([before, false]);
    expect(lightLantern(after, day(1)).streak.nights).toBe(81);
  });

  test('a night written down months ahead does not freeze the count until then', () => {
    const { streak: today, lit } = lightLantern(streak(4, '2027-06-01'), day(0));
    expect([today.nights, today.lastDay, lit]).toEqual([4, day(0), true]);
    expect(lightLantern(today, day(1)).streak.nights).toBe(5);
  });
});

describe('the calendar', () => {
  test('counts days, not hours', () => {
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-01-02', '2025-12-31')).toBe(-2);
  });

  /** Jest cannot change its own time zone, so a second Node plays the phone abroad. */
  const inZone = (zone: string, script: string): unknown => {
    const file = JSON.stringify(join(__dirname, '../streak.ts'));
    const code = `import { dayOf, lightLantern } from ${file}; const hours = (from, n) => Array.from({ length: n }, (_, i) => Date.parse(from) + i * 3_600_000); console.log(JSON.stringify(${script}));`;
    return JSON.parse(execFileSync(process.execPath, ['--no-warnings', '--input-type=module', '-e', code], { env: { ...process.env, TZ: zone }, encoding: 'utf8' }));
  };

  test.each([
    ['America/New_York', '2026-03-07T12:00:00Z', '2026-10-31T12:00:00Z'],
    ['Europe/Amsterdam', '2026-03-28T12:00:00Z', '2026-10-24T12:00:00Z'],
    ['Australia/Lord_Howe', '2026-04-03T12:00:00Z', '2026-10-02T12:00:00Z'],
    ['Asia/Kathmandu', '2026-06-01T00:00:00Z', '2026-12-30T00:00:00Z'],
    ['Pacific/Kiritimati', '2026-06-01T00:00:00Z', '2026-12-30T00:00:00Z'],
  ])('is the one on the wall in %s, through both clock changes', (zone, spring, autumn) => {
    const wall = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
    for (const start of [spring, autumn]) {
      const expected = Array.from({ length: 96 }, (_, i) => wall.format(Date.parse(start) + i * 3_600_000));
      expect(inZone(zone, `hours('${start}', 96).map(dayOf)`)).toEqual(expected);
      expect(new Set(expected).size).toBeGreaterThanOrEqual(4);
    }
  });

  test('a finish every evening keeps the lantern lit through both clock changes', () => {
    // 23:30 in New York, before and after each change: 19 hours of daylight saving, 20 without.
    const evenings = `[['2026-03-07T23:30:00-05:00', '2026-03-08T23:30:00-04:00', '2026-03-09T00:15:00-04:00'], ['2026-10-31T23:30:00-04:00', '2026-11-01T23:30:00-05:00', '2026-11-02T00:15:00-05:00']]`;
    const script = `${evenings}.map((times) => times.reduce((s, t) => lightLantern(s, dayOf(Date.parse(t))).streak, { nights: 0, best: 0, lastDay: null, oil: 0 }).nights)`;
    expect(inZone('America/New_York', script)).toEqual([3, 3]);
  });

  test('flying west gives the same evening twice, and it counts once', () => {
    // Finished on the 10th in Tokyo, landed in Los Angeles on the 9th, finished again on the 10th and the 11th.
    const finishes = [day(0), day(-1), day(0), day(1)];
    const nights = finishes.reduce((s, d) => lightLantern(s, d).streak, streak(20, day(-1)));
    expect(nights).toEqual(streak(22, day(1)));
  });

  test('uses the phone it runs on', () => {
    const now = new Date(2026, 0, 5, 0, 1).getTime();
    expect([dayOf(now), dayOf(now - 2 * 60_000)]).toEqual(['2026-01-05', '2026-01-04']);
  });
});
