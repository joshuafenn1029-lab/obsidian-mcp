// CONTRACT: which screen is showing. Screens live in src/ui/screens and are looked up by `at`.
import { createStore } from '../core/store';
import type { Slot } from '../types/appearance';
import type { TerritoryId } from '../types/common';
import type { Boon, Encounter, GalleryScore, ModeId, ModeRun, QuickdrawScore } from '../types/modes';
import type { BoardFilter, Settlement } from '../types/systems';

export type Route =
  | { at: 'loading' }
  | { at: 'title' }
  /** First visit: who are you? */
  | { at: 'arrival' }
  | { at: 'menu' }
  | { at: 'outfit'; slot?: Slot }
  | { at: 'collection'; slot?: Slot }
  | { at: 'weapons'; id?: string }
  | { at: 'upgrades' }
  | { at: 'map' }
  | { at: 'territory'; id: TerritoryId }
  | { at: 'modes' }
  | { at: 'board'; filter?: BoardFilter }
  | { at: 'outlaw'; id: string }
  | { at: 'contracts' }
  | { at: 'ledger'; tab?: 'record' | 'achievements' | 'milestones' }
  | { at: 'settings' }
  /** Introduction before a duel; bosses and legends get a grander one. */
  | { at: 'versus'; encounter: Encounter; isNew: boolean; legendary: boolean }
  /** Only the HUD. */
  | { at: 'duel' }
  | { at: 'outcome'; settlement: Settlement }
  | { at: 'rewards'; settlement: Settlement }
  /** Survival: pick one of three. */
  | { at: 'boons'; boons: Boon[]; run: ModeRun }
  | { at: 'run-over'; run: ModeRun; won: boolean; best: boolean }
  | { at: 'gallery' }
  | { at: 'gallery-over'; score: GalleryScore; coins: number; best: boolean }
  | { at: 'quickdraw' }
  | { at: 'quickdraw-over'; score: QuickdrawScore; coins: number; best: boolean };

interface RouterState { route: Route; stack: Route[]; /** 1 forwards, -1 back: which way the page turns. */ dir: 1 | -1 }
export const nav = createStore<RouterState>({ route: { at: 'loading' }, stack: [], dir: 1 });

/** Opens a screen on top of the current one. */
export const go = (route: Route): void => nav.set((s) => ({ route, stack: [...s.stack, s.route], dir: 1 }));
/** Swaps the current screen; Back skips the old one. */
export const swap = (route: Route): void => nav.set({ route, dir: 1 });
export const back = (): void => nav.set((s) => { const stack = [...s.stack]; const route = stack.pop() ?? { at: 'menu' as const }; return { route, stack, dir: -1 }; });
/** Starts over with a clean history. */
export const home = (route: Route = { at: 'menu' }): void => nav.set({ route, stack: route.at === 'menu' ? [] : [{ at: 'menu' }], dir: -1 });
export type { ModeId };
