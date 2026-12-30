// CONTRACT: `openContract`. Odd jobs pinned under the board. A contract is a template and a seed: the same two always give the same job,
// so nothing but the seed has to be saved. Whether a job can be done at all is asked before it is offered, see src/systems/contracts.ts.
import { lerp } from '../core/math';
import { Rng } from '../core/rng';
import { territoryRoster } from '../enemies';
import type { Facts } from '../systems/facts';
import type { ArchetypeId, Rarity, TerritoryId } from '../types/common';
import { fullName } from '../types/enemies';
import type { Profile } from '../types/profile';
import type { Reward } from '../types/systems';
import type { WeaponClass } from '../types/weapons';
import { ITEMS } from './items';
import { modeById } from './modes';
import { SKINS, WEAPONS, weaponById } from './weapons';
import { ENVIRONMENTS, TERRITORIES } from './world';
import type { TerritoryDef } from '../types/world';

/** What a good win pays at this level, bonuses included. Prices, contracts and prizes are all measured against it. */
export function wage(level: number): number {
  const steps: [number, number][] = [[1, 50], [15, 150], [30, 400], [50, 900]];
  const i = Math.max(1, steps.findIndex(([l]) => level <= l));
  const [a, b] = [steps[i - 1] as [number, number], (steps[i] ?? steps[3]) as [number, number]];
  return Math.round(lerp(a[1], b[1], Math.min(1, Math.max(0, (level - a[0]) / (b[0] - a[0])))));
}

/** Good wins per point of effort. A finished job is a pleasant surprise, not a second salary: about a quarter of what duels bring in. */
const PAY = 0.55;

interface Job {
  title: string;
  text: string;
  goal: number;
  /** How much trouble it is; see PAY. */
  effort: number;
  targetId?: string;
  /** Nobody is sent after something he cannot find. */
  possible(p: Profile): boolean;
  /** New progress after a duel. */
  after(f: Facts, progress: number): number;
}
export interface Contract extends Job { template: string; seed: number; /** 1-9, the stretch of road it is written for. */ tier: number; reward: Reward; rarity: Rarity }

const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const Word = (n: number): string => { const w = NUMBER[n] ?? String(n); return w[0]!.toUpperCase() + w.slice(1); };
const PEOPLE: Record<ArchetypeId, string> = {
  drunk: 'drunks', kid: 'kids', outlaw: 'outlaws', gunslinger: 'gunslingers', showman: 'showmen', heavy: 'heavies', bountyhunter: 'bounty hunters',
  trickshooter: 'trick shooters', sheriff: 'sheriffs', gambler: 'gamblers', preacher: 'preachers', veteran: 'veterans', duelist: 'duelists', marksman: 'marksmen',
};
const KIND: Record<WeaponClass, string> = { standard: 'a plain revolver', heavy: 'a heavy revolver', fast: 'a light, fast revolver', accurate: 'a target revolver', engraved: 'an engraved revolver', legendary: 'a revolver people sing about' };

const isOpen = (p: Profile, t: TerritoryId): boolean => p.territories[t].open;
const openDefs = (p: Profile): TerritoryDef[] => TERRITORIES.filter((t) => isOpen(p, t.id));
const fights = (f: Facts): boolean => f.encounter.mode !== 'practice';
const anywhere = (): boolean => true;
/** Counts duels for which something is true. */
const each = (test: (f: Facts) => boolean) => (f: Facts, n: number): number => n + (fights(f) && test(f) ? 1 : 0);

type Draft = (rng: Rng, here: TerritoryDef, worldSeed: number) => Job;
/** `weight` is how often a job of this kind is offered. */
export const CONTRACTS: Record<string, { weight: number; draft: Draft }> = {
  named: { weight: 5, draft: (rng, here, worldSeed) => {
    const people = territoryRoster(worldSeed, here.id);
    const who = people[rng.int(0, people.length - 1)]!;
    return { title: 'Wanted in person', text: `Find ${fullName(who)} in ${here.name} and beat ${who.appearance.body === 'female' ? 'her' : 'him'}. The client did not say why, and looked at the floor.`, goal: 1, effort: 2.4, targetId: who.id,
      possible: (p) => isOpen(p, here.id) && !p.registry[who.id]?.wins, after: each((f) => f.win && f.enemy.id === who.id) };
  } },
  kind: { weight: 4, draft: (rng, here) => {
    const kinds = (Object.entries(here.archetypes) as [ArchetypeId, number][]).filter(([, w]) => w >= 2);
    const [kind] = rng.weighted(kinds, ([, w]) => w);
    const goal = rng.int(3, 4);
    return { title: `${Word(goal)} ${PEOPLE[kind]}`, text: `Beat ${NUMBER[goal]} ${PEOPLE[kind]}. ${here.name} has more than it needs.`, goal, effort: 1.5 + goal * 0.8,
      possible: (p) => isOpen(p, here.id), after: each((f) => f.win && f.enemy.archetype === kind) };
  } },
  alive: { weight: 4, draft: (rng) => {
    const goal = rng.int(2, 4);
    return { title: 'Still breathing', text: `Bring in ${NUMBER[goal]} outlaws alive. The judge is tired of trying the dead.`, goal, effort: 1 + goal * 1.1, possible: anywhere, after: each((f) => f.alive) };
  } },
  clean: { weight: 3, draft: (rng) => {
    const goal = rng.int(4, 6);
    return { title: 'Mind the windows', text: `Win ${NUMBER[goal]} duels without a single miss. The glazier has stopped finding it funny.`, goal, effort: 1 + goal * 0.8, possible: anywhere, after: each((f) => f.clean) };
  } },
  untouched: { weight: 3, draft: (rng) => {
    const goal = rng.int(3, 5);
    return { title: 'Keep the shirt', text: `Win ${NUMBER[goal]} duels without being hit. You only have so many shirts.`, goal, effort: 1 + goal * 0.8, possible: anywhere, after: each((f) => f.win && f.result.untouched) };
  } },
  iron: { weight: 3, draft: (rng) => {
    const cls = rng.pick(['standard', 'heavy', 'fast', 'accurate', 'engraved'] as const);
    const goal = rng.int(4, 6);
    return { title: 'A matter of taste', text: `Win ${NUMBER[goal]} duels with ${KIND[cls]}. A gunsmith would like to be proved right.`, goal, effort: 1 + goal * 0.7,
      possible: (p) => p.weapons.owned.some((id) => weaponById(id).class === cls), after: each((f) => f.win && f.weaponClass === cls) };
  } },
  far: { weight: 3, draft: (rng) => {
    const paces = rng.pick([24, 28, 32, 36]);
    return { title: 'From over there', text: `Win a duel at ${paces} paces or more. Shouting distance, if you shout.`, goal: 1, effort: 1.8,
      possible: (p) => modeById('distance').opens(p) || openDefs(p).some((t) => t.distance[1] >= paces + 5), after: each((f) => f.win && f.result.distance >= paces) };
  } },
  near: { weight: 2, draft: (rng) => {
    const goal = rng.int(2, 3);
    return { title: 'Close enough to smell', text: `Win ${NUMBER[goal]} duels at twelve paces or less. Bring manners.`, goal, effort: 0.8 + goal * 0.8,
      possible: (p) => modeById('closerange').opens(p) || openDefs(p).some((t) => t.distance[0] <= 10), after: each((f) => f.win && f.result.distance <= 12) };
  } },
  streak: { weight: 3, draft: (rng) => {
    const goal = rng.int(4, 6);
    return { title: 'Do not stop now', text: `Win ${NUMBER[goal]} duels in a row. Somebody has money on it. Quite a lot, by the look of him.`, goal, effort: goal * 0.75,
      possible: anywhere, after: (f, n) => (!fights(f) ? n : f.win ? n + 1 : f.loss ? 0 : n) };
  } },
  quick: { weight: 3, draft: (rng) => {
    const limit = rng.pick([0.95, 1.05, 1.15]);
    const goal = rng.int(3, 5);
    return { title: 'Before he blinks', text: `Win ${NUMBER[goal]} duels with a first shot inside ${limit.toFixed(2)} seconds.`, goal, effort: 0.8 + goal * 0.7, possible: anywhere, after: each((f) => f.win && f.opener !== null && f.opener <= limit) };
  } },
  hats: { weight: 3, draft: (rng) => {
    const goal = rng.int(2, 3);
    return { title: 'For the hatter', text: `Shoot ${NUMBER[goal]} hats off. The hatter pays for this. He sells the next one.`, goal, effort: 1 + goal * 0.9, possible: anywhere, after: each((f) => f.result.hatShot) };
  } },
  disarm: { weight: 3, draft: (rng) => {
    const goal = rng.int(2, 4);
    return { title: 'Unburdened', text: `Shoot the gun out of ${NUMBER[goal]} hands, or the hands out of the fight.`, goal, effort: 0.8 + goal * 0.8, possible: anywhere, after: each((f) => f.result.disarmed) };
  } },
  heads: { weight: 2, draft: (rng) => {
    const goal = rng.int(3, 5);
    return { title: 'Above the collar', text: `Land ${NUMBER[goal]} head shots. The tailor asked, on account of the coats.`, goal, effort: 1 + goal * 0.8, possible: anywhere, after: (f, n) => n + (fights(f) ? f.result.headshots : 0) };
  } },
  street: { weight: 4, draft: (rng, here) => {
    const goal = rng.int(5, 7);
    return { title: `A quiet week in ${here.name.replace(/^The /, 'the ')}`, text: `Win ${NUMBER[goal]} duels there. It will not stay quiet, but it will know why.`, goal, effort: goal * 0.7,
      possible: (p) => isOpen(p, here.id), after: each((f) => f.win && f.encounter.mode === 'frontier' && f.encounter.territory === here.id) };
  } },
  brief: { weight: 3, draft: (rng) => {
    const goal = rng.int(4, 6);
    return { title: 'No small talk', text: `Finish ${NUMBER[goal]} duels in the first exchange. The client has a train to catch.`, goal, effort: 0.6 + goal * 0.7, possible: anywhere, after: each((f) => f.win && f.result.exchanges.length === 1) };
  } },
  night: { weight: 2, draft: (rng) => {
    const goal = rng.int(3, 4);
    return { title: 'Night work', text: `Win ${NUMBER[goal]} duels after dark. Nobody saw anything, and they would like to keep it so.`, goal, effort: 0.8 + goal * 0.8,
      possible: (p) => openDefs(p).some((t) => t.places.some((s) => s.time === 'night' && ENVIRONMENTS[s.env].times.includes('night') && s.weight >= 2)), after: each((f) => f.win && f.encounter.time === 'night') };
  } },
  kneel: { weight: 2, draft: (rng) => {
    const goal = rng.int(4, 6);
    return { title: 'Teach them to kneel', text: `Put ${NUMBER[goal]} bullets in legs. A preacher’s request. He says it is a figure of speech.`, goal, effort: 0.8 + goal * 0.6, possible: anywhere, after: (f, n) => n + (fights(f) ? f.result.zones.filter((z) => z === 'leg').length : 0) };
  } },
  finery: { weight: 2, draft: () => ({ title: 'Somebody worth robbing', text: 'Beat somebody rare or better. You will know them by the coat.', goal: 1, effort: 2.2, possible: (p) => p.stats.wins >= 6, after: each((f) => f.win && ['rare', 'epic', 'legendary', 'boss'].includes(f.enemy.rarity)) }) },
};

/** Things that can only be earned with a contract. */
const PRIZES: Reward[] = [
  ...ITEMS.filter((i) => i.source === 'contract').map((i): Reward => ({ kind: 'item', id: i.id })),
  ...SKINS.filter((s) => s.source === 'contract').map((s): Reward => ({ kind: 'skin', id: s.id })),
  ...WEAPONS.filter((w) => w.source === 'contract').map((w): Reward => ({ kind: 'weapon', id: w.id })),
];
const rarityOf = (r: Reward): Rarity => (r.kind === 'coins' ? 'common' : [...ITEMS, ...SKINS, ...WEAPONS].find((x) => x.id === r.id)?.rarity ?? 'common');

export function openContract(template: string, seed: number, worldSeed: number): Contract | null {
  const kind = Object.hasOwn(CONTRACTS, template) ? CONTRACTS[template] : undefined;
  if (!kind) return null;
  const rng = new Rng(seed).fork(template);
  const here = TERRITORIES[rng.int(0, TERRITORIES.length - 1)]!;
  const job = kind.draft(rng, here, worldSeed);
  const pay = rng.fork('pay');
  const coins = Math.round((wage((here.levels[0] + here.levels[1]) / 2) * job.effort * PAY) / 5) * 5;
  const reward: Reward = PRIZES.length && pay.chance(0.3) ? pay.pick(PRIZES) : { kind: 'coins', amount: coins };
  const rarity = reward.kind === 'coins' ? (job.effort >= 4.4 ? 'rare' : job.effort >= 3.2 ? 'uncommon' : 'common') : rarityOf(reward);
  return { ...job, template, seed, tier: here.order, reward, rarity };
}
