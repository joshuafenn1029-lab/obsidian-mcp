/** What lies underneath, felt with Android's back button: always a way out, never an accident, and never into a room that is gone. */
import './support/undrawn';
import { act } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { AT_DOOR, answer, breakTheSeal, finishOff, goOn, onTheClimb, openApp, openSquare, openTab, pass, press, see, shows, winRound, type Task } from './support/app';
import { standIn } from './support/stand-ins';
import { lessonMeta } from '../data/curriculum';
import { useProgress } from '../progression';
import type { StoryStep } from '../types/lesson';

type Handler = () => boolean | null | undefined;
const mockHandlers: Handler[] = [];

jest.mock('react-native/Libraries/Utilities/BackHandler', () => ({
  __esModule: true,
  default: {
    exitApp: () => {},
    addEventListener: (_event: string, handler: Handler) => {
      mockHandlers.push(handler);
      return { remove: () => void mockHandlers.splice(mockHandlers.indexOf(handler), 1) };
    },
  },
}));

const { steps, boss } = standIn(1);
const [opening, first] = steps as [StoryStep, Task];

/** The newest listener is asked first, and the first one to say yes ends it. False means the phone closes the app. */
async function back(): Promise<boolean> {
  const handled = await act(() => [...mockHandlers].reverse().some((handler) => handler() === true));
  await pass(1000);
  return handled;
}

beforeAll(() => {
  Object.defineProperty(Platform, 'OS', { value: 'android' });
});

test('on the climb it closes a sheet, then the app; from another tab it returns to the climb first', async () => {
  await openApp();
  await press(new RegExp(`^square 1, ${lessonMeta(1)!.title}`, 'i'));
  await see(lessonMeta(1)!.boss);
  expect(await back()).toBe(true);
  expect(shows(lessonMeta(1)!.boss)).toBe(false);
  await openTab('Shop');
  expect(await back()).toBe(true);
  expect(onTheClimb()).toBe(true);
  expect(await back()).toBe(false);
});

test('in a lesson it asks before throwing the steps away, also while an answer is being discussed', async () => {
  await openApp();
  await openSquare(1);
  for (const line of opening.lines) {
    await see(line.text);
    await goOn();
  }
  await see(first.prompt);
  await back();
  await see(/leave the lesson\?/i);
  await press(/^stay/i);

  await answer(first);
  await see(first.success);
  await back();
  expect(onTheClimb()).toBe(false);
  await see(/leave the lesson\?/i);
  await press(/^leave$/i);
  await pass(1000);
  expect(onTheClimb()).toBe(true);
  expect(useProgress.getState().session).toBeNull();
});

test('at the door it goes back to the climb, and in a fight it asks, because leaving counts as a fall', async () => {
  await openApp({ lessons: { 1: AT_DOOR }, tempi: 45 });
  await openSquare(1);
  await see(boss.name);
  await back();
  expect(onTheClimb()).toBe(true);

  await openSquare(1);
  await breakTheSeal(boss);
  await back();
  expect(onTheClimb()).toBe(false);
  expect(useProgress.getState().totalFalls).toBe(0);
  await press(/^leave$/i);
  await pass(1000);
  expect(onTheClimb()).toBe(true);
  expect(useProgress.getState()).toMatchObject({ totalFalls: 1, dropped: { lesson: 1, amount: 45 } });
});

test('from the results it goes to the climb, never back into the fight', async () => {
  await openApp({ lessons: { 1: AT_DOOR } });
  await openSquare(1);
  await breakTheSeal(boss);
  for (const round of boss.rounds.slice(0, -1)) await winRound(round);
  await finishOff(boss.rounds.at(-1)!, boss);
  await see(/stars/i);
  expect(await back()).toBe(true);
  expect(onTheClimb()).toBe(true);
  expect(await back()).toBe(false);
}, 30_000);
