/** Level, lantern, records and settings. */
import './support/undrawn';
import { screen, userEvent } from '@testing-library/react-native';
import { FINISHED, LIVELY, onTheClimb, openApp, openSquare, openTab, pass, press, see } from './support/app';
import { levelFor, useProgress } from '../progression';

const toggle = (name: RegExp) => screen.getByRole('switch', { name });

test('shows the level and its title, the nights kept and the falls', async () => {
  const { level, title } = levelFor(450);
  await openApp({ xp: 450, streak: { nights: 4, best: 9, lastDay: '2026-06-01', oil: 1 }, totalFalls: 17, lessons: { 1: FINISHED } });
  await openTab('You');
  await see(new RegExp(`level ${level}\\b`, 'i'));
  await see(title);
  for (const number of [4, 9, 17]) await see(new RegExp(`\\b${number}\\b`));
});

test.each([[/sound/i, 'sound', true], [/haptic|vibrat/i, 'haptics', true], [/timer/i, 'timers', true], [/calm/i, 'calm', false]] as const)(
  'the switch for %p works both ways, and is remembered',
  async (name, key, start) => {
    const expectOn = (on: boolean) => (on ? expect(toggle(name)).toBeChecked() : expect(toggle(name)).not.toBeChecked());
    await openApp({ settings: LIVELY });
    await openTab('You');
    expectOn(start);
    await userEvent.press(toggle(name));
    await pass(300);
    expectOn(!start);
    expect(useProgress.getState().settings[key]).toBe(!start);
    await openTab('Shop');
    await openTab('You');
    await userEvent.press(toggle(name));
    await pass(300);
    expectOn(start);
  },
);

test('starting over asks twice, and then nothing is left', async () => {
  await openApp({ xp: 450, tempi: 90, lessons: { 1: FINISHED } });
  await openTab('You');
  await press(/^start over/i);
  await press(/^start over$/i);
  expect(useProgress.getState().xp).toBe(450);
  await press(/^erase/i);
  await pass(500);
  expect(useProgress.getState()).toMatchObject({ xp: 0, tempi: 0, lessons: {} });
  if (!onTheClimb()) await openTab('Climb');
  await see(/^0 tempi/);
  await openSquare(2);
  expect(onTheClimb()).toBe(true);
});
