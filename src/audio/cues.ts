/**
 * What each event sounds and feels like. The pulses are placed on the hits inside the sound, in milliseconds
 * from its start, so the hand and the ear agree. Change a sound's timing in scripts/make-sounds.mjs and change it here.
 */
import type { JuiceEvent } from './index';
import type { SoundName } from './sounds';

export type Pulse = 'tick' | 'soft' | 'light' | 'medium' | 'heavy' | 'rigid';
export type Pattern = readonly (readonly [at: number, pulse: Pulse])[];

export interface Cue {
  /** One sound, or several to choose from. */
  sounds: readonly [SoundName, ...SoundName[]];
  /**
   * How to choose. 'shuffle': any but the last one. 'combo': one step up per right answer in a row.
   * 'climb': one step up per event, starting over after a pause. Default: the only one.
   */
  by?: 'shuffle' | 'combo' | 'climb';
  feel: Pattern;
}

export const CUES: Record<JuiceEvent, Cue> = {
  tap: { sounds: ['tap'], feel: [[0, 'tick']] },
  pickup: { sounds: ['pickup'], feel: [[0, 'tick']] },
  move: { sounds: ['move-1', 'move-2', 'move-3'], by: 'shuffle', feel: [[0, 'light']] },
  capture: { sounds: ['capture-1', 'capture-2'], by: 'shuffle', feel: [[0, 'heavy']] },
  check: { sounds: ['check'], feel: [[0, 'medium'], [110, 'soft']] },
  checkmate: { sounds: ['checkmate'], feel: [[0, 'heavy'], [240, 'tick'], [350, 'tick'], [435, 'tick'], [500, 'tick'], [620, 'heavy']] },

  correct: { sounds: ['correct-1', 'correct-2', 'correct-3', 'correct-4', 'correct-5', 'correct-6'], by: 'combo', feel: [[0, 'tick'], [78, 'medium']] },
  wrong: { sounds: ['wrong'], feel: [[0, 'medium'], [132, 'soft']] },
  combo: { sounds: ['combo'], feel: [[0, 'light'], [104, 'light'], [156, 'medium']] },
  hint: { sounds: ['hint'], feel: [[0, 'tick'], [150, 'tick'], [270, 'soft']] },
  star: { sounds: ['star-1', 'star-2', 'star-3'], by: 'climb', feel: [[0, 'medium']] },

  'heart-lost': { sounds: ['heart-lost'], feel: [[0, 'medium'], [160, 'soft']] },
  'heart-gained': { sounds: ['heart-gained'], feel: [[0, 'soft'], [140, 'medium']] },
  tempi: { sounds: ['tempi'], feel: [[0, 'tick'], [121, 'light']] },
  'level-up': { sounds: ['level-up'], feel: [[0, 'tick'], [184, 'light'], [368, 'light'], [600, 'heavy']] },
  unlock: { sounds: ['unlock'], feel: [[140, 'tick'], [200, 'tick'], [330, 'heavy']] },
  lantern: { sounds: ['lantern'], feel: [[0, 'tick'], [170, 'soft'], [520, 'light']] },

  seal: { sounds: ['seal'], feel: [[60, 'tick'], [170, 'tick'], [260, 'light'], [340, 'light'], [440, 'heavy'], [520, 'rigid']] },
  'boss-hit': { sounds: ['boss-hit'], feel: [[0, 'heavy']] },
  'boss-critical': { sounds: ['boss-critical'], feel: [[0, 'heavy'], [70, 'rigid'], [190, 'light']] },
  'boss-strike': { sounds: ['boss-strike'], feel: [[0, 'heavy'], [142, 'heavy']] },
  'boss-phase': { sounds: ['boss-phase'], feel: [[0, 'tick'], [240, 'tick'], [437, 'tick'], [598, 'light'], [730, 'light'], [839, 'light'], [1000, 'medium'], [1200, 'heavy'], [1290, 'heavy']] },
  tea: { sounds: ['tea'], feel: [[0, 'tick'], [840, 'tick']] },

  toppled: { sounds: ['toppled'], feel: [[0, 'medium'], [130, 'light'], [210, 'tick'], [420, 'heavy'], [560, 'soft']] },
  victory: { sounds: ['victory'], feel: [[0, 'medium'], [316, 'light'], [474, 'light'], [632, 'medium'], [790, 'light'], [948, 'medium'], [1106, 'medium'], [1264, 'heavy'], [1350, 'medium'], [1436, 'light'], [1522, 'light'], [1738, 'heavy']] },
  arrival: { sounds: ['arrival'], feel: [[0, 'soft'], [350, 'soft'], [1550, 'soft']] },
};

/** Sounds a finger is waiting for. These are loaded at start-up; the rest load when first needed. */
export const QUICK: readonly SoundName[] = ['tap', 'pickup', 'move-1', 'capture-1', 'move-2', 'check', 'correct-1', 'wrong', 'move-3', 'capture-2', 'correct-2'];
