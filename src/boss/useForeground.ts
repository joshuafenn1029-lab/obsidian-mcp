import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** False while the app is behind something else: another app, a call, the lock screen. */
export function useForeground(): boolean {
  const [active, setActive] = useState(true);
  useEffect(() => {
    const watcher = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => watcher.remove();
  }, []);
  return active;
}
