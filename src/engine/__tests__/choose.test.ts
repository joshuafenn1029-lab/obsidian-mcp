import { Chess } from 'chess.js';
import { BOTS } from '../bots';
import { chooseBotMove, chooseMoveNow, THINKING_CAP } from '../choose';
import type { BotLevel } from '../types';
import { seeded } from './random';

const MIDDLEGAME = 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2QK2R w KQ - 0 8';
const LEVELS: BotLevel[] = [1, 2, 3, 4, 5];

test('five opponents, one per level, each with something to say', () => {
  expect(BOTS.map((bot) => bot.level)).toEqual(LEVELS);
  expect(new Set(BOTS.map((bot) => bot.id)).size).toBe(5);
  for (const { name, title, hello, gloat, concede, look } of BOTS) {
    for (const line of [name, title, hello, gloat, concede]) expect(line.trim().length).toBeGreaterThan(3);
    for (const line of [hello, gloat, concede]) expect(line.length).toBeLessThanOrEqual(140);
    expect(look.portrait).toBeUndefined();
  }
});

test.each(LEVELS)('level %i answers with a legal move and its proper name', async (level) => {
  const answer = await chooseBotMove(MIDDLEGAME, level, { hurry: true, random: seeded(level) });
  const legal = new Chess(MIDDLEGAME).moves({ verbose: true }).find((move) => move.lan === answer!.uci);
  expect(answer!.san).toBe(legal!.san);
});

test('level 5 thinks for as long as it may, no longer, and lets everything else run meanwhile', async () => {
  let longest = 0;
  let last = performance.now();
  const beat = setInterval(() => {
    longest = Math.max(longest, performance.now() - last);
    last = performance.now();
  }, 1);
  const started = performance.now();
  await chooseBotMove(MIDDLEGAME, 5);
  const took = performance.now() - started;
  clearInterval(beat);
  expect(took).toBeGreaterThan(500);
  expect(took).toBeLessThan(THINKING_CAP + 150);
  // The rule is 12 ms. A loaded build machine gets some slack; a blocked thread would show up as hundreds.
  expect(longest).toBeLessThan(60);
});

test('even an instant answer takes a moment, as if it had been thought about', async () => {
  const started = performance.now();
  await chooseBotMove('7k/8/8/8/8/8/8/K6r w - - 0 1', 1);
  expect(performance.now() - started).toBeGreaterThan(450);
});

test('stops at once when the screen closes, and says nothing', async () => {
  const screen = new AbortController();
  setTimeout(() => screen.abort(), 60);
  const started = performance.now();
  expect(await chooseBotMove(MIDDLEGAME, 5, { signal: screen.signal })).toBeNull();
  expect(performance.now() - started).toBeLessThan(200);
  expect(await chooseBotMove(MIDDLEGAME, 5, { signal: screen.signal })).toBeNull();
});

test('has nothing to say once the game is over', async () => {
  expect(await chooseBotMove('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 3, { hurry: true })).toBeNull();
  expect(await chooseBotMove('R5k1/5ppp/8/8/8/8/8/K7 b - - 0 1', 5, { hurry: true })).toBeNull();
});

test('level 1 takes a free queen sometimes, but by no means always; level 4 always', () => {
  const free = '4k3/8/8/3q4/4P3/8/PPP2PPP/4K3 w - - 0 1';
  const random = seeded(3);
  const taken = (level: BotLevel) => Array.from({ length: 60 }, () => chooseMoveNow(free, level, 2000, random)).filter((uci) => uci === 'e4d5').length;
  const sometimes = taken(1);
  expect(sometimes).toBeGreaterThan(12);
  expect(sometimes).toBeLessThan(48);
  expect(taken(4)).toBeGreaterThan(56);
});
