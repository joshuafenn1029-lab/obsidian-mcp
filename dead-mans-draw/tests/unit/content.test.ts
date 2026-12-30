import { describe, expect, it } from 'vitest';
import { ITEMS, itemById } from '../../src/content/items';
import { SKINS, WEAPONS } from '../../src/content/weapons';
import { BOSSES, ENVIRONMENTS, TERRITORIES } from '../../src/content/world';
import { REQUIRED_SLOTS, SLOTS } from '../../src/types/appearance';
import { BOSS_IDS, ENVIRONMENT_IDS, TERRITORY_IDS } from '../../src/types/common';

const unique = (ids: string[]) => expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);

describe('the catalogue', () => {
  it('uses every id once, and ids say what they are', () => {
    unique([...ITEMS, ...WEAPONS, ...SKINS].map((i) => i.id));
    for (const i of ITEMS) { expect(i.id).toMatch(/^[a-zA-Z]+\.[a-z]+-[a-z]+$/); expect(i.id.startsWith(`${i.slot}.`)).toBe(true); expect(SLOTS).toContain(i.slot); }
  });
  it('meets the owner\'s targets', () => {
    const count = (...slots: string[]) => ITEMS.filter((i) => slots.includes(i.slot)).length;
    expect(count('hat')).toBeGreaterThanOrEqual(10);
    expect(count('shirt', 'vest', 'coat', 'pants', 'boots')).toBeGreaterThanOrEqual(20);
    expect(count('trinket', 'eyewear', 'mouth', 'neck', 'strap', 'chest', 'gloves', 'buckle')).toBeGreaterThanOrEqual(10);
    expect(WEAPONS.length).toBeGreaterThanOrEqual(8);
    expect(BOSSES.length).toBeGreaterThanOrEqual(8);
    expect(ENVIRONMENT_IDS.length).toBeGreaterThanOrEqual(8);
  });
  it('gives the player something to wear on day one, whoever they are', () => {
    for (const body of ['male', 'female'] as const) for (const slot of REQUIRED_SLOTS)
      expect(ITEMS.some((i) => i.slot === slot && i.source === 'start' && (!i.fits || i.fits.includes(body))), `${slot} for ${body}`).toBe(true);
  });
  it('prices what the shop sells and nothing else', () => { for (const i of [...ITEMS, ...WEAPONS]) expect(i.price !== undefined, i.id).toBe(i.source === 'shop'); });
  it('every weapon gives something up for what it is good at', () => {
    for (const w of WEAPONS) { for (const v of Object.values(w.stats)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); } }
    for (const w of WEAPONS.filter((g) => g.source !== 'boss' && g.source !== 'legendary' && g.id !== 'frontier')) expect(Math.min(...Object.values(w.stats)), w.id).toBeLessThan(50);
  });
});

describe('the frontier', () => {
  it('has a boss for every territory, with a reward that exists and drops from nobody else', () => {
    expect(TERRITORIES.map((t) => t.id)).toEqual([...TERRITORY_IDS]);
    expect(TERRITORIES.map((t) => t.boss)).toEqual([...BOSS_IDS]);
    const all = BOSSES.flatMap((b) => b.rewards);
    unique(all);
    for (const b of BOSSES) { expect(itemById(b.rewards[0] as string)?.source).toBe('boss'); for (const r of b.rewards) expect([...ITEMS, ...WEAPONS, ...SKINS].find((x) => x.id === r)?.source, r).toBe('boss'); }
    for (const x of [...ITEMS, ...WEAPONS, ...SKINS].filter((i) => i.source === 'boss')) expect(all, `${x.id} can never be won`).toContain(x.id);
  });
  it('only fights where something has been painted', () => { for (const t of TERRITORIES) for (const p of [...t.places, t.bossPlace]) expect(ENVIRONMENTS[p.env].times, `${t.id} at ${p.env}`).toContain(p.time); });
  it('gets harder as it goes', () => { TERRITORIES.forEach((t, i) => { expect(t.order).toBe(i + 1); expect(t.levels[0]).toBeLessThan(t.levels[1]); if (i) expect(t.levels[0]).toBeGreaterThan(TERRITORIES[i - 1]!.levels[0]); }); });
});
