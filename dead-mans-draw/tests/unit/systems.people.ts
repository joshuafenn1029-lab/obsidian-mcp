/** Stands in for src/enemies in the systems tests: the same contract, varied people, all twelve legends. Used through vi.mock. */
import { wage } from '../../src/content/contracts';
import { ITEMS } from '../../src/content/items';
import { SKINS, WEAPONS } from '../../src/content/weapons';
import { bossById, territoryById } from '../../src/content/world';
import { Rng } from '../../src/core/rng';
import { SLOTS, type Appearance, type Slot } from '../../src/types/appearance';
import type { ArchetypeId, BossId, Rarity, TerritoryId } from '../../src/types/common';
import type { EnemyProfile } from '../../src/types/enemies';

const WORN: Partial<Record<Slot, number>> = { hat: 0.95, hair: 0.95, shirt: 1, pants: 1, boots: 1, belt: 1, buckle: 0.8, vest: 0.5, coat: 0.45, bandana: 0.35, neck: 0.3, gloves: 0.35, strap: 0.3, facialHair: 0.6, eyewear: 0.15, mouth: 0.25, chest: 0.15, trinket: 0.2 };
const EASE: Record<Rarity, number> = { common: 8, uncommon: 5, rare: 2, epic: 0.6, legendary: 0, boss: 0 };
/** Things nobody in this world wears, to prove that saddlebags are not empty. */
export const NOBODY_WEARS = ['hat.miner-candle', 'boots.silver-toe'];

function dress(rng: Rng): Appearance {
  const body = rng.chance(0.3) ? 'female' : 'male';
  const items: Appearance['items'] = {};
  for (const slot of SLOTS) {
    if (!rng.chance(WORN[slot] ?? 0)) continue;
    const pool = ITEMS.filter((i) => i.slot === slot && ['loot', 'shop', 'start'].includes(i.source) && (!i.fits || i.fits.includes(body)) && !NOBODY_WEARS.includes(i.id));
    if (pool.length) items[slot] = rng.weighted(pool, (i) => EASE[i.rarity]).id;
  }
  return { body, build: 'average', skin: rng.int(0, 7), face: rng.int(0, 9), hairColor: rng.int(0, 7), items };
}
export function drifter(o: { seed: number; territory: TerritoryId; level: number; archetype?: ArchetypeId }): EnemyProfile {
  const rng = new Rng(o.seed);
  const def = territoryById(o.territory);
  const archetype = o.archetype ?? rng.weighted(Object.entries(def.archetypes) as [ArchetypeId, number][], ([, w]) => w)[0];
  const rarity = rng.weighted(['common', 'uncommon', 'rare', 'epic'] as const, (r) => ({ common: 50, uncommon: 30, rare: 14, epic: 5 })[r]);
  const worth = { common: 0.65, uncommon: 0.75, rare: 0.95, epic: 1.3 }[rarity];
  const gun = rng.chance(0.4) ? rng.weighted(WEAPONS.filter((w) => w.source === 'loot' || w.source === 'shop'), (w) => EASE[w.rarity]).id : 'frontier';
  const skinId = rng.chance(0.15) ? rng.pick(SKINS.filter((s) => s.source === 'loot')).id : undefined;
  const k = o.level / 50;
  return {
    id: `d-${o.seed.toString(36)}`, gen: 1, seed: o.seed, kind: 'drifter', archetype, first: rng.pick(['Silas', 'Cora', 'Amos', 'Hattie']), last: rng.pick(['Crowe', 'Pell', 'Voss', 'Tull']), nickname: rng.pick(['The Rattler', 'Two-Tooth', 'Sunday']),
    appearance: dress(rng), weaponId: gun, ...(skinId ? { skinId } : {}), territory: o.territory, level: o.level, rarity, stars: Math.min(5, 1 + Math.floor(k * 5)) as 1, bounty: Math.round(wage(o.level) * worth),
    crime: 'Cattle rustling, arson, and one count of piano theft', bio: 'He came to town for the quiet. He did not find it, and has been taking it out on people since.', lines: { intro: 'You are standing in my street.', win: 'Told you.', lose: 'Well. There it is.' },
    skill: { reaction: k, draw: k, accuracy: k, steadiness: k, nerve: k, cunning: k }, traits: {}, tricks: [],
  };
}
export const territoryRoster = (worldSeed: number, territory: TerritoryId): EnemyProfile[] => {
  const def = territoryById(territory);
  return Array.from({ length: def.posters }, (_, i) => ({ ...drifter({ seed: new Rng(`${worldSeed}/${territory}/${i}`).seed, territory, level: Math.round(def.levels[0] + ((def.levels[1] - def.levels[0]) * i) / def.posters) }), id: `o-${territory}-${i}`, kind: 'outlaw' as const }));
};
export function bossProfile(id: BossId): EnemyProfile {
  const card = bossById(id);
  const level = Math.min(50, territoryById(card.territory).levels[1] + 1);
  const e = drifter({ seed: new Rng(id).seed, territory: card.territory, level });
  return { ...e, id: `boss-${id}`, kind: 'boss', bossId: id, first: card.name, last: '', nickname: '', weaponId: card.weapon, rarity: 'boss', bounty: wage(level) * 6 };
}
const legend = (key: string, reward: string) => ({ key, name: key.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' '), hint: `Something about ${key}.`, reward });
export const LEGENDS = [
  legend('gideon-ash', 'mouth.cigar-legend'), legend('dorothea-vance', 'gloves.stud-silver'), legend('cornelius-selvage', 'vest.silver-thread'), legend('odalie-broussard', 'river-queen'), legend('domingo-alba', 'skin.dawn'), legend('tobias-noon', 'neck.noose-cut'),
  legend('enoch-loam', 'undertaker'), legend('josiah-freeland', 'chest.star-shot'), legend('ottilie-krantz', 'eyewear.monocle-gold'), legend('mag-pye', 'trinket.skull-crow'), legend('mei-yuen', 'bandana.scarf-crimson'), legend('auguste-pettibone', 'boots.silver-toe'),
];
export const legendProfile = (key: string, level: number, territory: TerritoryId): EnemyProfile =>
  ({ ...drifter({ seed: new Rng(key).seed, territory, level }), id: `legend-${key}`, kind: 'legendary', legendKey: key, first: key, last: '', nickname: '', rarity: 'legendary', stars: 5, bounty: wage(level) * 4 });
export const GENERATOR_VERSION = 1;
