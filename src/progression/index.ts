/** CONTRACT (T4). Keep these names and signatures; replace the placeholder bodies and split into files as you like. */
import { create } from 'zustand';
import type { BoardTheme, PieceSet } from '../types/cosmetics';
import type { BossTier, WorldId } from '../types/lesson';
import type { LessonRecord, LessonResult, SavedGame, Session, Settings, SolveInfo, XpAward } from '../types/progress';

export const MAX_HEARTS = 5;
export const HEART_MINUTES = 20;
export const HEARTS_PRICE = 60;
export const OIL_PRICE = 100;
export const MAX_OIL = 2;

export interface ProgressStore extends SavedGame {
  /** False until the saved game has been read. Show nothing that depends on it before then. */
  ready: boolean;
  session: Session | null;
  /** The lesson just finished, for the results screen. */
  result: LessonResult | null;

  /** Starts a visit to a lesson. Also resumes one waiting at the door. */
  begin: (lesson: number) => void;
  /** A step or boss round solved. Applies combo and difficulty. */
  solve: (info: SolveInfo) => XpAward;
  /** A mistake in a lesson step: combo gone, one heart gone unless practising. Returns hearts left. */
  mistake: () => number;
  /** A mistake in a boss fight: combo gone, hearts untouched. */
  stumble: () => void;
  /** The steps are done: bank the XP and remember that the boss is waiting. */
  reachDoor: () => void;
  /** The boss is down. `speed` runs from 0 (slow) to 1 (fast). Pays out, unlocks, lights the lantern. */
  winBoss: (speed: number) => LessonResult;
  /** The boss won. Leaves carried tempi at its door and loses any that were already lying there. */
  fallToBoss: () => { dropped: number; lost: number; falls: number };
  /** Leaves without finishing. */
  leave: () => void;

  /** Brings hearts and streak up to date. Call when the app opens or returns. */
  refresh: (now?: number) => void;
  buyHearts: () => boolean;
  buyOil: () => boolean;
  buy: (id: string) => boolean;
  equip: (id: string) => void;
  winSpar: (botId: string) => { xp: number; tempi: number };
  markArrival: (world: WorldId) => void;
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  /** Wipes everything. */
  reset: () => void;
}

export const NEW_GAME: SavedGame = {
  xp: 0, tempi: 0, hearts: MAX_HEARTS, heartsSince: null,
  streak: { nights: 0, best: 0, lastDay: null, oil: 0 },
  lessons: {}, dropped: null, totalFalls: 0, sparWins: {},
  unlocked: ['tournament', 'lacquer'], boardTheme: 'tournament', pieceSet: 'lacquer',
  settings: { sound: true, haptics: true, timers: true, calm: false }, arrivals: [],
};

const award: XpAward = { xp: 0, combo: 0, multiplier: 1 };

export const useProgress = create<ProgressStore>()((set, get) => ({
  ...NEW_GAME,
  ready: true,
  session: null,
  result: null,
  begin: () => {},
  solve: () => award,
  mistake: () => get().hearts,
  stumble: () => {},
  reachDoor: () => {},
  winBoss: () => { throw new Error('winBoss is not built yet'); },
  fallToBoss: () => ({ dropped: 0, lost: 0, falls: 0 }),
  leave: () => {},
  refresh: () => {},
  buyHearts: () => false,
  buyOil: () => false,
  buy: () => false,
  equip: () => {},
  winSpar: () => ({ xp: 0, tempi: 0 }),
  markArrival: () => {},
  set: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
  reset: () => set(NEW_GAME),
}));

/** True when motion should be cut down: the player's setting or the phone's own. */
export function useCalm(): boolean {
  return useProgress((s) => s.settings.calm);
}

export function levelFor(_xp: number): { level: number; title: string; into: number; needed: number } {
  return { level: 1, title: 'Unmoved Pawn', into: 0, needed: 100 };
}

export function comboMultiplier(_combo: number): number {
  return 1;
}

/** Hearts right now, and milliseconds until the next one (null when full). */
export function heartsAt(game: Pick<SavedGame, 'hearts' | 'heartsSince'>, _now: number): { hearts: number; nextIn: number | null } {
  return { hearts: game.hearts, nextIn: null };
}

/** Is this square open to play? */
export function isOpen(lessons: Record<number, LessonRecord>, lesson: number): boolean {
  return lesson === 1 || (lessons[lesson - 1]?.stars ?? 0) > 0;
}

/** The square the pawn stands on: the first one not finished. */
export function currentLesson(_lessons: Record<number, LessonRecord>): number {
  return 1;
}

export interface BossRules {
  rounds: number;
  health: number;
  /** Damage it does in the first and second phase. */
  hits: [number, number];
  tea: number;
  teaHeals: number;
  /** Index of the first round of the second phase, or null. */
  secondPhaseAt: number | null;
}
export function bossRules(_tier: BossTier): BossRules {
  return { rounds: 3, health: 5, hits: [2, 2], tea: 1, teaHeals: 2, secondPhaseAt: null };
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'tournament', name: 'Club Night', pitch: 'Every church hall has one. This one is haunted.', unlock: { kind: 'start' }, light: '#D8CDA9', dark: '#5F7F69', frame: '#2A2622', onLight: '#5F7F69', onDark: '#D8CDA9' },
];
export const PIECE_SETS: PieceSet[] = [
  { id: 'lacquer', name: 'Lacquer', pitch: 'Classic. Slightly chewed.', unlock: { kind: 'start' }, white: { fill: '#F4ECD8', stroke: '#3A2F28', detail: '#3A2F28' }, black: { fill: '#2B2730', stroke: '#0D0B10', detail: '#C9BFA8' } },
];

/** What the player has equipped. */
export function useBoardStyle(): { theme: BoardTheme; pieces: PieceSet } {
  const theme = useProgress((s) => s.boardTheme);
  const pieces = useProgress((s) => s.pieceSet);
  return { theme: BOARD_THEMES.find((t) => t.id === theme) ?? BOARD_THEMES[0]!, pieces: PIECE_SETS.find((p) => p.id === pieces) ?? PIECE_SETS[0]! };
}
