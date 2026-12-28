/** Opening the app for real: the save is read first, the climb follows, and no lesson is touched until it is wanted. */
import type { ReactElement } from 'react';
import { MONDAY_NOON, openGame, readStorage, setClock, wait } from './support/phone';
import { CURRICULUM } from '../data/curriculum';

type Library = typeof import('@testing-library/react-native');

let library: Library;

/** Starts the app in a fresh copy of every module, on a phone with this much in storage. */
async function launch(saved: [string, string][] = []): Promise<Library> {
  await openGame(saved);
  // The usual entry point wants to be loaded before the first test, and every launch needs its own.
  library = require('@testing-library/react-native/pure') as Library;
  expect.extend(require('@testing-library/react-native/matchers') as Parameters<typeof expect.extend>[0]);
  const { default: App } = require('../../App') as { default: () => ReactElement };
  await library.render(<App />);
  return library;
}

const lessonFiles = () => Object.keys(require.cache).filter((file) => /lesson[^/]*\.json$/.test(file));
const title = (number: number) => new RegExp(CURRICULUM[number - 1]!.title);

beforeEach(() => setClock(MONDAY_NOON));
afterEach(() => library.cleanup());

test('a new phone opens on the climb without reading a single lesson', async () => {
  const { screen, userEvent } = await launch();
  await screen.findByRole('tab', { name: 'Climb', selected: true }, { timeout: 5000 });
  for (const name of ['Spar', 'Shop', 'You', 'Climb']) {
    await userEvent.press(screen.getByRole('tab', { name }));
    expect(screen.getByRole('tab', { name })).toBeSelected();
  }
  expect(lessonFiles()).toEqual([]);
});

test('a saved game opens where the player left it', async () => {
  const game = await openGame();
  const { begin, solve, reachDoor, winBoss, markArrival } = game.useProgress.getState();
  markArrival('beginner-dungeon');
  begin(1);
  for (let step = 0; step < 5; step++) solve({ difficulty: 1, firstTry: true, hintsUsed: 0 });
  reachDoor();
  winBoss(0);
  await wait(1000);

  const { screen } = await launch(await readStorage());
  const done = await screen.findAllByLabelText(title(1), {}, { timeout: 5000 });
  expect(done[0]).toHaveAccessibleName(/3 (of 3 )?stars/i);
  expect(screen.getAllByRole('button', { name: title(2) })[0]).toBeEnabled();
});
