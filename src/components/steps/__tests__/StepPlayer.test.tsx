/** The rules of every kind of step, with a stand-in board that hands its props to the test. */
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Chess, type Square } from 'chess.js';
import sample from '../../../data/fixtures/sample-lesson.json';
import type { Lesson } from '../../../types/lesson';
import type { BoardMove, ChessBoardProps } from '../../board';
import { StepPlayer } from '../StepPlayer';
import type { PlayableStep, StepPlayerProps } from '../types';

let mockBoard: ChessBoardProps;
jest.mock('../../board', () => ({
  ChessBoard: (props: ChessBoardProps) => {
    mockBoard = props;
    return null;
  },
  PieceArt: () => null,
}));

const lesson = sample as unknown as Lesson;
const all = [...lesson.steps, ...lesson.boss.rounds];
const find = <T extends PlayableStep['type']>(type: T, id: string) => all.find((step) => step.type === type && step.id === id) as Extract<PlayableStep, { type: T }>;

const onMistake = jest.fn();
const onSolved = jest.fn();
const onSay = jest.fn();

beforeEach(() => {
  jest.useFakeTimers();
  [onMistake, onSolved, onSay].forEach((spy) => spy.mockClear());
});
afterEach(() => jest.useRealTimers());

const show = (step: PlayableStep, props: Partial<StepPlayerProps> = {}) =>
  render(<StepPlayer step={step} mode="lesson" boardSize={320} onMistake={onMistake} onSolved={onSolved} onSay={onSay} {...props} />);

function asMove(uci: string): BoardMove {
  const move = new Chess(mockBoard.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return { from: move.from, to: move.to, san: move.san, uci, captured: move.captured, givesCheck: /[+#]/.test(move.san) };
}

async function play(uci: string): Promise<boolean | undefined> {
  let accepted: boolean | undefined;
  await act(() => {
    accepted = mockBoard.onMove?.(asMove(uci));
  });
  return accepted;
}
const tap = (square: Square) => act(() => mockBoard.onSquarePress?.(square));
const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const press = (name: string | RegExp) => userEvent.press(screen.getByRole('button', { name }));

describe('puzzle', () => {
  const single = find('puzzle', 'p1');
  const line = find('puzzle', 'p2');

  test('the right move solves it and stays on the board', async () => {
    await show(single);
    expect(await play('d3h7')).toBe(true);
    expect(onSolved).toHaveBeenCalledWith({ firstTry: true, hintsUsed: 0, text: single.success });
    expect(mockBoard.fen).toContain('5ppQ');
    expect(mockBoard.disabled).toBe(true);
  });

  test('a mistake is refused, answered with its own reply, and can be tried again', async () => {
    await show(single);
    expect(await play('d3d8')).toBe(false);
    expect(onMistake).toHaveBeenCalledWith(expect.objectContaining({ text: single.wrongMoves[0]!.text }));
    expect(mockBoard.fen).toBe(single.board.fen);
    expect(await play('d3h7')).toBe(true);
    expect(onSolved).toHaveBeenCalledWith(expect.objectContaining({ firstTry: false }));
  });

  test('in a line the other side answers by itself, then the next question is asked', async () => {
    await show(line);
    await play('d2d8');
    expect(onSay).toHaveBeenCalledWith('Knock, knock.');
    expect(mockBoard.disabled).toBe(true);
    expect(onSolved).not.toHaveBeenCalled();
    await pass(1000);
    expect(mockBoard.fen.split(' ')[0]).toBe('3r2k1/5ppp/8/8/8/8/5PPP/3R2K1');
    expect(mockBoard.lastMove).toEqual({ from: 'c8', to: 'd8' });
    expect(screen.getByText(line.line[2]!.ask!)).toBeOnTheScreen();
    await play('d1d8');
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  test('a mistake halfway down a line keeps the place', async () => {
    await show(line);
    await play('d2d8');
    await pass(1000);
    const here = mockBoard.fen;
    expect(await play('g1f1')).toBe(false);
    expect(mockBoard.fen).toBe(here);
    expect(onMistake).toHaveBeenCalledTimes(1);
  });

  test('nothing happens while it is paused', async () => {
    await show(single, { paused: true });
    expect(await play('d3h7')).toBe(false);
    expect(onSolved).not.toHaveBeenCalled();
  });

  test('while a mistake is being talked about, a move simply carries on', async () => {
    const onResume = jest.fn();
    await show(single, { reviewing: true, onResume });
    expect(await play('d3h7')).toBe(true);
    expect(onResume).toHaveBeenCalled();
    expect(onSolved).toHaveBeenCalled();
  });
});

describe('hints', () => {
  const step = find('puzzle', 'p1');

  test('come one at a time: a chalk note first, then advice, and at the end a square lights up', async () => {
    await show(step);
    await press('Show a hint');
    expect(screen.getByLabelText(`Chalk note on the wall: ${step.hints[0]}`)).toBeOnTheScreen();
    expect(screen.queryByText(step.hints[1]!)).toBeNull();
    expect(mockBoard.glow).toBeUndefined();
    await press('Show another hint');
    await press('Show another hint');
    expect(mockBoard.glow).toEqual(['d3']);
    expect(screen.getByRole('button', { name: 'Show another hint' })).toBeDisabled();
    await play('d3h7');
    expect(onSolved).toHaveBeenCalledWith(expect.objectContaining({ firstTry: true, hintsUsed: 3 }));
  });

  test('a boss gives none, except a free one on the floor after enough falls', async () => {
    const view = await show(find('puzzle', 'boss-1'), { mode: 'boss' });
    expect(screen.queryByRole('button', { name: /hint/i })).toBeNull();
    await view.unmount();
    await show(find('puzzle', 'boss-1'), { mode: 'boss', chalk: true });
    expect(screen.getByLabelText(/^Chalk note on the floor/)).toBeOnTheScreen();
    await play('c7h2');
    expect(onSolved).toHaveBeenCalledWith(expect.objectContaining({ hintsUsed: 0 }));
  });
});

describe('tap', () => {
  const step = find('tap', 't1');

  test('needs every square and nothing else', async () => {
    await show(step);
    expect(screen.getByRole('button', { name: /^check/i })).toBeDisabled();
    await tap('f6');
    await tap('g8');
    await tap('e5');
    await tap('e5');
    expect(mockBoard.selected).toEqual(['f6', 'g8']);
    await press(/^check 2 squares/i);
    expect(onSolved).toHaveBeenCalledWith(expect.objectContaining({ firstTry: true }));
    expect(mockBoard.verdicts).toEqual({ f6: 'right', g8: 'right' });
  });

  test('shows what was right, wrong and missed, and keeps the good squares for the next try', async () => {
    const view = await show(step);
    await tap('f6');
    await tap('f8');
    await press(/^check/i);
    expect(onMistake).toHaveBeenCalledWith({ text: step.wrongSquares![0]!.text, report: undefined });
    expect(mockBoard.verdicts).toEqual({ f6: 'right', f8: 'wrong', g8: 'missed' });

    const props = { step, mode: 'lesson', boardSize: 320, onMistake, onSolved } as const;
    await view.rerender(<StepPlayer {...props} reviewing />);
    await view.rerender(<StepPlayer {...props} />);
    expect(mockBoard.verdicts).toBeUndefined();
    expect(mockBoard.selected).toEqual(['f6']);
  });

  test('missing squares are counted, and a boss does not point at them', async () => {
    await show(step, { mode: 'boss' });
    await tap('f6');
    await press(/^check/i);
    expect(onMistake).toHaveBeenCalledWith(expect.objectContaining({ text: 'Right so far, but one is still missing.' }));
    expect(mockBoard.verdicts).toEqual({ f6: 'right' });
  });
});

describe('collect', () => {
  const step = find('collect', 'c1');

  test('stars disappear as they are taken, and the last one solves it', async () => {
    await show(step);
    for (const [i, uci] of step.route.entries()) {
      expect(screen.getByLabelText(new RegExp(`${step.maxMoves - i} moves? left`))).toBeOnTheScreen();
      expect(mockBoard.onlyPiece).toBe(uci.slice(0, 2));
      expect(await play(uci)).toBe(true);
    }
    expect(mockBoard.stars).toEqual([]);
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  test('running out of moves is a mistake, and the walk starts over', async () => {
    await show(step);
    for (const uci of ['c1d2', 'd2c1', 'c1d2', 'd2c1']) await play(uci);
    expect(onMistake).toHaveBeenCalledWith(expect.objectContaining({ text: step.oops[0] }));
    await pass(1500);
    expect(mockBoard.fen).toBe(step.board.fen);
    expect(mockBoard.stars).toEqual(step.stars);
  });

  test('sneaking onto a watched square gets the piece caught', async () => {
    const sneaky = { ...step, sneak: true, board: { fen: '6k1/8/8/8/4b3/8/8/2B3K1 w - - 0 1' }, stars: ['g5' as Square], maxMoves: 3 };
    await show(sneaky);
    await play('c1h6');
    expect(onMistake).not.toHaveBeenCalled();
    await play('h6f4');
    await play('f4g5');
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  test('a watched square ends the walk at once', async () => {
    const sneaky = { ...step, sneak: true, board: { fen: '6k1/8/8/6p1/8/8/8/2B3K1 w - - 0 1' }, stars: ['a3' as Square], maxMoves: 3 };
    await show(sneaky);
    await play('c1f4');
    expect(onMistake).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining('Caught on f4') }));
  });
});

describe('quiz', () => {
  const step = find('quiz', 'q1');

  test('a wrong answer is crossed out with its reply, and the right one solves it', async () => {
    await show(step);
    const wrong = step.options.find((option) => !option.correct)!;
    await press(wrong.text);
    expect(onMistake).toHaveBeenCalledWith(expect.objectContaining({ text: wrong.reply }));
    expect(screen.getByRole('button', { name: `${wrong.text}, wrong` })).toBeDisabled();
    await press(step.options.find((option) => option.correct)!.text);
    expect(onSolved).toHaveBeenCalledWith(expect.objectContaining({ firstTry: false }));
  });
});

describe('duel', () => {
  const step = find('duel', 'd1');

  test('says how many moves are left', async () => {
    await show(step);
    expect(screen.getByText('10 moves left')).toBeOnTheScreen();
    expect(mockBoard.fen.split(' ')[0]).toBe(step.board.fen.split(' ')[0]);
  });

  test('winning solves it', async () => {
    await show({ ...step, board: { fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1' } });
    await play('a1a8');
    await pass(1000);
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  test('a stalemate is a mistake with the line about draws, and the pieces go back', async () => {
    const fen = '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1';
    await show({ ...step, board: { fen } });
    await play('g1g6');
    await pass(1000);
    expect(onMistake).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringMatching(/^stalemate.*draw/i) }));
    await pass(3000);
    expect(mockBoard.fen.split(' ')[0]).toBe(fen.split(' ')[0]);
  });
});
