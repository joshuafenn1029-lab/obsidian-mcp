import { useCallback, useEffect, useRef, useState } from 'react';
import { juice } from '../../audio';
import type { MoveReport } from '../../engine';
import type { PlayableStep, StepPlayerProps } from './types';

export interface Attempt {
  /** Hints on show, the free one in a boss fight included. */
  hintsShown: number;
  hints: string[];
  /** Everything has been said. Time to light up a square. */
  outOfHints: boolean;
  mistakes: number;
  solved: boolean;
  takeHint: () => void;
  /** Reports a mistake. Without a text of its own it uses the next line written for the step. */
  fail: (text?: string, report?: MoveReport) => void;
  solve: () => void;
}

/** The part every kind of step shares: hints, mistakes, and telling the parent once. */
export function useAttempt(step: PlayableStep, { mode, chalk = false, onMistake, onSolved }: Pick<StepPlayerProps, 'mode' | 'chalk' | 'onMistake' | 'onSolved'>): Attempt {
  const free = chalk ? 1 : 0;
  const [taken, setTaken] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [solved, setSolved] = useState(false);
  const finished = useRef(false);
  const callbacks = useRef({ onMistake, onSolved });
  useEffect(() => {
    callbacks.current = { onMistake, onSolved };
  });

  const total = step.hints.length;
  const hintsShown = Math.min(total, mode === 'boss' ? free : taken);

  const takeHint = useCallback(() => {
    juice('hint');
    setTaken((n) => Math.min(total, n + 1));
  }, [total]);

  const fail = useCallback(
    (text?: string, report?: MoveReport) => {
      if (finished.current) return;
      setMistakes(mistakes + 1);
      callbacks.current.onMistake({ text: text ?? step.oops[mistakes % step.oops.length] ?? step.prompt, report });
    },
    [step, mistakes],
  );

  const solve = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setSolved(true);
    callbacks.current.onSolved({ firstTry: mistakes === 0, hintsUsed: taken, text: step.success });
  }, [step, mistakes, taken]);

  return { hintsShown, hints: step.hints, outOfHints: mode === 'lesson' && taken >= total, mistakes, solved, takeHint, fail, solve };
}
