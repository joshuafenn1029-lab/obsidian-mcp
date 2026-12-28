import { Chess } from 'chess.js';
import { FastBoard, SQUARE_NAMES, moveFrom, movePromotion, moveTo, playUci, toIndex } from '../../rules';
import { chooseMoveNow } from '../choose';
import { describeMistake } from '../mistakes';
import { unstoppablePawn } from '../runners';
import type { MoveReport } from '../types';
import { seeded } from './random';

type Case = [name: string, fen: string, uci: string, report: Omit<MoveReport, 'san'>];

const CASES: Case[] = [
  ['breaks up the guard of the back rank', '2rr2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', 'd2e2', { kind: 'allows-mate', reply: 'Rxd1+', later: true }],
  ['steps into mate on the spot', '3r2k1/5ppp/8/8/8/8/R4PPP/6K1 w - - 0 1', 'a2b2', { kind: 'allows-mate', reply: 'Rd1#' }],
  ['overlooks mate in one', '6k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', 'g1f1', { kind: 'missed-mate' }],
  ['overlooks mate in two', '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1', 'g1f1', { kind: 'missed-mate' }],
  ['stalemates a beaten king', '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', 'f1f7', { kind: 'stalemate' }],
  ['puts the queen where a rook can take her', '4k3/8/8/3r4/8/8/3Q4/4K3 w - - 0 1', 'd2d4', { kind: 'hangs-queen', piece: 'q', square: 'd4', reply: 'Rxd4' }],
  ['sells the queen for a pawn', '4k3/3p4/2p5/8/8/2Q5/8/4K3 w - - 0 1', 'c3c6', { kind: 'hangs-queen', piece: 'q', square: 'c6', reply: 'dxc6' }],
  ['sells the queen for a knight', '4k3/3p4/2n5/8/8/2Q5/8/4K3 w - - 0 1', 'c3c6', { kind: 'bad-trade', piece: 'q', square: 'c6', reply: 'dxc6' }],
  ['forgets a piece that was already attacked', 'r3k3/8/8/8/8/8/q7/1N2K3 w - - 0 1', 'e1f1', { kind: 'hangs-piece', piece: 'n', square: 'b1', reply: 'Qxb1+' }],
  ['walks into a fork', '4k3/7p/8/8/3n4/8/7P/R3K3 w - - 0 1', 'e1d2', { kind: 'bad-trade', piece: 'r', square: 'a1', reply: 'Nb3+', later: true }],
  ['walks past a free knight', '4k3/pp3ppp/8/8/3n4/8/PP3PPP/3RK3 w - - 0 1', 'h2h3', { kind: 'missed-win' }],
  ['does nothing in particular', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'a2a3', { kind: 'harmless' }],
  ['is mate, whatever the lesson wanted', '6k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', 'b1b8', { kind: 'harmless' }],
];

test.each(CASES)('%s', (_name, fen, uci, report) => {
  const { san, ...rest } = describeMistake(fen, uci);
  expect(san).toBe(playUci(new Chess(fen), uci)!.san);
  expect(rest).toEqual(report);
});

describe('an enemy pawn on the run', () => {
  /** Black needs four more pushes. A king in the square, once Black has moved, still catches it. */
  const RACE = '7k/8/8/p7/5K2/8/8/8 w - - 0 1';

  test('outside the square there is no catching it', () => {
    expect(describeMistake(RACE, 'f4g5')).toEqual({ kind: 'allows-promotion', san: 'Kg5', reply: 'a4', later: true });
    expect(describeMistake(RACE, 'f4f5')).toMatchObject({ kind: 'allows-promotion' });
  });

  test('inside the square it can still be caught, so nothing is said about it', () => {
    for (const uci of ['f4e4', 'f4e3']) expect(describeMistake(RACE, uci).kind).toBe('harmless');
  });

  test('a rook that lets it queen at once', () => {
    expect(describeMistake('7k/8/8/8/8/8/p5K1/R7 w - - 0 1', 'a1b1')).toMatchObject({ kind: 'allows-promotion' });
    // From h1 the rook still guards the corner.
    expect(describeMistake('7k/6p1/8/8/8/8/p5K1/R7 w - - 0 1', 'a1h1').kind).not.toBe('allows-promotion');
  });

  test('when it was already too late, that is still what there is to say', () => {
    expect(describeMistake('7k/8/p7/8/7K/8/8/8 w - - 0 1', 'h4g4')).toMatchObject({ kind: 'allows-promotion', reply: 'a5' });
    // Unless something bigger just happened.
    expect(describeMistake('4k3/8/p7/3r4/8/7K/6Q1/8 w - - 0 1', 'g2d2')).toMatchObject({ kind: 'hangs-queen', reply: 'Rxd2' });
  });

  test('the proof agrees with trying every defence, for every place a lone king can stand', () => {
    /** Black just keeps pushing. Does the pawn promote and live, whatever White does? */
    const getsThrough = (board: FastBoard, pawn: number): boolean => {
      const push = board.legalMoves().filter((m) => moveFrom(m) === pawn && [0, 5].includes(movePromotion(m))).pop();
      if (push === undefined) return false;
      board.make(push);
      const at = moveTo(push);
      const replies = board.legalMoves();
      const through = replies.length > 0 && replies.every((reply) => {
        if (moveTo(reply) === at) return false;
        board.make(reply);
        const next = movePromotion(push) !== 0 || getsThrough(board, at);
        board.unmake(reply);
        return next;
      });
      board.unmake(push);
      return through;
    };
    let caught = 0;
    let lost = 0;
    // The pawn on a7 may still take two steps at once.
    for (const pawn of ['a5', 'd4', 'g3', 'a7']) {
      for (const king of pawn === 'a7' ? SQUARE_NAMES.filter((square) => square > 'e') : SQUARE_NAMES) {
        const board = new FastBoard('7k/8/8/8/8/8/8/8 b - - 0 1');
        if (king === pawn || Math.max(Math.abs(king.charCodeAt(0) - 104), Math.abs(Number(king[1]) - 8)) < 2) continue;
        board.squares[toIndex(pawn)] = 9;
        board.squares[toIndex(king)] = 6;
        board.kings[0] = toIndex(king);
        if (board.attacked(toIndex(king), 8)) continue;
        const certain = unstoppablePawn(board) !== null;
        expect([pawn, king, certain]).toEqual([pawn, king, getsThrough(board, toIndex(pawn))]);
        if (certain) lost++;
        else caught++;
      }
    }
    expect(caught).toBeGreaterThan(30);
    expect(lost).toBeGreaterThan(30);
  });
});

test('nothing it says is ever untrue, over a few hundred moves from real games', () => {
  const random = seeded(11);
  const kinds = new Map<string, number>();
  for (let game = 0; game < 6; game++) {
    const chess = new Chess();
    for (let ply = 0; ply < 90 && !chess.isGameOver(); ply++) {
      if (ply > 5 && ply % 3 === 0) {
        const fen = chess.fen();
        const moves = chess.moves({ verbose: true });
        const played = moves[Math.floor(random() * moves.length)]!;
        const report = describeMistake(fen, played.lan);
        kinds.set(report.kind, (kinds.get(report.kind) ?? 0) + 1);
        const after = new Chess(played.after);
        const about = JSON.stringify({ fen, report });
        if (report.kind === 'stalemate') expect([about, after.isStalemate()]).toEqual([about, true]);
        if (report.piece) expect([about, after.get(report.square!)]).toEqual([about, { type: report.piece, color: played.color }]);
        if (!report.reply) continue;
        const reply = after.move(report.reply);
        expect([about, reply.san]).toEqual([about, report.reply]);
        if (report.later) continue;
        if (report.kind === 'allows-mate') expect([about, after.isCheckmate()]).toEqual([about, true]);
        if (report.kind === 'allows-promotion') expect([about, reply.promotion]).toEqual([about, 'q']);
        if (report.piece) {
          const taken = reply.isEnPassant() ? `${reply.to[0]}${reply.from[1]}` : reply.to;
          expect([about, reply.captured, taken]).toEqual([about, report.piece, report.square]);
        }
      }
      const uci = chooseMoveNow(chess.fen(), 3, 800, random)!;
      playUci(chess, uci);
    }
  }
  // The sample is worth nothing if it only ever met one kind of mistake.
  expect(kinds.size).toBeGreaterThanOrEqual(6);
});
