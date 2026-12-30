/** What the player wears, carries and has learned, and what the shop will sell. */
import { carryOver, combatStats } from '../combat';
import { ITEMS, itemById, itemsIn } from '../content/items';
import { trainingOf, UPGRADES } from '../content/upgrades';
import { SKINS, skinById, weaponById, WEAPONS } from '../content/weapons';
import type { Gear } from '../content/boons';
import { REQUIRED_SLOTS, SLOTS, type Appearance, type BodyType, type Slot } from '../types/appearance';
import type { CombatStats } from '../types/duel';
import type { Profile } from '../types/profile';
import type { ItemView, SkinView, UpgradeView, WeaponView } from '../types/systems';
import type { WeaponDef, WeaponStats } from '../types/weapons';
import { spend } from './goods';
import { firstClothes, fits, OUTFITS, starters } from './newlife';
import { hint } from './people';
import type { Backstage } from './state';

/* ------------------------------------------------------------------ clothes */

export function itemViews(p: Profile, slot?: Slot): ItemView[] {
  const owned = new Set(p.owned);
  const fresh = new Set(p.fresh);
  return (slot ? itemsIn(slot) : ITEMS).map((item) => ({ item, owned: owned.has(item.id), worn: p.appearance.items[item.slot] === item.id, fresh: fresh.has(item.id), fits: fits(item, p.appearance.body), hint: hint(p, item.id) }));
}

export function wear(p: Profile, id: string): void {
  const item = itemById(id);
  if (!item || !p.owned.includes(id) || !fits(item, p.appearance.body)) return;
  const { items } = p.appearance;
  for (const slot of item.hides ?? []) if (!REQUIRED_SLOTS.includes(slot)) delete items[slot];
  // Whatever would cover it comes off, or putting it on would seem to do nothing.
  for (const slot of SLOTS) if (itemById(items[slot] ?? '')?.hides?.includes(item.slot)) delete items[slot];
  items[item.slot] = id;
  p.fresh = p.fresh.filter((x) => x !== id);
}
export function takeOff(p: Profile, slot: Slot): void { if (!REQUIRED_SLOTS.includes(slot)) delete p.appearance.items[slot]; }

const sameClothes = (a: Appearance['items'], b: Appearance['items']): boolean => SLOTS.every((s) => a[s] === b[s]);
export function setLooks(p: Profile, patch: Partial<Pick<Appearance, 'body' | 'build' | 'skin' | 'face' | 'hairColor'>>): void {
  const a = p.appearance;
  const whole = (v: number | undefined, most: number, old: number): number => (v !== undefined && Number.isInteger(v) && v >= 0 && v <= most ? v : old);
  const was = a.body;
  const body: BodyType = patch.body === 'male' || patch.body === 'female' ? patch.body : a.body;
  p.appearance = { ...a, body, build: patch.build && ['lean', 'average', 'heavy'].includes(patch.build) ? patch.build : a.build, skin: whole(patch.skin, 7, a.skin), face: whole(patch.face, 9, a.face), hairColor: whole(patch.hairColor, 7, a.hairColor), items: { ...a.items } };
  if (body === was) return;
  for (const item of starters(body)) if (!p.owned.includes(item.id)) p.owned.push(item.id);
  if (sameClothes(a.items, firstClothes(was))) { p.appearance.items = firstClothes(body); return; }
  for (const slot of SLOTS) {
    const item = itemById(p.appearance.items[slot] ?? '');
    if (!item || fits(item, body)) continue;
    const other = itemsIn(slot).find((i) => p.owned.includes(i.id) && fits(i, body));
    if (other) p.appearance.items[slot] = other.id; else delete p.appearance.items[slot];
  }
}
export function saveOutfit(p: Profile, index: number): void { if (Number.isInteger(index) && index >= 0 && index < OUTFITS) p.outfits[index] = { ...p.appearance.items }; }
export function wearOutfit(p: Profile, index: number): void {
  const outfit = p.outfits[index];
  if (!outfit) return;
  const items: Appearance['items'] = {};
  for (const slot of SLOTS) { const item = itemById(outfit[slot] ?? ''); if (item && p.owned.includes(item.id) && fits(item, p.appearance.body)) items[slot] = item.id; }
  for (const slot of REQUIRED_SLOTS) items[slot] ??= p.appearance.items[slot] ?? firstClothes(p.appearance.body)[slot];
  p.appearance.items = items;
}
export function buyItem(p: Profile, id: string): boolean {
  const item = itemById(id);
  if (item?.source !== 'shop' || item.price === undefined || p.owned.includes(id) || !spend(p, item.price)) return false;
  p.owned.push(id);
  return true;
}

/* ---------------------------------------------------------------- revolvers */

const FEEDS = { draw: 'drawTime', accuracy: 'spread', steadiness: 'sway', control: 'recoil', handling: 'focusTime', reload: 'reloadTime' } as const satisfies Partial<Record<keyof WeaponStats, keyof CombatStats>>;
/** The 0-100 numbers a gun would need, untrained, to shoot the way it does in this hand. Asked of the real formulas, so they cannot drift apart. */
export function effective(def: WeaponDef, levels: Record<string, number>): WeaponStats {
  const trained = combatStats(def, trainingOf(levels));
  const out = { ...def.stats };
  for (const [stat, number] of Object.entries(FEEDS) as [keyof typeof FEEDS, (typeof FEEDS)[keyof typeof FEEDS]][]) {
    let [lo, hi] = [def.stats[stat], 100];
    if (combatStats(def)[number] <= trained[number]) continue;
    for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; if (combatStats({ ...def, stats: { ...def.stats, [stat]: mid } })[number] > trained[number]) lo = mid; else hi = mid; }
    out[stat] = Math.round(hi);
  }
  return out;
}
export const weaponViews = (p: Profile): WeaponView[] => WEAPONS.map((def) => ({ def, owned: p.weapons.owned.includes(def.id), equipped: p.weapons.equipped === def.id, fresh: p.fresh.includes(def.id), skin: skinById(p.weapons.skins[def.id]) ?? null, hint: hint(p, def.id), effective: effective(def, p.upgrades) }));
export const skinViews = (p: Profile): SkinView[] => SKINS.map((skin) => ({ skin, owned: p.skins.includes(skin.id), fresh: p.fresh.includes(skin.id), hint: hint(p, skin.id) }));
export function equip(p: Profile, id: string): void { if (p.weapons.owned.includes(id)) { p.weapons.equipped = id; p.fresh = p.fresh.filter((x) => x !== id); } }
export function applySkin(p: Profile, weaponId: string, skinId: string | null): void {
  if (!p.weapons.owned.includes(weaponId)) return;
  if (skinId === null) delete p.weapons.skins[weaponId];
  else if (p.skins.includes(skinId)) { p.weapons.skins[weaponId] = skinId; p.fresh = p.fresh.filter((x) => x !== skinId); }
}
export function buyWeapon(p: Profile, id: string): boolean {
  const def = WEAPONS.find((w) => w.id === id);
  if (def?.source !== 'shop' || def.price === undefined || p.weapons.owned.includes(id) || !spend(p, def.price)) return false;
  p.weapons.owned.push(id);
  return true;
}

/** Revolver, training, what the last duel left in the hand, and in survival whatever was found on the way. */
export function playerStats(p: Profile, back: Backstage, gear: Gear): CombatStats {
  const s = carryOver(combatStats(weaponById(p.weapons.equipped), trainingOf(p.upgrades)), back.last);
  const spread = gear.xSpread ?? 1;
  return {
    ...s, drawTime: s.drawTime * (gear.xDraw ?? 1), sway: s.sway * (gear.xSway ?? 1), spread: s.spread * spread, hipSpread: s.hipSpread * spread, focusTime: s.focusTime * (gear.xFocus ?? 1),
    nerveTime: s.nerveTime * (gear.xNerve ?? 1), nerveHold: s.nerveHold * (gear.xHold ?? 1), toughness: Math.min(0.9, s.toughness + (gear.toughness ?? 0)),
  };
}

/* ----------------------------------------------------------------- training */

const learned = (p: Profile): number => UPGRADES.reduce((n, u) => n + (p.upgrades[u.id] ?? 0), 0);
export const upgradeViews = (p: Profile): UpgradeView[] => UPGRADES.map((u) => {
  const level = p.upgrades[u.id] ?? 0;
  const max = u.costs.length;
  const missing = u.needs - learned(p);
  const price = u.costs[level] ?? null;
  const locked = missing > 0 && level === 0 ? `Learn ${missing} more ${missing === 1 ? 'thing' : 'things'} first. Nobody teaches this to beginners.` : null;
  return { id: u.id, name: u.name, blurb: u.blurb, level, max, now: level ? u.says(u.worth[level - 1]!) : 'You do it the way everybody does.', next: level < max ? u.says(u.worth[level]!) : null, price, affordable: price !== null && !locked && p.coins >= price, locked, tier: u.tier };
});
export function buyUpgrade(p: Profile, id: string): boolean {
  const u = upgradeViews(p).find((x) => x.id === id);
  if (!u || u.locked || u.price === null || !spend(p, u.price)) return false;
  p.upgrades[id] = u.level + 1;
  return true;
}
