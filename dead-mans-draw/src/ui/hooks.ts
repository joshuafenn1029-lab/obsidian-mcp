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
