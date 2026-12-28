import type { PuzzleGoal } from '../../types/lesson';
import { achievesGoal, movesAchieving } from '../goals';
import { kpkResult } from '../kpk';
import { fenProblems } from '../position';
import { routeProblem, shortestRoute } from '../routes';
import { matingMoves, rankMoves } from '../search';
import { tapAnswer } from '../tap';

type Case = [name: string, fen: string, uci: string, goal: PuzzleGoal, ok: boolean];

const CASES: Case[] = [
  ['back-rank mate', '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8', { kind: 'checkmate', in: 1 }, true],
  ['stalemate is not mate', '7k/5Q2/8/6K1/8/8/8/8 w - - 0 1', 'g5g6', { kind: 'checkmate', in: 1 }, false],
  ['a safe check', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8', { kind: 'check' }, true],
  ['a check that hangs the queen', '4k3/8/8/8/8/8/8/3QK3 w - - 0 1', 'd1d8', { kind: 'check' }, false],
  ['double check', '4k3/8/8/8/4N3/8/8/4RK2 w - - 0 1', 'e4d6', { kind: 'double-check' }, true],
  ['taking a loose rook', '4k3/8/8/3r4/8/4N3/8/4K3 w - - 0 1', 'e3d5', { kind: 'capture', target: 'd5' }, true],
  ['queen takes a guarded pawn', '4k3/4p3/3p4/8/8/8/8/3QK3 w - - 0 1', 'd1d6', { kind: 'capture', target: 'd6' }, false],
  ['royal fork', 'r3k3/pp3ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1', 'd5c7', { kind: 'fork', targets: ['a8', 'e8'] }, true],
  ['a fork where the forker is lost', 'r1q1k3/pp3ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1', 'd5c7', { kind: 'fork', targets: ['a8', 'e8'] }, false],
  ['a pawn fork', '4k3/8/2r1b3/8/3P4/8/8/4K3 w - - 0 1', 'd4d5', { kind: 'fork', targets: ['c6', 'e6'] }, false],
  ['a pawn fork that lets the rook take a loose knight', '4k3/8/2r1n3/8/3P4/2N5/8/4K3 w - - 0 1', 'd4d5', { kind: 'fork', targets: ['c6', 'e6'] }, false],
  ['a pawn fork that holds', '4k3/8/2r1n3/8/3P4/2N5/1P6/4K3 w - - 0 1', 'd4d5', { kind: 'fork', targets: ['c6', 'e6'] }, true],
  ['a discovered attack that drops the queen', '8/5k2/8/4p3/6b1/5N2/8/3Q2K1 w - - 0 1', 'f3h4', { kind: 'discovered-attack', attacker: 'd1', target: 'g4' }, false],
  ['the same with check', '8/5k2/8/4p3/6b1/5N2/8/3Q2K1 w - - 0 1', 'f3e5', { kind: 'discovered-attack', attacker: 'd1', target: 'g4' }, true],
  ['pin to the king', '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'f1b5', { kind: 'pin', pinned: 'c6', behind: 'e8' }, true],
  ['a pin to something smaller', '4k3/8/8/8/1q6/8/3n4/4KB2 w - - 0 1', 'e1e2', { kind: 'pin', pinned: 'd2', behind: 'b4' }, false],
  ['a skewer with the smaller piece in front is a pin', '3q3k/8/8/3r4/8/8/8/3Q3K w - - 0 1', 'd1d4', { kind: 'skewer', front: 'd5', behind: 'd8' }, false],
  ['a discovered attack the queen escapes by eating the bishop', '3qk3/8/8/8/3B4/8/8/3RK3 w - - 0 1', 'd4b6', { kind: 'discovered-attack', attacker: 'd1', target: 'd8' }, false],
  ['blocking a check', '4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', 'd2e3', { kind: 'escape-check', how: 'block' }, true],
  ['running from a check', '4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', 'e1f2', { kind: 'escape-check', how: 'move' }, true],
  ['guarding a piece in danger', '4k3/8/8/3r4/8/3N4/8/2B1K3 w - - 0 1', 'e1e2', { kind: 'rescue', piece: 'd3', how: 'defend' }, true],
  ['castling', '4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1', { kind: 'castle', side: 'king' }, true],
  ['en passant', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6', { kind: 'en-passant' }, true],
  ['promoting to a knight', '8/P3k3/8/8/8/8/8/4K3 w - - 0 1', 'a7a8n', { kind: 'promote', to: 'n' }, true],
  ['developing', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'g1f3', { kind: 'develop' }, true],
  ['taking the centre', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4', { kind: 'center' }, true],
  ['taking the opposition', '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', 'e5e6', { kind: 'opposition' }, true],
  ['distant opposition', '4k3/8/8/8/8/8/8/3K4 w - - 0 1', 'd1e2', { kind: 'opposition', distant: true }, true],
  ['making a passed pawn', '4k3/1p6/8/P7/8/8/8/4K3 w - - 0 1', 'a5a6', { kind: 'passed-pawn' }, false],
  ['capturing into a passed pawn', '4k3/8/1p6/P7/8/8/8/4K3 w - - 0 1', 'a5b6', { kind: 'passed-pawn' }, true],
];

describe('goals', () => {
  test.each(CASES)('%s', (_name, fen, uci, goal, ok) => {
    expect(achievesGoal(fen, uci, goal)).toMatchObject({ ok });
  });

  test('skewer: king in front, rook behind', () => {
    expect(achievesGoal('7r/8/8/4k3/8/8/8/B3K3 w - - 0 1', 'a1b2', { kind: 'skewer', front: 'e5', behind: 'h8' })).toMatchObject({ ok: true });
  });

  test('trap: a bishop with nowhere to go', () => {
    const boxedIn = '4k3/8/p7/1pp5/8/1B6/PPP5/4K3 b - - 0 1';
    const wayOut = '4k3/8/p7/1pp5/8/1B6/PP6/4K3 b - - 0 1';
    expect(achievesGoal(boxedIn, 'c5c4', { kind: 'trap', target: 'b3' })).toMatchObject({ ok: true });
    expect(achievesGoal(wayOut, 'c5c4', { kind: 'trap', target: 'b3' })).toMatchObject({ ok: false, why: expect.stringContaining('escapes') });
  });
});

describe('search', () => {
  test('finds a queen sacrifice that forces mate in three', () => {
    expect(matingMoves('rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9', 3)).toEqual({ moves: ['d3d8'], complete: true });
  });
  test('sees that a fork wins a rook', () => {
    expect(rankMoves('r3k3/pp3ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1', { depth: 4 })[0]).toEqual({ uci: 'd5c7', score: 400 });
  });
});

describe('king and pawn against king', () => {
  test.each([
    ['8/4k3/8/4K3/4P3/8/8/8 w - - 0 1', 'draw'],
    ['8/4k3/8/4K3/4P3/8/8/8 b - - 0 1', 'w'],
    ['k7/8/1K6/P7/8/8/8/8 w - - 0 1', 'draw'],
    ['8/8/8/8/4p3/4k3/8/4K3 w - - 0 1', 'b'],
    ['4k3/8/8/8/8/8/4R3/K7 w - - 0 1', null],
  ])('%s is %s', (fen, result) => expect(kpkResult(fen)).toBe(result));
});

describe('tap rules', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';
  test('knight moves', () => expect(tapAnswer(fen, { kind: 'moves-from', square: 'f3' })).toEqual(['g1', 'd4', 'h4', 'e5', 'g5']));
  test('attackers', () => expect(tapAnswer(fen, { kind: 'attackers-of', square: 'e5', by: 'w' })).toEqual(['f3']));
  test('defenders', () => expect(tapAnswer(fen, { kind: 'defenders-of', square: 'e5' })).toEqual(['c6']));
  test('pins', () => expect(tapAnswer('4k3/3n4/8/1B6/8/8/8/4K3 b - - 0 1', { kind: 'pinned-pieces', color: 'b' })).toEqual(['d7']));
  test('key squares of a pawn on the fourth', () => expect(tapAnswer('4k3/8/8/8/3P4/8/8/3K4 w - - 0 1', { kind: 'key-squares', square: 'd4' })).toEqual(['c6', 'd6', 'e6']));
});

describe('routes', () => {
  const task = { fen: '6k1/8/8/8/8/8/8/2B3K1 w - - 0 1', piece: 'c1', stars: ['a3', 'e7', 'h6'] } as const;
  test('finds the shortest', () => expect(shortestRoute({ ...task, stars: [...task.stars] })).toHaveLength(4));
  test('rejects one that misses a star', () => expect(routeProblem({ ...task, stars: [...task.stars] }, ['c1a3'])).toMatch(/misses/));
});

describe('positions', () => {
  test.each([
    ['4k3/8/8/8/8/8/8/4K3 w - - 0 1', 0],
    ['4k3/4K3/8/8/8/8/8/8 w - - 0 1', 2],
    ['4k3/8/8/8/8/8/8/8 w - - 0 1', 1],
    ['r3k2r/8/8/8/8/8/8/4K3 w K - 0 1', 1],
  ])('%s has %i problems', (fen, count) => expect(fenProblems(fen)).toHaveLength(count));
});
