/** What the game remembers, and what one run through a lesson produces. */
import type { BossTier, Difficulty } from './lesson';

export type Stars = 0 | 1 | 2 | 3;

export interface LessonRecord {
  /** 0 until the boss falls. */
  stars: Stars;
  /** Times finished, boss included. */
  clears: number;
  /** The steps are done and the boss is waiting. Opening the lesson then goes straight to the door. */
  atDoor: boolean;
  /** Stars earned in the steps, paid out when the boss falls. */
  doorStars: Stars;
  /** Times this boss has toppled you since you last beat it. */
  falls: number;
}

export interface Streak {
  nights: number;
  best: number;
  /** Local calendar day of the last night kept, "2026-12-28". */
  lastDay: string | null;
  /** Spare oil: each covers one missed day. Max 2. */
  oil: number;
}

/** Tempi left lying at a boss's door. */
export interface Dropped {
  lesson: number;
  amount: number;
}

export interface Settings {
  sound: boolean;
  haptics: boolean;
  /** Off removes the boss's wind-up timer. */
  timers: boolean;
  /** On top of the phone's own reduced-motion setting. */
  calm: boolean;
}

/** Everything written to storage. */
export interface SavedGame {
  xp: number;
  tempi: number;
  hearts: number;
  /** When the current refill started, or null when full. Epoch milliseconds. */
  heartsSince: number | null;
  streak: Streak;
  /** By lesson number. */
  lessons: Record<number, LessonRecord>;
  dropped: Dropped | null;
  totalFalls: number;
  /** Spar wins by bot id. */
  sparWins: Record<string, number>;
  unlocked: string[];
  boardTheme: string;
  pieceSet: string;
  settings: Settings;
  /** Worlds whose arrival card has been shown. */
  arrivals: string[];
}

export interface XpAward {
  xp: number;
  combo: number;
  multiplier: number;
}

/** One visit to a lesson, from the first step to the results screen. */
export interface Session {
  lesson: number;
  /** A replay of a finished lesson: costs no hearts, pays less. */
  practice: boolean;
  combo: number;
  bestCombo: number;
  mistakes: number;
  hintsUsed: number;
  xp: number;
}

export interface SolveInfo {
  difficulty: Difficulty;
  firstTry: boolean;
  hintsUsed: number;
}

/** What the results screen shows. */
export interface LessonResult {
  lesson: number;
  practice: boolean;
  tier: BossTier;
  stars: Stars;
  xp: number;
  tempi: number;
  /** Tempi picked back up from the door. */
  reclaimed: number;
  bestCombo: number;
  mistakes: number;
  /** Falls to this boss before it went down. */
  falls: number;
  levelBefore: number;
  levelAfter: number;
  /** True if this finish kept tonight's lantern burning. */
  litLantern: boolean;
  nights: number;
  /** Ids of themes and sets this finish unlocked. */
  unlocked: string[];
}
