/** Shares the height of the screen between the boss and the board. Numbers are points. */

/** The board never gets smaller than this, whatever has to make room for it. */
export const SMALLEST_BOARD = 264;
export const EDGE = 12;
/** Name and health along the top of the stage. */
export const TOP_ROW = 50;
export const WINDUP_ROW = 22;

/** What the stage wants before the board starts to give way. */
const WISH = 184;
/** With less than this the boss steps aside and its health bar moves in beside it. */
const NARROW = 148;
/** Two touch targets on top of each other. */
const LEAST = 88;
export const FOOT = 4;
/** The figure's ring of light is this much wider than the figure. */
const RING = 1.16;

export interface Room {
  board: number;
  /** Height of the part above the wind-up bar. */
  stage: number;
  /** The boss stands to the left, everything else beside it. */
  narrow: boolean;
  figure: number;
  /** Too much text for a very small screen: let it scroll rather than hide anything. */
  scrolls: boolean;
}

export interface RoomProps {
  width: number;
  height: number;
  /** What the round needs besides its board: prompt, answers, chalk. */
  extras: number;
  /** Is there a wind-up bar? */
  timed: boolean;
}

const eighths = (size: number): number => Math.floor(size / 8) * 8;
const between = (low: number, value: number, high: number): number => Math.max(low, Math.min(value, high));

export function shareRoom({ width, height, extras, timed }: RoomProps): Room {
  const rest = height - (timed ? WINDUP_ROW : FOOT) - FOOT;
  const widest = eighths(width - EDGE * 2);
  const board = between(Math.min(SMALLEST_BOARD, widest), eighths(rest - extras - WISH), widest);
  const left = rest - extras - board;
  const stage = Math.max(LEAST, left);
  const narrow = stage < NARROW;
  return { board, stage, narrow, figure: narrow ? stage - 10 : Math.min(stage - TOP_ROW + 2, width / RING), scrolls: left < LEAST };
}
