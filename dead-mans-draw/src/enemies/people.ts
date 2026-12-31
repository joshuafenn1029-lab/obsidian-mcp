/** Assembles believable strangers. The same options always give the same person: raise GENERATOR_VERSION when that stops being true. */
import { clamp, lerp } from '../core/math';
import { Rng } from '../core/rng';
import { weaponById } from '../content/weapons';
import { territoryById } from '../content/world';
import type { Appearance, BodyType, Build } from '../types/appearance';
import { ARCHETYPE_IDS, TERRITORY_IDS, type ArchetypeId, type Rarity, type TerritoryId } from '../types/common';
import type { TrickId } from '../types/duel';
import type { EnemyProfile, EnemySkill } from '../types/enemies';
import { LINES } from './lines';
import { quirkOf } from './mind';
import { firstNames, FOLK, lastNames } from './names';
import { SHEETS, talentOf } from './sheets';
import { dress, type Class } from './wardrobe';
import { GRAVE, KEEPSAKES, NICK_ANY, NICK_LOOK, NICK_TRADE, NICK_WORN, ODD, PAST, TRADE_CRIMES, WITNESS, type Crime } from './words';

export const GENERATOR_VERSION = 2;

export interface DrifterOptions { seed: number; territory: TerritoryId; level: number; archetype?: ArchetypeId; atLeast?: Rarity }

/** Revolvers a trade is fond of, by class. */
const GUNS: Record<ArchetypeId, Record<'uncommon' | 'rare' | 'epic', string[]>> = {
  drunk: { uncommon: ['ranch-hand'], rare: ['mule-kick', 'sidewinder'], epic: ['river-queen'] }, kid: { uncommon: ['quickhand', 'ranch-hand'], rare: ['sidewinder'], epic: ['showstopper', 'river-queen'] },
  outlaw: { uncommon: ['ranch-hand', 'quickhand'], rare: ['sidewinder', 'mule-kick'], epic: ['showstopper', 'river-queen'] }, gunslinger: { uncommon: ['quickhand', 'ranch-hand', 'peacekeeper'], rare: ['sidewinder', 'eagle'], epic: ['river-queen'] },
  showman: { uncommon: ['quickhand'], rare: ['sidewinder'], epic: ['showstopper'] }, heavy: { uncommon: ['iron-horse'], rare: ['mule-kick'], epic: ['showstopper'] },
  bountyhunter: { uncommon: ['peacekeeper', 'ranch-hand'], rare: ['eagle', 'sidewinder'], epic: ['river-queen'] }, trickshooter: { uncommon: ['quickhand', 'peacekeeper'], rare: ['eagle', 'sidewinder'], epic: ['showstopper'] },
  sheriff: { uncommon: ['peacekeeper'], rare: ['eagle', 'mule-kick'], epic: ['river-queen'] }, gambler: { uncommon: ['quickhand'], rare: ['sidewinder'], epic: ['river-queen'] },
  preacher: { uncommon: ['peacekeeper', 'iron-horse'], rare: ['eagle', 'long-tom'], epic: ['river-queen'] }, veteran: { uncommon: ['ranch-hand', 'iron-horse', 'peacekeeper'], rare: ['mule-kick', 'eagle'], epic: ['showstopper', 'river-queen'] },
  duelist: { uncommon: ['quickhand', 'peacekeeper'], rare: ['eagle', 'sidewinder'], epic: ['river-queen'] }, marksman: { uncommon: ['peacekeeper'], rare: ['long-tom', 'eagle'], epic: ['river-queen'] },
};
const FINISH: Record<Class, [number, string[]]> = { common: [0.1, ['skin.rust']], uncommon: [0.22, ['skin.blued', 'skin.nickel']], rare: [0.3, ['skin.brass', 'skin.blued', 'skin.nickel']], epic: [0, []] };
/** Young, weathered, old, by trade. Nobody is too old or too young for anything, except to be a kid. */
const AGES: Partial<Record<ArchetypeId, [number, number, number]>> = { kid: [1, 0, 0], veteran: [0.3, 4, 6], drunk: [1, 4, 3], preacher: [1, 4, 4], sheriff: [1.5, 5, 2.5], showman: [3, 4, 1.5] };

/** What a good win pays, see `wage` in src/content/contracts.ts. Written out here because contracts already depend on the people. */
const PAY: readonly (readonly [number, number])[] = [[1, 50], [15, 150], [30, 400], [50, 900]];
export function pay(level: number): number {
  const l = clamp(level, 1, 50);
  const i = Math.max(1, PAY.findIndex(([at]) => l <= at));
  const [a, b] = [PAY[i - 1]!, PAY[i]!];
  return lerp(a[1], b[1], (l - a[0]) / (b[0] - a[0]));
}
export const bountyOf = (level: number, times: number): number => Math.round((pay(level) * times) / 5) * 5;
const WORTH: Record<Class, number> = { common: 0.7, uncommon: 0.85, rare: 1.05, epic: 1.27 };

const CLASSES = ['common', 'uncommon', 'rare', 'epic'] as const;
/** How good strangers get, by level. The road out of Dustwater is mostly shirts. */
const classOf = (rng: Rng, level: number, atLeast?: Rarity): Class => {
  const k = (level - 1) / 49;
  const w: Record<Class, number> = { common: lerp(68, 24, k), uncommon: lerp(26, 38, k), rare: lerp(5.5, 29, k), epic: lerp(0.5, 9, k) };
  const from = Math.max(0, atLeast ? CLASSES.indexOf(atLeast as Class) : 0);
  return rng.weighted(CLASSES.slice(from), (c) => w[c]);
};
const RISK: Partial<Record<ArchetypeId, number>> = { drunk: -0.25, kid: -0.15, preacher: 0.2, duelist: 0.2, veteran: 0.2, sheriff: 0.1 };
const starsOf = (level: number, a: ArchetypeId, c: Class): EnemyProfile['stars'] => clamp(Math.round(0.7 + level / 12 + (RISK[a] ?? 0) + CLASSES.indexOf(c) * 0.25), 1, 5) as EnemyProfile['stars'];

const fill = (text: string, body: BodyType): string => {
  const [he, him, his] = body === 'female' ? ['she', 'her', 'her'] : ['he', 'him', 'his'];
  const Up = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
  return text.replaceAll('{he}', he!).replaceAll('{him}', him!).replaceAll('{his}', his!).replaceAll('{He}', Up(he!)).replaceAll('{His}', Up(his!));
};
const upper = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** Everything a world has used up already. */
interface Used { last: Set<string>; first: Set<string>; nick: Set<string>; outfits: Set<string>; crimes: Set<string>; lines: Set<string>; taken: Set<string> }
export const outfitKey = (a: Appearance): string => Object.keys(a.items).filter((s) => s !== 'hair' && s !== 'facialHair').sort().map((s) => a.items[s as keyof Appearance['items']]).join(' ');

interface Wish extends DrifterOptions { rarity?: Class; body?: BodyType; used?: Used }

function person(o: Wish): EnemyProfile {
  const { used } = o;
  const root = new Rng(o.seed);
  const rng = root.fork('who');
  const level = clamp(Math.round(o.level), 1, 50);
  const def = territoryById(o.territory);
  const archetype = o.archetype ?? rng.weighted(ARCHETYPE_IDS, (a) => def.archetypes[a] ?? 0);
  const rarity = o.rarity ?? classOf(rng, level, o.atLeast);
  /** Somebody nobody has used yet, if there is one. */
  const fresh = (r: Rng, all: readonly string[], taken?: Set<string>): string => { const free = taken ? all.filter((x) => !taken.has(x)) : all; const x = r.pick(free.length ? free : all); taken?.add(x); return x; };

  const looks = root.fork('looks');
  const body: BodyType = o.body ?? (looks.chance(0.36) ? 'female' : 'male');
  const folk = looks.weighted(Object.values(FOLK), (f) => f.share);
  const age = looks.weighted([0, 1, 2] as const, (a) => (AGES[archetype] ?? [2.5, 5, 2])[a]);
  const face = age === 0 ? looks.int(0, 2) : age === 1 ? looks.int(3, 6) : looks.int(7, 9);
  const build: Build = looks.weighted(['lean', 'average', 'heavy'] as const, (b) => (archetype === 'heavy' ? { lean: 0, average: 1, heavy: 9 } : archetype === 'kid' ? { lean: 6, average: 3, heavy: 1 } : { lean: 2, average: 5, heavy: 3 })[b]);
  const grey = face >= 7 ? 0.8 : face >= 5 ? 0.25 : 0;
  const hairColor = looks.chance(grey) ? (looks.chance(face >= 7 ? 0.45 : 0.1) ? 7 : 6) : looks.weighted([0, 1, 2, 3, 4, 5], (i) => folk.hair[i] ?? 0);
  const skin = looks.weighted([0, 1, 2, 3, 4, 5, 6, 7], (i) => folk.skin[i] ?? 0);
  const clothes = root.fork('clothes');
  let appearance: Appearance = { body, build, skin, face, hairColor, items: {} };
  for (let i = 0; i < 40; i++) {
    appearance = { ...appearance, items: dress(clothes.fork(`try ${i}`), { archetype, territory: o.territory, rarity, body, age, ...(used ? { taken: used.taken } : {}) }) };
    if (!used?.outfits.has(outfitKey(appearance))) break;
  }
  used?.outfits.add(outfitKey(appearance));
  for (const s of ['hat', 'coat', 'vest', 'pants', 'boots'] as const) { const id = appearance.items[s]; if (id) used?.taken.add(id); }

  const iron = root.fork('iron');
  const guns = GUNS[archetype];
  const weaponId = rarity === 'common' ? (iron.chance(0.25) ? iron.pick(guns.uncommon) : 'frontier') : rarity === 'uncommon' ? iron.pick(guns.uncommon) : rarity === 'rare' ? iron.pick(iron.chance(0.75) ? guns.rare : guns.uncommon) : iron.pick(iron.chance(0.6) ? guns.epic : guns.rare);
  const [often, finishes] = FINISH[rarity];
  const skinId = iron.chance(often) && weaponById(weaponId).class !== 'engraved' ? iron.pick(finishes) : undefined;

  const talk = root.fork('talk');
  const first = fresh(talk, firstNames(folk, body), used?.first);
  const last = fresh(talk, lastNames(folk), used?.last);
  const odd = talk.chance(0.3) ? talk.pick(TRADE_CRIMES[archetype]) : talk.pick(ODD.filter((c) => !used?.crimes.has(c.text)));
  used?.crimes.add(odd.text);
  const grave = talk.shuffle(GRAVE).slice(0, talk.chance(0.45) ? 2 : 1);
  const crime = fill(upper(`${grave.join(', ')}${grave.length > 1 ? ',' : ''} and ${odd.text}`), body);

  const seen = { seed: o.seed, archetype };
  const profile: EnemyProfile = {
    id: `d-${o.seed.toString(36)}`, gen: GENERATOR_VERSION, seed: o.seed, kind: 'drifter', archetype, first, last,
    nickname: nickname(talk, archetype, appearance, age, odd, used?.nick),
    appearance, weaponId, ...(skinId ? { skinId } : {}), territory: o.territory, level, rarity, stars: starsOf(level, archetype, rarity), bounty: bountyOf(level, WORTH[rarity] * talk.range(0.94, 1.03)),
    crime, bio: bio(talk, archetype, appearance, odd, seen),
    lines: { intro: fresh(talk, LINES[archetype].intro, used?.lines), win: talk.pick(LINES[archetype].win), lose: talk.pick(LINES[archetype].lose.filter((l) => appearance.items.hat || !l.includes('hat'))) },
    skill: talents(root.fork('talent'), archetype, level),
    traits: SHEETS[archetype].traits(level), tricks: tricks(root.fork('tricks'), archetype, rarity, level),
  };
  return profile;
}

function nickname(rng: Rng, a: ArchetypeId, who: Appearance, age: 0 | 1 | 2, odd: Crime, used?: Set<string>): string {
  const free = (list: readonly string[]): string[] => list.filter((n) => !used?.has(n));
  const worn = Object.values(who.items).flatMap((id) => Object.entries(NICK_WORN).filter(([key]) => id.startsWith(key)).flatMap(([, n]) => n));
  const look = [...(who.build === 'average' ? [] : NICK_LOOK[who.build]), ...(age === 2 ? NICK_LOOK.old : age === 0 ? NICK_LOOK.young : []), ...(who.hairColor === 4 ? NICK_LOOK.ginger : []), ...(who.items.hair?.includes('bald') ? NICK_LOOK.bald : []), ...(age === 0 ? [] : NICK_LOOK[who.body])];
  const pools = ([[NICK_TRADE[a], 4], [worn, 3], [odd.nick ? [odd.nick] : [], 3], [look, 1.2], [NICK_ANY, 0.8]] as [readonly string[], number][]).map(([list, w]) => [free(list), w] as const).filter(([list]) => list.length);
  const name = pools.length ? rng.pick(rng.weighted(pools, ([, w]) => w)[0]) : `${rng.pick(NICK_ANY)} Again`;
  used?.add(name);
  return name;
}
function bio(rng: Rng, a: ArchetypeId, who: Appearance, odd: Crime, seen: Pick<EnemyProfile, 'seed' | 'archetype'>): string {
  const q = quirkOf(seen);
  const kept = Object.values(who.items).flatMap((id) => Object.entries(KEEPSAKES).filter(([key]) => id.startsWith(key)).map(([, t]) => t));
  const middle = kept.length && (!odd.note || rng.chance(0.45)) ? rng.pick(kept) : odd.note;
  const true_ = [WITNESS.hurt[q.hurt], WITNESS.temper[q.temper], ...(a === 'outlaw' ? [WITNESS.cheat, WITNESS.cheat] : []), ...(a === 'sheriff' || a === 'heavy' || a === 'preacher' ? [] : [WITNESS.fake[q.fake]])].filter(Boolean) as string[];
  return fill([rng.pick(PAST[a]), middle, rng.pick(true_)].filter(Boolean).join(' '), who.body);
}
/** People differ, but nobody is better at everything: what he has more of here he has less of there. */
function talents(rng: Rng, a: ArchetypeId, level: number): EnemySkill {
  const usual = talentOf(a, level);
  const keys = Object.keys(usual) as (keyof EnemySkill)[];
  const off = keys.map(() => rng.range(-0.09, 0.09));
  const mean = off.reduce((s, x) => s + x, 0) / off.length;
  return Object.fromEntries(keys.map((key, i) => [key, Math.round(clamp(usual[key] + off[i]! - mean, 0.02, 1) * 100) / 100])) as unknown as EnemySkill;
}
/** Tricks belong to the bosses. A few people of means have learned one. */
function tricks(rng: Rng, a: ArchetypeId, c: Class, level: number): TrickId[] {
  if (c === 'common' || c === 'uncommon' || level < 10) return [];
  if (a === 'marksman' && rng.chance(0.4)) return ['glint'];
  if (a === 'showman' && rng.chance(0.4)) return ['smoke'];
  return [];
}

/** Somebody the road brings. Same options, same person. */
export function drifter(o: DrifterOptions): EnemyProfile { return person(o); }

/* ------------------------------------------------------------- the eight of every town */

/** Who lives where in one world. Made in one go, so that no two of the seventy-two share a name, a nickname or an outfit. */
function settle(worldSeed: number): Map<TerritoryId, EnemyProfile[]> {
  const used: Used = { last: new Set(), first: new Set(), nick: new Set(), outfits: new Set(), crimes: new Set(), lines: new Set(), taken: new Set() };
  const world = new Map<TerritoryId, EnemyProfile[]>();
  for (const id of TERRITORY_IDS) {
    const def = territoryById(id);
    const rng = new Rng(`${worldSeed}/${id}`);
    const n = def.posters;
    used.taken = new Set();
    used.crimes = new Set([...used.crimes].slice(-28));
    // Everybody who belongs here is here once; the rest by habit of the place, never more than three of a kind.
    const local = ARCHETYPE_IDS.filter((a) => def.archetypes[a]);
    const cast = rng.shuffle(local).slice(0, n);
    while (cast.length < n) cast.push(rng.weighted(local, (a) => (cast.filter((x) => x === a).length >= Math.max(2, Math.ceil(n / local.length) + 1) ? 0 : (def.archetypes[a] ?? 0) + 0.01)));
    // The first poster in Dustwater should not be somebody quick.
    const order = rng.shuffle(cast);
    if (def.order === 1) order.sort((a, b) => ['drunk', 'kid', 'outlaw', 'gunslinger'].indexOf(a) - ['drunk', 'kid', 'outlaw', 'gunslinger'].indexOf(b) + rng.range(-1.2, 1.2));
    const good = def.order + rng.int(0, 1);
    const classes: Class[] = ['common', good > 5 ? 'uncommon' : 'common', good > 3 ? 'uncommon' : 'common', 'uncommon', 'uncommon', good > 6 ? 'rare' : 'uncommon', 'rare', good > 4 ? 'epic' : 'rare'];
    const women = new Set(rng.shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, rng.int(2, 4)));
    world.set(id, order.map((archetype, i) => ({
      ...person({ seed: rng.fork(`poster ${i}`).seed, territory: id, archetype, level: Math.round(lerp(def.levels[0], def.levels[1], i / (n - 1))), rarity: classes[Math.min(i, classes.length - 1)]!, body: women.has(i) ? 'female' : 'male', used }),
      id: `o-${id}-${i}`, kind: 'outlaw' as const,
    })));
  }
  return world;
}
const worlds = new Map<number, Map<TerritoryId, EnemyProfile[]>>();
/** The posters of a territory: the same people for the whole life of a save, easiest first. Boss not included. */
export function territoryRoster(worldSeed: number, territory: TerritoryId): EnemyProfile[] {
  let world = worlds.get(worldSeed);
  if (!world) { world = settle(worldSeed); if (worlds.size > 3) worlds.clear(); worlds.set(worldSeed, world); }
  return structuredClone(world.get(territory)!);
}
