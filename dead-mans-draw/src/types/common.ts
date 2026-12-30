// CONTRACT
export type { Vec } from '../core/math';
export type Side = 'player' | 'enemy';
export const other = (side: Side): Side => (side === 'player' ? 'enemy' : 'player');

export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'boss'] as const;
export type Rarity = (typeof RARITIES)[number];

export const ENVIRONMENT_IDS = ['town', 'saloon', 'badlands', 'wilderness', 'ghosttown', 'railroad', 'ranch', 'mine', 'boothill'] as const;
export type EnvironmentId = (typeof ENVIRONMENT_IDS)[number];
export type TimeOfDay = 'day' | 'dusk' | 'night';

export const TERRITORY_IDS = ['dustwater', 'broken-bit', 'cinder-gorge', 'crooked-ace', 'perdition-line', 'black-vein', 'hangmans-timber', 'hollow-creek', 'last-mile'] as const;
export type TerritoryId = (typeof TERRITORY_IDS)[number];

export const BOSS_IDS = ['black-jackal', 'ma-calloway', 'silver-bullet', 'red-jack', 'iron-sheriff', 'widow', 'hangman', 'undertaker', 'last-reckoning'] as const;
export type BossId = (typeof BOSS_IDS)[number];

export const ARCHETYPE_IDS = ['drunk', 'kid', 'outlaw', 'gunslinger', 'showman', 'heavy', 'bountyhunter', 'trickshooter', 'sheriff', 'gambler', 'preacher', 'veteran', 'duelist', 'marksman'] as const;
export type ArchetypeId = (typeof ARCHETYPE_IDS)[number];

/** What the world does at the instant drawing becomes legal. */
export type SignalId = 'bell' | 'glass' | 'whistle' | 'crow' | 'thunder' | 'coin' | 'anvil' | 'toll' | 'shutter' | 'steam';
export type WeatherId = 'dust' | 'tumbleweed' | 'embers' | 'snow' | 'rain' | 'fog' | 'leaves' | 'steam' | 'moths' | 'smoke' | 'crows' | 'rays';
