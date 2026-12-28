/** The phone around the game: its clock, its storage, and closing and opening the app. */

type Storage = typeof import('@react-native-async-storage/async-storage');

export type Progression = typeof import('../../progression');

export const MINUTE = 60_000;
/** Local noon on an ordinary Monday, far from midnight and from any clock change. */
export const MONDAY_NOON = new Date(2026, 5, 1, 12);

const storage = () => (require('@react-native-async-storage/async-storage') as Storage).default;

/** Stops the clock at a moment. Time then only passes when a test says so. */
export const setClock = (at: Date) => void jest.useFakeTimers({ now: at });

/** Lets time go by: timers fire, animations run, saves land. */
export const wait = (ms: number) => jest.advanceTimersByTimeAsync(ms);

/** What the game has written down, by key. */
export async function readStorage(): Promise<[string, string][]> {
  const entries = await storage().multiGet(await storage().getAllKeys());
  return entries.map(([key, value]) => [key, value ?? '']);
}

/** Closes the app and opens it again: every module starts afresh, and only `saved` is remembered. */
export async function openGame(saved: [string, string][] = []): Promise<Progression> {
  jest.resetModules();
  await storage().multiSet(saved);
  const progression = require('../../progression') as Progression;
  await wait(1000);
  return progression;
}
