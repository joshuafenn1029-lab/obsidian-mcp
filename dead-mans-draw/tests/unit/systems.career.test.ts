import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/enemies', () => import('./systems.people'));
import { ITEMS } from '../../src/content/items';
import { SKINS, WEAPONS } from '../../src/content/weapons';
import { TERRITORIES } from '../../src/content/world';
import { Rng } from '../../src/core/rng';
import type { DuelModeId, RunStep } from '../../src/types/modes';
import type { GameSystems } from '../../src/types/systems';
import { bench, game, oddsAt, played, sound, type Bench } from './systems.support';

interface Log { duels: number; minutes: number; firstLesson: number | null; firstGun: number | null; trained: number | null; bosses: number[]; duelling: number; jobs: number; at: { duels: number; earned: number; minutes: number }[] }
/**
 * Somebody with opinions plays for a while: chases posters, tries the boss when he will come out, spends what he earns, and now and then
 * does something else. Half a minute goes by around every duel.
 */
function career(s: GameSystems, b: Bench, o: { duels: number; edge: number; seed: number; check?: boolean; sidelines?: boolean }): Log {
  const rng = new Rng(o.seed);
  const log: Log = { duels: 0, minutes: 0, firstLesson: null, firstGun: null, trained: null, bosses: [], duelling: 0, jobs: 0, at: [] };
  const p = () => s.profile.get();
  const fight = (step: RunStep): void => {
    while (step.kind !== 'end') {
      if (step.kind === 'choose') { step = s.chooseBoon(rng.pick(step.boons).id); continue; }
      const e = step.encounter;
      const fame = p().notoriety;
      s.meet(e);
      const r = played(e, rng, oddsAt(e.enemy.level + (e.enemy.kind === 'boss' ? 3 : 0), o.edge));
      const done = s.settle(e, r);
      log.duels += 1;
      log.duelling += done.total;
      log.minutes += (r.duration + 28) / 60;
      b.time.minute = Math.floor((b.time.minute + 1 + rng.int(0, 5)) % 1440);
      if (done.bossBeaten && done.territoryOpened !== undefined && done.poster?.firstWin) log.bosses.push(log.duels);
      expect(p().notoriety).toBeGreaterThanOrEqual(fame);
      if (o.check) sound(s);
      if (e.mode === 'frontier') return;
      step = done.step;
    }
  };
  while (log.duels < o.duels) {
    const lands = s.territories().filter((t) => t.open);
    const here = lands.find((t) => t.postersBeaten < t.posters && rng.chance(0.5)) ?? lands.at(-1)!;
    const boss = lands.find((t) => t.bossReady && !t.bossBeaten);
    if (o.sidelines && rng.chance(0.06)) fight(s.startRun(rng.pick(s.modes().filter((m) => m.open && !['accuracy', 'quickdraw', 'frontier'].includes(m.def.id))).def.id as DuelModeId));
    else if (boss && rng.chance(0.5)) fight({ kind: 'next', encounter: s.frontier(boss.def.id, { boss: true }) });
    else if (rng.chance(0.05) && lands.some((t) => t.bossBeaten)) fight({ kind: 'next', encounter: s.frontier(rng.pick(lands.filter((t) => t.bossBeaten)).def.id, { boss: true }) });
    else fight({ kind: 'next', encounter: s.frontier(here.def.id) });

    for (const c of s.contracts()) if (c.done) { const d = s.claimContract(c.id)!; if (d.reward.kind === 'coins') log.jobs += d.reward.amount; }
    for (const f of p().fresh.slice(0, 2)) { s.wear(f); s.equipWeapon(f); s.markFresh(f, false); }
    const lesson = s.upgrades().filter((u) => u.affordable).sort((x, y) => x.price! - y.price!)[0];
    const gun = s.weapons().find((w) => !w.owned && w.def.source === 'shop' && w.def.price! <= p().coins);
    if (gun && rng.chance(0.7)) { s.buyWeapon(gun.def.id); log.firstGun ??= log.duels; }
    else if (lesson) { s.buyUpgrade(lesson.id); log.firstLesson ??= log.duels; }
    if (s.upgrades().every((u) => u.next === null)) log.trained ??= log.duels;
    const shirt = s.items().find((i) => !i.owned && i.item.price !== undefined && i.item.price <= p().coins);
    if (shirt && rng.chance(0.25)) s.buyItem(shirt.item.id);
    if (rng.chance(0.03)) s.saveOutfit(rng.int(0, 5));
    if (rng.chance(0.03)) s.wearOutfit(rng.int(0, 5));
    if (o.sidelines && rng.chance(0.03)) s.settleGallery({ points: rng.int(0, 5000), hits: 5, shots: 9, bestCombo: 2, seconds: 60, medal: rng.int(0, 3) as 0 });
    if (o.check) sound(s);
    if (log.duels - (log.at.at(-1)?.duels ?? 0) >= 50) log.at.push({ duels: log.duels, earned: p().stats.coinsEarned, minutes: log.minutes });
  }
  return log;
}

describe('a career', () => {
  it('of several hundred duels never breaks a rule, and always comes back the same', async () => {
    for (const seed of [1, 2]) {
      let g = await game(bench({ seed }));
      for (let part = 0; part < 5; part++) {
        career(g.s, g.b, { duels: 90, edge: 0.12, seed: seed * 100 + part, check: true, sidelines: true });
        if (part === 2) { g.s.setLooks({ body: 'female' }); sound(g.s); }
        g.s.flush();
        const again = await game(bench({ seed, shelf: g.b.shelf }));
        expect(again.p()).toEqual(g.p());
        g = again;
      }
      expect(g.p().stats.duels).toBeGreaterThanOrEqual(400);
    }
  }, 120000);

  it('reaches everything in the catalogue in the end', async () => {
    const { s, b, p } = await game(bench({ seed: 9 }));
    const missing = (): string[] => [...ITEMS.filter((i) => !p().owned.includes(i.id)), ...WEAPONS.filter((w) => !p().weapons.owned.includes(w.id)), ...SKINS.filter((k) => !p().skins.includes(k.id))].map((x) => x.id);
    let n = 0;
    while (missing().length && n < 40) { career(s, b, { duels: 150, edge: 0.25, seed: 500 + n, sidelines: true }); n += 1; if (n === 3) s.setLooks({ body: 'female' }); }
    expect(missing()).toEqual([]);
    expect(s.milestones().filter((m) => !m.done).map((m) => m.id)).toEqual([]);
    expect(s.board({ status: 'unknown' })).toEqual([]);
    const code = s.exportCode();
    console.log(`everything owned after about ${p().stats.duels} duels; still to do: ${s.achievements().filter((a) => !a.done).map((a) => a.id).join(', ') || 'nothing'}; save ${Math.round(JSON.stringify(p()).length / 1024)} KB, code ${Math.round(code.length / 1024)} KB`);
  }, 240000);

  it('pays the way the design says', async () => {
    const firsts: number[] = [];
    const guns: number[] = [];
    const lines: string[] = [];
    for (let seed = 1; seed <= 8; seed++) {
      const { s, b, p } = await game(bench({ seed }));
      const log = career(s, b, { duels: 400, edge: 0.05, seed });
      firsts.push(log.firstLesson ?? 999);
      guns.push(log.firstGun ?? 999);
      if (seed <= 3) lines.push(`seed ${seed}: first lesson after ${log.firstLesson}, first gun after ${log.firstGun}; bosses at ${log.bosses.join(' ')}; ${log.at.map((x, i) => `${x.duels}:${Math.round((x.earned - (log.at[i - 1]?.earned ?? 0)) / ((x.minutes - (log.at[i - 1]?.minutes ?? 0)) / 60))}/h`).join(' ')}; ${s.rank().title} ${p().notoriety}; fully trained after ${log.trained}; purse ${p().coins}; earned ${p().stats.coinsEarned}, of it duels ${log.duelling}, jobs ${log.jobs} (${p().stats.contractsDone})`);
    }
    console.log(`first lesson after ${firsts}\nfirst gun after ${guns}\n${lines.join('\n')}`);
    const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length;
    expect(mean(firsts)).toBeGreaterThanOrEqual(2);
    expect(mean(firsts)).toBeLessThanOrEqual(5);
    expect(mean(guns)).toBeGreaterThanOrEqual(6);
    expect(mean(guns)).toBeLessThanOrEqual(16);
    expect(TERRITORIES).toHaveLength(9);
  }, 120000);
});
