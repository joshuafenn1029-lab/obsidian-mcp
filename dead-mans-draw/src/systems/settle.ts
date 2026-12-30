/** After the smoke: everything a finished duel changes, in the order it should be told. */
import { ACHIEVEMENTS, type AchievementDef } from '../content/achievements';
import { MILESTONES, prizeOf, type MilestoneDef } from '../content/milestones';
import { TERRITORIES, territoryById } from '../content/world';
import { Rng } from '../core/rng';
import type { BossId, TerritoryId } from '../types/common';
import type { DuelResult } from '../types/duel';
import type { Encounter, ModeRun, RunStep } from '../types/modes';
import type { Profile } from '../types/profile';
import type { AchievementView, Drop, MilestoneView, Settlement } from '../types/systems';
import { refill, work } from './contracts';
import { bossesBeaten, legendsBeaten } from './counts';
import { readDuel, type Facts } from './facts';
import { earn, give, owns, rewardName, rewardOf } from './goods';
import { noteCalls } from './legends';
import { loot } from './loot';
import { payout } from './payout';
import { fame, rankOf } from './rank';
import { memorable, remember } from './registry';
import { MEMORY } from './repair';
import { bossReady, LESSON, placeKey } from './roads';
import { follow, mark, type Run } from './runs';
import type { Backstage } from './state';

export function achievementView(p: Profile, a: AchievementDef): AchievementView {
  const when = p.achievements[a.id] ?? null;
  const done = when !== null;
  const hidden = Boolean(a.secret) && !done;
  return { id: a.id, name: hidden ? 'Something you have not done yet' : a.name, text: hidden ? 'Nobody will tell you. It has happened to better people.' : a.text, done, when, progress: done ? a.goal : Math.min(a.goal, a.count?.(p) ?? 0), goal: a.goal, secret: Boolean(a.secret) };
}
export function milestoneView(p: Profile, m: MilestoneDef): MilestoneView {
  const done = p.milestones.includes(m.id);
  const reward = prizeOf(m);
  return { id: m.id, name: m.name, text: m.text, progress: done ? m.goal : Math.min(m.goal, m.count(p)), goal: m.goal, done, reward, rewardName: rewardName(reward) };
}

/** Hands out every achievement that has become true. `f` is the duel that has just ended, if there was one. */
export function award(p: Profile, now: number, f: Facts | null): { views: AchievementView[]; drops: Drop[] } {
  const views: AchievementView[] = [];
  const drops: Drop[] = [];
  for (const a of ACHIEVEMENTS) {
    if (p.achievements[a.id] !== undefined || !((a.count && a.count(p) >= a.goal) || (f && a.moment?.(f, p)))) continue;
    p.achievements[a.id] = now;
    views.push(achievementView(p, a));
    const prize = a.prize ? rewardOf(a.prize) : null;
    if (prize) drops.push(give(p, prize, true));
  }
  return { views, drops };
}

function reachMilestones(p: Profile): Settlement['milestones'] {
  const out: Settlement['milestones'] = [];
  for (const m of MILESTONES) if (!p.milestones.includes(m.id) && m.count(p) >= m.goal) { p.milestones.push(m.id); out.push({ drop: give(p, prizeOf(m), true), view: milestoneView(p, m) }); }
  return out;
}

function count(p: Profile, back: Backstage, f: Facts): void {
  const { stats: s } = p;
  const { result: r } = f;
  s.duels += 1;
  if (f.win) { s.wins += 1; s.streak += 1; s.bestStreak = Math.max(s.bestStreak, s.streak); }
  else if (f.loss) { s.losses += 1; s.streak = 0; }
  else { s.draws += 1; if (r.how === 'dead-mans-draw') s.deadMansDraws += 1; }
  s.shots += r.shots; s.hits += r.hits; s.headshots += r.headshots; s.fouls += r.fouls;
  for (const z of r.zones) s.zones[z] = (s.zones[z] ?? 0) + 1;
  if (r.hatShot) s.hatsShot += 1;
  if (r.disarmed) s.disarms += 1;
  if (r.untouched) s.untouched += 1;
  if (f.killed) s.killed += 1;
  if (f.alive) s.spared += 1;
  if (f.win) {
    s.longestWin = Math.max(s.longestWin, Math.round(r.distance));
    // Only a duel that was won says anything about speed; anybody can be quick and wrong.
    if (f.shot !== null) s.fastestShot = Math.min(s.fastestShot ?? Infinity, f.shot);
    if (r.bestReaction !== null) s.fastestReaction = Math.min(s.fastestReaction ?? Infinity, r.bestReaction);
  }
  s.playSeconds += Math.round(r.duration * 10) / 10;
  const { encounter: e } = f;
  const front = (list: string[], id: string): string[] => [id, ...list.filter((x) => x !== id)].slice(0, MEMORY);
  back.places = [placeKey(e), ...back.places].slice(0, MEMORY);
  back.faces = front(back.faces, e.enemy.id);
  if (e.mode === 'frontier') back.sinceLegend = e.enemy.kind === 'legendary' ? 0 : back.sinceLegend + 1;
  back.last = { outcome: r.outcome, how: r.how, shots: r.shots };
}

/** Whose land it is, and what lies behind it. */
function advance(p: Profile, f: Facts, now: number): { bossBeaten: BossId | null; bossReady: TerritoryId | null; territoryOpened: TerritoryId | null } {
  const { encounter: e, enemy } = f;
  const out = { bossBeaten: null as BossId | null, bossReady: null as TerritoryId | null, territoryOpened: null as TerritoryId | null };
  const def = territoryById(e.territory);
  const land = p.territories[def.id];
  if (e.mode === 'frontier') {
    const was = bossReady(p, def);
    if (f.win) land.wins += 1; else if (f.loss) land.losses += 1;
    if (!was && bossReady(p, def)) out.bossReady = def.id;
  }
  if (!enemy.bossId || !f.win) return out;
  const b = p.bosses[enemy.bossId] ?? { met: 1, beaten: 0, firstWin: null };
  p.bosses[enemy.bossId] = { ...b, beaten: b.beaten + 1, firstWin: b.firstWin ?? now };
  out.bossBeaten = enemy.bossId;
  const home = TERRITORIES.find((t) => t.boss === enemy.bossId)!;
  p.territories[home.id].bossBeaten = true;
  p.territories[home.id].bossMet = true;
  const next = TERRITORIES.find((t) => t.order === home.order + 1);
  if (next && !p.territories[next.id].open) { p.territories[next.id].open = true; out.territoryOpened = next.id; }
  return out;
}

const alone = (f: Facts, coins: number): ModeRun =>
  ({ mode: f.encounter.mode, seed: 0, round: 1, wins: f.win ? 1 : 0, shots: f.result.shots, hits: f.result.hits, bestStreak: f.win ? 1 : 0, boons: [], coins, territory: f.encounter.territory });

export interface Scene { p: Profile; back: Backstage; run: Run | null; now: number; minute: number }
export function settle({ p, back, run, now, minute }: Scene, encounter: Encounter, result: DuelResult): Settlement {
  const f = readDuel(p, back, encounter, result, minute);
  const before = p.notoriety;
  const rankBefore = rankOf(before);
  const over = (coins: number): RunStep => ({ kind: 'end', won: f.win, run: alone(f, coins), best: false });
  const quiet = { encounter, result, coins: [], total: 0, poster: null, contracts: [], milestones: [], achievements: [], notoriety: { before, after: before, rankBefore, rankAfter: rankBefore }, territoryOpened: null, bossBeaten: null, bossReady: null };

  if (encounter.mode === 'practice') {
    // Nothing that happens to a man who has promised not to shoot counts, except the first time, when he leaves his hat.
    const hat = f.win && !p.seen[LESSON] ? rewardOf(encounter.enemy.appearance.items.hat ?? '') : null;
    if (f.win) p.seen[LESSON] = true;
    return { ...quiet, drops: hat && !owns(p, hat) ? [give(p, hat, true)] : [], step: over(0) };
  }

  const rng = new Rng(`${p.worldSeed}/settle/${p.stats.duels}/${encounter.id}`);
  count(p, back, f);
  const { lines, bounty } = payout(p, f);
  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  earn(p, total);
  if (bounty > 0) { p.stats.bounties += 1; p.stats.bountyValue += bounty; }
  p.notoriety += fame(f);
  noteCalls(p, f);
  const drops = loot(p, back, f, rng.fork('loot'));
  const poster = remember(p, f, bounty, now);
  if (f.win && !memorable(f.enemy)) back.beaten = [f.enemy.id, ...back.beaten.filter((id) => id !== f.enemy.id)].slice(0, MEMORY);
  const road = advance(p, f, now);
  p.stats.bossesBeaten = bossesBeaten(p);
  p.stats.legendsBeaten = legendsBeaten(p);
  const contracts = work(p, f);
  refill(p);
  let step: RunStep = over(total);
  if (run && run.mode === encounter.mode) { mark(run, f, total); step = follow(p, back, run, f); }
  const milestones = reachMilestones(p);
  const honours = award(p, now, f);
  return {
    encounter, result, coins: lines, total, drops: [...drops, ...honours.drops], poster, contracts, milestones, achievements: honours.views,
    notoriety: { before, after: p.notoriety, rankBefore, rankAfter: rankOf(p.notoriety) }, ...road, step,
  };
}
