/** Every level has to be clearly better than the one below, or the ladder on the Spar screen is a lie. */
import { Chess } from 'chess.js';
import { POINTS, piecesOf, playUci } from '../../rules';
import { chooseMoveNow } from '../choose';
import type { BotLevel } from '../types';
import { seeded } from './random';

/** Roughly what a slow phone manages in the time level 5 is allowed. */
const NODES = 5_000;
const GAMES = 12;
const LONGEST = 160;

/** 1 for a win by `strong`, 0 for a loss. A game that drags on is counted by the pieces left. */
function play(strong: BotLevel, weak: BotLevel, game: number): number {
  const random = seeded(strong * 1000 + (game >> 1));
  const chess = new Chess();
  // A few random moves first, the same for both halves of a pair, so that no two pairs are alike.
  for (let i = 0; i < 4; i++) {
    const moves = chess.moves();
    chess.move(moves[Math.floor(random() * moves.length)]!);
  }
  const color = game % 2 ? 'b' : 'w';
  const seen = [chess.fen()];
  while (!chess.isGameOver() && seen.length < LONGEST) {
    const level = chess.turn() === color ? strong : weak;
    playUci(chess, chooseMoveNow(chess.fen(), level, NODES, random, seen)!);
    seen.push(chess.fen());
  }
  if (chess.isCheckmate()) return chess.turn() === color ? 0 : 1;
  if (chess.isGameOver()) return 0.5;
  const lead = piecesOf(chess).reduce((sum, piece) => sum + (piece.color === color ? POINTS[piece.type] : -POINTS[piece.type]), 0);
  return lead > 3 ? 1 : lead < -3 ? 0 : 0.5;
}

test.each([[2, 1], [3, 2], [4, 3], [5, 4]] as const)('level %i beats level %i', (strong, weak) => {
  let score = 0;
  for (let game = 0; game < GAMES; game++) score += play(strong, weak, game);
  expect(score / GAMES).toBeGreaterThanOrEqual(0.75);
}, 20_000);
