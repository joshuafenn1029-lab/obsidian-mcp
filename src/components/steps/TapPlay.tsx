import { useEffect, useState } from 'react';
import type { Square } from 'chess.js';
import { juice } from '../../audio';
import { ChessBoard, type ChessBoardProps } from '../board';
import { Button } from '../kit/Button';
import { sideToMove } from './PuzzlePlay';
import { StepFrame } from './StepFrame';
import type { PlayProps } from './types';
import { useAttempt } from './useAttempt';

type Verdicts = NonNullable<ChessBoardProps['verdicts']>;

/** Tap every square that fits, then check. */
export function TapPlay({ step, mode, boardSize, room, stone, coachAway, showLegal, chalk, paused = false, reviewing = false, onResume, onMistake, onSolved }: PlayProps<'tap'>) {
  const attempt = useAttempt(step, { mode, chalk, onMistake, onSolved });
  const [on, setOn] = useState<Square[]>([]);
  const [verdicts, setVerdicts] = useState<Verdicts | null>(null);
  const checked = verdicts !== null;

  /** After a wrong check the good squares stay on, so only the thinking has to be done again. */
  const tidy = (): Square[] => {
    const kept = on.filter((square) => step.answer.includes(square));
    setVerdicts(null);
    setOn(kept);
    return kept;
  };

  const busy = paused || reviewing;
  useEffect(() => {
    if (!busy && checked && !attempt.solved) tidy();
    // Only the end of the feedback matters: that is when the player is back at the board.
  }, [busy]);

  const toggle = (square: Square) => {
    if (paused || attempt.solved) return;
    juice('tap');
    onResume?.();
    const now = checked ? tidy() : on;
    setOn(now.includes(square) ? now.filter((s) => s !== square) : [...now, square]);
  };

  const check = () => {
    const wrong = on.filter((square) => !step.answer.includes(square));
    const missed = step.answer.filter((square) => !on.includes(square));
    const paint: Verdicts = {};
    for (const square of on) paint[square] = step.answer.includes(square) ? 'right' : 'wrong';
    // In a boss fight the round goes on, so what is still missing stays a secret.
    if (mode === 'lesson') for (const square of missed) paint[square] = 'missed';
    setVerdicts(paint);
    if (!wrong.length && !missed.length) {
      attempt.solve();
      return;
    }
    const written = step.wrongSquares?.find(({ square }) => wrong.includes(square))?.text;
    attempt.fail(written ?? (wrong.length ? undefined : `Right so far, but ${missed.length === 1 ? 'one is' : `${missed.length} are`} still missing.`));
  };

  const lead = attempt.outOfHints && !checked ? step.answer.find((square) => !on.includes(square)) : undefined;

  return (
    <StepFrame
      attempt={attempt}
      mode={mode}
      boardSize={boardSize}
      room={room}
      stone={stone}
      coachAway={coachAway}
      prompt={step.prompt}
      mood={attempt.solved ? 'excited' : busy ? 'shocked' : 'thinking'}
      board={(size) => (
        <ChessBoard
          fen={step.board.fen}
          size={size}
          mode="tap"
          orientation={step.board.orientation ?? sideToMove(step.board.fen)}
          selected={on}
          verdicts={verdicts ?? undefined}
          onSquarePress={toggle}
          showLegal={showLegal}
          marks={step.board.marks}
          arrows={step.board.arrows}
          glow={lead ? [lead] : undefined}
          disabled={paused || attempt.solved}
        />
      )}
      aside={
        <Button
          label="Check"
          hint={on.length ? `Check ${on.length} ${on.length === 1 ? 'square' : 'squares'}` : 'Check. Tap at least one square first'}
          small
          disabled={!on.length || checked || paused || attempt.solved}
          onPress={check}
        />
      }
    />
  );
}
