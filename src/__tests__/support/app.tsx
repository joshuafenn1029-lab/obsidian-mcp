/** The whole app, opened and used the way a person does: by what is written on the screen, never by what is behind it. */
import { act, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Chess, type Color, type Square } from 'chess.js';
import App from '../../../App';
import { lessonMeta } from '../../data/curriculum';
import { useProgress } from '../../progression';
import { achievesGoal, matingMoves } from '../../rules';
import { WORLD_ORDER } from '../../theme/worlds';
import type { BossBattle, BossRound, DuelStep, LessonStep, PuzzleStep, StoryStep } from '../../types/lesson';
import type { LessonRecord, SavedGame, Settings } from '../../types/progress';
import { MONDAY_NOON, setClock } from './phone';

jest.mock('../../data/lessons/registry', () => require('./stand-ins'));

export type Task = Exclude<LessonStep, StoryStep> | BossRound;

/** Long enough for the longest line to be spoken, letter by letter. */
const PATIENCE = { timeout: 12_000 };

export const FINISHED: LessonRecord = { stars: 3, clears: 1, atDoor: false, doorStars: 0, falls: 0 };
export const AT_DOOR: LessonRecord = { stars: 0, clears: 0, atDoor: true, doorStars: 3, falls: 0 };

/** React and the libraries say so when something is wrong. Nobody should have to notice that by accident. */
const complaints = [jest.spyOn(console, 'error'), jest.spyOn(console, 'warn')];
afterEach(() => {
  const heard = complaints.flatMap((spy) => spy.mock.calls.map((words) => words.map(String).join(' ').slice(0, 300)));
  complaints.forEach((spy) => spy.mockClear());
  expect(heard).toEqual([]);
});

/** What a new player gets. */
export const LIVELY: Settings = { sound: true, haptics: true, timers: true, calm: false };
/** Without motion time passes many times faster, so tests that are not about motion play like this. */
export const CALM: Settings = { ...LIVELY, calm: true };

/** Opens the app on a phone that already holds this much of a game. Calm, and with every world's arrival seen, unless told otherwise. */
export async function openApp(saved: Partial<SavedGame> = {}): Promise<void> {
  setClock(MONDAY_NOON);
  await waitFor(() => expect(useProgress.getState().ready).toBe(true));
  useProgress.getState().reset();
  useProgress.setState({ arrivals: WORLD_ORDER, settings: CALM, ...saved });
  await render(<App />);
  await screen.findByRole('tab', { name: 'Climb' });
}

/** Lets time pass on screen, in steps short enough for one thing to lead to another. */
export async function pass(ms: number, step = 100): Promise<void> {
  for (let left = ms; left > 0; left -= step) await act(() => jest.advanceTimersByTimeAsync(Math.min(step, left)));
}

/** Is this being shown, or read out? Part of a longer text counts. */
export const shows = (text: string | RegExp): boolean =>
  screen.queryAllByText(text, { exact: false }).length + screen.queryAllByLabelText(text, { exact: false }).length > 0;

export const see = (text: string | RegExp): Promise<void> => waitFor(() => {
  if (!shows(text)) throw new Error(`Nothing on the screen says ${String(text)}`);
}, PATIENCE);

export const button = (name: string | RegExp) => screen.queryAllByRole('button', { name, disabled: false })[0];

export async function press(name: string | RegExp): Promise<void> {
  await waitFor(() => screen.getAllByRole('button', { name, disabled: false }), PATIENCE);
  await userEvent.press(button(name)!);
}

export async function openTab(name: 'Climb' | 'Spar' | 'Shop' | 'You'): Promise<void> {
  await userEvent.press(await screen.findByRole('tab', { name }));
}

export const onTheClimb = () => screen.queryByRole('tab', { name: 'Climb', selected: true }) !== null;

const START = /^(start|practise|to the door)/i;

/** Taps a square of the climb, and starts if it asks first. */
export async function openSquare(number: number): Promise<void> {
  await press(new RegExp(lessonMeta(number)!.title));
  await pass(500);
  if (onTheClimb() && button(START)) await press(START);
}

/** On with the story: the button that is there when nothing else is asked. */
export const goOn = () => press(/^(continue|next|go on|onward)/i);

// ---------------------------------------------------------------- the chessboard

const PIECES = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' } as const;

export const boardSquare = (name: string) => screen.getByLabelText(new RegExp(`^${name}\\b`));

/** The position as a blind player hears it: "e4, white pawn", and so on for every square. */
export function positionOnBoard(turn: Color): string {
  const chess = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', { skipValidation: true });
  for (const { props } of screen.getAllByLabelText(/^[a-h][1-8]\b/)) {
    const label = String(props.accessibilityLabel);
    const [, color, piece] = /\b(white|black) (king|queen|rook|bishop|knight|pawn)\b/i.exec(label.toLowerCase()) ?? [];
    if (piece) chess.put({ type: PIECES[piece as keyof typeof PIECES], color: color === 'white' ? 'w' : 'b' }, label.slice(0, 2) as Square);
  }
  return chess.fen().replace(' w ', ` ${turn} `);
}

/** Fingers go through a native gesture, so the squares are pressed the way a screen reader presses them. */
export const tapSquare = (name: string) => userEvent.accessibilityAction(boardSquare(name), 'activate');

export async function move(uci: string): Promise<void> {
  await tapSquare(uci.slice(0, 2));
  await tapSquare(uci.slice(2, 4));
  const promotion = Object.entries(PIECES).find(([, letter]) => letter === uci[4])?.[0];
  if (promotion) await press(new RegExp(promotion, 'i'));
  await pass(400);
}

/** The moves the player makes in a line; the replies come by themselves. */
async function playLine({ line, board }: PuzzleStep): Promise<void> {
  const chess = new Chess(board.fen);
  for (const { by, uci } of line) {
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (by === 'player') await move(uci);
    else await waitFor(() => expect(positionOnBoard('w').split(' ')[0]).toBe(chess.fen().split(' ')[0]), PATIENCE);
  }
}

/** Mates the bot, whatever it plays. */
async function playDuel({ board, maxMoves, success }: DuelStep): Promise<void> {
  const player = new Chess(board.fen).turn();
  for (let left = maxMoves; left > 0 && !shows(success); left--) {
    const position = positionOnBoard(player);
    const best = [1, 2, 3].map((moves) => matingMoves(position, moves).moves[0]).find((uci) => uci !== undefined);
    if (!best) throw new Error(`No quick mate in ${position}`);
    await move(best);
    const waiting = positionOnBoard(player);
    for (let slices = 0; slices < 50 && !shows(success) && positionOnBoard(player) === waiting; slices++) await pass(200);
  }
}

/** Answers a step, the way it is written in the lesson. */
export async function answer(step: Task): Promise<void> {
  switch (step.type) {
    case 'puzzle':
      return playLine(step);
    case 'duel':
      return playDuel(step);
    case 'tap':
      for (const square of step.answer) await tapSquare(square);
      return press(/^check/i);
    case 'collect':
      for (const uci of step.route) await move(uci);
      return;
    case 'quiz':
      return press(step.options.find((option) => option.correct)!.text);
  }
}

/** Gets a step wrong in the first way the lesson has a reply for, and returns that reply. */
export async function blunder(step: Task): Promise<string> {
  if (step.type === 'puzzle') {
    const [wrong] = step.wrongMoves;
    await move(wrong!.uci);
    return wrong!.text;
  }
  if (step.type === 'tap' && step.wrongSquares?.[0]) {
    await tapSquare(step.wrongSquares[0].square);
    await press(/^check/i);
    return step.wrongSquares[0].text;
  }
  if (step.type === 'quiz') {
    const wrong = step.options.find((option) => !option.correct)!;
    await press(wrong.text);
    return wrong.reply;
  }
  throw new Error(`No written mistake for ${step.id}`);
}

/** A mistake the lesson has no reply for. */
export async function surpriseBlunder({ board, line, alsoGood = [], wrongMoves, goal }: PuzzleStep): Promise<void> {
  const known = [line[0]!.uci, ...alsoGood, ...wrongMoves.map((wrong) => wrong.uci)];
  const surprise = new Chess(board.fen).moves({ verbose: true }).find(({ lan }) => !known.includes(lan) && !achievesGoal(board.fen, lan, goal).ok);
  await move(surprise!.lan);
}

// ---------------------------------------------------------------- the boss

/** Lets everybody finish. The first tap completes a line, the next one goes on. Returns what was said. */
export async function hearOut(): Promise<string[]> {
  const speaking = () => screen.queryAllByHintText(/^(next line|fight|fight on|go on)$/i)[0];
  const heard = new Set<string>();
  for (let line = speaking(); line; line = speaking()) {
    heard.add(String(line.props.accessibilityLabel));
    await userEvent.press(line);
    await pass(200);
  }
  return [...heard];
}

/** Reads what the boss and the coach have to say about an answer, and goes on. */
async function acknowledge(text: string): Promise<void> {
  await see(text);
  await pass(600);
  if (button(text)) await press(text);
}

/** From the door to the first round, past everything that is said in between. */
export async function breakTheSeal(boss: BossBattle): Promise<string[]> {
  await press(/break the seal/i);
  await pass(2000);
  const heard = await hearOut();
  await see(boss.rounds[0]!.prompt);
  return heard;
}

export async function winRound(round: BossRound): Promise<void> {
  await see(round.prompt);
  await answer(round);
  await acknowledge(round.success);
}

/** One mistake, and the blow that follows. */
export async function loseRound(round: BossRound): Promise<void> {
  await see(round.prompt);
  await acknowledge(await blunder(round));
}

/** Three mistakes in a row, from full health. */
export async function fallDown(round: BossRound): Promise<void> {
  await loseRound(round);
  await loseRound(round);
  await see(round.prompt);
  await blunder(round);
  await see(/you were toppled/i);
  await pass(4000);
}

/** The last blow, the last words, and on to the results. */
export async function finishOff(round: BossRound, boss: BossBattle): Promise<void> {
  await see(round.prompt);
  await answer(round);
  await see(boss.victory[0]!.text);
  await hearOut();
  await see(/, toppled/i);
  await pass(4000);
}

const reads = (name: RegExp) => screen.getByLabelText(name).props;
/** Out of 100. */
export const bossHealth = (): number => reads(/^health of/i).accessibilityValue.now as number;
/** Out of 5. */
export const myHealth = (): number => Number(/(\d) of 5/.exec(String(reads(/^your health/i).accessibilityLabel))?.[1]);
