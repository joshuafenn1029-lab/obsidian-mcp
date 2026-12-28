import type { MoveReport } from '../../engine';
import type { BossRound, LessonStep, StoryStep } from '../../types/lesson';

export type PlayableStep = Exclude<LessonStep, StoryStep> | BossRound;

export interface StepPlayerProps {
  /** Give it a `key` per step: it keeps its own state. */
  step: PlayableStep;
  /** 'boss' hides the hint button and tightens the layout. */
  mode: 'lesson' | 'boss';
  boardSize: number;
  /** Height the whole step may take. When given, the board gives way (down to 264) until everything fits. */
  room?: number;
  /** Colour of the wall under the board, so it belongs to its world. */
  stone?: string;
  /** The coach has left the wall, because the parent is showing him somewhere else. */
  coachAway?: boolean;
  /** False hides legal-move dots (the boss trait "dims"). */
  showLegal?: boolean;
  /** Shows the first hint from the start, as chalk on the floor. */
  chalk?: boolean;
  /** Ignores input. */
  paused?: boolean;
  /** A mistake is being talked about. The board stays live: any input calls `onResume` and simply carries on. */
  reviewing?: boolean;
  onResume?: () => void;
  /** A wrong answer. `text` is ready to show: the written reply, or a live roast. */
  onMistake: (mistake: { text: string; report?: MoveReport }) => void;
  /** Finished. The board stays as it is until the step changes. `text` is the step's success line. */
  onSolved: (info: { firstTry: boolean; hintsUsed: number; text: string }) => void;
  /** Coach reactions in the middle of a line. In a lesson the coach at the wall says them as well. */
  onSay?: (text: string) => void;
}

/** What each kind of step receives: the same props with its own kind of step. */
export type PlayProps<K extends PlayableStep['type']> = Omit<StepPlayerProps, 'step'> & { step: Extract<PlayableStep, { type: K }> };
