/** One shirt, one revolver, no reputation. */
import { ITEMS, itemById } from '../content/items';
import { SLOTS, type Appearance, type BodyType, type CosmeticItem, type Slot } from '../types/appearance';
import { TERRITORY_IDS } from '../types/common';
import type { Bests, Profile, Settings, Stats } from '../types/profile';

export const OUTFITS = 6;
export const NAMELESS = 'Stranger';

export const newSettings = (): Settings => ({
  master: 1, music: 0.8, effects: 1, ambience: 0.8, mute: false, ignoreSilent: false, haptics: true, handed: 'right', trigger: 'release',
  sensitivity: 1, assist: 0.5, blood: 'full', finishers: 'full', shake: true, flashes: true, zoneLabel: true, quality: 'auto',
});
export const newStats = (): Stats => ({
  duels: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, shots: 0, hits: 0, headshots: 0, zones: {}, fouls: 0, untouched: 0, hatsShot: 0, disarms: 0,
  killed: 0, spared: 0, deadMansDraws: 0, bossesBeaten: 0, legendsBeaten: 0, coinsEarned: 0, coinsSpent: 0, bounties: 0, bountyValue: 0,
  fastestReaction: null, fastestShot: null, longestWin: 0, playSeconds: 0, contractsDone: 0,
});
export const newBests = (): Bests => ({ endless: null, survival: null, distance: null, closerange: null, bossrush: null, accuracy: null, quickdraw: null });

export const fits = (item: CosmeticItem, body: BodyType): boolean => !item.fits || item.fits.includes(body);
/** What everybody owns from the day they get off the coach. */
export const starters = (body: BodyType): CosmeticItem[] => ITEMS.filter((i) => i.source === 'start' && fits(i, body));

const FIRST_CLOTHES: Record<BodyType, Partial<Record<Slot, string>>> = {
  male: { hat: 'hat.straw-worn', hair: 'hair.shaggy-loose', shirt: 'shirt.work-white', pants: 'pants.work-brown', boots: 'boots.plain-brown', belt: 'belt.plain-leather', buckle: 'buckle.square-brass' },
  female: { hat: 'hat.straw-worn', hair: 'hair.tail-low', shirt: 'shirt.blouse-cream', pants: 'pants.riding-split', boots: 'boots.plain-brown', belt: 'belt.plain-leather', buckle: 'buckle.square-brass' },
};
/** The clothes somebody arrives in; falls back on whatever the catalogue calls a starter. */
export function firstClothes(body: BodyType): Appearance['items'] {
  const out: Appearance['items'] = {};
  for (const slot of SLOTS) {
    const id = FIRST_CLOTHES[body][slot];
    const item = id ? itemById(id) : undefined;
    if (item && fits(item, body)) out[slot] = item.id;
  }
  for (const slot of ['shirt', 'pants', 'boots', 'belt'] as const) out[slot] ??= starters(body).find((i) => i.slot === slot)?.id;
  return out;
}

export interface Birth { seed: number; now: number; settings?: Settings }
export function newProfile(o: Birth): Profile {
  const body: BodyType = 'male';
  return {
    createdAt: o.now, worldSeed: o.seed >>> 0, name: NAMELESS,
    appearance: { body, build: 'average', skin: 2, face: 1, hairColor: 2, items: firstClothes(body) },
    outfits: Array.from({ length: OUTFITS }, () => null),
    owned: starters(body).map((i) => i.id),
    weapons: { owned: ['frontier'], equipped: 'frontier', skins: {} },
    skins: [], fresh: [], coins: 0, upgrades: {},
    territories: Object.fromEntries(TERRITORY_IDS.map((id, i) => [id, { open: i === 0, wins: 0, bossBeaten: false, bossMet: false, losses: 0 }])) as Profile['territories'],
    bosses: {}, registry: {}, contracts: { active: [], nextSeed: 1 }, milestones: [], achievements: {}, notoriety: 0,
    stats: newStats(), bests: newBests(), settings: o.settings ?? newSettings(), seen: {},
  };
}
