/** The end of a world: a boss with two faces, its trophies, and the next world opening behind it. */
import './support/undrawn';
import {
  AT_DOOR, FINISHED, LIVELY, breakTheSeal, button, finishOff, hearOut, loseRound, myHealth, onTheClimb, openApp, openSquare, pass, press, see, winRound,
} from './support/app';
import { worldBoss } from './support/stand-ins';
import { lessonMeta } from '../data/curriculum';
import { BOARD_THEMES, PIECE_SETS, useProgress } from '../progression';
import { WORLDS } from '../theme/worlds';
import type { LessonRecord } from '../types/progress';

const { boss, recap } = worldBoss();
const secondPhase = boss.secondPhase!;
const firstWorld: Record<number, LessonRecord> = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, FINISHED]));

test('changes in the fifth round, hits harder, and hands over a theme, a set and a world', async () => {
  await openApp({ lessons: { ...firstWorld, 25: AT_DOOR }, arrivals: ['beginner-dungeon'], settings: LIVELY });
  await openSquare(25);
  await breakTheSeal(boss);
  for (const round of boss.rounds.slice(0, 4)) await winRound(round);

  await see(secondPhase.title);
  await see(secondPhase.name!);
  await pass(4000);
  expect(await hearOut()).toEqual(secondPhase.lines.map((line) => line.text));
  await see(boss.rounds[4]!.prompt);
  await see(new RegExp(`health of ${secondPhase.name}`, 'i'));
  await loseRound(boss.rounds[4]!);
  expect(myHealth()).toBe(2);
  for (const round of boss.rounds.slice(4, 6)) await winRound(round);
  await finishOff(boss.rounds[6]!, boss);

  await see(recap[0]!);
  const trophies = [...BOARD_THEMES, ...PIECE_SETS].filter((ware) => useProgress.getState().result!.unlocked.includes(ware.id));
  expect(trophies).toHaveLength(2);
  for (const { name } of trophies) await see(name);

  await press(/(next|climb)/i);
  await see(WORLDS['tactical-arena'].region);
  await pass(8000);
  expect(onTheClimb()).toBe(true);
  expect(button(new RegExp(lessonMeta(26)!.title))).toBeDefined();
}, 60_000);
