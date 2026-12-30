/** The world outside the rules: storage, clock and chance. Tests bring their own. */
import { freshSeed } from '../core/rng';
import type { Disk, Later, Mirror } from './save';

export interface Ports {
  disk: Disk | null;
  mirror: Mirror | null;
  now(): number;
  /** The player's own clock: minutes since midnight, and a number that goes up by one every midnight. */
  local(): { minute: number; day: number };
  later: Later;
  /** The number a new life hangs on. */
  seed(): number;
  /** Asks the browser not to throw the save away. */
  persist(): void;
}

const DB = 'dmd';
const STORE = 'save';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const ask = indexedDB.open(DB, 1);
    ask.onupgradeneeded = () => { ask.result.createObjectStore(STORE); };
    ask.onsuccess = () => resolve(ask.result);
    ask.onerror = () => reject(ask.error);
    ask.onblocked = () => reject(new Error('blocked'));
  });
}
async function inDb<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const ask = run(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(ask.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

/** Private windows and strict settings make even looking at storage an error. */
const attempt = <T>(get: () => T): T | null => { try { return get() ?? null; } catch { return null; } };

export function browserPorts(): Ports {
  const shelf = attempt(() => (typeof localStorage === 'undefined' ? null : localStorage));
  return {
    disk: shelf && { get: (key) => shelf.getItem(key), set: (key, text) => shelf.setItem(key, text), remove: (key) => shelf.removeItem(key) },
    mirror: attempt(() => (typeof indexedDB === 'undefined' ? null : indexedDB)) && {
      get: async () => { const v = await inDb('readonly', (s) => s.get('current') as IDBRequest<unknown>); return typeof v === 'string' ? v : null; },
      set: async (text) => { await inDb('readwrite', (s) => s.put(text, 'current')); },
    },
    now: () => Date.now(),
    local: () => { const d = new Date(); return { minute: d.getHours() * 60 + d.getMinutes(), day: Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000) }; },
    later: (fn, ms) => { const id = setTimeout(fn, ms); return () => clearTimeout(id); },
    seed: freshSeed,
    persist: () => { void attempt(() => navigator.storage?.persist?.())?.catch(() => {}); },
  };
}
