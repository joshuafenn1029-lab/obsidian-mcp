/** Once around the whole loop: the climb, a lesson, the door, a fall, a win, the results, and the next lantern. */
import { screen } from '@testing-library/react-native';
import {
  FINISHED, LIVELY, answer, blunder, breakTheSeal, button, fallDown, finishOff, goOn, onTheClimb, openApp, openSquare, pass, press, see, winRound, type Task,
} from './support/app';
import { standIn } from './support/stand-ins';
import { lessonMeta } from '../data/curriculum';
import { useProgress } from '../progression';
import type { StoryStep } from '../types/lesson';

const lesson = standIn(2);
const [opening, step] = lesson.steps as [StoryStep, Task];
const { rounds } = lesson.boss;

/** Still in the stack, on top or underneath. */
const somewhere = (text: string) => screen.queryAllByText(text, { exact: false, includeHiddenElements: true }).length > 0;
const square = (number: number) => screen.getAllByRole('button', { name: new RegExp(`^square ${number}, ${lessonMeta(number)!.title}`, 'i') })[0]!;

test.each([
  ['with everything on', LIVELY],
  ['in silence, without timers and without motion', { sound: false, haptics: false, timers: false, calm: true }],
])('climb, lesson, door, fall, win, results, climb, %s', async (_, settings) => {
  await openApp({ lessons: { 1: FINISHED }, tempi: 45, settings });
  await openSquare(2);
  for (const line of opening.lines) {
    await see(line.text);
    await goOn();
  }
  await see(step.prompt);
  await see(await blunder(step));
  await answer(step);
  await see(step.success);
  await goOn();

  // The door has taken the lesson's place: nothing of the lesson is left underneath.
  await see(lesson.boss.name);
  expect(somewhere(step.prompt)).toBe(false);

  await breakTheSeal(lesson.boss);
  await fallDown(rounds[0]!);
  await see(/45 tempi/);
  await press(/try again/i);
  for (const round of rounds.slice(0, -1)) await winRound(round);
  await finishOff(rounds.at(-1)!, lesson.boss);

  // The results have taken the fight's place, and count the whole visit: both the lesson and the boss.
  await see(lesson.recap[0]!);
  expect(button(/break the seal/i)).toBeUndefined();
  expect(somewhere(rounds.at(-1)!.prompt)).toBe(false);
  await see(/2 of 3 stars/i);
  await see(/first night/i);
  await see(new RegExp(`\\+${useProgress.getState().xp} XP`));

  await press(/(next|climb)/i);
  await pass(2500);
  expect(onTheClimb()).toBe(true);
  // 45 back from the door, 20 for two stars, 15 from the boss.
  await see(/^80 tempi/i);
  expect(square(2)).toHaveAccessibleName(/2 of 3 stars/i);
  expect(square(3)).not.toHaveAccessibleName(/locked/i);
}, 60_000);
