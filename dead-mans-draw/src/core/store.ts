// CONTRACT: the smallest state container that does the job. UI reads it with `useStore` from src/ui/hooks.ts.
export interface Store<T> {
  get(): T;
  /** Merges a partial update, or the partial returned by a function of the current state. */
  set(patch: Partial<T> | ((state: T) => Partial<T>)): void;
  replace(next: T): void;
  subscribe(fn: (state: T, prev: T) => void): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<(state: T, prev: T) => void>();
  const emit = (prev: T) => { for (const fn of [...listeners]) fn(state, prev); };
  return {
    get: () => state,
    set(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      let changed = false;
      for (const key in next) if (!Object.is(next[key], state[key])) { changed = true; break; }
      if (!changed) return;
      const prev = state;
      state = { ...state, ...next };
      emit(prev);
    },
    replace(next) {
      if (next === state) return;
      const prev = state;
      state = next;
      emit(prev);
    },
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
}
