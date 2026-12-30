import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/enemies', () => import('./systems.people'));
import { BOONS, type Pack } from '../../src/content/boons';
import { ACHIEVEMENTS } from '../../src/content/achievements';
import { CONTRACTS, openContract, wage } from '../../src/content/contracts';
import { ITEMS } from '../../src/content/items';
import { MILESTONES, prizeOf } from '../../src/content/milestones';
import { UPGRADES } from '../../src/content/upgrades';
import { SKINS, WEAPONS } from '../../src/content/weapons';
import { BOSSES, TERRITORIES } from '../../src/content/world';
import { Rng } from '../../src/core/rng';
import { newProfile } from '../../src/systems/newlife';
import { called, legendAppears } from '../../src/systems/legends';
import { supplies, begin } from '../../src/systems/runs';
import { newBackstage, share } from '../../src/systems/state';
import { NO_WOUNDS } from '../../src/types/duel';
import type { RunStep } from '../../src/types/modes';
import type { Profile } from '../../src/types/profile';
import type { GameSystems } from '../../src/types/systems';
import { bench, game, played, result, sound } from './systems.support';
import { LEGENDS, legendProfile } from './systems.people';

const winAll = (s: GameSystems, n: number, over = {}) => { for (let i = 0; i < n; i++) { const e = s.frontier('dustwater'); s.meet(e); s.settle(e, result(e, over)); } };
/** A game somebody has been playing for a while. */
async function seasoned(change: (p: Profile) => void) { const g = await game(); const p = structuredClone(g.p()); change(p); g.s.profile.replace(p); return g; }
const rich = (p: Profile): void => { p.coins += 50000; p.stats.coinsEarned += 50000; };
const allBosses = (p: Profile): void => { for (const t of TERRITORIES) { p.territories[t.id] = { open: true, wins: 9, bossBeaten: true, bossMet: true, losses: 0 }; p.bosses[t.boss] = { met: 1, beaten: 1, firstWin: 1 }; } p.stats.wins = p.stats.duels = p.stats.killed = 60; p.stats.longestWin = 40; };

describe('getting off the coach', () => {
  it('gives a newcomer clothes, a revolver, Dustwater and three jobs', async () => {
    const { s, p } = await game();
    expect(p()).toMatchObject({ coins: 0, name: 'Stranger', appearance: { skin: 2, face: 1, hairColor: 2 }, weapons: { equipped: 'frontier' } });
    expect(s.territories().filter((t) => t.open).map((t) => t.def.id)).toEqual(['dustwater']);
    expect(s.territories()[1]!.lock).toBe('Beat the Black Jackal first.');
    sound(s);
  });
  it('swaps what does not fit when the body changes, and both ways', async () => {
    const { s, p } = await game();
    s.setLooks({ body: 'female' });
    expect(p().appearance.items.shirt).toBe('shirt.blouse-cream');
    s.wear('hair.bun-pinned');
    s.setLooks({ body: 'male', skin: 99, face: 4 });
    expect(p().appearance).toMatchObject({ skin: 2, face: 4 });
    expect(p().appearance.items.hair).not.toBe('hair.bun-pinned');
    s.wear('facialHair.beard-full');
    s.setLooks({ body: 'female' });
    expect(p().appearance.items.facialHair).toBeUndefined();
    sound(s);
  });
  it('cleans up names', async () => {
    const { s, p } = await game();
    for (const [typed, kept] of [['  Ada   Marsh ', 'Ada Marsh'], ['', 'Stranger'], ['\u0000<b>', 'b'], ['x'.repeat(80), 'x'.repeat(20)]] as const) { s.setName(typed); expect(p().name).toBe(kept); }
  });
  it('starts with a harmless drunk who leaves his hat, once', async () => {
    const { s, p } = await game();
    const lesson = (): ReturnType<GameSystems['settle']> => { const step = s.startRun('practice') as Extract<RunStep, { kind: 'next' }>; const e = step.encounter; s.meet(e); return s.settle(e, result(e)); };
    const first = s.startRun('practice') as Extract<RunStep, { kind: 'next' }>;
    expect(first.encounter).toMatchObject({ environment: 'town', time: 'dusk', distance: 14, rules: { harmless: true }, enemy: { archetype: 'drunk' } });
    expect(p().owned).not.toContain(first.encounter.enemy.appearance.items.hat);
    const r = lesson();
    expect(r.drops).toHaveLength(1);
    expect(r.drops[0]!.reward).toMatchObject({ kind: 'item', id: expect.stringMatching(/^hat\./) });
    expect(r).toMatchObject({ total: 0, step: { kind: 'end', won: true }, poster: null });
    expect(lesson().drops).toEqual([]);
    expect(p()).toMatchObject({ coins: 0, registry: {}, stats: { duels: 0 } });
  });
});

describe('clothes, guns and lessons', () => {
  it('sells once, and only for money', async () => {
    const { s, p } = await game();
    expect(s.buyItem('hat.plainsman-tan')).toBe(false);
    const g = await seasoned(rich);
    expect(g.s.buyItem('hat.plainsman-tan')).toBe(true);
    expect(g.s.buyItem('hat.plainsman-tan')).toBe(false);
    expect(g.s.buyItem('hat.jackal-black')).toBe(false);
    expect(g.s.buyWeapon('eagle')).toBe(true);
    expect(g.s.buyWeapon('reckoning')).toBe(false);
    expect(g.p().coins).toBe(50000 - 120 - 1900);
    expect(p().coins).toBe(0);
    sound(g.s);
  });
  it('a serape and a vest do not go together; whichever came last stays', async () => {
    const { s, p } = await seasoned((q) => { q.owned.push('coat.serape-striped', 'vest.plain-brown', 'strap.satchel-worn'); });
    s.wear('vest.plain-brown'); s.wear('strap.satchel-worn'); s.wear('coat.serape-striped');
    expect(p().appearance.items).toMatchObject({ coat: 'coat.serape-striped' });
    expect(p().appearance.items.vest ?? p().appearance.items.strap).toBeUndefined();
    s.wear('vest.plain-brown');
    expect(p().appearance.items.coat).toBeUndefined();
    s.takeOff('boots'); s.takeOff('hat');
    expect(p().appearance.items.boots).toBeTruthy();
    expect(p().appearance.items.hat).toBeUndefined();
    s.saveOutfit(2); s.wear('hat.straw-worn'); s.takeOff('vest'); s.wearOutfit(2);
    expect(p().appearance.items).toMatchObject({ vest: 'vest.plain-brown' });
    expect(p().appearance.items.hat).toBeUndefined();
  });
  it('training costs money, comes in order, and shows in the numbers', async () => {
    const { s, p } = await seasoned(rich);
    const before = s.playerStats();
    expect(s.buyUpgrade('iron-grip')).toBe(false);
    expect(s.upgrades().find((u) => u.id === 'iron-grip')!.locked).toMatch(/Learn 3 more/);
    for (let i = 0; i < 5; i++) expect(s.buyUpgrade('quick-draw')).toBe(true);
    expect(s.buyUpgrade('quick-draw')).toBe(false);
    expect(s.buyUpgrade('iron-grip')).toBe(true);
    expect(s.playerStats().drawTime).toBeCloseTo(before.drawTime * 0.85, 5);
    expect(s.weapons()[0]!.effective.draw).toBeGreaterThan(60);
    expect(s.weapons()[0]!.effective.power).toBe(50);
    expect(p().coins).toBe(50000 - 10750 - 300);
    // No number moves by more than about 18 %.
    for (const u of UPGRADES) for (const v of u.worth) expect(u.id === 'toughness' ? v * 0.6 : v).toBeLessThanOrEqual(0.181);
  });
});

describe('settling a duel', () => {
  it('pays a new face in full and an old one a third, with the streak on top', async () => {
    const { s } = await game();
    const e = s.frontier('dustwater');
    s.meet(e);
    const first = s.settle(e, result(e, { zones: ['chest'], untouched: true, exchanges: [{ n: 1, reaction: 0.2, shotTime: 0.8, zone: 'chest', enemyShotTime: null, enemyZone: null, foul: false, nerve: 1 }] }));
    expect(first.coins[0]!.amount).toBe(e.enemy.bounty);
    expect(first.coins.slice(1).map((c) => c.label)).toEqual(['First shot in 0.80 s', 'Not a scratch', 'One bullet']);
    expect(first.total).toBe(first.coins.reduce((n, c) => n + c.amount, 0));
    const again = { ...e, id: `${e.id}+` };
    const second = s.settle(again, result(again, { how: 'yielded', zones: ['leg', 'leg'] }));
    expect(second.coins[0]!.amount).toBe(Math.round(e.enemy.bounty / 3));
    expect(second.coins.slice(1).map((c) => c.label)).toEqual(['Brought in alive', '2 in a row']);
    expect(second.coins[1]!.amount).toBe(Math.round(Math.round(e.enemy.bounty / 3) * 0.25));
    sound(s);
  });
  it('settling the same duel twice pays once', async () => {
    const { s, p } = await game();
    const e = s.frontier('dustwater'); const r = result(e);
    expect(s.settle(e, r)).toBe(s.settle(e, r));
    expect(p().stats.duels).toBe(1);
  });
  it('stamps once: deceased, defeated or completed', async () => {
    const { s, p } = await game();
    const seen: string[] = [];
    for (const [how, stamp] of [['killed', 'DECEASED'], ['yielded', 'DEFEATED']] as const) {
      const id = `o-dustwater-${seen.length}`;
      const e = s.frontier('dustwater', { enemyId: id }); s.meet(e);
      expect(s.poster(id)).toMatchObject({ status: 'active', stamp: null });
      const r = s.settle(e, result(e, { how }));
      expect(r.poster).toEqual({ id, isNew: true, stamp, firstWin: true });
      expect(s.poster(id)).toMatchObject({ status: 'defeated', stamp, stampDue: true });
      s.markStampSeen(id); s.markPosterSeen(id);
      const again = { ...e, id: 'again' };
      expect(s.settle(again, result(again, { how: how === 'killed' ? 'yielded' : 'killed' })).poster).toEqual({ id, isNew: false, stamp, firstWin: false });
      expect(s.poster(id)).toMatchObject({ stamp, stampDue: false, fresh: false });
      seen.push(id);
    }
    expect(p().registry['o-dustwater-0']).toMatchObject({ wins: 2, killed: 1, spared: 1, weapons: { frontier: 2 } });
  });
  it('a dead man\'s draw pays nothing and costs nothing', async () => {
    const { s, p } = await game();
    winAll(s, 3);
    const { coins, notoriety, stats } = p();
    const e = s.frontier('dustwater');
    const r = s.settle(e, result(e, { outcome: 'draw', how: 'dead-mans-draw' }));
    expect(r).toMatchObject({ total: 0, coins: [], drops: [] });
    expect(p()).toMatchObject({ coins, notoriety });
    expect(p().stats).toMatchObject({ streak: stats.streak, losses: 0, draws: 1, deadMansDraws: 1 });
  });
  it('a loss costs the streak and nothing else, and so does running away', async () => {
    const { s, p } = await game();
    winAll(s, 3);
    const { coins } = p();
    for (const how of ['killed', 'quit'] as const) { const e = s.frontier('dustwater'); s.settle(e, result(e, { outcome: 'loss', how, zones: [], shots: 0, exchanges: [] })); }
    expect(p()).toMatchObject({ coins, stats: { streak: 0, losses: 2, bestStreak: 3 } });
  });
  it('the same person waits until the duel is fought, so walking off does not find somebody easier', async () => {
    const { s } = await game();
    const e = s.frontier('dustwater'); s.meet(e);
    expect(s.frontier('dustwater')).toBe(e);
    s.settle(e, result(e));
    expect(s.frontier('dustwater')).not.toBe(e);
  });
  it('named outlaws always leave something the first time, and what they leave is what they had on', async () => {
    const { s, p } = await game(bench({ seed: 7 }));
    for (let i = 0; i < 8; i++) {
      const e = s.frontier('dustwater', { enemyId: `o-dustwater-${i}` }); s.meet(e);
      const had = new Set(p().owned);
      const { drops } = s.settle(e, result(e));
      const drop = drops.find((d) => d.guaranteed)!;
      expect(drop, e.enemy.id).toBeDefined();
      if (drop.reward.kind !== 'coins') { expect(drop.isNew).toBe(!had.has(drop.reward.id)); if (!drop.isNew) expect(drop.salvage).toBeGreaterThan(0); }
    }
  });
  it('something drops at the latest after a handful of wins', async () => {
    const { s } = await game(bench({ seed: 3 }));
    let dry = 0; let longest = 0;
    for (let i = 0; i < 150; i++) { const e = s.frontier('dustwater'); const r = s.settle(e, result(e)); dry = r.drops.length ? 0 : dry + 1; longest = Math.max(longest, dry); }
    expect(longest).toBeLessThanOrEqual(6);
  });
  it('is the same every time for the same game', async () => {
    const run = async () => { const { s } = await game(bench({ seed: 11 })); const rng = new Rng(5); const out = []; for (let i = 0; i < 25; i++) { const e = s.frontier('dustwater'); s.meet(e); out.push(s.settle(e, played(e, rng, 0.8))); } return JSON.stringify(out); };
    expect(await run()).toBe(await run());
  });
  it('gives the old object back wherever nothing changed', async () => {
    const { s, p } = await game();
    winAll(s, 3);
    const before = p();
    s.set('music', 0.1);
    expect(p().registry).toBe(before.registry); expect(p().appearance).toBe(before.appearance); expect(p().settings).not.toBe(before.settings);
    s.set('music', 0.1);
    s.see('tip');
    expect(p().settings.music).toBe(0.1);
    const same = p(); s.see('tip'); expect(p()).toBe(same);
    expect(share([1, { a: 2 }], [1, { a: 2 }, 3])).toEqual([1, { a: 2 }, 3]);
  });
});

describe('the road', () => {
  it('opens when the boss falls, who gives his things one at a time', async () => {
    const { s, p } = await game();
    expect(s.frontier('dustwater', { boss: true }).enemy.kind).not.toBe('boss');
    let ready = null;
    for (let i = 0; i < 4; i++) { const e = s.frontier('dustwater'); s.meet(e); ready = s.settle(e, result(e)).bossReady; }
    expect(ready).toBe('dustwater');
    const { rewards } = BOSSES[0]!;
    const got: string[] = [];
    for (let i = 0; i < rewards.length; i++) {
      const e = s.frontier('dustwater', { boss: true }); s.meet(e);
      expect(e).toMatchObject({ enemy: { bossId: 'black-jackal' }, environment: 'town', time: 'night', distance: 18 });
      const r = s.settle(e, result(e));
      expect(r.territoryOpened).toBe(i ? null : 'broken-bit');
      expect(r.poster!.stamp).toBe('COMPLETED');
      const d = r.drops.find((x) => x.guaranteed && x.reward.kind !== 'coins')!;
      got.push((d.reward as { id: string }).id);
    }
    expect(got).toEqual(rewards);
    expect(p().stats.bossesBeaten).toBe(1);
    expect(s.poster('boss-black-jackal')!.status).toBe('completed');
  });
  it('climbs and never jumps', async () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { s, p } = await game(bench({ seed }));
      for (let i = 0; i < 8; i++) { const e = s.frontier('dustwater'); const wins = p().territories.dustwater.wins; expect(e.enemy.level, `seed ${seed}, win ${wins}`).toBeLessThanOrEqual(Math.min(6, 4 + wins)); s.meet(e); s.settle(e, result(e)); }
    }
  });
  it('sends more people from the wall than strangers, until the wall is done', async () => {
    const { s } = await game();
    const kinds = Array.from({ length: 60 }, () => { const e = s.frontier('dustwater'); s.meet(e); s.settle(e, result(e)); return e.enemy.kind; });
    const doneAt = 60 - [...kinds].reverse().indexOf('outlaw');
    expect(s.board({ kind: 'outlaw', territory: 'dustwater' }).every((x) => x.status === 'defeated')).toBe(true);
    expect(doneAt).toBeLessThan(60);
  });
});

describe('the wall', () => {
  it('shows everybody from the start, most of them as outlines with a hint', async () => {
    const { s } = await game();
    const all = s.board();
    expect(all).toHaveLength(72 + 9 + 12);
    for (const v of all) expect(v).toMatchObject({ status: 'unknown', profile: null, hint: expect.stringMatching(/\.$/) });
    expect(s.board({ kind: 'legendary' })).toHaveLength(12);
    expect(s.board({ territory: 'dustwater' })).toHaveLength(9);
    expect(s.poster('boss-black-jackal')!.hint).toBe('Runs Dustwater. Win 4 more duels there to be worth the time.');
    expect(s.poster('boss-widow')!.hint).toBe('Runs Black Vein. You are not there yet.');
    expect(s.poster('nobody')).toBeNull();
  });
  it('filters by territory, rarity, status, stars and kind, together', async () => {
    const { s } = await game();
    winAll(s, 12);
    for (const v of s.board({ status: 'defeated', territory: 'dustwater' })) expect(v).toMatchObject({ status: 'defeated', territory: 'dustwater' });
    expect(s.board({ status: 'defeated', kind: 'boss' })).toEqual([]);
    expect(s.board({ stars: 5 }).every((v) => v.stars === 5)).toBe(true);
    expect(s.registryTotals()).toMatchObject({ bossesOf: 9, legendsOf: 12, met: s.board().filter((v) => v.status !== 'unknown').length });
  });
  it('never changes somebody it has met', async () => {
    const { s, p } = await game();
    winAll(s, 6);
    const id = Object.keys(p().registry)[0]!;
    const e = p().registry[id]!.profile;
    e.first = 'Changed by hand';
    expect(s.poster(id)!.profile!.first).toBe('Changed by hand');
    expect(s.frontier('dustwater', { enemyId: id }).enemy.first).toBe('Changed by hand');
  });
});

describe('campfire stories', () => {
  const life = (change: (p: Profile) => void = () => {}): Profile => { const p = newProfile({ seed: 1, now: 0 }); change(p); return p; };
  const noon = { minute: 720 };
  it('come true for exactly the reason in the riddle', () => {
    const { stats } = life();
    const cases: [string, (p: Profile) => void, (p: Profile) => void][] = [
      ['gideon-ash', (p) => { p.stats.bestStreak = 10; }, (p) => { p.stats.bestStreak = 9; }],
      ['tobias-noon', (p) => { p.stats.deadMansDraws = 3; }, (p) => { p.stats.deadMansDraws = 2; }],
      ['enoch-loam', (p) => { p.stats.killed = 40; }, (p) => { p.stats.killed = 39; }],
      ['josiah-freeland', (p) => { p.stats.spared = 25; }, (p) => { p.stats.spared = 24; }],
      ['ottilie-krantz', (p) => { p.stats.headshots = 25; }, (p) => { p.stats.headshots = 24; }],
      ['mag-pye', (p) => { p.stats.losses = 15; }, (p) => { p.stats.losses = 14; }],
      ['mei-yuen', (p) => { p.stats.fastestShot = 0.74; }, (p) => { p.stats.fastestShot = 0.75; }],
      ['auguste-pettibone', (p) => { p.stats.untouched = 20; }, (p) => { p.stats.untouched = 19; }],
    ];
    expect(stats.bestStreak).toBe(0);
    for (const [key, yes, no] of cases) { expect(called(life(yes), noon), key).toEqual([key]); expect(called(life(no), noon), key).toEqual([]); }
    for (const [h, m, key] of [[23, 29, null], [23, 30, 'cornelius-selvage'], [0, 0, 'cornelius-selvage'], [0, 59, 'cornelius-selvage'], [1, 0, null], [4, 29, null], [4, 30, 'domingo-alba'], [7, 29, 'domingo-alba'], [7, 30, null]] as const) expect(called(life(), { minute: h * 60 + m }), `${h}:${m}`).toEqual(key ? [key] : []);
  });
  it('need a won duel for the wounded arm, and a finished wall for the clean town', async () => {
    const { s, p } = await game();
    const e = s.frontier('dustwater');
    s.settle(e, result(e, { outcome: 'loss', how: 'killed', playerWounds: { ...NO_WOUNDS, armN: 1 } }));
    expect(called(p(), noon)).toEqual([]);
    const f = s.frontier('dustwater');
    s.settle(f, result(f, { playerWounds: { ...NO_WOUNDS, armN: 1 } }));
    expect(called(p(), noon)).toEqual(['dorothea-vance']);
    for (let i = 0; i < 8; i++) { const o = s.frontier('dustwater', { enemyId: `o-dustwater-${i}` }); s.settle(o, result(o)); }
    expect(called(p(), noon)).toContain('odalie-broussard');
  });
  it('never come first, never two in a row, and do not keep one waiting for ever', () => {
    const p = life((q) => { q.stats.bestStreak = 10; q.stats.wins = 20; });
    const waits: number[] = [];
    for (let seed = 0; seed < 400; seed++) {
      const back = newBackstage();
      const rng = new Rng(seed);
      for (let n = 0; ; n++) { back.sinceLegend = n; if (legendAppears(p, back, noon, rng)) { waits.push(n); break; } }
    }
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(3);
    expect(Math.max(...waits)).toBeLessThan(35);
    expect(legendAppears(life((q) => { q.stats.bestStreak = 10; q.stats.wins = 4; }), { ...newBackstage(), sinceLegend: 99 }, noon, new Rng(1))).toBeNull();
  });
  it('leave their reward, are marked as legends, and only then come back for more', async () => {
    const { s, p } = await seasoned((q) => { q.stats.bestStreak = 10; });
    const e = { ...s.frontier('dustwater'), enemy: legendProfile('gideon-ash', 9, 'dustwater') };
    expect(s.meet(e)).toEqual({ isNew: true, legendary: true });
    expect(s.settle(e, result(e)).drops[0]).toMatchObject({ reward: { id: 'mouth.cigar-legend' }, guaranteed: true, isNew: true });
    expect(s.poster('legend-gideon-ash')).toMatchObject({ status: 'legendary', stamp: 'DECEASED' });
    let rematches = 0;
    const back = { ...newBackstage(), sinceLegend: 50 };
    for (let i = 0; i < 4000; i++) if (legendAppears({ ...p(), stats: { ...p().stats, wins: 50 } }, back, noon, new Rng(i))) rematches += 1;
    expect(rematches / 4000).toBeGreaterThan(0.01);
    expect(rematches / 4000).toBeLessThan(0.035);
  });
});

describe('odd jobs', () => {
  it('are written from their seed alone, in at least twelve ways, and always ask for something that can be done', () => {
    expect(Object.keys(CONTRACTS).length).toBeGreaterThanOrEqual(12);
    for (const template of Object.keys(CONTRACTS)) for (let seed = 1; seed <= 60; seed++) {
      const c = openContract(template, seed, 42)!;
      expect(JSON.stringify(openContract(template, seed, 42))).toBe(JSON.stringify(c));
      expect(c.text).toMatch(/^[A-Z].*\.$/); expect(c.text).not.toMatch(/!|undefined|NaN/);
      expect(c.goal).toBeGreaterThan(0);
      if (c.reward.kind === 'coins') expect(c.reward.amount).toBeGreaterThan(20);
    }
    expect(openContract('constructor', 1, 1)).toBeNull();
  });
  it('pay when claimed, are replaced at once, and give the rare things in time', async () => {
    const { s, p } = await game();
    const prizes = [...ITEMS, ...SKINS].filter((x) => x.source === 'contract').map((x) => x.id);
    const rng = new Rng(4);
    for (let i = 0; i < 400 && !prizes.every((id) => p().owned.includes(id) || p().skins.includes(id)); i++) {
      const e = s.frontier('dustwater', { enemyId: s.contracts().find((c) => c.targetId)?.targetId ?? '' }); s.meet(e); s.settle(e, played(e, rng, 0.95));
      for (const c of s.contracts().filter((x) => x.done)) { const done = p().stats.contractsDone; const drop = s.claimContract(c.id)!; expect(drop.reward).toEqual(c.reward); expect(s.claimContract(c.id)).toBeNull(); expect(p().stats.contractsDone).toBe(done + 1); }
      sound(s);
    }
    for (const id of prizes) expect(p().owned.includes(id) || p().skins.includes(id), id).toBe(true);
  });
});

describe('milestones and achievements', () => {
  it('are enough, each with a name of its own, and every exclusive thing belongs to one', () => {
    expect(MILESTONES.length).toBeGreaterThanOrEqual(14);
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(ACHIEVEMENTS.filter((a) => a.secret).length).toBeGreaterThanOrEqual(3);
    for (const list of [MILESTONES, ACHIEVEMENTS]) { expect(new Set(list.map((x) => x.id)).size).toBe(list.length); expect(new Set(list.map((x) => x.name)).size).toBe(list.length); for (const x of list) { expect(x.text).toMatch(/\.$/); expect(`${x.name}${x.text}`).not.toContain('!'); } }
    const all = [...ITEMS, ...SKINS, ...WEAPONS];
    for (const m of MILESTONES) expect(prizeOf(m).kind, `${m.id}: ${m.prize} is not in the catalogue`).not.toBe('coins');
    for (const x of all.filter((i) => i.source === 'milestone')) expect(MILESTONES.some((m) => m.prize === x.id), x.id).toBe(true);
    for (const x of all.filter((i) => i.source === 'achievement')) expect(ACHIEVEMENTS.some((a) => a.prize === x.id), x.id).toBe(true);
    for (const x of all.filter((i) => i.source === 'legendary')) expect(LEGENDS.some((l) => l.reward === x.id), x.id).toBe(true);
  });
});

describe('the harder nods', () => {
  it('a boss beaten in the clothes you came in, and gold in the drill', async () => {
    const { s } = await seasoned((p) => { p.territories.dustwater.wins = 4; });
    const e = s.frontier('dustwater', { boss: true }); s.meet(e);
    expect(s.settle(e, result(e)).achievements.map((a) => a.id)).toContain('as-you-came');
    expect(s.settleQuickdraw({ times: [0.2], fouls: 0, best: 0.2, average: 0.2, medal: 3 }).achievements.map((a) => a.id)).toEqual(['drill']);
    expect(s.achievements().find((a) => a.id === 'midnight')).toMatchObject({ secret: true, done: false, name: 'Something you have not done yet' });
  });
});

describe('several in a row', () => {
  const next = (step: RunStep) => { if (step.kind !== 'next') throw new Error(`expected a duel, got ${step.kind}`); return step.encounter; };
  it('open one by one, and say why not yet', async () => {
    const { s } = await game();
    expect(s.modes().filter((m) => m.open).map((m) => m.def.id)).toEqual(['frontier', 'quickdraw', 'practice']);
    for (const m of s.modes()) expect(Boolean(m.def.lock), m.def.id).toBe(!m.open);
    expect(s.startRun('survival')).toMatchObject({ kind: 'end', won: false });
    const g = await seasoned(allBosses);
    expect(g.s.modes().every((m) => m.open)).toBe(true);
  });
  it('endless gets harder until it is over, and keeps the best', async () => {
    const { s, p } = await seasoned(allBosses);
    let e = next(s.startRun('endless'));
    let level = 0;
    for (let i = 1; i <= 9; i++) { expect(e.label).toBe(`Duel ${i}`); expect(e.enemy.level).toBeGreaterThanOrEqual(level); expect(e.enemy.level - level).toBeLessThanOrEqual(3); level = e.enemy.level; e = next(s.settle(e, result(e)).step); }
    // Nobody won: the same round again, with somebody else.
    e = next(s.settle(e, result(e, { outcome: 'draw', how: 'stalemate', zones: [], shots: 3 })).step);
    expect(e.label).toBe('Duel 10');
    expect(p().bests.endless?.wins).toBe(9);
    expect(s.settle(e, result(e, { outcome: 'loss', zones: [] })).step).toMatchObject({ kind: 'end', won: false, best: true, run: { wins: 9, bestStreak: 9 } });
    expect(s.abandonRun()).toBeNull();
    e = next(s.startRun('endless'));
    expect(s.settle(e, result(e, { outcome: 'loss', zones: [] })).step).toMatchObject({ kind: 'end', best: false });
    expect(s.modes().find((m) => m.def.id === 'endless')!.best).toMatch(/^9 wins, \d+ % on target$/);
  });
  it('survival carries wounds and bullets, and every supply does what it says', async () => {
    const { s, p } = await seasoned(allBosses);
    let e = next(s.startRun('survival'));
    expect(e.rules.bullets).toBe(3);
    const wounds = { ...NO_WOUNDS, legN: 1, trauma: 32 };
    let step = s.settle(e, result(e, { zones: ['leg', 'chest'], playerWounds: wounds })).step;
    if (step.kind !== 'choose') throw new Error(step.kind);
    expect(step.boons).toHaveLength(3);
    expect(new Set(step.boons.map((b) => b.id)).size).toBe(3);
    expect(step.run).toMatchObject({ round: 2, wins: 1, bulletsLeft: 10, wounds });
    const again = s.chooseBoon(step.boons[0]!.id);
    e = next(again);
    expect(e.label).toBe('Round 2');
    expect(s.abandonRun()).toMatchObject({ wins: 1 });
    expect(p().bests.survival).toEqual({ round: 2 });
    expect(s.chooseBoon('bandage').kind).toBe('end');

    const pack = (over: Partial<Pack> = {}): Pack => ({ wounds: { ...NO_WOUNDS, stomach: 1, armN: 1, legF: 1, trauma: 80 }, bullets: 6, kept: {}, next: {}, ...over });
    expect(BOONS.length).toBeGreaterThanOrEqual(12);
    for (const b of BOONS) { const q = pack(); const before = JSON.stringify(q); expect(b.weight(q), b.id).toBeGreaterThan(0); b.take(q); expect(JSON.stringify(q), b.id).not.toBe(before); expect(q.bullets).toBeGreaterThanOrEqual(0); expect(q.wounds.trauma).toBeGreaterThanOrEqual(0); }
    const empty = { ...begin(p(), 'survival', 1), pack: pack({ bullets: 0 }) };
    for (let round = 1; round < 40; round++) expect(supplies({ ...empty, round }).map((b) => b.id)).toContain('rounds');
  });
  it('a stove lid and gun oil reach the duel, and are gone when the run is', async () => {
    const { s } = await seasoned(allBosses);
    const plain = s.playerStats();
    const seen = new Set<string>();
    for (let i = 0; i < 60 && seen.size < 2; i++) {
      let e = next(s.startRun('survival'));
      for (let round = 0; round < 4; round++) {
        const { step } = s.settle(e, result(e));
        if (step.kind !== 'choose') break;
        const want = step.boons.find((b) => b.id === 'stove-lid' || b.id === 'gun-oil');
        e = next(s.chooseBoon((want ?? step.boons[0]!).id));
        if (want?.id === 'stove-lid') { expect(e.playerTraits).toEqual({ armor: { chest: 1 } }); seen.add('lid'); }
        if (want?.id === 'gun-oil') { expect(s.playerStats().drawTime).toBeLessThan(plain.drawTime); seen.add('oil'); }
      }
      s.abandonRun();
      expect(s.playerStats().drawTime).toBeCloseTo(plain.drawTime, 6);
    }
    expect([...seen].sort()).toEqual(['lid', 'oil']);
  });
  it('the other three have an end, and it can be reached', async () => {
    const { s, p } = await seasoned(allBosses);
    const all = (mode: 'distance' | 'closerange' | 'bossrush') => { let step = s.startRun(mode); const seen = []; while (step.kind === 'next') { seen.push(step.encounter); step = s.settle(step.encounter, result(step.encounter)).step; } return { seen, step }; };
    const walk = all('distance');
    expect(walk.seen.map((e) => e.distance)).toEqual([14, 20, 26, 32, 38, 44, 50, 56, 62, 68, 74, 80]);
    expect(walk.seen.every((e) => e.environment !== 'saloon')).toBe(true);
    expect(walk.step).toMatchObject({ kind: 'end', won: true, best: true });
    const close = all('closerange');
    expect(close.seen).toHaveLength(5);
    expect(close.seen.every((e) => e.distance === 8 && e.rules.wait[1] < 3)).toBe(true);
    expect(p().bests.closerange).toEqual({ wins: 5, seconds: 55 });
    const rush = all('bossrush');
    expect(rush.seen.map((e) => e.enemy.bossId)).toEqual(BOSSES.map((b) => b.id));
    expect(p().bests).toMatchObject({ distance: { paces: 80 }, bossrush: { bosses: 9 } });
  });
  it('bottles and drills pay a little and keep the best', async () => {
    const { s, p } = await game();
    expect(s.settleGallery({ points: 800, hits: 9, shots: 12, bestCombo: 3, seconds: 60, medal: 1 })).toMatchObject({ coins: 15, best: true });
    expect(s.settleGallery({ points: 500, hits: 9, shots: 12, bestCombo: 3, seconds: 60, medal: 3 })).toMatchObject({ best: false, achievements: [{ id: 'gallery' }] });
    expect(p().bests.accuracy).toEqual({ points: 800, medal: 3 });
    expect(s.settleQuickdraw({ times: [0.3], fouls: 0, best: 0.3, average: 0.35, medal: 2 })).toMatchObject({ best: true });
    expect(s.settleQuickdraw({ times: [], fouls: 7, best: null, average: null, medal: 0 })).toMatchObject({ coins: 0, best: false });
    expect(wage(1)).toBe(50); expect(wage(15)).toBe(150); expect(wage(30)).toBe(400); expect(wage(50)).toBe(900);
  });
});
