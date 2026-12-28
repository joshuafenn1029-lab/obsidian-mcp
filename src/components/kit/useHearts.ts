import { useEffect, useState } from 'react';
import { heartsAt, useProgress } from '../../progression';

/** Hearts right now and the wait for the next one, kept up to date while something is watching. */
export function useHearts(): { hearts: number; nextIn: number | null } {
  const hearts = useProgress((s) => s.hearts);
  const heartsSince = useProgress((s) => s.heartsSince);
  const refresh = useProgress((s) => s.refresh);
  const [now, setNow] = useState(() => Date.now());
  const state = heartsAt({ hearts, heartsSince }, now);
  const waiting = state.nextIn !== null;

  useEffect(() => {
    if (!waiting) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [waiting, hearts, heartsSince]);

  useEffect(() => {
    if (state.hearts !== hearts) refresh();
  }, [state.hearts, hearts, refresh]);

  return state;
}

/** "4:09" */
export function clockText(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** "5 minutes", for screen readers and sentences. */
export function minutesText(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}
