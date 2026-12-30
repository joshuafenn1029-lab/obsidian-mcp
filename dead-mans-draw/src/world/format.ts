/** What a painted place consists of. art/places writes it, view.ts plays it. All measures are in world units. */
import type { SceneLight } from '../character/view';
import type { SignalId, WeatherId } from '../types/common';

export interface PlacePicture {
  file: string;
  /** Parallax: 1 moves with the duelists, 0 stands still. */
  depth: number;
  x: number; y: number; w: number; h: number;
  /** The floor: every row moves at its own distance, so that it stays in perspective when the camera moves. */
  floor?: boolean;
}
export type Motion =
  /** Hangs from its anchor and moves in the wind; `on` makes it ring or slam when the signal comes. */
  | 'hang'
  | 'spin'
  /** A soft light that breathes: lamps, fires, windows. */
  | 'glow'
  | 'smoke'
  /** Stands still until the signal, then goes. */
  | 'bird' | 'fall' | 'slam' | 'puff'
  /** Dark until the signal, then lightning or a shower of sparks. */
  | 'flash'
  | 'drift';
export interface Mover {
  motion: Motion; file?: string; depth: number;
  x: number; y: number; w: number; h: number;
  /** Where it is held, as fractions of its size. */
  ax: number; ay: number;
  amount?: number; speed?: number; on?: SignalId; color?: number; alpha?: number;
  /** Goes out when the lamps go out. */
  lamp?: boolean;
  behind?: boolean;
}
export interface StuffMap { depth: number; x: number; y: number; w: number; h: number; cell: number; /** One letter per cell, row by row: . air, w wood, d dirt, g glass, m metal. */ map: string }
export interface PlaceData {
  horizon: number;
  /** From back to front. */
  pictures: PlacePicture[];
  /** Dark, out of focus, at the edges of the screen. `side` -1 left, 1 right; `x` counts inwards from that edge. */
  frame: { file: string; side: -1 | 1; x: number; y: number; w: number; h: number }[];
  movers: Mover[];
  /** Where the light comes from, and its colour. */
  sun: { x: number; y: number; depth: number; color: number; strength: number } | null;
  dust: number;
  light: SceneLight;
  /** Lays this over everything when the lamps go out. */
  dark: number;
  wind: number;
  weather: WeatherId[];
  stuff: StuffMap[];
}
