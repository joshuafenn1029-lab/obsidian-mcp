/** Several duels in a row: endless, survival, the long walk, spitting distance and the boss rush. */
import { BOONS, boonById, type Gear, type Pack } from '../content/boons';
import { LADDERS, modeById } from '../content/modes';
import { BOSSES, territoryById, type BossCard } from '../content/world';
import { clamp } from '../core/math';
import { hashSeed, Rng } from '../core/rng';
import { drifter } from '../enemies';
import type { TerritoryId } from '../types/common';
import { NO_WOUNDS, STANDARD_RULES, type Wounds } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';
import type { Boon, DuelModeId, Encounter, ModeRun, RunStep } from '../types/modes';
import type { Bests, Profile } from '../types/profile';
import type { Facts } from './facts';
import { boss } from './people';
import { furthest, openTerritories, pickPlace } from './roads';
import type { Backstage } from './state';

export interface Run extends ModeRun {
  /** Time spent shooting, for those who ran against the clock. */
  seconds: number;
  streak: number;
  /** A record has fallen since this run began. */
  record: boolean;
  /** What a survivor has on him. */
  pack: Pack | null;
  offer: Boon[];
}

const rushBosses = (p: Profile): BossCard[] => BOSSES.filter((b) => (p.bosses[b.id]?.beaten ?? 0) > 0);
export const canStart = (p: Profile, mode: DuelModeId): boolean => modeById(mode).opens(p) && (mode !== 'bossrush' || rushBosses(p).length > 0);

export function begin(p: Profile, mode: DuelModeId, salt: number): Run {
  const pack: Pack | null = mode === 'survival' ? { wounds: { ...NO_WOUNDS }, bullets: LADDERS.survival.bullets, kept: {}, next: {} } : null;
  return {
    mode, seed: hashSeed(`${p.worldSeed}/run/${mode}/${p.stats.duels}/${salt}`), round: 1, wins: 0, shots: 0, hits: 0, bestStreak: 0, boons: [], coins: 0, territory: furthest(p).id,
    ...(pack ? { bulletsLeft: pack.bullets, wounds: pack.wounds } : {}), seconds: 0, streak: 0, record: false, pack, offer: [],
  };
}

/** The gear that counts in the coming duel: what lasts, together with what lasts once. */
export function gearOf(run: Run | null): Gear {
  const p = run?.pack;
  if (!p) return {};
  const x = (key: 'xDraw' | 'xSway' | 'xSpread' | 'xFocus' | 'xNerve' | 'xHold' | 'stake'): number => (p.kept[key] ?? 1) * (p.next[key] ?? 1);
  const plus = (key: 'toughness' | 'armor' | 'level' | 'grace'): number => (p.kept[key] ?? 0) + (p.next[key] ?? 0);
  return { xDraw: x('xDraw'), xSway: x('xSway'), xSpread: x('xSpread'), xFocus: x('xFocus'), xNerve: x('xNerve'), xHold: x('xHold'), stake: x('stake'), toughness: plus('toughness'), armor: plus('armor'), level: plus('level'), grace: plus('grace'), ...(p.next.distance ? { distance: p.next.distance } : {}) };
}

/** The next man in line. Null when there is nobody left. */
export function nextUp(p: Profile, back: Backstage, run: Run): Encounter | null {
  const rng = new Rng(`${run.seed}/${run.round}/${p.stats.duels}`);
  const lands = openTerritories(p);
  let def = rng.weighted(lands, (t) => (t.id === run.territory && lands.length > 1 ? 0.3 : 1));
  const man = (level: number, territory: TerritoryId): EnemyProfile => drifter({ seed: rng.int(0, 0xffffffff), territory, level: clamp(level, 1, 50) });
  const base = (enemy: EnemyProfile, over: Partial<Encounter>): Encounter => {
    run.territory = def.id;
    return { id: `${run.mode}-${run.seed.toString(36)}-${run.round}-${p.stats.duels}`, mode: run.mode, enemy, ...pickPlace(def, back, rng.fork('where')), territory: def.id, rules: { ...STANDARD_RULES }, stake: 1, ...over };
  };
  switch (run.mode) {
    case 'endless': return base(man(LADDERS.endless.level(run.round), def.id), { stake: LADDERS.endless.stake, label: `Duel ${run.round}` });
    case 'survival': {
      const pack = run.pack!;
      const gear = gearOf(run);
      // Even an empty gun has one round stuck in the lining of a coat somewhere.
      const bullets = clamp(pack.bullets, 1, STANDARD_RULES.bullets);
      return base(man(LADDERS.survival.level(run.round) + (gear.level ?? 0), def.id), {
        ...(gear.distance ? { distance: gear.distance } : {}), rules: { ...STANDARD_RULES, bullets, grace: STANDARD_RULES.grace + (gear.grace ?? 0) }, playerWounds: { ...pack.wounds },
        stake: LADDERS.survival.stake * (gear.stake ?? 1), label: `Round ${run.round}`, ...(gear.armor ? { playerTraits: { armor: { chest: gear.armor } } } : {}),
      } as Partial<Encounter>);
    }
    case 'distance': {
      const { from, step, end, level, stake } = LADDERS.distance;
      const paces = from + (run.round - 1) * step;
      if (paces > end) return null;
      // A saloon runs out of floor.
      const wide = lands.filter((t) => t.places.some((s) => s.env !== 'saloon'));
      def = rng.pick(wide);
      const spot = rng.weighted(def.places.filter((s) => s.env !== 'saloon'), (s) => s.weight);
      return base(man(level(run.round), def.id), { environment: spot.env, time: spot.time, distance: paces, stake, label: `${paces} paces` });
    }
    case 'closerange': {
      const { men, paces, wait, level, stake } = LADDERS.closerange;
      return run.round > men ? null : base(man(level(run.round), def.id), { distance: paces, rules: { ...STANDARD_RULES, wait: [...wait] }, stake, label: `Man ${run.round} of ${men}` });
    }
    case 'bossrush': {
      const all = rushBosses(p);
      const card = all[run.round - 1];
      if (!card) return null;
      def = territoryById(card.territory);
      return base(boss(p, card.id), { environment: def.bossPlace.env, time: def.bossPlace.time, distance: def.bossPlace.distance, stake: LADDERS.bossrush.stake, label: `Boss ${run.round} of ${all.length}` });
    }
    default: return null;
  }
}

/** Three supplies, none of them useless, and never without bullets when there are hardly any left. */
export function supplies(run: Run): Boon[] {
  const pack = run.pack!;
  const rng = new Rng(`${run.seed}/supplies/${run.round}`);
  const out: Boon[] = [];
  const take = (id: string): void => { const b = boonById(id); if (b) out.push({ id: b.id, name: b.name, text: b.text, icon: b.icon }); };
  if (pack.bullets <= 3) take('rounds');
  while (out.length < 3) {
    const left = BOONS.filter((b) => b.weight(pack) > 0 && !out.some((o) => o.id === b.id));
    if (!left.length) break;
    take(rng.weighted(left, (b) => b.weight(pack)).id);
  }
  return rng.shuffle(out);
}
export function takeSupply(run: Run, id: string): void {
  const picked = run.offer.find((b) => b.id === id) ?? run.offer[0];
  if (!run.pack || !picked) return;
  boonById(picked.id)?.take(run.pack);
  run.boons.push(picked.id);
  run.offer = [];
  run.bulletsLeft = run.pack.bullets;
  run.wounds = run.pack.wounds;
}

/** Wounds as they are carried out of the street. What nearly killed him this time is a scar by the next. */
const carried = (w: Wounds): Wounds => ({ ...w, head: 0, chest: 0, trauma: Math.min(95, w.trauma) });

/** Writes a duel into the run. */
export function mark(run: Run, f: Facts, paid: number): void {
  const r = f.result;
  run.shots += r.shots;
  run.hits += r.hits;
  run.coins += paid;
  run.seconds += r.duration;
  if (f.win) { run.wins += 1; run.streak += 1; run.bestStreak = Math.max(run.bestStreak, run.streak); } else if (f.loss) run.streak = 0;
  const { pack } = run;
  if (!pack) return;
  pack.bullets = Math.max(0, pack.bullets - Math.max(0, f.encounter.rules.bullets - r.bulletsLeft));
  // Shot dead and shooting dead at once: he gets up with what he walked in with, and a headache.
  pack.wounds = r.how === 'dead-mans-draw' ? { ...pack.wounds, trauma: Math.min(95, pack.wounds.trauma + 20) } : carried(r.playerWounds);
  pack.next = {};
  run.bulletsLeft = pack.bullets;
  run.wounds = pack.wounds;
}

/** Bests go up as they fall, so a phone that dies in the middle of a run takes nothing with it. */
export function score(p: Profile, run: Run, over: boolean): void {
  const b = p.bests;
  const put = <K extends keyof Bests>(key: K, value: Bests[K], better: boolean): void => { if (better) { b[key] = value; run.record = true; } };
  const accuracy = run.shots ? run.hits / run.shots : 0;
  if (!run.wins) return;
  switch (run.mode) {
    case 'endless': put('endless', { wins: run.wins, accuracy }, run.wins > (b.endless?.wins ?? 0) || (over && run.wins === b.endless?.wins && accuracy > b.endless.accuracy)); break;
    case 'survival': put('survival', { round: run.round }, run.round > (b.survival?.round ?? 0)); break;
    case 'distance': { const paces = LADDERS.distance.from + (run.wins - 1) * LADDERS.distance.step; put('distance', { paces }, paces > (b.distance?.paces ?? 0)); break; }
    case 'closerange': { const was = b.closerange; const seconds = Math.round(run.seconds * 100) / 100; put('closerange', { wins: run.wins, seconds }, over && (!was || run.wins > was.wins || (run.wins === was.wins && seconds < was.seconds))); break; }
    case 'bossrush': put('bossrush', { bosses: run.wins }, run.wins > (b.bossrush?.bosses ?? 0)); break;
    default:
  }
}

/** The run as the screens know it, without the bookkeeping. */
export function summary(run: Run): ModeRun {
  const { mode, seed, round, wins, shots, hits, bestStreak, bulletsLeft, wounds, boons, coins, territory } = run;
  return { mode, seed, round, wins, shots, hits, bestStreak, boons: [...boons], coins, territory, ...(bulletsLeft === undefined ? {} : { bulletsLeft }), ...(wounds ? { wounds: { ...wounds } } : {}) };
}

/** What follows a duel that belongs to a run. */
export function follow(p: Profile, back: Backstage, run: Run, f: Facts): RunStep {
  const end = (won: boolean): RunStep => { score(p, run, true); return { kind: 'end', won, run: summary(run), best: run.record }; };
  if (f.loss) return end(false);
  if (f.win) {
    run.round += 1;
    score(p, run, false);
    if (run.pack) { run.offer = supplies(run); return { kind: 'choose', boons: run.offer, run: summary(run) }; }
  }
  const encounter = nextUp(p, back, run);
  return encounter ? { kind: 'next', encounter } : end(true);
}
