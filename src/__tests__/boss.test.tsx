/** The boss door and the fight, against the sample's boss standing on the first square. */
import './support/undrawn';
import {
  AT_DOOR, CALM, LIVELY, answer, blunder, bossHealth, breakTheSeal, button, fallDown, finishOff, loseRound, myHealth, onTheClimb, openApp, openSquare, pass, press, see, shows, winRound,
} from './support/app';
import { standIn } from './support/stand-ins';
import type { BossRound } from '../types/lesson';
import type { SavedGame } from '../types/progress';

const { boss, recap } = standIn(1);
const [first, second, last] = boss.rounds as [BossRound, BossRound, BossRound];
const toppled = /you were toppled/i;

async function startFight(saved: Partial<SavedGame> = {}) {
  await openApp({ lessons: { 1: AT_DOOR }, ...saved });
  await openSquare(1);
  await breakTheSeal(boss);
}

test('the door introduces the boss, and the seal has to be broken', async () => {
  await openApp({ lessons: { 1: AT_DOOR } });
  await openSquare(1);
  await see(boss.name);
  await see(boss.title);
  await pass(3000);
  expect(shows(first.prompt)).toBe(false);
  expect(await breakTheSeal(boss)).toEqual(expect.arrayContaining(boss.intro.map((line) => line.text)));
});

test('three rounds bring it down, and the results follow', async () => {
  await startFight({ settings: LIVELY });
  expect([bossHealth(), myHealth()]).toEqual([100, 5]);
  await winRound(first);
  expect(bossHealth()).toBe(67);
  await winRound(second);
  expect(bossHealth()).toBe(33);
  await finishOff(last, boss);
  await see(recap[0]!);
}, 30_000);

test('three mistakes topple the player, who can try again at once at full health', async () => {
  await startFight({ tempi: 45, settings: LIVELY });
  await winRound(first);
  await loseRound(second);
  expect(myHealth()).toBe(3);
  await loseRound(second);
  expect(myHealth()).toBe(1);
  await see(second.prompt);
  await blunder(second);
  await see(toppled);
  await pass(4000);
  await see(/45 tempi/);

  await press(/try again/i);
  await see(first.prompt);
  expect([bossHealth(), myHealth()]).toEqual([100, 5]);
}, 30_000);

test('leaving after a fall goes to the climb, where the square keeps the tempi and no heart is missing', async () => {
  await startFight({ tempi: 45 });
  await fallDown(first);
  await press(/^leave/i);
  await pass(1000);
  expect(onTheClimb()).toBe(true);
  await see(/^0 tempi/);
  await see(/^45( tempi)?/);
  await see(/^5 (of 5 )?hearts/i);
}, 30_000);

test('running away in the middle asks first, and counts as a fall', async () => {
  await startFight({ tempi: 45 });
  await press(/^leave/i);
  await press(/^keep/i);
  await see(first.prompt);
  await press(/^leave/i);
  await press(/^leave$/i);
  await pass(1000);
  expect(onTheClimb()).toBe(true);
  await see(/^0 tempi/);
}, 30_000);

test('a slow player is struck when the wind-up fills, again and again', async () => {
  await startFight();
  await pass((boss.windup - 5) * 1000, 500);
  expect(myHealth()).toBe(5);
  await pass(8000, 500);
  expect(myHealth()).toBe(3);
  await pass(boss.windup * 1000, 500);
  expect(myHealth()).toBe(1);
  await pass((boss.windup + 3) * 1000, 500);
  await see(toppled);
}, 30_000);

test('with timers off nobody is in a hurry', async () => {
  await startFight({ settings: { ...CALM, timers: false } });
  await pass(10 * boss.windup * 1000, 5000);
  expect(myHealth()).toBe(5);
  await winRound(first);
  await see(second.prompt);
}, 30_000);

test('tea heals two, and there is only one', async () => {
  await startFight();
  expect(button(/tea/i)).toBeUndefined();
  await loseRound(first);
  await loseRound(first);
  expect(myHealth()).toBe(1);
  await press(/tea/i);
  await pass(500);
  expect(myHealth()).toBe(3);
  expect(button(/tea/i)).toBeUndefined();
});

test('there are no hints, until three falls have left the first one of each round on the floor', async () => {
  await startFight();
  expect(button(/hint/i)).toBeUndefined();
  expect(first.hints.filter(shows)).toEqual([]);
  for (let falls = 1; falls <= 3; falls++) {
    await fallDown(first);
    await press(/try again/i);
    await see(first.prompt);
  }
  await see(first.hints[0]!);
  expect(first.hints.filter(shows)).toEqual([first.hints[0]]);
  expect(button(/hint/i)).toBeUndefined();
  await winRound(first);
  await see(second.hints[0]!);
}, 30_000);
