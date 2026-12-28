/** Beating a boss, reading the results, and going on up the climb. */
import './support/undrawn';
import { screen } from '@testing-library/react-native';
import {
  AT_DOOR, FINISHED, answer, blunder, breakTheSeal, button, finishOff, goOn, onTheClimb, openApp, openSquare, pass, press, see, winRound,
} from './support/app';
import { standIn } from './support/stand-ins';
import { lessonMeta } from '../data/curriculum';
import { useProgress } from '../progression';
import type { StoryStep, TapStep } from '../types/lesson';
import type { SavedGame } from '../types/progress';

const { boss, recap } = standIn(1);
const square = (number: number) => screen.getAllByRole('button', { name: new RegExp(`^square ${number}, ${lessonMeta(number)!.title}`, 'i') })[0]!;

async function beatTheBoss(saved: Partial<SavedGame>) {
  await openApp(saved);
  await openSquare(1);
  await breakTheSeal(boss);
  for (const round of boss.rounds.slice(0, -1)) await winRound(round);
  await finishOff(boss.rounds.at(-1)!, boss);
}

test('says what was earned and what was learned, then the next square opens', async () => {
  await beatTheBoss({ lessons: { 1: AT_DOOR }, tempi: 5 });
  const { xp, tempi, stars } = useProgress.getState().result!;
  expect([tempi, stars]).toEqual([45, 3]);
  for (const line of recap) await see(line);
  await see(new RegExp(`\\b${xp} XP`));
  await see(/\+45\b/);
  await see(/3 of 3 stars/i);

  await press(/(next|climb)/i);
  await pass(2000);
  expect(onTheClimb()).toBe(true);
  await see(/^50 tempi/i);
  expect(square(1)).toHaveAccessibleName(/3 of 3 stars/i);
  expect(square(2)).not.toHaveAccessibleName(/locked/i);
}, 30_000);

test('gives back what was dropped at the door', async () => {
  await beatTheBoss({ lessons: { 1: { ...AT_DOOR, doorStars: 1, falls: 2 } }, dropped: { lesson: 1, amount: 82 }, totalFalls: 2 });
  await see(/\b82\b/);
  await press(/(next|climb)/i);
  await pass(2000);
  await see(/^107 tempi/i);
}, 30_000);

test('practice pays less, costs nothing, and gives a heart back', async () => {
  const lesson = standIn(2);
  const [opening, step] = lesson.steps as [StoryStep, TapStep];
  await openApp({ lessons: { 1: FINISHED, 2: { ...FINISHED, stars: 1 } }, hearts: 2, heartsSince: new Date(2026, 5, 1, 11, 59).getTime() });
  await openSquare(2);
  for (const line of opening.lines) {
    await see(line.text);
    await goOn();
  }
  await see(await blunder(step));
  await answer(step);
  await see(step.success);
  await goOn();
  await breakTheSeal(lesson.boss);
  for (const round of lesson.boss.rounds.slice(0, -1)) await winRound(round);
  await finishOff(lesson.boss.rounds.at(-1)!, lesson.boss);

  await see(/practi[cs]ed/i);
  await see(/2 of 3 stars/i);
  await press(/(next|climb)/i);
  await pass(2000);
  await see(/^3 (of 5 )?hearts/i);
  // One new star, and no second share of the loot.
  await see(/^10 tempi/i);
}, 30_000);

test('there is no way back into the fight', async () => {
  await beatTheBoss({ lessons: { 1: AT_DOOR } });
  expect(button(/break the seal/i)).toBeUndefined();
  const { result, xp } = useProgress.getState();
  await press(/(next|climb)/i);
  await pass(2000);
  expect(onTheClimb()).toBe(true);
  expect(useProgress.getState()).toMatchObject({ xp, result, session: null });
}, 30_000);
