/** Decides whether a move achieves a puzzle goal, by looking at the board and nothing else. */
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { PuzzleGoal } from '../types/lesson.ts';
import { FastBoard, moveTo, toIndex, toUci } from './fast-board.ts';
import { PIECE_NAMES, POINTS, opposite, piecesOf, playUci, withTurn } from './position.ts';
import { MATE, Searcher, exchangeGain } from './search.ts';

export interface GoalVerdict {
  ok: boolean;
  /** Plain-language reason, written for the person building the puzzle. */
  why: string;
}

const yes = (why: string): GoalVerdict => ({ ok: true, why });
const no = (why: string): GoalVerdict => ({ ok: false, why });

const CENTRE: Square[] = ['d4', 'e4', 'd5', 'e5'];
const MINOR_HOMES: Record<Color, Square[]> = { w: ['b1', 'c1', 'f1', 'g1'], b: ['b8', 'c8', 'f8', 'g8'] };

const fileOf = (s: Square): number => s.charCodeAt(0) - 97;
const rankOf = (s: Square): number => Number(s[1]) - 1;

/** The straight line from `from` through `to`, excluding both, continuing to the edge. Null if they don't line up. */
function rayBeyond(from: Square, to: Square): { between: Square[]; beyond: Square[] } | null {
  const df = fileOf(to) - fileOf(from);
  const dr = rankOf(to) - rankOf(from);
  if ((df !== 0 && dr !== 0 && Math.abs(df) !== Math.abs(dr)) || (df === 0 && dr === 0)) return null;
  const sf = Math.sign(df);
  const sr = Math.sign(dr);
  const between: Square[] = [];
  const beyond: Square[] = [];
  let target = between;
  for (let f = fileOf(from) + sf, r = rankOf(from) + sr; f >= 0 && f < 8 && r >= 0 && r < 8; f += sf, r += sr) {
    const square = `${String.fromCharCode(97 + f)}${r + 1}` as Square;
    if (square === to) target = beyond;
    else target.push(square);
  }
  return { between, beyond };
}

/** The first piece met on a list of squares. */
const firstPiece = (chess: Chess, squares: Square[]): Square | undefined => squares.find((s) => chess.get(s));

function kingSquare(chess: Chess, color: Color): Square {
  return chess.findPiece({ type: 'k', color })[0]!;
}

/** Pawns of `color` with no enemy pawn ahead of them on their own or a neighbouring file. */
export function passedPawns(chess: Chess, color: Color): Square[] {
  const pawns = piecesOf(chess).filter((p) => p.type === 'p');
  return pawns
    .filter((p) => p.color === color)
    .filter((p) =>
      !pawns.some(
        (e) =>
          e.color !== color &&
          Math.abs(fileOf(e.square) - fileOf(p.square)) <= 1 &&
          (color === 'w' ? rankOf(e.square) > rankOf(p.square) : rankOf(e.square) < rankOf(p.square)),
      ),
    )
    .map((p) => p.square);
}

/**
 * What these goals must leave the player with, in points, once the opponent has replied as well as possible.
 * Without this, a "discovered attack" that also drops your queen would count.
 */
const MUST_KEEP: Partial<Record<PuzzleGoal['kind'], number>> = {
  fork: 1, skewer: 1, 'discovered-attack': 1, trap: 1,
  pin: 0, check: 0, 'double-check': 0, capture: 0, rescue: 0, develop: 0, center: 0,
};

/** Points the move wins or loses for the player after best play. Mates count as 100. */
export function outcomeOf(before: Chess, after: Chess): number {
  const start = new FastBoard(before.fen()).material();
  const score = -new Searcher(new FastBoard(after.fen()), { maxNodes: 20_000 }).value(2);
  if (Math.abs(score) > MATE / 2) return score > 0 ? 100 : -100;
  return (score - start) / 100;
}

/** The capture that wins the piece on `square`, as SAN, for whoever is to move. */
function refutation(after: Chess, square: Square): string {
  const board = new FastBoard(after.fen());
  let best: { uci: string; gain: number } | undefined;
  const value = [0, 1, 3, 3, 5, 9, 0];
  for (const m of board.legalMoves()) {
    if (moveTo(m) !== toIndex(square)) continue;
    const victim = value[board.squares[toIndex(square)]! & 7]!;
    board.make(m);
    const gain = victim - exchangeGain(board, toIndex(square)) / 100;
    board.unmake(m);
    if (!best || gain > best.gain) best = { uci: toUci(m), gain };
  }
  return best ? (after.moves({ verbose: true }).find((m) => m.lan === best.uci)?.san ?? best.uci) : 'a capture';
}

/**
 * Does playing `uci` in `fen` achieve `goal`?
 *
 * `win-material`, `hold` and `line` cannot be judged from one move, so they are only ever satisfied by
 * the moves listed in the lesson. The validator proves those separately.
 */
export function achievesGoal(fen: string, uci: string, goal: PuzzleGoal): GoalVerdict {
  const before = new Chess(fen);
  const after = new Chess(fen);
  const move = playUci(after, uci);
  if (!move) return no(`${uci} is not a legal move here`);
  const verdict = judge(before, after, move, goal);
  const floor = MUST_KEEP[goal.kind];
  if (!verdict.ok || floor === undefined || after.isCheckmate()) return verdict;
  const points = outcomeOf(before, after);
  if (points >= floor) return verdict;
  if (points <= -100) return no(`${verdict.why}, but then you get mated`);
  return no(points < 0 ? `${verdict.why}, but it loses ${-points} point(s) after the best reply` : `${verdict.why}, but after the best reply nothing is won`);
}

function judge(before: Chess, after: Chess, move: Move, goal: PuzzleGoal): GoalVerdict {
  const us = move.color;
  const them = opposite(us);
  const mover = move.promotion ?? move.piece;
  const theirTurn = new FastBoard(after.fen());
  const ourTurn = new FastBoard(withTurn(after.fen(), us));

  const loses = (square: Square): boolean => exchangeGain(theirTurn, toIndex(square)) > 0;
  const wins = (square: Square): boolean => exchangeGain(ourTurn, toIndex(square)) > 0;
  const hits = (target: Square, by: Square): boolean => after.attackers(target, us).includes(by);
  const name = (square: Square): string => {
    const p = after.get(square);
    return p ? `the ${PIECE_NAMES[p.type]} on ${square}` : `the empty square ${square}`;
  };
  const enemyOn = (square: Square): PieceSymbol | null => {
    const p = after.get(square);
    return p?.color === them ? p.type : null;
  };
  const hangs = loses(move.to) ? no(`${name(move.to)} can simply be taken by ${refutation(after, move.to)}`) : yes('');

  switch (goal.kind) {
    case 'checkmate':
      return after.isCheckmate() ? yes('checkmate') : no(after.isStalemate() ? 'this is stalemate, not checkmate' : 'this is not checkmate');

    case 'check':
      if (!after.inCheck()) return no('this does not give check');
      return after.isCheckmate() || !loses(move.to) ? yes('gives check safely') : hangs;

    case 'double-check': {
      const checkers = after.attackers(kingSquare(after, them), us);
      return checkers.length >= 2 ? yes(`check from ${checkers.join(' and ')}`) : no('only one piece gives check, or none');
    }

    case 'stalemate': {
      if (after.isStalemate()) return yes('stalemate');
      const replies = after.moves();
      if (!replies.length) return no('this is checkmate');
      const forced = replies.every((reply) => {
        const next = new Chess(after.fen());
        next.move(reply);
        return next.isStalemate();
      });
      return forced ? yes('every reply gives stalemate') : no('the opponent can avoid stalemate');
    }

    case 'capture': {
      const taken = move.isEnPassant() ? (`${move.to[0]}${move.from[1]}` as Square) : move.to;
      if (!move.captured || (goal.target !== taken && goal.target !== move.to)) return no(`this does not capture on ${goal.target}`);
      const lost = exchangeGain(theirTurn, toIndex(move.to)) / 100;
      return POINTS[move.captured] >= lost ? yes(`takes the ${PIECE_NAMES[move.captured]}`) : no(`wins ${POINTS[move.captured]} but loses ${lost} back`);
    }

    case 'fork': {
      if (goal.targets.length < 2) return no('a fork needs at least two targets');
      for (const target of goal.targets) {
        const type = enemyOn(target);
        if (!type) return no(`there is no enemy piece on ${target}`);
        if (!hits(target, move.to)) return no(`${name(move.to)} does not attack ${target}`);
        if (type !== 'k' && !wins(target)) return no(`${name(target)} is attacked but guarded, so nothing is won there`);
      }
      return loses(move.to) ? hangs : yes(`forks ${goal.targets.join(' and ')}`);
    }

    case 'pin':
    case 'skewer': {
      const front = goal.kind === 'pin' ? goal.pinned : goal.front;
      const { behind } = goal;
      if (!'brq'.includes(mover)) return no(`a ${PIECE_NAMES[mover]} cannot ${goal.kind} anything`);
      const frontType = enemyOn(front);
      const behindType = enemyOn(behind);
      if (!frontType) return no(`there is no enemy piece on ${front}`);
      if (!behindType) return no(`there is no enemy piece on ${behind}`);
      if (!hits(front, move.to)) return no(`${name(move.to)} does not attack ${front}`);
      const ray = rayBeyond(move.to, front);
      if (!ray || firstPiece(after, ray.beyond) !== behind) return no(`${behind} is not next in line behind ${front}`);
      if (loses(move.to)) return hangs;
      if (goal.kind === 'pin') {
        return behindType === 'k' || POINTS[behindType] > POINTS[frontType]
          ? yes(`pins ${front} to ${behind}`)
          : no(`${name(behind)} is not worth more than ${name(front)}, so nothing is pinned`);
      }
      if (frontType !== 'k' && POINTS[frontType] < POINTS[behindType]) return no(`the bigger piece must stand in front; this is a pin`);
      ourTurn.squares[toIndex(front)] = 0;
      return exchangeGain(ourTurn, toIndex(behind)) > 0
        ? yes(`skewers ${front} against ${behind}`)
        : no(`when ${front} steps aside, ${name(behind)} is still guarded`);
    }

    case 'discovered-attack': {
      const { attacker, target } = goal;
      if (attacker === move.to || attacker === move.from) return no('the attacker must be a piece that stayed still');
      if (after.get(attacker)?.color !== us) return no(`you have no piece on ${attacker}`);
      const type = enemyOn(target);
      if (!type) return no(`there is no enemy piece on ${target}`);
      if (before.attackers(target, us).includes(attacker)) return no(`${attacker} already attacked ${target}`);
      if (!hits(target, attacker)) return no(`${attacker} still does not attack ${target}`);
      return type === 'k' || wins(target) ? yes(`uncovers ${attacker} against ${target}`) : no(`${name(target)} is guarded, so nothing is won there`);
    }

    case 'trap': {
      const type = enemyOn(goal.target);
      if (!type || type === 'k') return no(`there is no enemy piece to trap on ${goal.target}`);
      if (!wins(goal.target)) return no(`${name(goal.target)} is not under a real attack`);
      for (const escape of after.moves({ square: goal.target, verbose: true })) {
        const next = new FastBoard(escape.after);
        const net = exchangeGain(next, toIndex(escape.to)) - (escape.captured ? POINTS[escape.captured] * 100 : 0);
        if (net <= 0) return no(`${name(goal.target)} escapes with ${escape.san}`);
      }
      return loses(move.to) ? hangs : yes(`${name(goal.target)} has nowhere safe to go`);
    }

    case 'escape-check': {
      if (!before.inCheck()) return no('you were not in check');
      const checkers = before.attackers(kingSquare(before, us), them);
      const taken = move.isEnPassant() ? (`${move.to[0]}${move.from[1]}` as Square) : move.to;
      const how = move.captured && checkers.includes(taken) ? 'capture' : move.piece === 'k' ? 'move' : 'block';
      return !goal.how || goal.how === how ? yes(`gets out of check: ${how}`) : no(`this gets out by "${how}", not "${goal.how}"`);
    }

    case 'rescue': {
      const start = before.get(goal.piece);
      if (start?.color !== us) return no(`you have no piece on ${goal.piece}`);
      const danger = new FastBoard(withTurn(before.fen(), them));
      if (exchangeGain(danger, toIndex(goal.piece)) <= 0) return no(`${goal.piece} was not in danger`);
      const now = move.from === goal.piece ? move.to : goal.piece;
      const attackers = before.attackers(goal.piece, them);
      const how =
        move.from === goal.piece ? 'move'
        : move.captured && attackers.includes(move.to) ? 'capture'
        : after.attackers(goal.piece, them).length < attackers.length ? 'block'
        : 'defend';
      if (loses(now)) return no(`${name(now)} can still be won by ${refutation(after, now)}`);
      if (loses(move.to)) return hangs;
      return !goal.how || goal.how === how ? yes(`saves it: ${how}`) : no(`this saves it by "${how}", not "${goal.how}"`);
    }

    case 'castle': {
      const right = goal.side === 'king' ? move.isKingsideCastle() : move.isQueensideCastle();
      return right ? yes('castles') : no(`this is not castling on the ${goal.side} side`);
    }

    case 'en-passant':
      return move.isEnPassant() ? yes('en passant') : no('this is not en passant');

    case 'promote':
      return move.promotion === goal.to ? yes(`promotes to a ${PIECE_NAMES[goal.to]}`) : no(`this does not promote to a ${PIECE_NAMES[goal.to]}`);

    case 'develop':
      if (!'nb'.includes(move.piece) || !MINOR_HOMES[us].includes(move.from)) return no('only a knight or bishop leaving its starting square counts');
      if (move.to[1] === (us === 'w' ? '1' : '8')) return no('it is still on the back rank');
      return loses(move.to) ? hangs : yes('develops a piece');

    case 'center':
      if (move.piece !== 'p' || !CENTRE.includes(move.to)) return no('a pawn must land on d4, e4, d5 or e5');
      return loses(move.to) ? hangs : yes('stakes a claim in the centre');

    case 'reach':
      return mover === goal.piece && move.to === goal.square ? yes(`reaches ${goal.square}`) : no(`this does not bring a ${PIECE_NAMES[goal.piece]} to ${goal.square}`);

    case 'opposition': {
      if (move.piece !== 'k') return no('the king has to take the opposition');
      const ours = kingSquare(after, us);
      const theirs = kingSquare(after, them);
      const df = Math.abs(fileOf(ours) - fileOf(theirs));
      const dr = Math.abs(rankOf(ours) - rankOf(theirs));
      const gap = Math.max(df, dr) - 1;
      const wanted = goal.distant ? [3, 5] : [1];
      return (df === 0 || dr === 0) && wanted.includes(gap)
        ? yes(`kings on ${ours} and ${theirs}, opponent to move`)
        : no(`kings on ${ours} and ${theirs} are not in ${goal.distant ? 'distant' : 'direct'} opposition`);
    }

    case 'passed-pawn': {
      const was = passedPawns(before, us).length;
      const now = passedPawns(after, us);
      return now.length > was ? yes(`passed pawn on ${now.join(', ')}`) : no('no new passed pawn');
    }

    case 'win-material':
    case 'hold':
    case 'line':
      return no('only the listed line counts for this goal');
  }
}

/** Every legal move that achieves the goal, as UCI. */
export function movesAchieving(fen: string, goal: PuzzleGoal): string[] {
  return new Chess(fen)
    .moves({ verbose: true })
    .map((m) => m.lan)
    .filter((uci) => achievesGoal(fen, uci, goal).ok);
}
