/** Works out what a mistaken move really did. Everything it says is proved on the board, because it is then said out loud. */
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { FastBoard, PAWN, PIECE_VALUE, QUEEN, moveFrom, movePromotion, moveTo, toSquare, toUci, type FastMove } from '../rules/fast-board.ts';
import { playUci } from '../rules/position.ts';
import { matingMoves } from '../rules/search.ts';
import { unstoppablePawn } from './runners.ts';
import { MATE_ZONE, Thinker, type RootMove, type ThinkerOptions } from './thinker.ts';
import type { MoveReport } from './types.ts';

/** This runs between a player's move and the reaction to it, so the whole report has to fit in a blink on a slow phone. */
const NODES = 2_000;
const MATE_NODES = 400;
/** A quiet reply is only worth explaining if it wins a good deal more than simply taking something. */
const PLAIN_CAPTURE = 0.6;
/** Losing at least this share of a piece's value is losing it for nothing. Less than that is a poor trade. */
const FOR_NOTHING = 0.75;

const SYMBOLS: PieceSymbol[] = ['p', 'p', 'n', 'b', 'r', 'q', 'k'];

/** Things already certain about the position because the lesson has been proved. */
export interface Known {
  /** The player could force mate, and the prompt says so. Losing the queen on the way is then the better story. */
  mate?: boolean;
  /** Some other move wins the game or at least two points. */
  win?: boolean;
  /** Only the listed moves stop the enemy pawn. */
  promotion?: boolean;
}

export function describeMistake(fen: string, uci: string): MoveReport {
  return reportOn(fen, uci, {});
}

export function reportOn(fen: string, uci: string, known: Known): MoveReport {
  const chess = new Chess(fen);
  const played = playUci(chess, uci);
  if (!played) return { kind: 'harmless', san: uci };
  const { san } = played;
  if (chess.isStalemate()) return { kind: 'stalemate', san };
  if (chess.isCheckmate()) return { kind: 'harmless', san };

  const after = chess.fen();
  const say = (reply: string): string => playUci(new Chess(after), reply)?.san ?? reply;

  const [mate] = matingMoves(after, 1).moves;
  if (mate) return { kind: 'allows-mate', san, reply: say(mate) };
  const [slowMate] = matingMoves(after, 2, MATE_NODES).moves;
  if (slowMate) return { kind: 'allows-mate', san, reply: say(slowMate), later: true };
  const board = new FastBoard(after);
  const best = weigh(board);
  if (best && best.score > MATE_ZONE) return { kind: 'allows-mate', san, reply: say(best.uci), later: true };

  const missedMate = known.mate || missesMate(fen, uci);
  if (missedMate && !known.mate) return { kind: 'missed-mate', san };

  const runner = unstoppablePawn(board);
  const through: MoveReport | null = runner === null ? null
    : { kind: 'allows-promotion', san, reply: say(toUci(runner)), ...(movePromotion(runner) ? {} : { later: true as const }) };
  if (known.promotion) return through ?? { kind: 'allows-promotion', san };
  if (through && couldStopIt(fen)) return through;

  const start = new FastBoard(fen).material();
  const lost = best ? start + best.score : 0;
  const loss = best && lost >= 100 ? explain(board, best, start) : null;
  const report = loss && tell(loss, san, say(toUci(loss.reply)));
  if (report && !(missedMate && report.piece === 'p')) return report;
  if (missedMate) return { kind: 'missed-mate', san };
  if (through) return through;
  if (known.win || missesWin(fen, start, lost)) return { kind: 'missed-win', san };
  return { kind: 'harmless', san };
}

/** The best move for the side to move, judged by material alone. Null without legal moves, or none that `only` allows. */
function weigh(position: string | FastBoard, options: Partial<ThinkerOptions> = {}, nodes = NODES): RootMove | null {
  const thinker = new Thinker(position, { depth: 5, judge: (board) => board.material(), memory: 12, ...options });
  thinker.run(() => thinker.nodes >= nodes);
  return thinker.choice;
}

function missesMate(fen: string, uci: string): boolean {
  if (matingMoves(fen, 1).moves.length) return true;
  const { moves, complete } = matingMoves(fen, 2, MATE_NODES);
  return complete && moves.length > 0 && !moves.includes(uci);
}

/** Was there any move after which the pawn is not certain to get through? If not, something else may be the bigger news. */
function couldStopIt(fen: string): boolean {
  const board = new FastBoard(fen);
  return board.legalMoves().some((m) => {
    board.make(m);
    const lost = unstoppablePawn(board) !== null;
    board.unmake(m);
    return !lost;
  });
}

interface Loss {
  /** Centipawns lost compared with before the move. */
  amount: number;
  reply: FastMove;
  piece?: number;
  square?: number;
  promotes: boolean;
  later: boolean;
}

const isPassant = (board: FastBoard, m: FastMove): boolean =>
  moveTo(m) === board.enPassant && (board.squares[moveFrom(m)]! & 7) === PAWN && (moveFrom(m) & 7) !== (moveTo(m) & 7);

/** Simply taking something, as opposed to a clever quiet move or a promotion. */
const isPlain = (board: FastBoard, m: FastMove): boolean => !movePromotion(m) && (board.squares[moveTo(m)] !== 0 || isPassant(board, m));

const takenOn = (board: FastBoard, m: FastMove): number => (isPassant(board, m) ? board.enPassant + (board.turn ? 16 : -16) : moveTo(m));

/** Finds the plainest true story behind a loss: something that can just be taken, if that is most of the damage. */
function explain(board: FastBoard, best: RootMove, start: number): Loss {
  const amount = start + best.score;
  const direct = isPlain(board, best.move);
  const taking = direct ? best : weigh(board, { only: isPlain });
  const plain = taking ? start + taking.score : 0;
  if (taking && plain >= 100 && plain >= amount * PLAIN_CAPTURE) {
    const square = takenOn(board, taking.move);
    const piece = board.squares[square]! & 7;
    if (plain <= PIECE_VALUE[piece]! + 50) return { amount: plain, reply: taking.move, piece, square, promotes: false, later: false };
  }
  const story = followUp(board, best.move);
  const atOnce = movePromotion(best.move) !== 0 || (direct && story.square === takenOn(board, best.move));
  return { amount, reply: best.move, later: !atOnce, ...story };
}

/** Plays out the best defence after `reply` to see what ends up lost, and where it stands now. */
function followUp(board: FastBoard, reply: FastMove): { piece?: number; square?: number; promotes: boolean } {
  const line: FastMove[] = [];
  const standing = Int8Array.from(board.squares);
  let piece: number | undefined;
  let square: number | undefined;
  let promotes = false;
  /** Where a piece now on `at` stood before the line began. */
  const origin = (at: number): number => line.reduceRight((from, m) => (moveTo(m) === from ? moveFrom(m) : from), at);
  let next: FastMove | undefined = reply;
  for (let turn = 0; next !== undefined && turn < 7; turn++) {
    if (turn % 2 === 0) {
      if (movePromotion(next)) promotes = true;
      const from = board.squares[moveTo(next)] ? origin(moveTo(next)) : -1;
      const victim = from < 0 ? 0 : standing[from]! & 7;
      if (victim && (piece === undefined || PIECE_VALUE[victim]! > PIECE_VALUE[piece]!)) {
        piece = victim;
        square = from;
      }
    }
    board.make(next);
    line.push(next);
    next = weigh(board, { depth: 3 }, 300)?.move;
  }
  while (line.length) board.unmake(line.pop()!);
  return { piece, square, promotes };
}

function tell(loss: Loss, san: string, reply: string): MoveReport | null {
  const later = loss.later ? { later: true as const } : {};
  if (loss.promotes && loss.piece !== QUEEN) return { kind: 'allows-promotion', san, reply, ...later };
  // A pawn that might fall in three moves' time is an opinion, not a fact.
  if (loss.piece === undefined || loss.square === undefined || (loss.later && loss.amount < 200)) return null;
  const piece = SYMBOLS[loss.piece]!;
  const square = toSquare(loss.square) as Square;
  const forNothing = loss.amount >= PIECE_VALUE[loss.piece]! * FOR_NOTHING;
  const kind = !forNothing ? 'bad-trade' : piece === 'q' ? 'hangs-queen' : 'hangs-piece';
  return { kind, san, piece, square, reply, ...later };
}

/** Was there a move that wins at least two points, and two more than this one ends up with? */
function missesWin(fen: string, start: number, lost: number): boolean {
  const gain = (weigh(fen)?.score ?? start) - start;
  return gain >= 200 && gain + lost >= 200;
}
