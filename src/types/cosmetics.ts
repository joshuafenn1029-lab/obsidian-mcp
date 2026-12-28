/** Board themes and piece sets, and how they are earned. */

export type Unlock =
  | { kind: 'start' }
  | { kind: 'boss'; lesson: number }
  | { kind: 'price'; tempi: number }
  | { kind: 'streak'; nights: number };

export interface BoardTheme {
  id: string;
  name: string;
  /** One dry line from Swindle, who is selling it. */
  pitch: string;
  unlock: Unlock;
  light: string;
  dark: string;
  /** The border around the board. */
  frame: string;
  /** Coordinates printed on light and dark squares. */
  onLight: string;
  onDark: string;
}

export interface PieceInk {
  fill: string;
  stroke: string;
  /** Eyes, slits and bands inside the piece. */
  detail: string;
}

export interface PieceSet {
  id: string;
  name: string;
  pitch: string;
  unlock: Unlock;
  white: PieceInk;
  black: PieceInk;
}
