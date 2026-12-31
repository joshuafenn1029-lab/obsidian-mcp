// CONTRACT: what the combat HUD shows. The duel scene writes it on events (never per frame); src/ui/hud reads it.
import { createStore } from '../core/store';
import { NO_WOUNDS, type DuelPhase, type GunState, type Wounds, type Zone } from '../types/duel';

export interface HudSide { name: string; sub: string; bullets: number; wounds: Wounds; hand: 'N' | 'F'; hat: boolean }
/** Big words over the scene. `id` changes for every new call, so the same word can be animated twice. */
export interface Call { id: number; kind: 'draw' | 'dirty' | 'foul' | 'grade' | 'info' | 'card'; text: string; sub?: string }
export interface HudState {
  on: boolean;
  phase: DuelPhase;
  exchange: number;
  exchanges: number;
  bullets: number;
  player: HudSide;
  enemy: HudSide & { stars: number };
  weapon: string;
  call: Call | null;
  /** One short instruction, or null. */
  hint: string | null;
  /** What the player's hand is doing, and whether a thumb is on the iron. */
  gun: GunState;
  gripping: boolean;
  /** Under the sights, when the player wants body parts named. */
  zone: Zone | null;
  paused: boolean;
  /** A finishing shot has the whole picture: names, wounds and buttons step aside. */
  quiet: boolean;
  handed: 'right' | 'left';
  trigger: 'release' | 'button';
}
const side: HudSide = { name: '', sub: '', bullets: 3, wounds: NO_WOUNDS, hand: 'N', hat: true };
export const hud = createStore<HudState>({
  on: false, phase: 'waiting', exchange: 0, exchanges: 3, bullets: 3, player: side, enemy: { ...side, stars: 1 }, weapon: '',
  call: null, hint: null, gun: 'waiting', gripping: false, zone: null, paused: false, quiet: false, handed: 'right', trigger: 'release',
});
let calls = 0;
export const call = (kind: Call['kind'], text: string, sub?: string): void => hud.set({ call: { id: ++calls, kind, text, ...(sub ? { sub } : {}) } });

/** Signal to hand moving, in words. */
export function gradeReaction(seconds: number): string {
  if (seconds < 0.17) return 'Inhuman';
  if (seconds < 0.22) return 'Lightning';
  if (seconds < 0.28) return 'Quick';
  if (seconds < 0.36) return 'Steady';
  if (seconds < 0.5) return 'Slow';
  return 'Asleep';
}
