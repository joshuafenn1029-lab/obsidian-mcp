import { act, renderHook } from '@testing-library/react-native';
import { StrictMode } from 'react';
import { useGame } from '..';
import type { GameOptions } from '../types';

beforeEach(() => void jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const later = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

test('plays a game with a real bot', async () => {
  const { result } = await renderHook(() => useGame({ level: 1 }));
  await act(async () => expect(result.current.play('e2e4')).toBe(true));
  expect(result.current).toMatchObject({ thinking: true, turn: 'b' });
  await later(1500);
  expect(result.current).toMatchObject({ thinking: false, turn: 'w' });
  expect(result.current.history).toHaveLength(2);
  await act(async () => expect(result.current.undo()).toBe(true));
  expect(result.current.history).toEqual([]);
});

test('keeps its actions the same from render to render, so effects can depend on them', async () => {
  const { result } = await renderHook(() => useGame({ level: 1 }));
  const { play, undo, reset } = result.current;
  await act(async () => void result.current.play('e2e4'));
  expect([result.current.play, result.current.undo, result.current.reset]).toEqual([play, undo, reset]);
});

test('the same options written out again do not disturb a game, other options start a new one', async () => {
  const { result, rerender } = await renderHook((options: GameOptions) => useGame(options), { initialProps: { level: 1 } as GameOptions });
  await act(async () => void result.current.play('e2e4'));
  await rerender({ level: 1 });
  expect(result.current.history).toEqual(['e4']);
  await rerender({ level: 1, fen: '7k/8/8/8/8/8/R7/K7 w - - 0 1' });
  expect(result.current).toMatchObject({ history: [], fen: '7k/8/8/8/8/8/R7/K7 w - - 0 1' });
});

test('closing the screen while the bot thinks is safe, also when React mounts everything twice', async () => {
  const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
  const { result, unmount } = await renderHook(() => useGame({ level: 5, player: 'b' }), { wrapper: StrictMode });
  expect(result.current.thinking).toBe(true);
  await later(1600);
  expect(result.current.history).toHaveLength(1);
  await act(async () => void result.current.play('e7e5'));
  await unmount();
  await jest.advanceTimersByTimeAsync(3000);
  expect(errors).not.toHaveBeenCalled();
  expect(jest.getTimerCount()).toBe(0);
  errors.mockRestore();
});
