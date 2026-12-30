/** Who we are fighting, for the parts of the interface that only see the HUD. */
import type { Encounter } from '../types/modes';
export const fight: { encounter: Encounter | null } = { encounter: null };
export const isRun = (e: Encounter | null): boolean => Boolean(e && e.mode !== 'frontier' && e.mode !== 'practice');
