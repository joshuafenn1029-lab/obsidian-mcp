import { CollectPlay } from './CollectPlay';
import { DuelPlay } from './DuelPlay';
import { PuzzlePlay } from './PuzzlePlay';
import { QuizPlay } from './QuizPlay';
import { TapPlay } from './TapPlay';
import type { StepPlayerProps } from './types';

/** Plays any interactive step: prompt, board, controls and hints. The parent shows feedback and moves on. */
export function StepPlayer({ step, ...rest }: StepPlayerProps) {
  switch (step.type) {
    case 'puzzle':
      return <PuzzlePlay step={step} {...rest} />;
    case 'tap':
      return <TapPlay step={step} {...rest} />;
    case 'collect':
      return <CollectPlay step={step} {...rest} />;
    case 'quiz':
      return <QuizPlay step={step} {...rest} />;
    case 'duel':
      return <DuelPlay step={step} {...rest} />;
  }
}
