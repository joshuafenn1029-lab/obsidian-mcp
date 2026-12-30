/**
 * Reads a saved game as if somebody had been sitting on it. Every field is looked at; one that makes no sense becomes what a new game
 * would have, and everything else is kept. Something that is simply missing (an older save) is filled in without a fuss.
 */
import { ITEMS, itemById } from '../content/items';
import { MILESTONES } from '../content/milestones';
import { ACHIEVEMENTS } from '../content/achievements';
import { UPGRADES } from '../content/upgrades';
import { SKINS, WEAPONS } from '../content/weapons';
import { TERRITORIES } from '../content/world';
import { REQUIRED_SLOTS, SLOTS, type Appearance, type Slot } from '../types/appearance';
import { ARCHETYPE_IDS, BOSS_IDS, RARITIES, TERRITORY_IDS } from '../types/common';
import type { EnemyProfile } from '../types/enemies';
import type { Bests, OutlawRecord, Profile, Settings, Stats } from '../types/profile';
import { firstClothes, fits, newBests, newProfile, newSettings, newStats, OUTFITS, starters } from './newlife';
import { newBackstage, type Backstage } from './state';

type Raw = Record<string, unknown>;
export const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Dates are milliseconds since 1970, so this has to be well above 1.8e12. */
const MOST = 1e15;
/** How many places, faces and beaten drifters are remembered. */
export const MEMORY = 8;
const itemIds = new Set(ITEMS.map((i) => i.id));
const weaponIds = new Set(WEAPONS.map((w) => w.id));
const skinIds = new Set(SKINS.map((s) => s.id));
const milestoneIds = new Set(MILESTONES.map((m) => m.id));
const achievementIds = new Set(ACHIEVEMENTS.map((a) => a.id));

/** Takes values or their replacements, and keeps a list of what had to be replaced. */
export class Mender {
  readonly damage: string[] = [];
  private miss<T>(v: unknown, path: string, fallback: T): T { if (v !== undefined) this.damage.push(path); return fallback; }
  num(v: unknown, path: string, fallback: number, min = 0, max = MOST): number {
    return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : this.miss(v, path, fallback);
  }
  int(v: unknown, path: string, fallback: number, min = 0, max = MOST): number {
    return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : this.miss(v, path, fallback);
  }
  maybe(v: unknown, path: string, max = MOST): number | null { return v === null || v === undefined ? null : typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : this.miss(v, path, null); }
  bool(v: unknown, path: string, fallback: boolean): boolean { return typeof v === 'boolean' ? v : this.miss(v, path, fallback); }
  text(v: unknown, path: string, fallback: string, longest = 600): string { return typeof v === 'string' && v.length <= longest ? v : this.miss(v, path, fallback); }
  one<T extends string>(v: unknown, path: string, options: readonly T[], fallback: T): T { return options.includes(v as T) ? (v as T) : this.miss(v, path, fallback); }
  object(v: unknown, path: string): Raw { return isObject(v) ? v : this.miss(v, path, {}); }
  list(v: unknown, path: string): unknown[] { return Array.isArray(v) ? v : this.miss(v, path, []); }
  /** Known ids, each once. */
  ids(v: unknown, path: string, known: ReadonlySet<string>): string[] {
    const out = new Set<string>();
    for (const [i, id] of this.list(v, path).entries()) { if (typeof id === 'string' && known.has(id)) out.add(id); else this.damage.push(`${path}.${i}`); }
    return [...out];
  }
  /** Whole numbers by known key. */
  counts(v: unknown, path: string, known: (key: string) => boolean, max = MOST): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [key, n] of Object.entries(this.object(v, path))) { if (known(key) && typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max) out[key] = n; else this.damage.push(`${path}.${key}`); }
    return out;
  }
}

const ZONES = ['head', 'chest', 'stomach', 'gunArm', 'offArm', 'leg', 'hat', 'gun', 'miss'];
const isZone = (key: string): boolean => ZONES.includes(key);

function clothes(m: Mender, v: unknown, path: string, allowed?: ReadonlySet<string>): Appearance['items'] {
  const out: Appearance['items'] = {};
  for (const [slot, id] of Object.entries(m.object(v, path))) {
    const item = typeof id === 'string' ? itemById(id) : undefined;
    if (item && item.slot === slot && (!allowed || allowed.has(item.id))) out[slot as Slot] = item.id;
    else if (id !== undefined && id !== null) m.damage.push(`${path}.${slot}`);
  }
  return out;
}

function appearance(m: Mender, v: unknown, path: string, owned?: ReadonlySet<string>): Appearance {
  const r = m.object(v, path);
  const body = m.one(r.body, `${path}.body`, ['male', 'female'], 'male');
  const items = clothes(m, r.items, `${path}.items`, owned);
  for (const slot of SLOTS) { const item = itemById(items[slot] ?? ''); if (item && !fits(item, body)) { delete items[slot]; m.damage.push(`${path}.items.${slot}`); } }
  for (const slot of REQUIRED_SLOTS) items[slot] ??= firstClothes(body)[slot];
  return { body, build: m.one(r.build, `${path}.build`, ['lean', 'average', 'heavy'], 'average'), skin: m.int(r.skin, `${path}.skin`, 2, 0, 7), face: m.int(r.face, `${path}.face`, 1, 0, 9), hairColor: m.int(r.hairColor, `${path}.hairColor`, 2, 0, 7), items };
}

/** Null when so little is left that nobody could say who it was. */
export function person(m: Mender, v: unknown, path: string): EnemyProfile | null {
  if (!isObject(v)) return null;
  const { id, kind, territory, archetype, first } = v;
  if (typeof id !== 'string' || typeof first !== 'string' || !TERRITORY_IDS.includes(territory as never) || !ARCHETYPE_IDS.includes(archetype as never) || !['drifter', 'outlaw', 'legendary', 'boss'].includes(kind as string)) return null;
  const bossId = BOSS_IDS.find((b) => b === v.bossId);
  if (kind === 'boss' && !bossId) return null;
  const level = m.int(v.level, `${path}.level`, 1, 1, 99);
  const lines = m.object(v.lines, `${path}.lines`);
  const skill = m.object(v.skill, `${path}.skill`);
  const talent = (key: string): number => m.num(skill[key], `${path}.skill.${key}`, level / 50, 0, 1.5);
  return {
    id, kind: kind as EnemyProfile['kind'], territory: territory as EnemyProfile['territory'], archetype: archetype as EnemyProfile['archetype'], first,
    gen: m.int(v.gen, `${path}.gen`, 1), seed: m.int(v.seed, `${path}.seed`, 0), last: m.text(v.last, `${path}.last`, ''), nickname: m.text(v.nickname, `${path}.nickname`, ''),
    ...(bossId ? { bossId } : {}), ...(typeof v.legendKey === 'string' ? { legendKey: v.legendKey } : {}),
    appearance: appearance(m, v.appearance, `${path}.appearance`),
    weaponId: weaponIds.has(v.weaponId as string) ? (v.weaponId as string) : m.one(v.weaponId, `${path}.weaponId`, ['frontier'], 'frontier'),
    ...(skinIds.has(v.skinId as string) ? { skinId: v.skinId as string } : {}),
    level, rarity: m.one(v.rarity, `${path}.rarity`, RARITIES, 'common'), stars: m.int(v.stars, `${path}.stars`, 1, 1, 5) as EnemyProfile['stars'], bounty: m.num(v.bounty, `${path}.bounty`, 50, 0, 1e6),
    crime: m.text(v.crime, `${path}.crime`, ''), bio: m.text(v.bio, `${path}.bio`, '', 2000),
    lines: { intro: m.text(lines.intro, `${path}.lines.intro`, ''), win: m.text(lines.win, `${path}.lines.win`, ''), lose: m.text(lines.lose, `${path}.lines.lose`, '') },
    skill: { reaction: talent('reaction'), draw: talent('draw'), accuracy: talent('accuracy'), steadiness: talent('steadiness'), nerve: talent('nerve'), cunning: talent('cunning') },
    traits: isObject(v.traits) ? (v.traits as EnemyProfile['traits']) : {},
    tricks: Array.isArray(v.tricks) ? (v.tricks.filter((t) => typeof t === 'string') as EnemyProfile['tricks']) : [],
  };
}

function record(m: Mender, v: unknown, id: string): OutlawRecord | null {
  const path = `registry.${id}`;
  if (!isObject(v)) return null;
  const profile = person(m, v.profile, `${path}.profile`);
  if (!profile || profile.id !== id) return null;
  const n = (key: string): number => m.int(v[key], `${path}.${key}`, 0);
  const wins = n('wins');
  const stamp = v.stamp === null || v.stamp === undefined ? null : m.one(v.stamp, `${path}.stamp`, ['DEFEATED', 'DECEASED', 'COMPLETED'], profile.kind === 'boss' ? 'COMPLETED' : 'DEFEATED');
  return {
    profile, firstSeen: n('firstSeen'), lastSeen: n('lastSeen'), wins, losses: n('losses'), draws: n('draws'), killed: Math.min(wins, n('killed')), spared: Math.min(wins, n('spared')), shots: n('shots'), hits: n('hits'),
    zones: m.counts(v.zones, `${path}.zones`, isZone), bestShot: m.maybe(v.bestShot, `${path}.bestShot`, 60), weapons: m.counts(v.weapons, `${path}.weapons`, (w) => weaponIds.has(w)), paid: n('paid'),
    stamp: wins > 0 ? (stamp ?? (profile.kind === 'boss' ? 'COMPLETED' : 'DEFEATED')) : null, stampSeen: m.bool(v.stampSeen, `${path}.stampSeen`, true), fresh: m.bool(v.fresh, `${path}.fresh`, false),
  };
}

export function settings(m: Mender, v: unknown): Settings {
  const r = m.object(v, 'settings');
  const d = newSettings();
  const part = (key: 'master' | 'music' | 'effects' | 'ambience' | 'assist'): number => m.num(r[key], `settings.${key}`, d[key], 0, 1);
  const flag = (key: 'mute' | 'ignoreSilent' | 'haptics' | 'shake' | 'flashes' | 'zoneLabel'): boolean => m.bool(r[key], `settings.${key}`, d[key]);
  return {
    master: part('master'), music: part('music'), effects: part('effects'), ambience: part('ambience'), assist: part('assist'),
    mute: flag('mute'), ignoreSilent: flag('ignoreSilent'), haptics: flag('haptics'), shake: flag('shake'), flashes: flag('flashes'), zoneLabel: flag('zoneLabel'),
    handed: m.one(r.handed, 'settings.handed', ['right', 'left'], d.handed), trigger: m.one(r.trigger, 'settings.trigger', ['release', 'button'], d.trigger), sensitivity: m.num(r.sensitivity, 'settings.sensitivity', d.sensitivity, 0.5, 2),
    blood: m.one(r.blood, 'settings.blood', ['full', 'less', 'off'], d.blood), finishers: m.one(r.finishers, 'settings.finishers', ['full', 'short', 'off'], d.finishers), quality: m.one(r.quality, 'settings.quality', ['auto', 'high', 'low'], d.quality),
  };
}

function stats(m: Mender, v: unknown): Stats {
  const r = m.object(v, 'stats');
  const out = newStats();
  for (const key of Object.keys(out) as (keyof Stats)[]) {
    if (key === 'zones') out.zones = m.counts(r.zones, 'stats.zones', isZone);
    else if (key === 'fastestReaction' || key === 'fastestShot') out[key] = m.maybe(r[key], `stats.${key}`, 60);
    else out[key] = m.num(r[key], `stats.${key}`, 0);
  }
  return out;
}

function bests(m: Mender, v: unknown): Bests {
  const r = m.object(v, 'bests');
  const out = newBests();
  const best = <K extends keyof Bests>(key: K, read: (b: Raw, path: string) => Bests[K]): void => { const b = r[key]; if (isObject(b)) out[key] = read(b, `bests.${key}`); else if (b !== null && b !== undefined) m.damage.push(`bests.${key}`); };
  best('endless', (b, at) => ({ wins: m.int(b.wins, `${at}.wins`, 0), accuracy: m.num(b.accuracy, `${at}.accuracy`, 0, 0, 1) }));
  best('survival', (b, at) => ({ round: m.int(b.round, `${at}.round`, 0) }));
  best('distance', (b, at) => ({ paces: m.int(b.paces, `${at}.paces`, 0) }));
  best('closerange', (b, at) => ({ wins: m.int(b.wins, `${at}.wins`, 0), seconds: m.num(b.seconds, `${at}.seconds`, 0) }));
  best('bossrush', (b, at) => ({ bosses: m.int(b.bosses, `${at}.bosses`, 0) }));
  best('accuracy', (b, at) => ({ points: m.num(b.points, `${at}.points`, 0), medal: m.int(b.medal, `${at}.medal`, 0, 0, 3) }));
  best('quickdraw', (b, at) => ({ best: m.num(b.best, `${at}.best`, 9), average: m.num(b.average, `${at}.average`, 9), medal: m.int(b.medal, `${at}.medal`, 0, 0, 3) }));
  return out;
}

/** `rescue` finds somebody from the wall again when his record is beyond reading. */
export function repairProfile(v: unknown, o: { seed: number; now: number; rescue?(worldSeed: number, id: string): EnemyProfile | null }): { profile: Profile; damage: string[] } {
  const m = new Mender();
  const r = m.object(v, 'profile');
  const fresh = newProfile(o);
  const worldSeed = m.int(r.worldSeed, 'worldSeed', fresh.worldSeed, 0, 0xffffffff);
  const body = isObject(r.appearance) && r.appearance.body === 'female' ? 'female' : 'male';
  const owned = new Set([...m.ids(r.owned, 'owned', itemIds), ...starters(body).map((i) => i.id)]);
  const guns = m.object(r.weapons, 'weapons');
  const ownedGuns = [...new Set(['frontier', ...m.ids(guns.owned, 'weapons.owned', weaponIds)])];
  const skins = m.ids(r.skins, 'skins', skinIds);
  const finishes: Record<string, string> = {};
  for (const [gun, skin] of Object.entries(m.object(guns.skins, 'weapons.skins'))) { if (ownedGuns.includes(gun) && skins.includes(skin as string)) finishes[gun] = skin as string; else m.damage.push(`weapons.skins.${gun}`); }

  const registry: Profile['registry'] = {};
  for (const [id, raw] of Object.entries(m.object(r.registry, 'registry'))) {
    let kept = record(m, raw, id);
    if (!kept) {
      m.damage.push(`registry.${id}`);
      const profile = o.rescue?.(worldSeed, id);
      if (profile) kept = record(m, { ...(isObject(raw) ? raw : {}), profile }, id);
    }
    if (kept) registry[id] = kept;
  }

  const bosses: Profile['bosses'] = {};
  const met = m.object(r.bosses, 'bosses');
  for (const id of BOSS_IDS) { const b = met[id]; if (b === undefined) continue; const at = `bosses.${id}`; const b2 = m.object(b, at); bosses[id] = { met: m.int(b2.met, `${at}.met`, 0), beaten: m.int(b2.beaten, `${at}.beaten`, 0), firstWin: m.maybe(b2.firstWin, `${at}.firstWin`, 1e15) }; }

  const land = m.object(r.territories, 'territories');
  const territories = {} as Profile['territories'];
  let reached = true;
  for (const def of TERRITORIES) {
    const at = `territories.${def.id}`;
    const t = m.object(land[def.id], at);
    const bossBeaten = m.bool(t.bossBeaten, `${at}.bossBeaten`, false) || (bosses[def.boss]?.beaten ?? 0) > 0;
    // The road has no gaps: a place is open when the one before it has been won.
    const open = reached || m.bool(t.open, `${at}.open`, false);
    territories[def.id] = { open, wins: m.int(t.wins, `${at}.wins`, 0), losses: m.int(t.losses, `${at}.losses`, 0), bossBeaten, bossMet: m.bool(t.bossMet, `${at}.bossMet`, false) || bossBeaten };
    reached = bossBeaten;
  }

  const work = m.object(r.contracts, 'contracts');
  const active = m.list(work.active, 'contracts.active').flatMap((raw, i) => {
    const at = `contracts.active.${i}`;
    if (!isObject(raw) || typeof raw.id !== 'string' || typeof raw.seed !== 'number') { m.damage.push(at); return []; }
    return [{ id: raw.id, seed: raw.seed, progress: m.int(raw.progress, `${at}.progress`, 0), done: m.bool(raw.done, `${at}.done`, false), claimed: m.bool(raw.claimed, `${at}.claimed`, false) }];
  });

  const flags: Profile['seen'] = {};
  for (const [key, on] of Object.entries(m.object(r.seen, 'seen'))) if (typeof on === 'boolean') flags[key] = on; else m.damage.push(`seen.${key}`);
  const known = new Set([...itemIds, ...weaponIds, ...skinIds]);
  const outfits = m.list(r.outfits, 'outfits').slice(0, OUTFITS).map((o2, i) => (o2 === null ? null : clothes(m, o2, `outfits.${i}`, owned)));
  while (outfits.length < OUTFITS) outfits.push(null);
  const name = m.text(r.name, 'name', fresh.name, 40);

  return {
    profile: {
      createdAt: m.num(r.createdAt, 'createdAt', o.now, 0, 1e15), worldSeed, name: name.trim() || fresh.name,
      appearance: appearance(m, r.appearance, 'appearance', owned), outfits, owned: [...owned],
      weapons: { owned: ownedGuns, equipped: ownedGuns.includes(guns.equipped as string) ? (guns.equipped as string) : m.one(guns.equipped, 'weapons.equipped', ['frontier'], 'frontier'), skins: finishes },
      skins, fresh: m.ids(r.fresh, 'fresh', known), coins: m.int(r.coins, 'coins', 0),
      upgrades: m.counts(r.upgrades, 'upgrades', (id) => UPGRADES.some((u) => u.id === id), 5),
      territories, bosses, registry, contracts: { active, nextSeed: m.int(work.nextSeed, 'contracts.nextSeed', 1, 0, 0xffffffff) },
      milestones: m.ids(r.milestones, 'milestones', milestoneIds), achievements: m.counts(r.achievements, 'achievements', (id) => achievementIds.has(id), 1e15), notoriety: m.num(r.notoriety, 'notoriety', 0),
      stats: stats(m, r.stats), bests: bests(m, r.bests), settings: settings(m, r.settings), seen: flags,
    },
    damage: m.damage,
  };
}

export function repairBackstage(v: unknown): Backstage {
  const m = new Mender();
  const r = m.object(v, 'backstage');
  const words = (key: 'places' | 'faces' | 'beaten'): string[] => m.list(r[key], key).filter((s): s is string => typeof s === 'string').slice(0, MEMORY);
  const l = r.last;
  const last = isObject(l) && typeof l.shots === 'number' && ['win', 'loss', 'draw'].includes(l.outcome as string) && typeof l.how === 'string' ? ({ outcome: l.outcome, how: l.how, shots: l.shots } as Backstage['last']) : null;
  return { ...newBackstage(), dry: m.int(r.dry, 'dry', 0, 0, 1000), sinceLegend: m.int(r.sinceLegend, 'sinceLegend', 0, 0, 1e6), places: words('places'), faces: words('faces'), beaten: words('beaten'), last };
}
