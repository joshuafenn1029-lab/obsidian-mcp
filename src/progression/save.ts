/**
 * The saved game on disk. Whatever is found there, the player gets a game they can play: unreadable data and every
 * field that makes no sense fall back to a new game's values, and the original text is kept under BROKEN_KEY.
 */
import type { PersistStorage } from 'zustand/middleware';
import type { Dropped, LessonRecord, SavedGame, Settings, Stars, Streak } from '../types/progress';
import { BOARD_THEMES, PIECE_SETS } from './cosmetics';
import { FULL_HEARTS, MAX_HEARTS } from './hearts';
import { MAX_OIL } from './streak';

export const SAVE_KEY = 'chessquest/save';
export const BROKEN_KEY = 'chessquest/save-broken';

/**
 * Raise this when SavedGame changes in a way `repair` cannot fill in by itself, and add the step from the old version
 * to MIGRATIONS. New fields with a sensible default need neither.
 */
export const SAVE_VERSION = 1;

type Data = Record<string, unknown>;
/** Under key n: turns a version n save into version n + 1. */
export type Migrations = Record<number, (old: Data) => Data>;
export const MIGRATIONS: Migrations = {};

export const NEW_GAME: SavedGame = {
  xp: 0, tempi: 0, ...FULL_HEARTS,
  streak: { nights: 0, best: 0, lastDay: null, oil: 0 },
  lessons: {}, dropped: null, totalFalls: 0, sparWins: {},
  unlocked: ['tournament', 'lacquer'], boardTheme: 'tournament', pieceSet: 'lacquer',
  settings: { sound: true, haptics: true, timers: true, calm: false }, arrivals: [],
};

export function savedPart(game: SavedGame): SavedGame {
  const { xp, tempi, hearts, heartsSince, streak, lessons, dropped, totalFalls, sparWins, unlocked, boardTheme, pieceSet, settings, arrivals } = game;
  return { xp, tempi, hearts, heartsSince, streak, lessons, dropped, totalFalls, sparWins, unlocked, boardTheme, pieceSet, settings, arrivals };
}

export interface OpenedSave {
  game: SavedGame;
  /** Something could not be used, so the original is worth keeping. */
  damaged: boolean;
}

/** Turns the text on disk into a game. Never throws. */
export function openSave(raw: string, version = SAVE_VERSION, migrations = MIGRATIONS): OpenedSave {
  try {
    const box: unknown = JSON.parse(raw);
    if (!isObject(box) || !isObject(box.state) || !isCount(box.version)) return { game: NEW_GAME, damaged: true };
    let data = box.state;
    for (let v = box.version; v < version; v++) data = migrations[v]?.(data) ?? data;
    const { game, damaged } = repair(data);
    return { game, damaged: damaged || box.version > version };
  } catch {
    return { game: NEW_GAME, damaged: true };
  }
}

const isObject = (value: unknown): value is Data => typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const isUpTo = (max: number) => (value: unknown): value is number => isCount(value) && value <= max;
const isStars = (value: unknown): value is Stars => isUpTo(3)(value);
const isFlag = (value: unknown): value is boolean => typeof value === 'boolean';
const isWord = (value: unknown): value is string => typeof value === 'string';
const isTime = (value: unknown): value is number | null => value === null || (typeof value === 'number' && Number.isFinite(value));
const isDay = (value: unknown): value is string | null => value === null || (isWord(value) && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value));
const isAnyOf = (items: { id: string }[]) => (value: unknown): value is string => items.some((item) => item.id === value);

/** Checks a game field by field and replaces what is wrong. A field that is simply missing is new, not damaged. */
export function repair(data: Data): OpenedSave {
  let damaged = false;
  const pick = <T>(from: Data, key: string, valid: (value: unknown) => value is T, fallback: T): T => {
    const value = from[key];
    if (valid(value)) return value;
    if (value !== undefined) damaged = true;
    return fallback;
  };
  const part = (key: string): Data => pick(data, key, isObject, {});
  /** Keeps the entries that make sense. */
  const entries = <T>(key: string, read: (value: unknown, name: string) => T | undefined): Record<string, T> => {
    const out: Record<string, T> = {};
    for (const [name, value] of Object.entries(part(key))) {
      const good = read(value, name);
      if (good === undefined) damaged = true;
      else out[name] = good;
    }
    return out;
  };
  const words = (key: string): string[] => {
    const list = pick(data, key, (value): value is unknown[] => Array.isArray(value), []);
    if (!list.every(isWord)) damaged = true;
    return [...new Set(list.filter(isWord))];
  };

  const record = (value: unknown, lesson: string): LessonRecord | undefined =>
    isObject(value) && isCount(Number(lesson))
      ? {
          stars: pick(value, 'stars', isStars, 0),
          clears: pick(value, 'clears', isCount, 0),
          atDoor: pick(value, 'atDoor', isFlag, false),
          doorStars: pick(value, 'doorStars', isStars, 0),
          falls: pick(value, 'falls', isCount, 0),
        }
      : undefined;
  const isDropped = (value: unknown): value is Dropped | null =>
    value === null || (isObject(value) && isCount(value.lesson) && isCount(value.amount) && value.amount > 0);

  const hearts = pick(data, 'hearts', isUpTo(MAX_HEARTS), MAX_HEARTS);
  const heartsSince = pick(data, 'heartsSince', isTime, null);
  const saved = { streak: part('streak'), settings: part('settings') };
  const nights = pick(saved.streak, 'nights', isCount, 0);
  const lastDay = pick(saved.streak, 'lastDay', isDay, null);
  const streak: Streak = {
    nights: lastDay === null ? 0 : nights,
    best: Math.max(nights, pick(saved.streak, 'best', isCount, 0)),
    lastDay,
    oil: pick(saved.streak, 'oil', isUpTo(MAX_OIL), 0),
  };
  const flag = (key: keyof Settings): boolean => pick(saved.settings, key, isFlag, NEW_GAME.settings[key]);
  const unlocked = [...new Set([...NEW_GAME.unlocked, ...words('unlocked')])];
  const wearing = (key: string, items: { id: string }[], fallback: string): string => {
    const id = pick(data, key, isAnyOf(items), fallback);
    return unlocked.includes(id) ? id : fallback;
  };

  const game: SavedGame = {
    xp: pick(data, 'xp', isCount, 0),
    tempi: pick(data, 'tempi', isCount, 0),
    hearts,
    heartsSince: hearts === MAX_HEARTS ? null : heartsSince,
    streak,
    lessons: entries('lessons', record),
    dropped: pick(data, 'dropped', isDropped, null),
    totalFalls: pick(data, 'totalFalls', isCount, 0),
    sparWins: entries('sparWins', (value) => (isCount(value) ? value : undefined)),
    unlocked,
    boardTheme: wearing('boardTheme', BOARD_THEMES, NEW_GAME.boardTheme),
    pieceSet: wearing('pieceSet', PIECE_SETS, NEW_GAME.pieceSet),
    settings: { sound: flag('sound'), haptics: flag('haptics'), timers: flag('timers'), calm: flag('calm') },
    arrivals: words('arrivals'),
  };
  return { game, damaged };
}

/** The part of AsyncStorage we use. */
export interface Disk {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

/** For the rare phone where storage is missing altogether: the game plays, it just forgets. */
export function memoryDisk(): Disk {
  const items = new Map<string, string>();
  return {
    getItem: async (key) => items.get(key) ?? null,
    setItem: async (key, value) => void items.set(key, value),
    removeItem: async (key) => void items.delete(key),
  };
}

/** Loaded with `require` because the module throws while loading when its native half is missing. */
export function phoneDisk(): Disk {
  try {
    const storage = require('@react-native-async-storage/async-storage') as Disk & { default?: Disk };
    return storage.default ?? storage;
  } catch {
    return memoryDisk();
  }
}

const NOT_YET = Symbol('not read yet');

/**
 * Storage for Zustand's persist middleware. Reading never fails and never keeps the player waiting longer than
 * `patience`; if the save turns up after that, `onLateSave` is called and reading again returns it. Nothing is written
 * before the save has been read, because the first write would replace it with a new game.
 */
export function saveStorage(disk: Disk, onLateSave: () => void, patience = 6000): PersistStorage<SavedGame> {
  let mayWrite = false;
  /** Set when there may be a save on disk that we failed to read. It is copied before anything replaces it. */
  let unread = false;
  let late: string | null | typeof NOT_YET = NOT_YET;
  let written: string | null = null;
  let waiting: string | null = null;
  let writing = false;

  const keepCopy = (raw: string): Promise<void> => disk.setItem(BROKEN_KEY, raw);

  const giveUp = (): null => {
    mayWrite = true;
    unread = true;
    return null;
  };

  async function read(): Promise<string | null | typeof NOT_YET> {
    if (late !== NOT_YET) return late;
    const reading = disk.getItem(SAVE_KEY);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooLong = new Promise<typeof NOT_YET>((resolve) => {
      timer = setTimeout(() => resolve(NOT_YET), patience);
    });
    const raw = await Promise.race([reading, tooLong]).finally(() => clearTimeout(timer));
    if (raw === NOT_YET) {
      reading.then((found) => {
        late = found;
        onLateSave();
      }, giveUp);
    }
    return raw;
  }

  async function writeAll(): Promise<void> {
    if (writing) return;
    writing = true;
    while (waiting !== null) {
      const next = waiting;
      waiting = null;
      try {
        if (unread) {
          const old = await disk.getItem(SAVE_KEY);
          if (old !== null) await keepCopy(old);
          unread = false;
        }
        await disk.setItem(SAVE_KEY, next);
        written = next;
      } catch {
        // A full or failing disk is no reason to stop the game. The next change tries again.
      }
    }
    writing = false;
  }

  return {
    getItem: async () => {
      try {
        const raw = await read();
        if (raw === NOT_YET) return null;
        mayWrite = true;
        if (raw === null) return null;
        const { game, damaged } = openSave(raw);
        if (damaged) await keepCopy(raw).catch(() => {});
        return { state: game, version: SAVE_VERSION };
      } catch {
        return giveUp();
      }
    },
    setItem: (_name, value) => {
      if (!mayWrite) return;
      const next = JSON.stringify(value);
      if (next === (waiting ?? written)) return;
      waiting = next;
      void writeAll();
    },
    removeItem: () => {
      void disk.removeItem(SAVE_KEY).catch(() => {});
    },
  };
}
