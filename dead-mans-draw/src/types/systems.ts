// CONTRACT: what the screens may ask of the game. Implemented by src/systems, consumed by src/ui and src/app.
import type { Store } from '../core/store';
import type { Appearance, CosmeticItem, Slot } from './appearance';
import type { BossId, EnvironmentId, Rarity, TerritoryId } from './common';
import type { CombatStats, DuelResult } from './duel';
import type { BountyStatus, EnemyProfile, Stamp } from './enemies';
import type { Boon, DuelModeId, Encounter, GalleryScore, ModeDef, ModeId, ModeRun, QuickdrawScore, RunStep } from './modes';
import type { Bests, OutlawRecord, Profile, Settings, Stats } from './profile';
import type { WeaponDef, WeaponSkin, WeaponStats } from './weapons';
import type { TerritoryDef } from './world';

export type Reward =
  | { kind: 'coins'; amount: number }
  | { kind: 'item'; id: string }
  | { kind: 'weapon'; id: string }
  | { kind: 'skin'; id: string };

/** Something that changed hands. A duplicate arrives as its value in coins. */
export interface Drop { reward: Reward; name: string; rarity: Rarity; isNew: boolean; salvage?: number; guaranteed?: boolean }

export interface ItemView { item: CosmeticItem; owned: boolean; worn: boolean; fresh: boolean; fits: boolean; /** Where to get it. */ hint: string }
export interface WeaponView { def: WeaponDef; owned: boolean; equipped: boolean; fresh: boolean; skin: WeaponSkin | null; hint: string; /** With upgrades counted in. */ effective: WeaponStats }
export interface SkinView { skin: WeaponSkin; owned: boolean; fresh: boolean; hint: string }
export interface UpgradeView {
  id: string; name: string; blurb: string; level: number; max: number;
  /** What the current and the next level do, in plain words with numbers. */
  now: string; next: string | null;
  price: number | null; affordable: boolean;
  /** Not null: needs this first, in words. */
  locked: string | null;
  tier: number;
}
export interface TerritoryView { def: TerritoryDef; open: boolean; wins: number; toBoss: number; bossReady: boolean; bossBeaten: boolean; postersFound: number; postersBeaten: number; posters: number; lock: string | null }
export interface ModeView { def: ModeDef; open: boolean; best: string | null }

export interface PosterView {
  id: string;
  status: BountyStatus;
  kind: EnemyProfile['kind'];
  territory: TerritoryId;
  rarity: Rarity;
  stars: number;
  bounty: number;
  /** Null while unknown: draw a silhouette. */
  profile: EnemyProfile | null;
  record: OutlawRecord | null;
  stamp: Stamp | null;
  /** The stamp has been earned but its animation not shown yet. */
  stampDue: boolean;
  fresh: boolean;
  /** For unknown ones: how to meet them. */
  hint: string | null;
}
export interface BoardFilter { territory?: TerritoryId; rarity?: Rarity; status?: BountyStatus; stars?: number; kind?: EnemyProfile['kind'] }

export interface ContractView { id: string; title: string; text: string; progress: number; goal: number; done: boolean; claimed: boolean; reward: Reward; rewardName: string; rarity: Rarity; targetId?: string }
export interface MilestoneView { id: string; name: string; text: string; progress: number; goal: number; done: boolean; reward: Reward; rewardName: string }
export interface AchievementView { id: string; name: string; text: string; done: boolean; when: number | null; progress: number; goal: number; secret: boolean }

export interface Rank { title: string; index: number; from: number; to: number | null }

/** Everything a finished duel changed, in the order the player should hear about it. */
export interface Settlement {
  encounter: Encounter;
  result: DuelResult;
  coins: { label: string; amount: number }[];
  total: number;
  drops: Drop[];
  /** Null for people who are not worth a poster. */
  poster: { id: string; isNew: boolean; stamp: Stamp | null; firstWin: boolean } | null;
  contracts: ContractView[];
  milestones: { view: MilestoneView; drop: Drop }[];
  achievements: AchievementView[];
  notoriety: { before: number; after: number; rankBefore: Rank; rankAfter: Rank };
  territoryOpened: TerritoryId | null;
  bossBeaten: BossId | null;
  bossReady: TerritoryId | null;
  /** What happens next if this was part of a run. */
  step: RunStep;
}

export interface GameSystems {
  profile: Store<Profile>;
  /** Loads the save. Never throws; a damaged save is repaired and the original kept. */
  load(): Promise<{ isNew: boolean; repaired: boolean }>;
  /** Writes now instead of soon. Called when the page is hidden. */
  flush(): void;
  reset(): void;
  exportCode(): string;
  importCode(code: string): { ok: true } | { ok: false; why: string };

  setName(name: string): void;
  setLooks(patch: Partial<Pick<Appearance, 'body' | 'build' | 'skin' | 'face' | 'hairColor'>>): void;
  items(slot?: Slot): ItemView[];
  wear(itemId: string): void;
  takeOff(slot: Slot): void;
  saveOutfit(index: number): void;
  wearOutfit(index: number): void;
  buyItem(itemId: string): boolean;

  weapons(): WeaponView[];
  equipWeapon(id: string): void;
  buyWeapon(id: string): boolean;
  skins(): SkinView[];
  applySkin(weaponId: string, skinId: string | null): void;
  /** The player's finished combat numbers with the equipped revolver. */
  playerStats(): CombatStats;

  upgrades(): UpgradeView[];
  buyUpgrade(id: string): boolean;

  territories(): TerritoryView[];
  /** A frontier duel: someone particular from the board, the boss, or whoever the road brings. */
  frontier(territory: TerritoryId, target?: { boss: true } | { enemyId: string }): Encounter;
  modes(): ModeView[];
  startRun(mode: DuelModeId): RunStep;
  chooseBoon(id: string): RunStep;
  abandonRun(): ModeRun | null;
  /** Called on the introduction screen: the outlaw goes into the registry the moment he is seen. */
  meet(encounter: Encounter): { isNew: boolean; legendary: boolean };
  settle(encounter: Encounter, result: DuelResult): Settlement;
  settleGallery(score: GalleryScore): { coins: number; best: boolean; achievements: AchievementView[] };
  settleQuickdraw(score: QuickdrawScore): { coins: number; best: boolean; achievements: AchievementView[] };

  board(filter?: BoardFilter): PosterView[];
  poster(id: string): PosterView | null;
  markPosterSeen(id: string): void;
  markStampSeen(id: string): void;
  registryTotals(): { met: number; beaten: number; bosses: number; bossesOf: number; legends: number; legendsOf: number; bounties: number; bountyValue: number; territories: number; accuracy: number };
  contracts(): ContractView[];
  claimContract(id: string): Drop | null;
  milestones(): MilestoneView[];

  rank(): Rank;
  stats(): Stats;
  bests(): Bests;
  achievements(): AchievementView[];
  markFresh(id: string, fresh: boolean): void;

  settings(): Settings;
  set<K extends keyof Settings>(key: K, value: Settings[K]): void;
  see(flag: string): void;
  hasSeen(flag: string): boolean;
}

export type { Boon, DuelModeId, Encounter, EnvironmentId, ModeId, ModeRun, RunStep };
