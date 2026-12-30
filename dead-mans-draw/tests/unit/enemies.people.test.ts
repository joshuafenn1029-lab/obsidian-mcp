import { describe, expect, it } from 'vitest';
import { wage } from '../../src/content/contracts';
import { itemById, ITEMS } from '../../src/content/items';
import { SKINS, WEAPONS, weaponById } from '../../src/content/weapons';
import { TERRITORIES, territoryById } from '../../src/content/world';
import { bossProfile, drifter, legendProfile, LEGENDS, territoryRoster } from '../../src/enemies';
import { LINES } from '../../src/enemies/lines';
import { firstNames, FOLK, lastNames } from '../../src/enemies/names';
import { outfitKey, pay } from '../../src/enemies/people';
import { clash, wearable } from '../../src/enemies/wardrobe';
import { GRAVE, NICK_ANY, NICK_LOOK, NICK_TRADE, NICK_WORN, ODD, TRADE_CRIMES } from '../../src/enemies/words';
import { REQUIRED_SLOTS } from '../../src/types/appearance';
import { ARCHETYPE_IDS, BOSS_IDS, TERRITORY_IDS } from '../../src/types/common';
import { fullName, type EnemyProfile } from '../../src/types/enemies';

/** Collects complaints instead of asserting thousands of times, which is slow. */
function faults(e: EnemyProfile): string[] {
  const bad: string[] = [];
  const say = (ok: boolean, what: string): void => { if (!ok) bad.push(`${e.id}: ${what}`); };
  for (const t of [e.first, e.crime, e.bio, e.lines.intro, e.lines.win, e.lines.lose]) say(t.trim().length > 1 && !/[{}!|]|undefined/.test(t), `text "${t}"`);
  say(e.level >= 1 && e.level <= 50 && e.bounty > 0 && e.stars >= 1 && e.stars <= 5, 'numbers');
  say(weaponById(e.weaponId).id === e.weaponId, `gun ${e.weaponId}`);
  say(!e.skinId || SKINS.some((s) => s.id === e.skinId), `finish ${e.skinId}`);
  say(Object.values(e.skill).every((v) => v >= 0 && v <= 1), 'skill');
  for (const slot of REQUIRED_SLOTS) say(Boolean(e.appearance.items[slot]), `no ${slot}`);
  for (const [slot, id] of Object.entries(e.appearance.items)) { const i = itemById(id); say(i?.slot === slot, `${id} as ${slot}`); say(!i?.fits || i.fits.includes(e.appearance.body), `${id} does not fit`); }
  say(clash(e.appearance.items) === null, `clash: ${Object.values(e.appearance.items).join(' ')}`);
  return bad;
}
const crowd = Array.from({ length: 4000 }, (_, i) => drifter({ seed: i * 104729 + 1, territory: TERRITORY_IDS[i % 9]!, level: 1 + (i * 7) % 50 }));

describe('strangers', () => {
  it('are dressed, named and described without a mistake, four thousand times', () => {
    expect(crowd.flatMap(faults)).toEqual([]);
    expect(crowd.flatMap((e) => Object.values(e.appearance.items).filter((id) => { const i = itemById(id)!; return !wearable(i, e.appearance.body) || i.rarity === 'legendary' || i.rarity === 'boss'; }))).toEqual([]);
    expect(crowd.filter((e) => { const g = weaponById(e.weaponId); return !(g.source === 'loot' || g.source === 'shop' || (g.id === 'frontier' && e.rarity === 'common')); })).toEqual([]);
    expect(crowd.filter((e) => !e.nickname || !['common', 'uncommon', 'rare', 'epic'].includes(e.rarity) || (e.appearance.hairColor >= 6 && e.appearance.face < 5))).toEqual([]);
  });
  it('are the same person every time', () => { for (const e of crowd.slice(0, 60)) expect(drifter({ seed: e.seed, territory: e.territory, level: e.level })).toEqual(e); });
  it('are not the same person twice', () => {
    expect(new Set(crowd.map(fullName)).size).toBeGreaterThan(3950);
    expect(new Set(crowd.map((e) => outfitKey(e.appearance))).size).toBeGreaterThan(3500);
    expect(new Set(crowd.map(({ appearance: a }) => `${a.body}${a.skin}${a.face}${a.hairColor}`)).size).toBeGreaterThan(250);
  });
  it('come in every skin, age and sex, whatever they do for a living', () => {
    for (const a of ARCHETYPE_IDS) {
      const them = Array.from({ length: 260 }, (_, i) => drifter({ seed: i * 31 + 5, territory: 'last-mile', level: 20, archetype: a }));
      expect(new Set(them.map((e) => e.appearance.skin)).size, a).toBe(8);
      expect(new Set(them.map((e) => e.appearance.body)).size, a).toBe(2);
      expect(them.every((e) => e.archetype === a)).toBe(true);
      if (a !== 'kid') expect(new Set(them.map((e) => e.appearance.face)).size, a).toBe(10);
    }
  });
  it('wear, between them, everything that can only be won by beating somebody', () => {
    const worn = new Set(crowd.flatMap((e) => [...Object.values(e.appearance.items), e.weaponId, e.skinId ?? '']));
    expect([...ITEMS, ...WEAPONS, ...SKINS].filter((i) => i.source === 'loot' && !worn.has(i.id)).map((i) => i.id)).toEqual([]);
  });
  it('honours the wish for somebody better', () => { for (let s = 0; s < 80; s++) expect(['rare', 'epic']).toContain(drifter({ seed: s, territory: 'dustwater', level: 2, atLeast: 'rare' }).rarity); });
  it('pays by level and rarity', () => {
    for (let l = 1; l <= 50; l++) expect(Math.abs(pay(l) - wage(l))).toBeLessThanOrEqual(1);
    expect(crowd.filter((e) => e.bounty < wage(e.level) * 0.55 || e.bounty > wage(e.level) * 1.45)).toEqual([]);
  });
});

describe('the eight of every town', () => {
  it('are eight different people who rise in level, in twenty worlds', () => {
    for (let world = 1; world <= 20; world++) {
      const all = TERRITORY_IDS.flatMap((t) => {
        const eight = territoryRoster(world, t);
        const def = territoryById(t);
        expect(eight.flatMap(faults)).toEqual([]);
        expect(eight.map((e) => e.id)).toEqual(Array.from({ length: def.posters }, (_, i) => `o-${t}-${i}`));
        expect(eight.map((e) => e.level)).toEqual(eight.map((e) => e.level).sort((a, b) => a - b));
        expect(eight.every((e) => e.kind === 'outlaw' && def.archetypes[e.archetype])).toBe(true);
        expect(eight.filter((e) => e.appearance.body === 'female').length).toBeGreaterThanOrEqual(2);
        expect(eight.some((e) => e.rarity === 'rare' || e.rarity === 'epic')).toBe(true);
        expect(new Set(eight.map((e) => e.archetype)).size).toBe(Math.min(8, Object.keys(def.archetypes).length));
        expect(new Set(eight.map((e) => e.appearance.items.hat ?? e.id)).size, `hats of ${t} in world ${world}`).toBeGreaterThanOrEqual(5);
        return eight;
      });
      for (const key of [fullName, (e: EnemyProfile) => e.last, (e: EnemyProfile) => e.nickname, (e: EnemyProfile) => outfitKey(e.appearance)]) expect(new Set(all.map(key)).size).toBe(72);
      expect(new Set(all.map((e) => e.archetype)).size).toBe(14);
    }
  });
  it('stay the same, and cannot be changed by whoever asked', () => {
    const before = territoryRoster(5, 'dustwater');
    const mine = territoryRoster(5, 'dustwater');
    mine[0]!.first = 'Nobody'; mine[0]!.appearance.items = {};
    for (let w = 100; w < 106; w++) territoryRoster(w, 'last-mile');
    expect(territoryRoster(5, 'dustwater')).toEqual(before);
  });
});

describe('bosses and legends', () => {
  it('are complete, and wear or carry what they leave behind', () => {
    const bosses = BOSS_IDS.map((id) => bossProfile(id));
    const legends = LEGENDS.map((l) => legendProfile(l.key, 30, 'cinder-gorge'));
    expect([...bosses, ...legends].flatMap(faults)).toEqual([]);
    for (const b of bosses) { expect(b.lines.intro.length).toBeGreaterThan(110); expect(b.level).toBe(Math.min(50, TERRITORIES.find((t) => t.boss === b.bossId)!.levels[1] + 2)); }
    expect(LEGENDS.length).toBeGreaterThanOrEqual(10);
    LEGENDS.forEach((l, i) => { const e = legends[i]!; expect(e.legendKey).toBe(l.key); expect([...Object.values(e.appearance.items), e.weaponId, e.skinId], l.key).toContain(l.reward); expect(l.hint).toBeTruthy(); });
    expect(new Set([...bosses, ...legends].map((e) => outfitKey(e.appearance))).size).toBe(BOSS_IDS.length + LEGENDS.length);
  });
  it('the last one comes as you', () => {
    const you = drifter({ seed: 9, territory: 'dustwater', level: 3 }).appearance;
    const shade = bossProfile('last-reckoning', { name: 'Wren', appearance: you, weaponId: 'eagle', bestShot: 0.9 });
    expect(shade.appearance.items.shirt).toBe(you.items.shirt);
    expect(shade.appearance.face).toBe(you.face);
    expect(shade.lines.intro).toContain('Wren');
    expect(bossProfile('last-reckoning').lines.intro).not.toContain('Wren');
  });
});

it('has enough to say', () => {
  const folk = Object.values(FOLK);
  expect(new Set(folk.flatMap((f) => [...firstNames(f, 'male'), ...firstNames(f, 'female')])).size).toBeGreaterThanOrEqual(120);
  expect(new Set(folk.flatMap(lastNames)).size).toBeGreaterThanOrEqual(150);
  const odd = [...ODD, ...Object.values(TRADE_CRIMES).flat()];
  expect(new Set([...Object.values(NICK_TRADE), ...Object.values(NICK_WORN), ...Object.values(NICK_LOOK), NICK_ANY, odd.map((c) => c.nick!)].flat()).size).toBeGreaterThanOrEqual(150);
  expect(new Set([...GRAVE, ...odd.map((c) => c.text)]).size).toBeGreaterThanOrEqual(90);
  for (const l of Object.values(LINES)) for (const kind of [l.intro, l.win, l.lose]) expect(new Set(kind).size).toBeGreaterThanOrEqual(8);
});
