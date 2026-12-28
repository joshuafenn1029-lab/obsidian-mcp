/** Free games against the bots. */
import './support/undrawn';
import { screen, userEvent } from '@testing-library/react-native';
import { button, move, openApp, openTab, pass, positionOnBoard, press, see } from './support/app';
import { BOTS, type GameOptions } from '../engine';
import { useProgress } from '../progression';

/** A real game against the real bot, but it can start one move before the end. */
const ONE_MOVE_LEFT = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
let mockStart: string | undefined;

jest.mock('../engine', () => {
  const engine = jest.requireActual<typeof import('../engine')>('../engine');
  return { ...engine, useGame: (options: GameOptions) => engine.useGame({ fen: mockStart, ...options }) };
});

const bot = BOTS[0]!;
const lineup = () => screen.queryAllByRole('radio', { name: new RegExp(bot.name) }).length > 0;

async function sitDown() {
  await openTab('Spar');
  await press(new RegExp(`^play ${bot.name}`, 'i'));
  await pass(500);
}

beforeEach(() => {
  mockStart = undefined;
});

test('every bot can be challenged, and says hello first', async () => {
  await openApp();
  await openTab('Spar');
  expect(BOTS.length).toBeGreaterThan(0);
  for (const { name, title, hello } of BOTS) {
    await userEvent.press(screen.getByRole('radio', { name: new RegExp(name) }));
    await see(title);
    await see(hello);
    expect(button(new RegExp(`^play ${name}`, 'i'))).toBeDefined();
  }
});

test('the bot answers a move, and both can be taken back', async () => {
  await openApp();
  await sitDown();
  const before = positionOnBoard('w');
  await move('e2e4');
  const mine = positionOnBoard('w');
  expect(mine).not.toBe(before);
  await pass(12_000);
  expect(positionOnBoard('w')).not.toBe(mine);
  await press(/undo/i);
  await pass(1000);
  expect(positionOnBoard('w')).toBe(before);
});

test('winning pays, is counted, and keeps the lantern burning', async () => {
  mockStart = ONE_MOVE_LEFT;
  await openApp();
  await sitDown();
  await move('a1a8');
  await see(/checkmate/i);
  await see(bot.concede);
  const { tempi, xp, sparWins, streak } = useProgress.getState();
  expect(sparWins).toEqual({ [bot.id]: 1 });
  expect(streak.nights).toBe(1);
  expect(tempi).toBeGreaterThan(0);
  await see(new RegExp(`${xp} XP and ${tempi} tempi`));
});

test('a game can be given up', async () => {
  await openApp();
  await sitDown();
  await press(/^resign/i);
  await press(/^resign/i);
  await see(bot.gloat);
  await press(/^choose/i);
  await pass(500);
  expect(lineup()).toBe(true);
  expect(useProgress.getState()).toMatchObject({ sparWins: {}, tempi: 0 });
});
