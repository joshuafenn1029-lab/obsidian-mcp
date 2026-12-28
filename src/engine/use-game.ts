import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { Match } from './match';
import type { Game, GameOptions } from './types';

/** A whole game against a bot. A change of position, side, level or goal starts a new one. */
export function useGame({ fen, player, level, objective, maxMoves }: GameOptions): Game {
  const match = useMemo(
    () => new Match({ fen, player, level, objective, maxMoves }),
    [fen, player, level, objective, maxMoves],
  );
  useEffect(() => {
    match.resume();
    return () => match.stop();
  }, [match]);
  const state = useSyncExternalStore(match.subscribe, match.snapshot, match.snapshot);
  return useMemo(() => ({ ...state, play: match.play, undo: match.undo, reset: match.reset }), [state, match]);
}
