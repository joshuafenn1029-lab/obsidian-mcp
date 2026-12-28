/** Sound and vibration, from the switch on the You screen to the phone itself. */
import './support/undrawn';
import { screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { openApp, openTab, pass } from './support/app';
import { MONDAY_NOON } from './support/phone';

const { AudioPlayer } = globalThis.expo.modules.ExpoAudio as { AudioPlayer: { prototype: { play: () => void } } };
const sounds = jest.spyOn(AudioPlayer.prototype, 'play');
const buzzes = [jest.spyOn(Haptics, 'selectionAsync'), jest.spyOn(Haptics, 'impactAsync')];

/** What the phone did while the player looked around: sounds played, and times it buzzed. */
async function lookAround(): Promise<{ heard: number; felt: number }> {
  [sounds, ...buzzes].forEach((spy) => spy.mockClear());
  await openTab('Shop');
  await pass(1000);
  await openTab('You');
  await pass(1000);
  return { heard: sounds.mock.calls.length, felt: buzzes.reduce((sum, spy) => sum + spy.mock.calls.length, 0) };
}

test('each switch silences its own half', async () => {
  await openApp();
  await openTab('You');
  const usual = await lookAround();
  expect(usual.heard).toBeGreaterThan(0);
  expect(usual.felt).toBeGreaterThan(0);

  await userEvent.press(screen.getByRole('switch', { name: /sound/i }));
  await pass(1000);
  expect(await lookAround()).toEqual({ heard: 0, felt: usual.felt });

  await userEvent.press(screen.getByRole('switch', { name: /haptic|vibrat/i }));
  await pass(1000);
  expect(await lookAround()).toEqual({ heard: 0, felt: 0 });
});

test('setting the clock back an hour does not make the phone go silent', async () => {
  await openApp();
  await lookAround();
  jest.setSystemTime(new Date(MONDAY_NOON.getTime() - 60 * 60_000));
  const { heard, felt } = await lookAround();
  expect(heard).toBeGreaterThan(0);
  expect(felt).toBeGreaterThan(0);
});
