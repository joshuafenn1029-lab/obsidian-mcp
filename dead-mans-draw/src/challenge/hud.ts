// CONTRACT: what the HUD of the shooting gallery and the quick-draw drill shows. Written by the scenes in src/challenge, read by src/ui.
import { createStore } from '../core/store';
import type { Call } from '../duel/hud';

export interface ChallengeHud {
  on: boolean;
  mode: 'accuracy' | 'quickdraw';
  /** 'Bottles at twelve paces', 'Draw 3 of 7'. */
  title: string;
  /** Whole seconds left, or null when there is no clock. */
  seconds: number | null;
  points: number;
  combo: number;
  /** Rounds left in the cylinder, and how many it holds. */
  rounds: number;
  cylinder: number;
  reloading: boolean;
  /** Finished draws in milliseconds; null for a foul. */
  times: (number | null)[];
  call: Call | null;
  hint: string | null;
  paused: boolean;
}
export const challengeHud = createStore<ChallengeHud>({ on: false, mode: 'accuracy', title: '', seconds: null, points: 0, combo: 0, rounds: 6, cylinder: 6, reloading: false, times: [], call: null, hint: null, paused: false });
