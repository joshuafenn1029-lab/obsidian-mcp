// CONTRACT: the two challenges without an opponent.
import type { Scene } from '../stage/stage';
import type { Appearance } from '../types/appearance';
import type { CombatStats } from '../types/duel';
import type { GalleryScore, QuickdrawScore } from '../types/modes';
import type { Settings } from '../types/profile';
import { GalleryScene } from './galleryScene';
import { PLACE, QuickdrawScene } from './quickdrawScene';
import { cast } from './scene';

export interface ChallengeOptions<S> { player: { name: string; appearance: Appearance; stats: CombatStats; weaponId: string; skinId?: string }; settings: Settings; onOver(score: S): void; /** The same seed gives the same targets and waits. */ seed?: number }
export interface ChallengeScene extends Scene { setPaused(on: boolean): void }
export async function createGallery(o: ChallengeOptions<GalleryScore>): Promise<ChallengeScene> { return new GalleryScene(o, await cast(o, 'ranch', 'day'), o.seed); }
export async function createQuickdraw(o: ChallengeOptions<QuickdrawScore>): Promise<ChallengeScene> { return new QuickdrawScene(o, await cast(o, PLACE.env, PLACE.time), o.seed); }
