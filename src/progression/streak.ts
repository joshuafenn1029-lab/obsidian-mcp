/** The lantern: one finish per calendar day, on the player's own calendar. */
import type { Streak } from '../types/progress';

export const OIL_PRICE = 100;
export const MAX_OIL = 2;

/** A phone with a flat battery can wake up decades ago. Nothing done on such a day counts for or against the lantern. */
const EARLIEST_DAY = '2020-01-01';
/** How far ahead of today the last night may be before we decide that the clock, back then, was wrong. */
const MAX_DAYS_AHEAD = 7;

const two = (n: number): string => String(n).padStart(2, '0');

/** The player's local calendar day, "2026-12-28". */
export function dayOf(now: number): string {
  const date = new Date(now);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Days since 1970 on the calendar. Hours never come into it, so a 23 or 25-hour day is still one day. */
function dayNumber(day: string): number {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, date) / 86_400_000;
}

export const daysBetween = (from: string, to: string): number => dayNumber(to) - dayNumber(from);

const dayBefore = (day: string): string => new Date((dayNumber(day) - 1) * 86_400_000).toISOString().slice(0, 10);

/**
 * Burns spare oil for every night missed, then lets the lantern go out if there was not enough. Running it every day
 * or once after a long absence ends the same way. A clock that is behind changes nothing.
 */
export function burnOil(streak: Streak, today: string): Streak {
  if (streak.nights === 0 || streak.lastDay === null) return streak;
  const missed = daysBetween(streak.lastDay, today) - 1;
  if (missed <= 0) return streak;
  const oil = Math.max(0, streak.oil - missed);
  return missed > streak.oil ? { ...streak, nights: 0, oil } : { ...streak, oil, lastDay: dayBefore(today) };
}

/** Something was finished today. `lit` is true if that is what kept tonight's lantern burning. */
export function lightLantern(before: Streak, today: string): { streak: Streak; lit: boolean } {
  if (today < EARLIEST_DAY) return { streak: before, lit: false };
  const streak = burnOil(before, today);
  const ahead = streak.nights > 0 && streak.lastDay !== null ? daysBetween(today, streak.lastDay) : -1;
  // The last night was written down by a clock far in the future. Keep the nights and count on from today.
  if (ahead > MAX_DAYS_AHEAD) return { streak: { ...streak, lastDay: today }, lit: true };
  // Tonight is already lit, or the player flew west, or the clock was set back a little: the calendar will catch up.
  if (ahead >= 0) return { streak, lit: false };
  const nights = streak.nights + 1;
  return { streak: { ...streak, nights, best: Math.max(streak.best, nights), lastDay: today }, lit: true };
}
