// CONTRACT: `systems`. Placeholder until the systems engineer builds it.
import type { GameSystems } from '../types/systems';
export const systems: GameSystems = new Proxy({} as GameSystems, { get: (_t, key) => { throw new Error(`systems.${String(key)} is not built yet`); } });
