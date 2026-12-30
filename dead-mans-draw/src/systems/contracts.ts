/** Three odd jobs at a time. What a job says and pays follows from its seed (src/content/contracts.ts); here it is offered, counted and paid. */
import { CONTRACTS, openContract, type Contract } from '../content/contracts';
import { ITEMS } from '../content/items';
import { SKINS, WEAPONS } from '../content/weapons';
import { TERRITORIES } from '../content/world';
import { hashSeed, Rng } from '../core/rng';
import type { ContractProgress, Profile } from '../types/profile';
import type { ContractView, Drop } from '../types/systems';
import type { Facts } from './facts';
import { give, owns, rewardName, rewardOf } from './goods';

const ACTIVE = 3;
/** Every third job pays with something that cannot be bought, for as long as there is something left to give. */
const PRIZE_EVERY = 3;
const TRIES = 900;

const templateOf = (id: string): string => id.slice(0, id.lastIndexOf('-'));
const read = new Map<string, Contract | null>();
function open(p: Profile, c: Pick<ContractProgress, 'id' | 'seed'>): Contract | null {
  const key = `${p.worldSeed}/${c.id}/${c.seed}`;
  if (!read.has(key)) { if (read.size > 60) read.clear(); read.set(key, openContract(templateOf(c.id), c.seed, p.worldSeed)); }
  return read.get(key) ?? null;
}

const prizesLeft = (p: Profile): boolean => [...ITEMS, ...SKINS, ...WEAPONS].some((x) => { const r = x.source === 'contract' ? rewardOf(x.id) : null; return r !== null && !owns(p, r); });

/** Draws seeds until one of them is a job that can be done here and now. */
function offer(p: Profile, not: string[]): ContractProgress {
  const top = Math.max(...TERRITORIES.filter((t) => p.territories[t.id].open).map((t) => t.order));
  const others = p.contracts.active.map((c) => open(p, c)).filter((c): c is Contract => c !== null);
  const wantPrize = p.stats.contractsDone % PRIZE_EVERY === PRIZE_EVERY - 1 && prizesLeft(p) && others.every((c) => c.reward.kind === 'coins');
  const names = Object.keys(CONTRACTS);
  let spare: ContractProgress | null = null;
  for (let i = 0; i < TRIES; i++) {
    const seed = hashSeed(`${p.worldSeed}/contract/${p.contracts.nextSeed++}`);
    const template = new Rng(seed).weighted(names, (n) => CONTRACTS[n]!.weight);
    if (not.includes(template) || others.some((c) => c.template === template)) continue;
    const job = openContract(template, seed, p.worldSeed);
    if (!job || job.tier > top || !job.possible(p)) continue;
    const found = { id: `${template}-${seed.toString(36)}`, seed, progress: 0, done: false, claimed: false };
    const prize = job.reward.kind !== 'coins';
    if (prize && (owns(p, job.reward) || !wantPrize)) continue;
    spare ??= prize ? null : found;
    if (prize === wantPrize && job.tier >= top - 1) return found;
  }
  // Bringing people in alive is always possible, and always wanted.
  const seed = hashSeed(`${p.worldSeed}/contract/${p.contracts.nextSeed++}`);
  return spare ?? { id: `alive-${seed.toString(36)}`, seed, progress: 0, done: false, claimed: false };
}

/** Throws out what can no longer be read and fills up to three. `not` keeps the same kind of job from coming straight back. */
export function refill(p: Profile, not: string[] = []): void {
  const seen = new Set<string>();
  p.contracts.active = p.contracts.active.filter((c) => { const ok = !c.claimed && open(p, c) !== null && !seen.has(c.id); seen.add(c.id); return ok; }).slice(0, ACTIVE);
  while (p.contracts.active.length < ACTIVE) p.contracts.active.push(offer(p, not));
}

function view(p: Profile, c: ContractProgress): ContractView | null {
  const job = open(p, c);
  return job && { id: c.id, title: job.title, text: job.text, progress: Math.min(c.progress, job.goal), goal: job.goal, done: c.done, claimed: c.claimed, reward: job.reward, rewardName: rewardName(job.reward), rarity: job.rarity, ...(job.targetId ? { targetId: job.targetId } : {}) };
}
export const contractViews = (p: Profile): ContractView[] => p.contracts.active.map((c) => view(p, c)).filter((v): v is ContractView => v !== null);

/** Counts a duel. Returns the jobs it moved. */
export function work(p: Profile, f: Facts): ContractView[] {
  const moved: ContractView[] = [];
  for (const c of p.contracts.active) {
    const job = c.done ? null : open(p, c);
    if (!job) continue;
    const n = job.after(f, c.progress);
    if (n === c.progress) continue;
    c.progress = Math.min(n, job.goal);
    c.done = n >= job.goal;
    // A broken streak is not news worth a line of its own.
    const v = n > 0 ? view(p, c) : null;
    if (v) moved.push(v);
  }
  return moved;
}

export function claim(p: Profile, id: string): Drop | null {
  const c = p.contracts.active.find((x) => x.id === id);
  const job = c?.done ? open(p, c) : null;
  if (!c || !job) return null;
  const drop = give(p, job.reward, true);
  p.stats.contractsDone += 1;
  p.contracts.active = p.contracts.active.filter((x) => x !== c);
  refill(p, [job.template]);
  return drop;
}
