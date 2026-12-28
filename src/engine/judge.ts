import { Chess } from 'chess.js';
import { achievesGoal } from '../rules/goals.ts';
import { playUci } from '../rules/position.ts';
import type { PuzzleStep } from '../types/lesson.ts';
import { reportOn, type Known } from './mistakes.ts';
import type { MoveVerdict } from './types.ts';

/** The position in front of the player at `ply`, after the line so far has been played. */
export function fenAtPly(step: PuzzleStep, ply: number): string {
  const chess = new Chess(step.board.fen);
  for (const move of step.line.slice(0, ply)) playUci(chess, move.uci);
  return chess.fen();
}

/** Judges a legal move at `ply` of a puzzle's line (0 = first player move, 2 = second, ...). */
export function judgeMove(step: PuzzleStep, ply: number, uci: string): MoveVerdict {
  if (step.line[ply]?.uci === uci) return { ok: true, via: 'line' };
  if (ply === 0 && step.alsoGood?.includes(uci)) return { ok: true, via: 'also-good' };
  const fen = fenAtPly(step, ply);
  if (ply === step.line.length - 1 && achievesGoal(fen, uci, step.goal).ok) return { ok: true, via: 'goal' };
  const text = ply === 0 ? step.wrongMoves.find((m) => m.uci === uci)?.text : undefined;
  const report = reportOn(fen, uci, knownAbout(step, ply));
  return text === undefined ? { ok: false, report } : { ok: false, text, report };
}

/** The validator has already proved what the goal promises, so the report does not have to look for it again. */
function knownAbout({ goal }: PuzzleStep, ply: number): Known {
  switch (goal.kind) {
    case 'checkmate':
      return { mate: true };
    case 'win-material':
      return { win: ply === 0 && goal.atLeast >= 2 };
    case 'hold':
      return goal.result === 'win' ? { win: true } : { promotion: true };
    default:
      return {};
  }
}
