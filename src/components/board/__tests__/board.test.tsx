import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Chess, type Square } from 'chess.js';
import { Profiler, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { ChessBoard, type BoardMove, type ChessBoardProps } from '..';
import { juice } from '../../../audio';
import { useProgress } from '../../../progression';
import { colOf, measureBoard, rowOf, squareIndex } from '../geometry';

jest.mock('../../../audio', () => ({ juice: jest.fn(), preloadAudio: async () => {} }));

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const SIZE = 358;
const { cell } = measureBoard(SIZE);
const sounds = jest.mocked(juice);
const onMove = jest.fn<boolean, [BoardMove]>();

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  onMove.mockReturnValue(true);
});
afterEach(() => jest.useRealTimers());

const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const wrap = (props: Partial<ChessBoardProps>) => (
  <GestureHandlerRootView><ChessBoard fen={START} size={SIZE} mode="move" onMove={onMove} {...props} /></GestureHandlerRootView>
);
const show = (props: Partial<ChessBoardProps> = {}) => render(wrap(props));

/** A board on a screen that keeps score, like the ones in the app. */
function Game({ start = START, accepts = () => true, ...rest }: Partial<ChessBoardProps> & { start?: string; accepts?: (move: BoardMove) => boolean }) {
  const [fen, setFen] = useState(start);
  return wrap({
    orientation: 'w',
    ...rest,
    fen,
    onMove: (move) => {
      onMove(move);
      if (!accepts(move)) return false;
      const chess = new Chess(fen);
      chess.move(move.san);
      setFen(chess.fen());
      return true;
    },
  });
}

const label = (square: string): string => screen.getByLabelText(new RegExp(`^${square}\\b`)).props.accessibilityLabel as string;
const activate = (square: string) => userEvent.accessibilityAction(screen.getByLabelText(new RegExp(`^${square}\\b`)), 'activate');

/** A finger on the glass. Points are in the board's own coordinates, White at the bottom. */
const point = (square: Square) => ({ x: (colOf(squareIndex(square), false) + 0.5) * cell, y: (rowOf(squareIndex(square), false) + 0.5) * cell, pointerType: 0 });
async function drag(from: Square, to: Square | { x: number; y: number }, ending: 'end' | 'cancel' = 'end') {
  const finger = createGestureController('board');
  const target = typeof to === 'string' ? point(to) : { ...to, pointerType: 0 };
  await act(async () => {
    finger.begin(point(from));
    finger.activate(point(from));
    finger.update({ ...point(from), y: point(from).y - 10 });
    finger.update(target);
  });
  await act(async () => finger[ending](target));
  await pass(600);
}
/** On a phone a tap that never moves is reported as a gesture that failed to start. */
async function tap(square: Square) {
  const finger = createGestureController('board');
  await act(async () => finger.begin(point(square)));
  await act(async () => finger.fail(point(square)));
  await pass(50);
}

describe('reading the board without seeing it', () => {
  test('every square is there, in reading order, with what stands on it', async () => {
    await show();
    const labels = screen.getAllByRole('button').map((square) => square.props.accessibilityLabel as string);
    expect(labels).toHaveLength(64);
    expect(labels[0]).toBe('a8, black rook');
    expect(labels[63]).toBe('h1, white rook');
    expect(label('e4')).toBe('e4, empty');
  });

  test('from the black side it reads from h1', async () => {
    await show({ orientation: 'b' });
    expect(screen.getAllByRole('button')[0]!.props.accessibilityLabel).toBe('h1, white rook');
  });

  test('without an orientation the side to move sits at the bottom, and stays there', async () => {
    const black = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    await show({ fen: black });
    await screen.rerender(wrap({ fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2' }));
    expect(screen.getAllByRole('button')[0]!.props.accessibilityLabel).toMatch(/^h1/);
  });

  test('says where a picked-up piece may go, what it may take, and when a king is in check', async () => {
    await show({ fen: '4k3/8/8/3p4/4P3/8/8/4K2r w - - 0 1' });
    expect(label('e1')).toBe('e1, white king, in check');
    await show({ fen: '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1' });
    await activate('e4');
    expect(screen.getByLabelText(/^e4\b/).props['aria-selected'] ?? screen.getByLabelText(/^e4\b/).props.accessibilityState?.selected).toBe(true);
    expect(label('e5')).toBe('e5, empty, can move here');
    expect(label('d5')).toBe('d5, black pawn, can be captured');
  });

  test('keeps the legal squares to itself when told to', async () => {
    await show({ showLegal: false });
    await activate('e2');
    expect(label('e4')).toBe('e4, empty');
    await activate('e4');
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  test('stars, hints and verdicts are said too', async () => {
    await show({ mode: 'tap', stars: ['a3'], glow: ['b3'], selected: ['c3', 'd3'], verdicts: { c3: 'right', d3: 'wrong', e3: 'missed' } });
    expect(['a3', 'b3', 'c3', 'd3', 'e3'].map(label)).toEqual(['a3, empty, star', 'b3, empty, hint', 'c3, empty, correct', 'd3, empty, wrong', 'e3, empty, missed']);
  });

  test('a board to look at has no buttons', async () => {
    await show({ mode: 'view' });
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(label('e2')).toBe('e2, white pawn');
  });
});

describe('playing', () => {
  test('two presses make a move, and the screen hears everything about it', async () => {
    await show({ fen: '4k3/3p4/8/1B6/8/8/8/4K3 w - - 0 1' });
    await activate('b5');
    await activate('d7');
    expect(onMove.mock.calls).toEqual([[{ from: 'b5', to: 'd7', san: 'Bxd7+', uci: 'b5d7', captured: 'p', givesCheck: true }]]);
    expect(sounds.mock.calls.flat()).toEqual(['pickup', 'check']);
  });

  test('an accepted move stays put, and nothing else moves until its position arrives', async () => {
    await show();
    await activate('e2');
    await activate('e4');
    expect([label('e4'), label('e2')]).toEqual(['e4, white pawn', 'e2, empty']);
    await activate('d2');
    await activate('d4');
    expect(onMove).toHaveBeenCalledTimes(1);
    await screen.rerender(wrap({ fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2' }));
    await activate('d2');
    await activate('d4');
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  test('a refused move goes home, makes no sound of its own, and can be tried again', async () => {
    onMove.mockReturnValue(false);
    await show();
    await activate('e2');
    await activate('e4');
    expect([label('e4'), label('e2')]).toEqual(['e4, empty', 'e2, white pawn']);
    expect(sounds.mock.calls.flat()).toEqual(['pickup']);
    await activate('e2');
    await activate('e3');
    expect(onMove.mock.calls.map(([move]) => move.san)).toEqual(['e4', 'e3']);
  });

  test('pressing the piece again puts it down, another piece takes over, an empty square lets go', async () => {
    await show();
    await activate('e2');
    await activate('e2');
    expect(label('e4')).toBe('e4, empty');
    await activate('e2');
    await activate('g1');
    expect([label('e4'), label('f3')]).toEqual(['e4, empty', 'f3, empty, can move here']);
    await activate('h5');
    expect(label('f3')).toBe('f3, empty');
    expect(onMove).not.toHaveBeenCalled();
  });

  test('only the side to move may be picked up, and only one piece when it says so', async () => {
    await show();
    await activate('e7');
    expect(label('e5')).toBe('e5, empty');
    await show({ onlyPiece: 'g1' });
    await activate('e2');
    expect(label('e4')).toBe('e4, empty');
    await activate('g1');
    expect(label('f3')).toBe('f3, empty, can move here');
  });

  test('a disabled board ignores everything', async () => {
    await show({ disabled: true });
    await tap('e2');
    await drag('e2', 'e4');
    expect(onMove).not.toHaveBeenCalled();
    expect(sounds).not.toHaveBeenCalled();
  });

  test('the other side answers by a new position, with the right sound', async () => {
    await show();
    await screen.rerender(wrap({ fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1' }));
    await screen.rerender(wrap({ fen: 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2' }));
    await screen.rerender(wrap({ fen: 'rnbqkbnr/ppp1pppp/8/1B1P4/8/8/PPPP1PPP/RNBQK1NR b KQkq - 0 2' }));
    expect(sounds.mock.calls.flat()).toEqual(['move', 'capture', 'check']);
  });

  test('a whole new position arrives without a sound', async () => {
    await show();
    await screen.rerender(wrap({ fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1' }));
    expect(label('d1')).toBe('d1, white rook');
    expect(sounds).not.toHaveBeenCalled();
  });
});

describe('fingers', () => {
  test('tap, then tap', async () => {
    await render(<Game />);
    await tap('g1');
    expect(label('f3')).toBe('f3, empty, can move here');
    await tap('f3');
    expect(onMove.mock.calls[0]![0].san).toBe('Nf3');
    expect(label('f3')).toBe('f3, white knight');
  });

  test('drag and drop, for both sides in turn', async () => {
    await render(<Game />);
    await drag('e2', 'e4');
    await drag('d7', 'd5');
    await drag('e4', 'd5');
    expect(onMove.mock.calls.map(([move]) => move.san)).toEqual(['e4', 'd5', 'exd5']);
    expect(sounds.mock.calls.flat()).toEqual(['pickup', 'move', 'pickup', 'move', 'pickup', 'capture']);
  });

  test('carrying a piece across the board renders nothing', async () => {
    const onRender = jest.fn();
    await render(<Profiler id="board" onRender={onRender}>{wrap({})}</Profiler>);
    const finger = createGestureController('board');
    await act(async () => {
      finger.begin(point('g1'));
      finger.activate(point('g1'));
    });
    onRender.mockClear();
    for (const square of ['g2', 'g3', 'f3', 'e4', 'd5', 'c6'] as const) await act(async () => finger.update(point(square)));
    expect(onRender).not.toHaveBeenCalled();
  });

  test('dropping somewhere illegal, off the board, or losing the finger plays nothing', async () => {
    await render(<Game />);
    await drag('e2', 'e5');
    await drag('e2', { x: 100, y: 900 });
    await drag('e2', 'e4', 'cancel');
    expect(onMove).not.toHaveBeenCalled();
    expect(label('e2')).toBe('e2, white pawn');
  });

  test('a finger that slides from one empty square to the next has not tapped either', async () => {
    const onSquarePress = jest.fn();
    await show({ mode: 'tap', onSquarePress });
    await drag('e4', 'd4');
    expect(onSquarePress).not.toHaveBeenCalled();
    await tap('d4');
    expect(onSquarePress.mock.calls).toEqual([['d4']]);
  });

  test('when the position changes under a finger, the piece in hand is let go', async () => {
    const reply = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    await show({ fen: 'rnbqkbnr/pppp1ppp/8/4p3/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 2' });
    const finger = createGestureController('board');
    await act(async () => {
      finger.begin(point('g1'));
      finger.activate(point('g1'));
      finger.update(point('f3'));
    });
    await screen.rerender(wrap({ fen: reply }));
    await act(async () => finger.end(point('f3')));
    await pass(400);
    expect(onMove).not.toHaveBeenCalled();
    expect(label('g1')).toBe('g1, white knight');
  });
});

describe('promotion', () => {
  const fen = '1n5k/P7/8/8/8/8/8/K7 w - - 0 1';

  test('asks first, then reports the choice', async () => {
    await show({ fen });
    await drag('a7', 'b8');
    expect(onMove).not.toHaveBeenCalled();
    await userEvent.press(screen.getByRole('button', { name: 'Promote to knight' }));
    expect(onMove.mock.calls[0]![0]).toMatchObject({ uci: 'a7b8n', san: 'axb8=N', captured: 'n' });
    expect(label('b8')).toBe('b8, white knight');
  });

  test('hides the board behind the question', async () => {
    await show({ fen: '3q3k/1P6/8/8/8/8/8/K7 w - - 0 1' });
    await activate('b7');
    await activate('b8');
    expect(screen.getAllByRole('button', { name: /queen/i }).map((button) => button.props.accessibilityLabel)).toEqual(['Promote to queen']);
  });

  test('can be taken back', async () => {
    await show({ fen });
    await activate('a7');
    await activate('a8');
    await userEvent.press(screen.getByRole('button', { name: 'Cancel promotion' }));
    await pass(400);
    expect(onMove).not.toHaveBeenCalled();
    expect(label('a7')).toBe('a7, white pawn');
    await activate('a7');
    expect(label('a8')).toBe('a8, empty, can move here');
  });

  test('a new position closes the question', async () => {
    await show({ fen });
    await activate('a7');
    await activate('a8');
    await screen.rerender(wrap({ fen: START }));
    expect(screen.queryByRole('button', { name: /promote/i })).toBeNull();
  });
});

describe('calm', () => {
  afterEach(() => act(() => useProgress.getState().set('calm', false)));

  test('everything still works when nothing may move', async () => {
    await act(() => useProgress.getState().set('calm', true));
    await render(<Game accepts={(move) => move.san !== 'e4'} start={START} />);
    await drag('e2', 'e4');
    expect(label('e2')).toBe('e2, white pawn');
    await drag('e2', 'e3');
    expect(label('e3')).toBe('e3, white pawn');
  });
});

test('closing the screen in the middle of an animation is safe', async () => {
  await render(<Game accepts={() => false} />);
  await activate('e2');
  await activate('e4');
  await screen.unmount();
  await pass(1000);
});
