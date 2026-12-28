/** CONTRACT (T3). Sound and haptics, always together. Honours the player's settings. */
import { useProgress } from '../progression';
import { CUES, QUICK, type Cue } from './cues';
import { feel } from './haptics';
import type { SoundName } from './sounds';
import { play, prepare } from './voices';

export type JuiceEvent =
  | 'tap' | 'pickup' | 'move' | 'capture' | 'check' | 'checkmate'
  | 'correct' | 'wrong' | 'combo' | 'hint' | 'star'
  | 'heart-lost' | 'heart-gained' | 'tempi' | 'level-up' | 'unlock' | 'lantern'
  | 'seal' | 'boss-hit' | 'boss-critical' | 'boss-strike' | 'boss-phase' | 'tea'
  | 'toppled' | 'victory' | 'arrival';

export interface JuiceOptions {
  /** Right answers in a row, for 'correct'. Read from the current session when left out. */
  combo?: number;
}

/** Two of the same within this many milliseconds are one event reported twice. Distances, so a clock that jumps back can never mute the game. */
const ECHO = 40;
/** A climb of stars starts over after this long. */
const REST = 2500;

const last = new Map<JuiceEvent, { at: number; step: number }>();

function choose(event: JuiceEvent, { sounds, by }: Cue, combo: number, now: number): SoundName {
  const before = last.get(event);
  const top = sounds.length - 1;
  let step = 0;
  if (by === 'combo') step = Math.min(top, Math.max(0, combo - 1));
  else if (by === 'climb') step = before && Math.abs(now - before.at) < REST ? Math.min(top, before.step + 1) : 0;
  else if (by === 'shuffle') {
    const others = sounds.map((_, i) => i).filter((i) => i !== before?.step);
    step = others[Math.floor(Math.random() * others.length)] ?? 0;
  }
  last.set(event, { at: now, step });
  return sounds[step] ?? sounds[0];
}

/** Fire and forget. Safe to call from anywhere, before sounds have loaded, and on the web. */
export function juice(event: JuiceEvent, options: JuiceOptions = {}): void {
  try {
    const { settings, session } = useProgress.getState();
    const now = performance.now();
    if (Math.abs(now - (last.get(event)?.at ?? -Infinity)) < ECHO) return;
    const cue = CUES[event];
    const sound = choose(event, cue, options.combo ?? session?.combo ?? 0, now);
    if (settings.sound) {
      play(sound);
      // The next step of a climb is wanted soon, and at once.
      const next = cue.by === 'combo' ? cue.sounds[cue.sounds.indexOf(sound) + 1] : undefined;
      if (next) void prepare([next]).catch(() => {});
    }
    if (settings.haptics) feel(cue.feel);
  } catch {
    // Losing a sound must never cost anybody a move.
  }
}

/** Loads the short sounds. Call once at start-up; failing to load is never fatal. */
export async function preloadAudio(): Promise<void> {
  try {
    await prepare(QUICK);
  } catch {
    // Then each one loads when it is first needed, or not at all.
  }
}
