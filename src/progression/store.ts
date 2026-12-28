/** The saved game, the current visit, and the actions that change them. The rules themselves live in the files beside this one. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BOTS } from '../engine';
import type { WorldId } from '../types/lesson';
import type { LessonResult, SavedGame, Settings, XpAward } from '../types/progress';
import { BOARD_THEMES, PIECE_SETS } from './cosmetics';
import { FULL_HEARTS, HEARTS_PRICE, MAX_HEARTS, settleHearts } from './hearts';
import { sparReward } from './rewards';
import { BROKEN_KEY, NEW_GAME, SAVE_KEY, SAVE_VERSION, phoneDisk, savedPart, saveStorage } from './save';
import { addXp, arriveAtDoor, beatBoss, fall, finishSomething, makeMistake, solveStep, startVisit, type Visit } from './session';
import { MAX_OIL, OIL_PRICE, burnOil, dayOf } from './streak';
import { findGoods, newlyEarned } from './unlocks';
import { levelFor, type SolveDetail } from './xp';

export interface ProgressStore extends SavedGame {
  /** False until the saved game has been read. Show nothing that depends on it before then. */
  ready: boolean;
  session: Visit | null;
  /** The lesson just finished, for the results screen. */
  result: LessonResult | null;

  /** Starts a visit to a lesson. Also resumes one waiting at the door. */
  begin: (lesson: number) => void;
  /** A step or boss round solved. Applies combo and difficulty. */
  solve: (info: SolveDetail) => XpAward;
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

const disk = phoneDisk();

/** What winning a fight nobody started pays. It should not happen, and it should not crash the app either. */
const NOTHING_WON: Omit<LessonResult, 'levelBefore' | 'levelAfter'> = {
  lesson: 0, practice: true, tier: 'mini', stars: 0, xp: 0, tempi: 0, reclaimed: 0,
  bestCombo: 0, mistakes: 0, falls: 0, litLantern: false, nights: 0, unlocked: [],
};

export const useProgress = create<ProgressStore>()(
  persist<ProgressStore, [], [], SavedGame>(
    (set, get) => ({
      ...NEW_GAME,
      ready: false,
      session: null,
      result: null,

      begin: (lesson) => {
        const game = savedPart(get());
        set({ ...settleHearts(game, Date.now()), session: startVisit(game, lesson, get().session), result: null });
      },

      solve: (info) => {
        const { session } = get();
        if (!session) return { xp: 0, combo: 0, multiplier: 1 };
        const { visit, award } = solveStep(session, info);
        set({ session: visit });
        return award;
      },

      mistake: () => {
        const { session } = get();
        if (!session) return get().hearts;
        const { game, visit } = makeMistake(savedPart(get()), session, Date.now());
        set({ ...game, session: visit });
        return game.hearts;
      },

      stumble: () => set(({ session }) => ({ session: session && { ...session, combo: 0 } })),

      reachDoor: () => {
        const { session } = get();
        if (!session) return;
        const { game, visit } = arriveAtDoor(savedPart(get()), session, Date.now());
        set({ ...game, session: visit });
      },

      winBoss: (speed) => {
        const { session, result: last, xp } = get();
        if (!session) return last ?? { ...NOTHING_WON, levelBefore: levelFor(xp).level, levelAfter: levelFor(xp).level };
        const { game, result } = beatBoss(savedPart(get()), session, speed, Date.now());
        set({ ...game, session: null, result });
        return result;
      },

      fallToBoss: () => {
        const { session } = get();
        if (!session) return { dropped: 0, lost: 0, falls: 0 };
        const { game, visit, ...toll } = fall(savedPart(get()), session);
        set({ ...game, session: visit });
        return toll;
      },

      leave: () => set({ session: null }),

      refresh: (now = Date.now()) => {
        const game = savedPart(get());
        const missing = newlyEarned(game);
        set({
          ...settleHearts(game, now),
          streak: burnOil(game.streak, dayOf(now)),
          unlocked: missing.length ? [...game.unlocked, ...missing] : game.unlocked,
        });
      },

      buyHearts: () => {
        const game = savedPart(get());
        const { hearts } = settleHearts(game, Date.now());
        if (hearts >= MAX_HEARTS || game.tempi < HEARTS_PRICE) return false;
        set({ ...FULL_HEARTS, tempi: game.tempi - HEARTS_PRICE });
        return true;
      },

      buyOil: () => {
        const { streak, tempi } = get();
        if (streak.oil >= MAX_OIL || tempi < OIL_PRICE) return false;
        set({ streak: { ...streak, oil: streak.oil + 1 }, tempi: tempi - OIL_PRICE });
        return true;
      },

      buy: (id) => {
        const { unlocked, tempi } = get();
        const unlock = findGoods(id)?.unlock;
        if (unlock?.kind !== 'price' || unlocked.includes(id) || tempi < unlock.tempi) return false;
        set({ unlocked: [...unlocked, id], tempi: tempi - unlock.tempi });
        return true;
      },

      equip: (id) => {
        if (!get().unlocked.includes(id)) return;
        if (BOARD_THEMES.some((theme) => theme.id === id)) set({ boardTheme: id });
        if (PIECE_SETS.some((pieces) => pieces.id === id)) set({ pieceSet: id });
      },

      winSpar: (botId) => {
        const before = savedPart(get());
        const wins = before.sparWins[botId] ?? 0;
        const reward = sparReward(BOTS.find((bot) => bot.id === botId)?.level ?? 1, wins);
        const paid = addXp({ ...before, tempi: before.tempi + reward.tempi, sparWins: { ...before.sparWins, [botId]: wins + 1 } }, reward.xp);
        set(finishSomething(paid, Date.now()).game);
        return reward;
      },

      markArrival: (world) => set(({ arrivals }) => (arrivals.includes(world) ? {} : { arrivals: [...arrivals, world] })),
      set: (key, value) => set(({ settings }) => ({ settings: { ...settings, [key]: value } })),

      reset: () => {
        set({ ...NEW_GAME, session: null, result: null });
        void disk.removeItem(BROKEN_KEY).catch(() => {});
      },
    }),
    {
      name: SAVE_KEY,
      version: SAVE_VERSION,
      storage: saveStorage(disk, () => void useProgress.persist.rehydrate()),
      partialize: savedPart,
      merge: (saved, current) => ({ ...current, ...(saved as SavedGame | undefined), ready: true }),
    },
  ),
);
