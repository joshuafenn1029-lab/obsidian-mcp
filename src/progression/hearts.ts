/** Hearts refill by the clock, so they are worked out from a timestamp and never from a running timer. */
import type { SavedGame } from '../types/progress';

export const MAX_HEARTS = 5;
export const HEART_MINUTES = 20;
export const HEARTS_PRICE = 60;

const REFILL_MS = HEART_MINUTES * 60_000;

export type HeartState = Pick<SavedGame, 'hearts' | 'heartsSince'>;

export const FULL_HEARTS: HeartState = { hearts: MAX_HEARTS, heartsSince: null };

/** Hearts right now, and milliseconds until the next one (null when full). */
export function heartsAt(game: HeartState, now: number): { hearts: number; nextIn: number | null } {
  if (game.hearts >= MAX_HEARTS) return { hearts: MAX_HEARTS, nextIn: null };
  // A start in the future means the clock went backwards. Count from now, so nobody waits longer than one refill.
  const waited = game.heartsSince === null ? 0 : Math.max(0, now - game.heartsSince);
  const hearts = Math.min(MAX_HEARTS, game.hearts + Math.floor(waited / REFILL_MS));
  return { hearts, nextIn: hearts >= MAX_HEARTS ? null : REFILL_MS - (waited % REFILL_MS) };
}

/** The same hearts written down as of `now`, keeping the progress towards the next one. */
export function settleHearts(game: HeartState, now: number): HeartState {
  const { hearts, nextIn } = heartsAt(game, now);
  return { hearts, heartsSince: nextIn === null ? null : now - (REFILL_MS - nextIn) };
}

export function loseHeart(game: HeartState, now: number): HeartState {
  const { hearts, heartsSince } = settleHearts(game, now);
  return { hearts: Math.max(0, hearts - 1), heartsSince: heartsSince ?? now };
}

export function gainHeart(game: HeartState, now: number): HeartState {
  const { hearts, heartsSince } = settleHearts(game, now);
  return hearts + 1 >= MAX_HEARTS ? FULL_HEARTS : { hearts: hearts + 1, heartsSince };
}
