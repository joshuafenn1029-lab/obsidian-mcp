/** CONTRACT (T4). Progress, unlocks, themes and piece sets. Import from here, not from the files behind it. */
import { createContext, useContext, useMemo } from 'react';
import type { BoardTheme, PieceSet } from '../types/cosmetics';
import { usePhoneIsCalm } from './calm';
import { BOARD_THEMES, PIECE_SETS } from './cosmetics';
import { useProgress } from './store';

export { BOARD_THEMES, PIECE_SETS } from './cosmetics';
export { HEARTS_PRICE, HEART_MINUTES, MAX_HEARTS, heartsAt } from './hearts';
export { bossRules, type BossRules } from './rewards';
export { NEW_GAME } from './save';
export type { Visit } from './session';
export { useProgress, type ProgressStore } from './store';
export { MAX_OIL, OIL_PRICE } from './streak';
export { currentLesson, isOpen } from './unlocks';
export { comboMultiplier, levelFor, type SolveDetail } from './xp';

/** True when motion should be cut down: the player's setting or the phone's own. */
export function useCalm(): boolean {
  const phone = usePhoneIsCalm();
  return useProgress((s) => s.settings.calm) || phone;
}

/** Put `true` around a board to put out its coordinates. The boss trait "dims" does this in the second phase. */
export const CoordinatesOut = createContext(false);

/** What the player has equipped. */
export function useBoardStyle(): { theme: BoardTheme; pieces: PieceSet } {
  const themeId = useProgress((s) => s.boardTheme);
  const setId = useProgress((s) => s.pieceSet);
  const dark = useContext(CoordinatesOut);
  return useMemo(() => {
    const theme = BOARD_THEMES.find((t) => t.id === themeId) ?? BOARD_THEMES[0]!;
    return {
      theme: dark ? { ...theme, onLight: theme.light, onDark: theme.dark } : theme,
      pieces: PIECE_SETS.find((p) => p.id === setId) ?? PIECE_SETS[0]!,
    };
  }, [themeId, setId, dark]);
}
