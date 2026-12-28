import { act, render, screen, userEvent } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { useProgress } from '../../../progression';
import { Bar, Beneath, BigMoment, Button, ComboMeter, Confetti, Hearts, IconButton, Sheet, comboStage } from '../..';
import { clockText, minutesText } from '../useHearts';

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const show = (element: ReactElement) => render(<SafeAreaProvider initialMetrics={METRICS}>{element}</SafeAreaProvider>);
const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  jest.useFakeTimers();
  useProgress.setState((s) => ({ settings: { ...s.settings, calm: false } }));
});
afterEach(() => jest.useRealTimers());

test('buttons say their label, or their hint when they have one, and stay quiet when disabled', async () => {
  const press = jest.fn();
  await show(
    <>
      <Button label="Start" onPress={press} />
      <Button label="Hint" hint="Show a hint" onPress={press} />
      <Button label="Not today" disabled onPress={press} />
      <IconButton icon="x" label="Leave" onPress={press} />
    </>,
  );
  for (const name of ['Start', 'Show a hint', 'Leave']) await userEvent.press(screen.getByRole('button', { name }));
  await userEvent.press(screen.getByRole('button', { name: 'Not today' }));
  expect(press).toHaveBeenCalledTimes(3);
});

test('a bar reads as a percentage and survives nonsense', async () => {
  await show(
    <>
      <Bar label="Health" value={0.4} trail />
      <Bar label="Too much" value={7} />
      <Bar label="Nothing" value={Number.NaN} />
    </>,
  );
  const reads = (name: string) => screen.getByRole('progressbar', { name }).props.accessibilityValue.now;
  expect([reads('Health'), reads('Too much'), reads('Nothing')]).toEqual([40, 100, 0]);
});

test('hearts are counted out of five', async () => {
  const view = await show(<Hearts count={5} />);
  expect(screen.getByLabelText('5 of 5 hearts')).toBeOnTheScreen();
  await view.rerender(<SafeAreaProvider initialMetrics={METRICS}><Hearts count={3} /></SafeAreaProvider>);
  await pass(1500);
  expect(screen.getByLabelText('3 of 5 hearts')).toBeOnTheScreen();
});

test('the combo names its multiplier', async () => {
  expect([0, 2, 3, 5, 6, 9, 10, 40].map(comboStage)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  await show(<ComboMeter combo={6} />);
  expect(screen.getByLabelText('6 in a row, XP times 2')).toBeOnTheScreen();
});

describe('a big moment', () => {
  test('ends by itself, once', async () => {
    const done = jest.fn();
    await show(<BigMoment kind="toppled" title="You were toppled" onDone={done} />);
    expect(screen.getByRole('button', { name: 'You were toppled' })).toBeOnTheScreen();
    await pass(1500);
    expect(done).not.toHaveBeenCalled();
    await pass(4000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  test('can be tapped away, and does not end a second time', async () => {
    const done = jest.fn();
    await show(<BigMoment kind="victory" title="Murrow, toppled" subtitle="At last" onDone={done} />);
    const moment = screen.getByRole('button', { name: 'Murrow, toppled. At last' });
    await userEvent.press(moment);
    await userEvent.press(moment);
    await pass(5000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  test('calls whatever is current when it ends', async () => {
    const [early, late] = [jest.fn(), jest.fn()];
    const at = (onDone: () => void) => <SafeAreaProvider initialMetrics={METRICS}><BigMoment kind="phase" title="Zeitnot" onDone={onDone} /></SafeAreaProvider>;
    const view = await render(at(early));
    await view.rerender(at(late));
    await pass(5000);
    expect([early, late].map((spy) => spy.mock.calls.length)).toEqual([0, 1]);
  });
});

test('confetti flies once per run, and never when the player wants calm', async () => {
  const at = (run: number) => <SafeAreaProvider initialMetrics={METRICS}><Confetti run={run} /></SafeAreaProvider>;
  const view = await render(at(0));
  const flying = () => JSON.stringify(view.toJSON()).split('"position":"absolute","left":0,"top":0').length > 10;
  expect(flying()).toBe(false);
  await view.rerender(at(1));
  expect(flying()).toBe(true);
  await pass(4000);
  expect(flying()).toBe(false);
  await act(() => useProgress.getState().set('calm', true));
  await view.rerender(at(2));
  expect(flying()).toBe(false);
});

test('a sheet covers what is under it, and closes from outside', async () => {
  const close = jest.fn();
  const at = (open: boolean) => (
    <GestureHandlerRootView>
      <SafeAreaProvider initialMetrics={METRICS}>
        <Beneath covered={open}><Text>The map</Text></Beneath>
        <Sheet open={open} onClose={close} label="Square"><Text>A square</Text></Sheet>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
  const view = await render(at(false));
  expect(screen.queryByText('A square')).toBeNull();
  await view.rerender(at(true));
  expect(screen.getByText('A square')).toBeOnTheScreen();
  expect(screen.queryByText('The map')).toBeNull();
  await userEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(close).toHaveBeenCalledTimes(1);
});

test('waiting times read naturally', () => {
  expect([0, 999, 61_000, 249_000, 1_200_000].map(clockText)).toEqual(['0:00', '0:01', '1:01', '4:09', '20:00']);
  expect([1000, 60_000, 61_000, 1_199_000].map(minutesText)).toEqual(['1 minute', '1 minute', '2 minutes', '20 minutes']);
});
