/** Who is out there, before anybody has met them. Rosters are drawn once per life and remembered here. */
import { bossProfile, drifter, LEGENDS, territoryRoster, type LegendCard, type PlayerShadow } from '../enemies';
import { BOSSES, TERRITORIES, territoryById } from '../content/world';
import { ITEMS } from '../content/items';
import { ACHIEVEMENTS } from '../content/achievements';
import { MILESTONES } from '../content/milestones';
import type { BossId, TerritoryId } from '../types/common';
import { fullName, type EnemyProfile } from '../types/enemies';
import type { Profile } from '../types/profile';
import { money, thing } from './goods';

const rosters = new Map<string, EnemyProfile[]>();
export function roster(worldSeed: number, territory: TerritoryId): EnemyProfile[] {
  const key = `${worldSeed}/${territory}`;
  let people = rosters.get(key);
  if (!people) {
    if (rosters.size > 40) rosters.clear();
    rosters.set(key, (people = territoryRoster(worldSeed, territory)));
  }
  return people;
}
/** 'o-<territory>-<n>': somebody from a wall, met or not. */
export function fromWall(worldSeed: number, id: string): EnemyProfile | null {
  const t = TERRITORIES.find((d) => id.startsWith(`o-${d.id}-`));
  return (t && roster(worldSeed, t.id).find((e) => e.id === id)) ?? null;
}
/** Anybody whose profile can be had again from the generator. Drifters cannot. */
export function anew(worldSeed: number, id: string): EnemyProfile | null {
  const boss = BOSSES.find((b) => `boss-${b.id}` === id);
  return boss ? bossProfile(boss.id) : fromWall(worldSeed, id);
}

export const shadowOf = (p: Profile): PlayerShadow => ({ name: p.name, appearance: p.appearance, weaponId: p.weapons.equipped, bestShot: p.stats.fastestShot });
/** Somebody already met stays exactly who he was. Only the Last Reckoning keeps up with the player. */
export function boss(p: Profile, id: BossId): EnemyProfile {
  if (id === 'last-reckoning') return bossProfile(id, shadowOf(p));
  return p.registry[`boss-${id}`]?.profile ?? bossProfile(id);
}
export const legendCard = (key: string): LegendCard | undefined => LEGENDS.find((l) => l.key === key);

/* ------------------------------------------------------------ who wears what */

type Wearers = Map<string, Set<TerritoryId>>;
let wardrobe: { seed: number; worn: Wearers } | null = null;
const SAMPLE = 36;
/** Asks a few dozen people in every territory what they are wearing. Cheap, and always true to whatever the generator does. */
function wearers(worldSeed: number): Wearers {
  if (wardrobe?.seed === worldSeed) return wardrobe.worn;
  const worn: Wearers = new Map();
  const note = (id: string | undefined, t: TerritoryId): void => { if (!id) return; const at = worn.get(id) ?? new Set(); at.add(t); worn.set(id, at); };
  for (const def of TERRITORIES) {
    const people = [...roster(worldSeed, def.id)];
    for (let i = 0; i < SAMPLE; i++) people.push(drifter({ seed: (worldSeed + i * 7919 + def.order * 104729) >>> 0, territory: def.id, level: Math.round(def.levels[0] + ((def.levels[1] - def.levels[0]) * i) / (SAMPLE - 1)) }));
    for (const e of people) { for (const id of Object.values(e.appearance.items)) note(id, def.id); note(e.weaponId, def.id); note(e.skinId, def.id); }
  }
  wardrobe = { seed: worldSeed, worn };
  return worn;
}
/** Loot nobody was seen with. It turns up in saddlebags instead, so that nothing is out of reach. */
export function unworn(worldSeed: number): string[] {
  const worn = wearers(worldSeed);
  return ITEMS.filter((i) => i.source === 'loot' && !worn.has(i.id)).map((i) => i.id);
}

/** Where to get something, in one short line. */
export function hint(p: Profile, id: string): string {
  const t = thing(id);
  if (!t) return '';
  const { def } = t;
  switch (def.source) {
    case 'start': return t.kind !== 'item' || p.owned.includes(id) ? 'You arrived with it' : 'Cut for somebody else';
    case 'shop': return `General store, ${money('price' in def ? (def.price ?? 0) : 0)}`;
    case 'boss': { const b = BOSSES.find((c) => c.rewards.includes(id)); return b ? `Taken from ${b.name}` : 'Taken from a boss'; }
    case 'legendary': { const l = LEGENDS.find((c) => c.reward === id); return l && p.registry[`legend-${l.key}`] ? `Carried by ${l.name}` : 'Carried by somebody out of a song'; }
    case 'milestone': { const m = MILESTONES.find((c) => c.prize === id); return m ? m.text.replace(/\.$/, '') : 'For a career worth writing down'; }
    case 'achievement': { const a = ACHIEVEMENTS.find((c) => c.prize === id); return a ? a.text.replace(/\.$/, '') : 'For something worth a nod'; }
    case 'contract': return 'Paid for contracts, now and then';
    default: {
      const known = Object.values(p.registry).find((r) => r.profile.kind === 'outlaw' && !r.wins && (r.profile.weaponId === id || r.profile.skinId === id || Object.values(r.profile.appearance.items).includes(id)));
      if (known) return `${t.kind === 'item' ? 'Worn' : 'Carried'} by ${fullName(known.profile)}`;
      const places = wearers(p.worldSeed).get(id);
      if (!places) return 'Turns up in saddlebags';
      const near = TERRITORIES.find((d) => places.has(d.id) && p.territories[d.id].open) ?? TERRITORIES.find((d) => places.has(d.id));
      return `${t.kind === 'item' ? 'Worn' : 'Carried'} by outlaws in ${territoryById(near!.id).name.replace(/^The /, 'the ')}`;
    }
  }
}
