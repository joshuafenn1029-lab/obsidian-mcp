import { act, renderHook } from '@testing-library/react-native';
import { useWindup, type WindupProps } from '../useWindup';

const SECOND = 1000;

beforeEach(() => void jest.useFakeTimers());
afterEach(() => void jest.useRealTimers());

async function windup(props: Partial<WindupProps> = {}) {
  const onFull = jest.fn();
  const first: WindupProps = { id: 0, duration: 40 * SECOND, running: true, onFull, ...props };
  const hook = await renderHook((now: WindupProps) => useWindup(now), { initialProps: first });
  return {
    onFull,
    read: () => hook.result.current.read(),
    level: () => hook.result.current.level.get(),
    pass: (seconds: number) => act(async () => void jest.advanceTimersByTime(seconds * SECOND)),
    change: (next: Partial<WindupProps>) => hook.rerender({ ...first, ...next }),
    close: () => hook.unmount(),
  };
}

test('fills in time and strikes once', async () => {
  const w = await windup();
  await w.pass(10);
  expect(w.read()).toBeCloseTo(0.25);
  expect(w.level()).toBeCloseTo(0.25, 1);
  await w.pass(29.9);
  expect(w.onFull).not.toHaveBeenCalled();
  await w.pass(0.2);
  expect(w.onFull).toHaveBeenCalledTimes(1);
  await w.pass(100);
  expect(w.onFull).toHaveBeenCalledTimes(1);
  expect(w.read()).toBe(1);
});

test('stands still while it is held, however long that takes', async () => {
  const w = await windup();
  await w.pass(10);
  await w.change({ running: false });
  await w.pass(600);
  expect(w.read()).toBeCloseTo(0.25);
  expect(w.level()).toBeCloseTo(0.25, 1);
  expect(w.onFull).not.toHaveBeenCalled();
  await w.change({ running: true });
  await w.pass(29.9);
  expect(w.onFull).not.toHaveBeenCalled();
  await w.pass(0.2);
  expect(w.onFull).toHaveBeenCalledTimes(1);
});

test('a hundred short interruptions do not add up to an early strike', async () => {
  const w = await windup();
  for (let i = 0; i < 100; i++) {
    await w.pass(0.3);
    await w.change({ running: false });
    await w.pass(2);
    await w.change({ running: true });
  }
  expect(w.read()).toBeCloseTo(0.75, 2);
  expect(w.onFull).not.toHaveBeenCalled();
});

test('a new wind-up starts from nothing, with its own length', async () => {
  const w = await windup();
  await w.pass(30);
  await w.change({ id: 1, duration: 20 * SECOND });
  expect(w.read()).toBe(0);
  await w.pass(5);
  expect(w.read()).toBeCloseTo(0.25);
  await w.pass(15.1);
  expect(w.onFull).toHaveBeenCalledTimes(1);
});

test('does not start by itself, and does not strike after the screen is gone', async () => {
  const held = await windup({ running: false });
  await held.pass(100);
  expect([held.read(), held.onFull.mock.calls.length]).toEqual([0, 0]);
  const gone = await windup();
  await gone.pass(39);
  await gone.close();
  await gone.pass(39);
  expect(gone.onFull).not.toHaveBeenCalled();
});

test('strikes with the latest news, not the news from when it started', async () => {
  const old = jest.fn();
  const fresh = jest.fn();
  const w = await windup({ onFull: old });
  await w.pass(20);
  await w.change({ onFull: fresh });
  await w.pass(21);
  expect([old.mock.calls.length, fresh.mock.calls.length]).toEqual([0, 1]);
});
