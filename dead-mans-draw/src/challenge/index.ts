// CONTRACT: the two challenges without an opponent. Placeholder until the combat engineer builds them.
import type { Scene } from '../stage/stage';
import type { Appearance } from '../types/appearance';
import type { CombatStats } from '../types/duel';
import type { GalleryScore, QuickdrawScore } from '../types/modes';
import type { Settings } from '../types/profile';

export interface ChallengeOptions<S> { player: { name: string; appearance: Appearance; stats: CombatStats; weaponId: string; skinId?: string }; settings: Settings; onOver(score: S): void }
export interface ChallengeScene extends Scene { setPaused(on: boolean): void }
export async function createGallery(_o: ChallengeOptions<GalleryScore>): Promise<ChallengeScene> { throw new Error('the gallery is not built yet'); }
export async function createQuickdraw(_o: ChallengeOptions<QuickdrawScore>): Promise<ChallengeScene> { throw new Error('the drill is not built yet'); }
