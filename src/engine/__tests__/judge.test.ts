import { Chess } from 'chess.js';
import sample from '../../data/fixtures/sample-lesson.json';
import type { Lesson, PuzzleGoal, PuzzleStep } from '../../types/lesson';
import { fenAtPly, judgeMove } from '../judge';

const lesson = sample as unknown as Lesson;
const puzzles = [...lesson.steps, ...lesson.boss.rounds].filter((step): step is PuzzleStep => step.type === 'puzzle');
const puzzle = (id: string) => puzzles.find((step) => step.id === id)!;

/** A one-move puzzle, or a longer one when given more moves. */
function make(fen: string, goal: PuzzleGoal, line: string[], extra: Partial<PuzzleStep> = {}): PuzzleStep {
  return {
    type: 'puzzle', id: 'x', difficulty: 1, prompt: '', hints: [], success: '', oops: [], wrongMoves: [], board: { fen }, goal,
    line: line.map((uci, i) => ({ by: i % 2 ? 'opponent' : 'player', uci, san: '' })), ...extra,
  };
}

test('every listed line is right at every player move', () => {
  expect(puzzles.length).toBeGreaterThan(2);
  for (const step of puzzles) {
    step.line.forEach((move, ply) => {
      if (move.by === 'player') expect(judgeMove(step, ply, move.uci)).toEqual({ ok: true, via: 'line' });
    });
  }
});

test('another good first move counts, but only as the first move', () => {
  const step = make('3qk3/8/8/8/8/8/3R4/3RK3 w - - 0 1', { kind: 'win-material', atLeast: 4 }, ['d2d8', 'e8f7', 'd8d7'], { alsoGood: ['e1f2'] });
  expect(judgeMove(step, 0, 'e1f2')).toEqual({ ok: true, via: 'also-good' });
  expect(judgeMove(step, 2, 'e1f2').ok).toBe(false);
});

test('any mate finishes a mate, not just the listed one', () => {
  const step = make('6k1/5ppp/8/8/8/8/5PPP/RR4K1 w - - 0 1', { kind: 'checkmate', in: 1 }, ['a1a8']);
  expect(judgeMove(step, 0, 'b1b8')).toEqual({ ok: true, via: 'goal' });
  expect(judgeMove(step, 0, 'b1b7').ok).toBe(false);
});

test('in the middle of a line, reaching the goal some other way does not count', () => {
  // Nf7+ is the first of two moves. Another check is also a check, but the line has to be followed until its last move.
  const step = make('6k1/5ppp/8/6N1/8/8/8/3QK3 w - - 0 1', { kind: 'check' }, ['d1d5', 'g8h8', 'd5d8']);
  expect(judgeMove(step, 0, 'd1d8').ok).toBe(false);
  expect(judgeMove(step, 2, 'g5f7')).toEqual({ ok: true, via: 'goal' });
});

test('goals that one move cannot prove accept nothing but the listed moves', () => {
  const step = make('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', { kind: 'line', name: 'A stroll' }, ['e2e4']);
  expect(judgeMove(step, 0, 'e2e3').ok).toBe(false);
});

test('a wrong first move gets the reply written for it, other mistakes only a report', () => {
  const step = puzzle('p1');
  const [wrong] = step.wrongMoves;
  expect(judgeMove(step, 0, wrong!.uci)).toMatchObject({ ok: false, text: wrong!.text });
  const verdict = judgeMove(step, 0, 'g1h1');
  expect(verdict).toMatchObject({ ok: false, report: { san: 'Kh1' } });
  expect(verdict).not.toHaveProperty('text');
});

test('later moves are judged in the position they are played in', () => {
  const step = puzzle('p2');
  expect(fenAtPly(step, 2).split(' ')[0]).toBe('3r2k1/5ppp/8/8/8/8/5PPP/3R2K1');
  // Rd1-d2 was impossible at the start: another rook stood there.
  expect(judgeMove(step, 2, 'd1d2')).toMatchObject({ ok: false, report: { san: 'Rd2' } });
  expect(judgeMove(step, 2, 'd1d7')).toMatchObject({ ok: false, report: { kind: 'hangs-piece', piece: 'r', square: 'd7', reply: 'Rxd7' } });
});

test('in a mating puzzle, losing the queen is the news, not the mate everybody was told about', () => {
  expect(judgeMove(puzzle('p1'), 0, 'd3g6')).toMatchObject({ report: { kind: 'hangs-queen', reply: 'fxg6' } });
  expect(judgeMove(puzzle('p1'), 0, 'g1h1')).toMatchObject({ report: { kind: 'missed-mate' } });
});

describe('king and pawn endings, where the validator has listed every move that holds', () => {
  test('a wrong king move throws the win away', () => {
    const step = make('8/4k3/8/4K3/4P3/8/8/8 b - - 0 1', { kind: 'hold', result: 'draw' }, ['e7d7']);
    const white = make('4k3/8/4K3/8/4P3/8/8/8 w - - 0 1', { kind: 'hold', result: 'win' }, ['e4e5']);
    expect(judgeMove(white, 0, 'e6f5')).toMatchObject({ report: { kind: 'missed-win' } });
    expect(new Chess(step.board.fen).moves({ verbose: true }).map((move) => move.lan)).toContain('e7d8');
  });

  test('failing to hold the draw lets the pawn through', () => {
    const step = make('4k3/8/3K4/4P3/8/8/8/8 b - - 0 1', { kind: 'hold', result: 'draw' }, ['e8d8']);
    expect(judgeMove(step, 0, 'e8f7')).toMatchObject({ ok: false, report: { kind: 'allows-promotion' } });
  });
});
