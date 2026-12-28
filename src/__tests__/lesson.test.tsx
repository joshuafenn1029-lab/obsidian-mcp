/** The lesson screen, played with the sample lesson standing on the first squares. */
import './support/undrawn';
import { screen } from '@testing-library/react-native';
import { AT_DOOR, FINISHED, answer, blunder, button, goOn, onTheClimb, openApp, openSquare, pass, press, see, shows, surpriseBlunder, type Task } from './support/app';
import { MINUTE } from './support/phone';
import { standIn } from './support/stand-ins';
import type { StoryStep } from '../types/lesson';

const lesson = standIn(1);
const first = <T extends Task['type']>(type: T) => lesson.steps.find((step) => step.type === type) as Extract<Task, { type: T }>;
const [tap, puzzle, quiz] = [first('tap'), first('puzzle'), first('quiz')];
const opening = lesson.steps[0] as StoryStep;

async function read(story: StoryStep) {
  for (const line of story.lines) {
    await see(line.text);
    await goOn();
  }
}

async function solve(step: Task) {
  await see(step.prompt);
  await answer(step);
  await see(step.success);
  await goOn();
}

/** Reads or solves every step before this one, from the start or from just after another. */
async function playUpTo(target: Task, after?: Task) {
  const start = after ? lesson.steps.indexOf(after) + 1 : 0;
  for (const step of lesson.steps.slice(start, lesson.steps.indexOf(target))) await (step.type === 'story' ? read(step) : solve(step));
  await see(target.prompt);
}

const hearts = (count: number) => screen.queryByLabelText(new RegExp(`^${count} (of 5 )?hearts?`, 'i')) !== null;

test('every step in turn, from the first line to the door', async () => {
  await openApp();
  await openSquare(1);
  await see(lesson.title);
  for (const step of lesson.steps) await (step.type === 'story' ? read(step) : solve(step));
  await see(lesson.boss.name);
  expect(button(/break the seal/i)).toBeDefined();
}, 30_000);

test('a mistake gets its written reply and costs a heart, and the step waits until it is solved', async () => {
  await openApp();
  await openSquare(1);
  let left = 5;
  let last: Task | undefined;
  for (const step of [tap, puzzle, quiz]) {
    await playUpTo(step, last);
    expect(hearts(left)).toBe(true);
    await see(await blunder(step));
    await pass(1000);
    expect(hearts(--left)).toBe(true);
    await solve(step);
    last = step;
  }
}, 30_000);

test('a mistake nobody wrote a reply for still gets an answer', async () => {
  await openApp();
  await openSquare(1);
  await playUpTo(puzzle);
  /** Whole sentences, so a heading or a button does not pass for an answer. */
  const sentences = () => screen.queryAllByText(/^(\S+ ){3,}\S+$/).map((node) => node.children.join(''));
  const before = sentences();
  await surpriseBlunder(puzzle);
  await pass(6000);
  expect(hearts(4)).toBe(true);
  expect(sentences().filter((text) => !before.includes(text))).not.toEqual([]);
});

test('hints come one at a time, from chalk on the wall to nearly the answer', async () => {
  await openApp();
  await openSquare(1);
  await playUpTo(puzzle);
  const { hints } = puzzle;
  expect(hints.filter(shows)).toEqual([]);
  for (const [i, hint] of hints.entries()) {
    await press(/hint/i);
    await see(hint);
    expect(hints.slice(i + 1).filter(shows)).toEqual([]);
  }
  expect(hearts(5)).toBe(true);
  await solve(puzzle);
});

describe('out of hearts', () => {
  const lastHeart = { hearts: 1, heartsSince: new Date(2026, 5, 1, 11, 55).getTime() };

  test('tempi buy all of them back, and the lesson goes on where it was', async () => {
    await openApp({ ...lastHeart, tempi: 75 });
    await openSquare(1);
    await playUpTo(tap);
    await blunder(tap);
    await pass(2000);
    await press(/60/);
    await pass(1000);
    expect(hearts(5)).toBe(true);
    await solve(tap);
  });

  test('without tempi it says when the next heart comes, and lets you go', async () => {
    await openApp(lastHeart);
    await openSquare(1);
    await playUpTo(tap);
    await blunder(tap);
    await pass(2000);
    expect(shows(/\b1[45]\b/)).toBe(true);
    expect(button(/60/)).toBeUndefined();
    await press(/(come back|leave|climb|later)/i);
    await pass(1000);
    expect(onTheClimb()).toBe(true);
  });

  test('one that grows back while the player waits lets the lesson go on', async () => {
    await openApp(lastHeart);
    await openSquare(1);
    await playUpTo(tap);
    await blunder(tap);
    await pass(16 * MINUTE, 5000);
    await press(/^(carry on|continue)/i);
    await pass(1000);
    expect(hearts(1)).toBe(true);
    await solve(tap);
  });

  test('an old lesson can be practised instead', async () => {
    await openApp({ ...lastHeart, lessons: { 1: FINISHED } });
    await openSquare(2);
    await playUpTo(tap);
    await blunder(tap);
    await pass(2000);
    await press(/practi[cs]e/i);
    await pass(1000);
    if (onTheClimb()) await openSquare(1);
    await see(lesson.title);
    await read(opening);
    await solve(tap);
  });
});

test('practice costs no hearts', async () => {
  await openApp({ lessons: { 1: FINISHED } });
  await openSquare(1);
  await playUpTo(tap);
  await see(await blunder(tap));
  await pass(1000);
  expect(hearts(4)).toBe(false);
  await solve(tap);
});

test('leaving halfway goes back to the climb, and the lesson starts over next time', async () => {
  await openApp();
  await openSquare(1);
  await playUpTo(puzzle);
  await press(/^(leave|close|quit|stop)/i);
  await pass(1000);
  if (!onTheClimb()) await press(/^(leave|quit|stop|yes)/i);
  await pass(1000);
  expect(onTheClimb()).toBe(true);

  await openSquare(1);
  await see(opening.lines[0]!.text);
});

test('a lesson whose boss is already waiting opens at the door', async () => {
  await openApp({ lessons: { 1: AT_DOOR } });
  await openSquare(1);
  await see(lesson.boss.title);
  expect(button(/break the seal/i)).toBeDefined();
  expect(shows(opening.lines[0]!.text)).toBe(false);
});

test('a square nobody has written a lesson for yet does not strand the player', async () => {
  await openApp({ lessons: { 1: FINISHED, 2: FINISHED } });
  await openSquare(3);
  await pass(5000);
  if (!onTheClimb()) await press(/(climb|back|leave|close)/i);
  await pass(1000);
  expect(onTheClimb()).toBe(true);
});
