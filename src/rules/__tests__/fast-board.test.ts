import { Chess } from 'chess.js';
import { FastBoard, toUci } from '../fast-board';

const POSITIONS = [
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
  '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
  'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
  'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',
];

const count = (board: FastBoard, depth: number): number => {
  let nodes = 0;
  for (const m of board.pseudoMoves()) {
    if (!board.make(m)) continue;
    nodes += depth > 1 ? count(board, depth - 1) : 1;
    board.unmake(m);
  }
  return nodes;
};

describe('FastBoard agrees with chess.js', () => {
  test.each(POSITIONS)('on every sequence of three moves from %s', (fen) => {
    expect(count(new FastBoard(fen), 3)).toBe(new Chess(fen).perft(3));
  });

  test('move for move through random games', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let game = 0; game < 12; game++) {
      const chess = new Chess();
      while (!chess.isGameOver() && chess.moveNumber() < 40) {
        const legal = chess.moves({ verbose: true });
        expect(new FastBoard(chess.fen()).legalMoves().map(toUci).sort()).toEqual(legal.map((m) => m.lan).sort());
        chess.move(legal[random(legal.length)]!.san);
      }
    }
  });

  test('make and unmake leave no trace', () => {
    const board = new FastBoard(POSITIONS[1]!);
    const before = JSON.stringify([...board.squares, board.castling, board.enPassant, board.turn, ...board.kings]);
    count(board, 2);
    expect(JSON.stringify([...board.squares, board.castling, board.enPassant, board.turn, ...board.kings])).toBe(before);
  });
});
