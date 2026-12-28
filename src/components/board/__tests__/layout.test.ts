import { Chess } from 'chess.js';
import { colOf, measureBoard, readingOrder, rowOf, squareAt, squareIndex, squareName } from '../geometry';
import { firstLayout, readPlacement, reconcile, type Placed } from '../layout';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('geometry', () => {
  test.each([false, true])('a point on any square finds that square, flipped: %s', (flipped) => {
    for (let square = 0; square < 64; square++) {
      const x = colOf(square, flipped) * 44;
      const y = rowOf(square, flipped) * 44;
      for (const [dx, dy] of [[1, 1], [22, 22], [43, 43]] as const) expect(squareAt(x + dx, y + dy, 44, flipped)).toBe(square);
    }
  });

  test('a1 is bottom left for White and top right for Black', () => {
    expect([colOf(squareIndex('a1'), false), rowOf(squareIndex('a1'), false)]).toEqual([0, 7]);
    expect([colOf(squareIndex('a1'), true), rowOf(squareIndex('a1'), true)]).toEqual([7, 0]);
    expect(squareName(readingOrder(false)[0]!)).toBe('a8');
    expect(squareName(readingOrder(true)[0]!)).toBe('h1');
  });

  test('outside the board there is no square', () => {
    for (const [x, y] of [[-1, 10], [10, -1], [352, 10], [10, 352]] as const) expect(squareAt(x, y, 44, false)).toBe(-1);
  });

  test('squares are whole points and the board always fits', () => {
    for (let size = 232; size <= 540; size++) {
      const { cell, board, frame } = measureBoard(size);
      expect(Number.isInteger(cell)).toBe(true);
      expect(board + frame * 2).toBeCloseTo(size);
      expect(frame).toBeGreaterThanOrEqual(3);
      expect(frame).toBeLessThan(10);
    }
    expect(measureBoard(358).cell).toBe(44);
  });
});

describe('following pieces from one position to the next', () => {
  const on = (pieces: Placed[], square: Parameters<typeof squareIndex>[0]) => pieces.find((piece) => piece.square === squareIndex(square));
  /** Plays a move in a position and returns the layout before it and the change it makes. */
  function change(fen: string, san: string) {
    const chess = new Chess(fen);
    const before = firstLayout(fen);
    chess.move(san);
    return { before, after: reconcile(before, chess.fen()) };
  }

  test('a quiet move is the same piece somewhere else', () => {
    const { before, after } = change(START, 'Nf3');
    expect(after.moved).toEqual([on(before, 'g1')!.id]);
    expect(on(after.pieces, 'f3')!.id).toBe(on(before, 'g1')!.id);
    expect([after.gone, after.born, after.fresh]).toEqual([[], [], false]);
  });

  test('a capture takes off the victim, not the taker', () => {
    const { before, after } = change('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'exd5');
    expect(after.gone.map((piece) => [piece.color, squareName(piece.square)])).toEqual([['b', 'd5']]);
    expect(on(after.pieces, 'd5')!.id).toBe(on(before, 'e4')!.id);
  });

  test('castling moves both king and rook', () => {
    const { before, after } = change('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O-O');
    expect(new Set(after.moved)).toEqual(new Set([on(before, 'e1')!.id, on(before, 'a1')!.id]));
    expect(on(after.pieces, 'd1')!.type).toBe('r');
    expect(on(after.pieces, 'h1')!.id).toBe(on(before, 'h1')!.id);
  });

  test('en passant takes a pawn from beside the square', () => {
    const { after } = change('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6');
    expect(after.gone.map((piece) => squareName(piece.square))).toEqual(['d5']);
  });

  test('a promoted pawn keeps its identity, also when it takes something', () => {
    const { before, after } = change('1n5k/P7/8/8/8/8/8/K7 w - - 0 1', 'axb8=Q+');
    expect(on(after.pieces, 'b8')).toMatchObject({ type: 'q', id: on(before, 'a7')!.id });
    expect(after.gone.map((piece) => piece.type)).toEqual(['n']);
    const back = reconcile(after.pieces, '1n5k/P7/8/8/8/8/8/K7 w - - 0 1');
    expect(on(back.pieces, 'a7')!.id).toBe(on(before, 'a7')!.id);
    expect(back.born).toEqual([on(back.pieces, 'b8')!.id]);
  });

  test('a new puzzle is a fresh position, and pieces that stay put are left alone', () => {
    const before = firstLayout(START);
    const after = reconcile(before, '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
    expect(after.fresh).toBe(true);
    expect(on(after.pieces, 'f2')!.id).toBe(on(before, 'f2')!.id);
  });

  test('through whole games every piece has its own slot and stands where the position says', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let game = 0; game < 6; game++) {
      const chess = new Chess();
      let pieces = firstLayout(chess.fen());
      for (let ply = 0; ply < 120 && !chess.isGameOver(); ply++) {
        const moves = chess.moves();
        chess.move(moves[Math.floor(random() * moves.length)]!);
        const next = reconcile(pieces, chess.fen());
        expect(next.fresh).toBe(false);
        expect(next.born).toEqual([]);
        expect(next.moved.length).toBeLessThanOrEqual(2);
        expect(new Set(next.pieces.map((piece) => piece.id)).size).toBe(next.pieces.length);
        const standing = next.pieces.map(({ type, color, square }) => ({ type, color, square })).sort((a, b) => a.square - b.square);
        expect(standing).toEqual(readPlacement(chess.fen()).sort((a, b) => a.square - b.square));
        pieces = next.pieces;
      }
    }
  });
});
