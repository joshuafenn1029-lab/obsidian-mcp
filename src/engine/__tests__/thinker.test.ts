import { Chess } from 'chess.js';
import { FastBoard, Searcher, matingMoves, playUci } from '../../rules';
import { OPENINGS, bookMove } from '../book';
import { chooseMoveNow } from '../choose';
import { evaluate } from '../evaluate';
import { MATE_ZONE, Thinker, positionKey } from '../thinker';
import { seeded } from './random';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const MIDDLEGAME = 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2QK2R w KQ - 0 8';

function solve(fen: string, depth: number, nodes = 60_000): Thinker {
  const thinker = new Thinker(fen, { depth });
  thinker.run(() => thinker.nodes >= nodes);
  return thinker;
}
const san = (fen: string, uci: string) => new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;

describe('tactics', () => {
  test.each([
    ['a back-rank mate in two', '2rr2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', 'Rxd8+'],
    ['a smothered mate in two', 'r6k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1', 'Qg8+'],
    ['a queen sacrifice that mates in three', 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9', 'Qd8+'],
    ['a fork that wins a rook, three half-moves away', 'r3k3/pp3ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1', 'Nc7+'],
  ])('finds %s', (_name, fen, best) => {
    expect(san(fen, solve(fen, 6).choice!.uci)).toBe(best);
  });

  // From bot games. In each, the winning move beats every other by two points or more, proved by a separate search
  // on material alone, and looking three half-moves ahead is not enough to find it.
  test.each([
    ['4qrk1/1p1b1p2/3Q1B2/2p3p1/2P1P3/1p6/r5PP/2R2RK1 w - - 0 23', 'Qd5'],
    ['7r/1kb4p/2n5/1p3q2/5Bp1/2P3P1/1P1Q3P/7K b - - 5 35', 'Qb1+'],
    ['5r1k/7p/2p1QPp1/2P5/1P3P2/1R6/7P/6K1 w - - 3 44', 'Qe7'],
  ])('level 5 sees what takes four half-moves to see: %s', (fen, best) => {
    for (const depth of [1, 2, 3]) expect(san(fen, solve(fen, depth).choice!.uci)).not.toBe(best);
    // A slow phone looks at this many positions in the time level 5 has.
    expect(san(fen, solve(fen, 14, 20_000).choice!.uci)).toBe(best);
  });

  test('reports a mate as a mate, in the right number of half-moves', () => {
    const thinker = solve('2rr2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', 6);
    expect(thinker.choice!.score).toBeGreaterThan(MATE_ZONE);
    expect(1_000_000 - thinker.choice!.score).toBe(3);
  });

  test('has no move to offer when there is none', () => {
    expect(solve('7k/5Q2/8/8/8/8/5PPP/6K1 b - - 0 1', 3)).toMatchObject({ done: true, choice: null });
  });
});

test('taking shortcuts does not change its mind: it agrees with a plain search that takes none', () => {
  const random = seeded(5);
  let positions = 0;
  let agree = 0;
  for (let game = 0; game < 4; game++) {
    const chess = new Chess();
    for (let ply = 0; ply < 60 && !chess.isGameOver(); ply++) {
      if (ply % 7 === 6) {
        const plain = new Searcher(new FastBoard(chess.fen()), { evaluate }).value(4);
        positions++;
        if (Math.abs(solve(chess.fen(), 4).choice!.score - plain) <= 30) agree++;
      }
      playUci(chess, chooseMoveNow(chess.fen(), 2, 500, random)!);
    }
  }
  expect(positions).toBeGreaterThan(20);
  expect(agree / positions).toBeGreaterThan(0.8);
});

describe('stopping and carrying on', () => {
  test('the answer does not depend on how the work was cut up', () => {
    const whole = new Thinker(MIDDLEGAME, { depth: 4 });
    whole.run(() => false);
    const slices = new Thinker(MIDDLEGAME, { depth: 4 });
    let pauses = 0;
    while (!slices.done) {
      slices.run(() => true);
      pauses++;
    }
    expect(pauses).toBeGreaterThan(50);
    expect([slices.choice!.uci, slices.choice!.score, slices.nodes]).toEqual([whole.choice!.uci, whole.choice!.score, whole.nodes]);
  });

  test('has a legal move ready however early it is stopped', () => {
    for (const nodes of [0, 1, 40, 500]) {
      const thinker = new Thinker(MIDDLEGAME, { depth: 9 });
      if (nodes) thinker.run(() => thinker.nodes >= nodes);
      expect(new FastBoard(MIDDLEGAME).find(thinker.choice!.uci)).toBeDefined();
    }
  });

  test('leaves the board it was given alone', () => {
    const board = new FastBoard(MIDDLEGAME);
    const before = [...board.squares, board.turn, board.castling, board.enPassant, ...board.kings];
    const thinker = new Thinker(board, { depth: 6 });
    thinker.run(() => thinker.nodes > 1000);
    expect([...board.squares, board.turn, board.castling, board.enPassant, ...board.kings]).toEqual(before);
  });
});

describe('recognising positions', () => {
  test('the same position has the same key by another road, and move counters do not matter', () => {
    const a = new Chess();
    for (const move of ['Nf3', 'Nf6', 'g3', 'g6']) a.move(move);
    const b = new Chess();
    for (const move of ['g3', 'g6', 'Nf3', 'Nf6']) b.move(move);
    expect(positionKey(a.fen())).toBe(positionKey(b.fen()));
    expect(positionKey(START)).not.toBe(positionKey(START.replace(' w ', ' b ')));
    expect(positionKey(START)).not.toBe(positionKey(START.replace('KQkq', 'KQk')));
  });

  test('a winning bot steps aside rather than repeat', () => {
    const fen = '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1';
    const [mate] = matingMoves(fen, 2).moves;
    const after = new Chess(fen);
    after.move({ from: mate!.slice(0, 2), to: mate!.slice(2, 4) });
    const free = new Thinker(fen, { depth: 3 });
    free.run(() => false);
    const wary = new Thinker(fen, { depth: 3, seen: new Set([positionKey(after.fen())]) });
    wary.run(() => false);
    expect(wary.roots.find((root) => root.uci === mate)!.score).toBeCloseTo(0);
    expect(wary.choice!.uci).not.toBe(mate);
    expect(wary.choice!.score).toBeGreaterThan(400);
    expect(free.choice!.score).toBeGreaterThan(MATE_ZONE);
  });
});

describe('judgement', () => {
  const mirror = (fen: string) => {
    const [placement, turn, castling] = fen.split(' ');
    const swap = (text: string) => text.replace(/[a-z]/gi, (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()));
    return `${swap(placement!.split('/').reverse().join('/'))} ${turn === 'w' ? 'b' : 'w'} ${swap(castling!).split('').sort().join('') || '-'} - 0 1`;
  };

  test('both colours are judged alike', () => {
    for (const fen of [START, MIDDLEGAME, '8/5k2/3p4/1P1Kp3/4P3/8/8/8 w - - 0 1', 'r3k2r/8/8/8/8/8/P7/R3K2R w KQkq - 0 1']) {
      expect(evaluate(new FastBoard(mirror(fen)))).toBe(evaluate(new FastBoard(fen)));
    }
  });

  test('likes a passed pawn further on, a castled king, and pieces off the edge', () => {
    const score = (fen: string) => evaluate(new FastBoard(fen));
    expect(score('4k3/8/3P4/8/8/8/8/4K3 w - - 0 1')).toBeGreaterThan(score('4k3/8/8/8/3P4/8/8/4K3 w - - 0 1'));
    expect(score('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R4RK1 w kq - 0 1')).toBeGreaterThan(score('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'));
    expect(score('4k3/pppppppp/8/8/8/2N5/PPPPPPPP/4K3 w - - 0 1')).toBeGreaterThan(score('4k3/pppppppp/8/8/8/N7/PPPPPPPP/4K3 w - - 0 1'));
  });

  test('knows that two bare kings are a draw', () => {
    expect(evaluate(new FastBoard('4k3/8/8/8/8/8/8/4KB2 w - - 0 1'))).toBe(0);
  });
});

describe('the opening book', () => {
  test('every line is legal, all the way', () => {
    for (const [name, line] of Object.entries(OPENINGS)) {
      const chess = new Chess();
      for (const uci of line.split(' ')) expect([name, uci, new FastBoard(chess.fen()).find(uci) !== undefined && !!chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) })]).toEqual([name, uci, true]);
    }
  });

  test('answers from the first move, by any move order, and falls silent outside it', () => {
    expect(['e2e4', 'd2d4', 'c2c4', 'g1f3']).toContain(bookMove(START, () => 0.99));
    const chess = new Chess();
    chess.move('e4');
    const answers = new Set([0, 0.3, 0.6, 0.99].map((n) => bookMove(chess.fen(), () => n)));
    expect(answers).toEqual(new Set(['e7e5', 'c7c5', 'e7e6', 'c7c6']));
    expect(bookMove(MIDDLEGAME, () => 0)).toBeUndefined();
  });
});
