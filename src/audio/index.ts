/** CONTRACT (T3). Sound and haptics, always together. Honours the player's settings. */

export type JuiceEvent =
  | 'tap' | 'pickup' | 'move' | 'capture' | 'check' | 'checkmate'
  | 'correct' | 'wrong' | 'combo' | 'hint' | 'star'
  | 'heart-lost' | 'heart-gained' | 'tempi' | 'level-up' | 'unlock' | 'lantern'
  | 'seal' | 'boss-hit' | 'boss-critical' | 'boss-strike' | 'boss-phase' | 'tea'
  | 'toppled' | 'victory' | 'arrival';

/** Fire and forget. Safe to call from anywhere, before sounds have loaded, and on the web. */
export function juice(_event: JuiceEvent): void {}

/** Loads the short sounds. Call once at start-up; failing to load is never fatal. */
export async function preloadAudio(): Promise<void> {}
