/** The climb: what is lit, what is open, and what waits at a door. */
import './support/undrawn';
import { act, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { FINISHED, LIVELY, button, onTheClimb, openApp, openSquare, openTab, pass, press, see, shows } from './support/app';
import { MONDAY_NOON } from './support/phone';
import { standIn } from './support/stand-ins';
import { lessonMeta } from '../data/curriculum';
import { WORLDS } from '../theme/worlds';
import type { StoryStep } from '../types/lesson';

const title = (number: number) => new RegExp(lessonMeta(number)!.title);
const firstLine = (number: number) => (standIn(number).steps[0] as StoryStep).lines[0]!.text;
const undercroft = WORLDS['beginner-dungeon'];

test('a first visit is welcomed to the undercroft, once', async () => {
  await openApp({ arrivals: [], settings: LIVELY });
  await see(undercroft.region);
  await see(undercroft.arrival);
  await pass(8000);
  expect(shows(undercroft.arrival)).toBe(false);
  await openTab('You');
  await openTab('Climb');
  await pass(1000);
  expect(shows(undercroft.arrival)).toBe(false);
});

test('a new player finds the first square open, five hearts and an empty purse', async () => {
  await openApp();
  expect(button(title(1))).toBeDefined();
  await see(/^5 (of 5 )?hearts/i);
  await see(/^0( tempi)?$/i);
  await openSquare(1);
  await see(firstLine(1));
});

test('a square that is not open yet stays shut', async () => {
  await openApp();
  await openSquare(2);
  await pass(1000);
  expect(onTheClimb()).toBe(true);
  expect(shows(firstLine(2))).toBe(false);
});

test('a finished square shows its stars, and the next one is open', async () => {
  await openApp({ lessons: { 1: { ...FINISHED, stars: 2 } }, tempi: 35 });
  expect(screen.getAllByLabelText(title(1))[0]).toHaveAccessibleName(/2 (of 3 )?stars/i);
  await see(/^35( tempi)?$/i);
  await openSquare(2);
  await see(firstLine(2));
});

test('tempi left at a door are shown on its square', async () => {
  await openApp({ lessons: { 1: FINISHED }, dropped: { lesson: 2, amount: 45 } });
  await see(/^45( tempi)?/i);
  await press(title(2));
  await see(/45 tempi/i);
});

test('coming back after days away finds every heart mended and the lantern out', async () => {
  await openApp({ hearts: 1, heartsSince: MONDAY_NOON.getTime(), streak: { nights: 12, best: 12, lastDay: '2026-06-01', oil: 1 } });
  await see(/lantern.*\b12 nights/i);
  await see(/^1 hearts?/i);

  jest.setSystemTime(new Date(2026, 5, 5, 9));
  const watchers = jest.mocked(AppState.addEventListener).mock.calls.filter(([event]) => event === 'change');
  await act(() => watchers.forEach(([, watcher]) => watcher('active')));
  await pass(1500);
  await see(/lantern.*\b0 nights/i);
  await see(/^5 (of 5 )?hearts/i);
});
