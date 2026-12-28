import { act, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, Pressable } from 'react-native';
import { Speech } from '..';
import { useProgress } from '../../progression';

const LINE = 'Never a pawn. Unless it is me, of course.';
const onDone = jest.fn();
const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

/** What can be read right now: letters that are still to come are there, but see-through. */
function visible(): string {
  const read = (node: unknown): string => {
    if (typeof node === 'string') return node;
    const { props, children } = node as { props: { style?: unknown }; children: unknown[] | null };
    if (JSON.stringify(props.style ?? null).includes('"transparent"')) return '';
    return (children ?? []).map(read).join('');
  };
  return read(screen.toJSON()).replace('Sir Pawnsalot', '');
}

beforeEach(() => {
  jest.useFakeTimers();
  onDone.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
  useProgress.getState().set('calm', false);
});

it('says its line letter by letter, taking a breath at the full stop', async () => {
  await render(<Speech text={LINE} onDone={onDone} />);
  expect(visible().length).toBeLessThan(3);
  await wait(130);
  const early = visible().length;
  expect(early).toBeGreaterThan(3);
  expect(early).toBeLessThan('Never a pawn.'.length);
  await wait(250);
  expect(visible()).toBe('Never a pawn.');
  await wait(100);
  expect(visible()).toBe('Never a pawn.');
  expect(onDone).not.toHaveBeenCalled();
  await wait(2000);
  expect(visible()).toBe(LINE);
  expect(onDone).toHaveBeenCalledTimes(1);
});

it('finishes at a tap, once, and then lets taps through', async () => {
  await render(<Speech text={LINE} onDone={onDone} />);
  await wait(60);
  await user.press(screen.getByLabelText(/Never a pawn/));
  expect(visible()).toBe(LINE);
  expect(onDone).toHaveBeenCalledTimes(1);
  const behind = jest.fn();
  await render(<Pressable onPress={behind}><Speech text={LINE} typed={false} /></Pressable>);
  await user.press(screen.getByLabelText(/Never a pawn/));
  expect(behind).toHaveBeenCalledTimes(1);
  await wait(3000);
  expect(onDone).toHaveBeenCalledTimes(1);
});

it('gives a screen reader the whole line from the first moment, and never calls it dimmed', async () => {
  await render(<Speech text={LINE} />);
  const line = screen.getByLabelText(`Sir Pawnsalot: ${LINE}`);
  expect(line).toBeOnTheScreen();
  expect(visible()).not.toBe(LINE);
  await wait(4000);
  expect(line.props.accessibilityState?.disabled).toBeFalsy();
});

it('does not type at all while a screen reader is on', async () => {
  jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockResolvedValueOnce(true);
  await render(<Speech text={LINE} onDone={onDone} />);
  await wait(10);
  expect(visible()).toBe(LINE);
  expect(onDone).toHaveBeenCalledTimes(1);
});

it.each([['calm mode', true, undefined], ['typed={false}', false, false]] as const)('shows it all at once in %s', async (_, calm, typed) => {
  useProgress.getState().set('calm', calm);
  await render(<Speech text={LINE} typed={typed} onDone={onDone} />);
  expect(visible()).toBe(LINE);
  expect(onDone).toHaveBeenCalledTimes(1);
});

it('starts over when the line changes', async () => {
  const { rerender } = await render(<Speech text={LINE} onDone={onDone} />);
  await wait(4000);
  await rerender(<Speech text="A second thought, and a longer one than the first." onDone={onDone} />);
  expect(visible().length).toBeLessThan(5);
  await wait(4000);
  expect(visible()).toBe('A second thought, and a longer one than the first.');
  expect(onDone).toHaveBeenCalledTimes(2);
});

it('says the same words again if they come round again', async () => {
  const { rerender } = await render(<Speech text="Again." onDone={onDone} typed={false} />);
  await rerender(<Speech text="Something else." onDone={onDone} typed={false} />);
  await rerender(<Speech text="Again." onDone={onDone} typed={false} />);
  expect(onDone).toHaveBeenCalledTimes(3);
});

it('names a boss only when told the name', async () => {
  const look = { piece: 'r', skin: 'rust', hat: 'none' } as const;
  const { rerender } = await render(<Speech who="boss" look={look} text="HALT." typed={false} />);
  expect(screen.getByLabelText('HALT.')).toBeOnTheScreen();
  await rerender(<Speech who="boss" name="Warden Onefile" look={look} text="HALT." typed={false} />);
  expect(screen.getByLabelText('Warden Onefile: HALT.')).toBeOnTheScreen();
  expect(screen.getByText('Warden Onefile')).toBeOnTheScreen();
});

it('can leave the portrait to somebody else', async () => {
  const { rerender } = await render(<Speech text={LINE} typed={false} />);
  const withFace = JSON.stringify(screen.toJSON()).length;
  await rerender(<Speech text={LINE} typed={false} portrait={false} />);
  expect(JSON.stringify(screen.toJSON()).length).toBeLessThan(withFace / 4);
});
