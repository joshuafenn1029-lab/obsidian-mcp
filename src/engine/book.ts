/** The first few moves of the openings the Library teaches, so that the better bots start like people who can read. */
import { FastBoard, toUci } from '../rules/fast-board.ts';
import { positionKey } from './thinker.ts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const OPENINGS: Record<string, string> = {
  italian: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6',
  'two knights': 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8',
  spanish: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7',
  berlin: 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 d2d3 f8c5',
  scotch: 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 b1c3 f8b4',
  "queen's gambit": 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8',
  slav: 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3 b8d7',
  london: 'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 f8d6 f4g3 e8g8',
  sicilian: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6',
  'open sicilian': 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5',
  french: 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7',
  'french advance': 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6',
  'caro-kann': 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6',
  "king's indian": 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8',
  nimzo: 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8',
  english: 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6',
  reti: 'g1f3 d7d5 g2g3 g8f6 f1g2 c7c6 e1g1 c8f5',
};

let pages: Map<string, string[]> | undefined;

function read(): Map<string, string[]> {
  const known = new Map<string, string[]>();
  for (const line of Object.values(OPENINGS)) {
    const board = new FastBoard(START);
    for (const uci of line.split(' ')) {
      const move = board.legalMoves().find((m) => toUci(m) === uci);
      if (move === undefined) break;
      const key = positionKey(board);
      const answers = known.get(key) ?? [];
      if (!answers.includes(uci)) answers.push(uci);
      known.set(key, answers);
      board.make(move);
    }
  }
  return known;
}

/** A move from the book, or undefined once the game has left it. */
export function bookMove(fen: string, random: () => number): string | undefined {
  pages ??= read();
  const answers = pages.get(positionKey(fen));
  return answers?.[Math.floor(random() * answers.length)];
}
