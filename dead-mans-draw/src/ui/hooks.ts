// CONTRACT
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Store } from '../core/store';

/** Re-renders when the selected part changes. Keep selectors small: select what you show. */
export function useStore<T, R = T>(store: Store<T>, select: (s: T) => R = (s) => s as unknown as R): R {
  const pick = useRef(select);
  pick.current = select;
  const [value, setValue] = useState(() => select(store.get()));
  useEffect(() => {
    const check = () => setValue(() => pick.current(store.get()));
    check();
    return store.subscribe(check);
  }, [store]);
  return value;
}

/** Counts 0..n with a pause between, for things that are told one after the other. `finish` jumps to the end. */
export function useSteps(n: number, ms: number, onStep?: (i: number) => void): [number, () => void] {
  const [i, setI] = useState(0);
  const tell = useRef(onStep);
  tell.current = onStep;
  useEffect(() => {
    if (i >= n) return;
    const t = setTimeout(() => { tell.current?.(i); setI(i + 1); }, i === 0 ? ms * 2 : ms);
    return () => clearTimeout(t);
  }, [i, n, ms]);
  return [i, () => setI(n)];
}
