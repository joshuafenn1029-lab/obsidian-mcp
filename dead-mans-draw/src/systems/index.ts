// CONTRACT: `systems`. Everything between two duels, wired to this browser. The rules are in game.ts and run without one.
import type { GameSystems } from '../types/systems';
import { createSystems } from './game';
import { browserPorts } from './ports';

export const systems: GameSystems = createSystems(browserPorts());
