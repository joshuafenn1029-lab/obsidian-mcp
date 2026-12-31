import { describe, expect, it } from 'vitest';
import { combatStats, DuelSim } from '../../src/combat';
import { AVERAGE_THUMB, runBot, type BotSkill } from '../../src/combat/bot';
import { weaponById } from '../../src/content/weapons';
import { TERRITORIES } from '../../src/content/world';
import { bossProfile, brainFor, drifter, enemySetup, legendProfile, LEGENDS } from '../../src/enemies';
import { ARCHETYPE_IDS, BOSS_IDS, TERRITORY_IDS, type ArchetypeId } from '../../src/types/common';
import { NO_WOUNDS, STANDARD_RULES, type BrainView, type ExchangePlan } from '../../src/types/duel';
import type { EnemyProfile } from '../../src/types/enemies';

const GOOD_THUMB: BotSkill = { ...AVERAGE_THUMB, reaction: 0.24, aimTime: 0.38, error: 4 };
const view = (over: Partial<BrainView> = {}): BrainView => ({ exchange: 1, exchanges: 3, distance: 20, own: NO_WOUNDS, foe: NO_WOUNDS, hand: 'N', playerTimes: [], playerFouls: 0, lastEnemyZone: null, ...over });
const somebody = (archetype: ArchetypeId, level: number, seed = 1): EnemyProfile => drifter({ seed, territory: 'last-mile', level, archetype });
const time = (p: ExchangePlan): number => p.reaction + p.drawTime + p.aimTime;
const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
/** The same question to many people of one trade. */
const ask = (a: ArchetypeId, level: number, v: Partial<BrainView>, n = 200, familiarity = 0): ExchangePlan[] => Array.from({ length: n }, (_, i) => {
  const b = brainFor(somebody(a, level, i), { seed: i, familiarity });
  for (let x = 1; x < (v.exchange ?? 1); x++) b.plan(view({ exchange: x }));
  return b.plan(view(v));
});
const PLACES = Object.fromEntries(TERRITORIES.map((t) => [t.boss, t.bossPlace.distance]));
/** What a thumb brings to a duel at this level: a better revolver and some training, both modest. */
const gear = (level: number) => { const f = Math.min(1, (level - 1) / 44); return combatStats(weaponById(level < 6 ? 'frontier' : level < 16 ? 'ranch-hand' : level < 28 ? 'sidewinder' : level < 40 ? 'river-queen' : 'widowmaker'), { draw: 0.15 * f, steady: 0.18 * f, precision: 0.18 * f, grip: 0.18 * f, nerve: 0.12 * f, reload: 0.18 * f, tough: 0.3 * f }); };
const fight = (e: EnemyProfile, seed: number, distance: number, skill: BotSkill = AVERAGE_THUMB) =>
  runBot(new DuelSim({ seed, distance, signal: 'bell', rules: STANDARD_RULES, aim: { sensitivity: 1.35, assist: 0.5, trigger: 'release' }, player: { name: 'You', body: 'male', build: 'average', hasHat: true, stats: gear(e.level), traits: {} }, enemy: enemySetup(e, { seed }) }, true), skill);
const wins = (n: number, who: (i: number) => EnemyProfile, distance: (e: EnemyProfile, i: number) => number, skill?: BotSkill): number => { let w = 0; for (let i = 0; i < n; i++) { const e = who(i); if (fight(e, i * 31 + 7, distance(e, i), skill).outcome === 'win') w++; } return (100 * w) / n; };

describe('every plan', () => {
  const everybody = [...ARCHETYPE_IDS.flatMap((a) => [1, 12, 25, 38, 50].map((l) => somebody(a, l, l))), ...BOSS_IDS.map((b) => bossProfile(b)), ...LEGENDS.map((l) => legendProfile(l.key, 30, 'black-vein'))];
  it('is something a human being could do, whatever has happened', () => {
    const hurt = [NO_WOUNDS, { ...NO_WOUNDS, legN: 1, trauma: 32 }, { ...NO_WOUNDS, armN: 1, trauma: 27 }, { ...NO_WOUNDS, stomach: 1, trauma: 58 }];
    const bad: string[] = [];
    for (const e of everybody) for (let seed = 0; seed < 6; seed++) {
      const brain = brainFor(e, { seed, familiarity: seed / 5 });
      for (let x = 1; x <= 3; x++) for (const own of hurt) {
        const p = brain.plan(view({ exchange: x, own, foe: hurt[(seed + x) % 4]!, hand: own.armN ? 'F' : 'N', distance: 8 + seed * 10, playerTimes: x > 1 ? [0.5 + seed * 0.2] : [], playerFouls: seed % 3, lastEnemyZone: x > 1 ? 'leg' : null }));
        const fine = [p.reaction, p.drawTime, p.aimTime, p.error].every((v) => Number.isFinite(v) && v >= 0) && p.drawTime >= 0.14 && time(p) >= 0.3 && time(p) < 4.5 && p.error < 220
          && p.fakes.every((f) => f.at > 0 && f.at < 1) && (p.dirtyAt === undefined || (p.dirtyAt >= 0.4 && p.dirtyAt < 0.9)) && (p.banner === undefined || (p.banner.length > 3 && p.banner.length < 48));
        if (!fine) bad.push(`${e.id} exchange ${x}: ${JSON.stringify(p)}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('is the same for the same seed, also when an exchange starts over', () => {
    for (const e of everybody) { const a = brainFor(e, { seed: 4 }); const b = brainFor(e, { seed: 4 }); const first = a.plan(view()); expect(a.plan(view())).toEqual(first); expect(b.plan(view())).toEqual(first); }
  });
});

describe('fourteen questions', () => {
  const leg = { ...NO_WOUNDS, legN: 1, trauma: 32 };
  it('the kid is quicker than the preacher and far less exact', () => {
    expect(mean(ask('kid', 20, {}).map(time))).toBeLessThan(mean(ask('preacher', 20, {}).map(time)) - 0.12);
    expect(mean(ask('kid', 20, {}).map((p) => p.error))).toBeGreaterThan(mean(ask('preacher', 20, {}).map((p) => p.error)) * 1.5);
  });
  it('the drunk sways, is anything but regular, and sometimes finds the chamber empty', () => {
    const plans = ask('drunk', 6, {}, 400); const times = plans.map(time); const m = mean(times);
    expect(somebody('drunk', 6).traits.sway).toBeGreaterThan(10);
    expect(Math.sqrt(mean(times.map((t) => (t - m) ** 2))) / m).toBeGreaterThan(0.3);
    const empty = plans.filter((p) => p.misfire).length; expect(empty).toBeGreaterThan(20); expect(empty).toBeLessThan(140);
  });
  it('the outlaw goes early now and then, and shows it with his feet', () => {
    const early = ask('outlaw', 30, { exchange: 2 }, 400).filter((p) => p.dirtyAt !== undefined);
    expect(early.length).toBeGreaterThan(50); expect(early.length).toBeLessThan(260);
    for (const p of early) { expect(p.reaction).toBe(0); expect(p.fakes.at(-1)!.kind).toBe('step'); expect(p.fakes.at(-1)!.at).toBeLessThan(p.dirtyAt!); }
    expect(ask('outlaw', 1, {}).some((p) => p.dirtyAt !== undefined)).toBe(false);
  });
  it('the showman fakes more once he has seen you jump, and less when you know him', () => {
    const fakes = (v: Partial<BrainView>, known = 0) => mean(ask('showman', 20, v, 300, known).map((p) => p.fakes.length));
    expect(fakes({ exchange: 2, playerFouls: 1 })).toBeGreaterThan(fakes({ exchange: 2 }) + 0.6);
    expect(fakes({}, 1)).toBeLessThan(fakes({}) * 0.5);
  });
  it('the heavy has a plate, the sheriff never fakes and keeps his own time', () => {
    expect(somebody('heavy', 9).traits.armor?.chest).toBe(1);
    for (let i = 0; i < 40; i++) { const b = brainFor(somebody('sheriff', 25, i), { seed: i }); const [a, c] = [b.plan(view()), b.plan(view({ exchange: 2, foe: leg }))]; expect([...a.fakes, ...c.fakes]).toEqual([]); expect(a.dirtyAt).toBeUndefined(); expect(Math.abs(time(a) - time(c)) / time(a)).toBeLessThan(0.42); }
    const misses = ask('sheriff', 25, { exchange: 2, playerTimes: [1] }); expect(mean(misses.map((p) => p.error))).toBeLessThan(mean(ask('sheriff', 25, {}).map((p) => p.error)) * 0.6);
  });
  it('the bounty hunter learns your time and gets in front of it', () => {
    const slow = mean(ask('bountyhunter', 30, { exchange: 2, playerTimes: [1.3] }).map(time)); const fast = mean(ask('bountyhunter', 30, { exchange: 2, playerTimes: [0.85] }).map(time));
    expect(fast).toBeLessThan(slow - 0.12); expect(fast).toBeLessThan(0.87);
    const first = ask('bountyhunter', 5, {}).map((p) => p.target); expect(first.filter((z) => z === 'chest' || z === 'head').length).toBeLessThan(first.length * 0.1);
  });
  it('the trick shooter hardly ever means to kill, the gambler shows his card, the preacher gets to amen', () => {
    const t = ask('trickshooter', 20, {}); expect(t.filter((p) => p.target === 'chest' || p.target === 'head')).toEqual([]);
    for (const p of ask('gambler', 20, {}, 60)) { expect(p.banner).toMatch(/^The (ace|king|queen|jack|ten|seven|two) of/); expect(p.tricks).toContain('card'); }
    expect(ask('preacher', 20, { exchange: 3 }, 20).every((p) => p.banner === '“Amen.”')).toBe(true);
  });
  it('the duelist has one good shot, the marksman needs room', () => {
    const e = (a: ArchetypeId, v: Partial<BrainView>) => mean(ask(a, 25, v).map((p) => p.error));
    expect(e('duelist', { exchange: 2 })).toBeGreaterThan(e('duelist', {}) * 2);
    expect(e('marksman', { distance: 10 })).toBeGreaterThan(e('marksman', { distance: 40 }) * 2);
  });
  it('the veteran punishes a fumble by taking aim', () => { expect(mean(ask('veteran', 30, { exchange: 2, playerFouls: 1 }).map((p) => p.error))).toBeLessThan(mean(ask('veteran', 30, { exchange: 2, foe: leg }).map((p) => p.error)) * 0.85); });
  it('a wound changes a man', () => { const well = ask('gunslinger', 20, { exchange: 2, playerTimes: [2] }); const hurt = ask('gunslinger', 20, { exchange: 2, playerTimes: [2], own: leg }); expect(hurt.filter((p, i) => Math.abs(p.error / well[i]!.error - 1) > 0.1).length).toBeGreaterThan(190); });
  it('difficulty is not speed: fifty levels are worth less than half a second', () => { for (const a of ARCHETYPE_IDS) { const d = mean(ask(a, 1, {}).map(time)) - mean(ask(a, 50, {}).map(time)); expect(d, a).toBeGreaterThan(0.1); expect(d, a).toBeLessThan(0.6); } });
});

describe('the script of the bosses', () => {
  const plans = (id: (typeof BOSS_IDS)[number], seed: number, over: Partial<BrainView> = {}) => { const b = brainFor(bossProfile(id), { seed }); return [1, 2, 3].map((x) => b.plan(view({ exchange: x, ...(x > 1 ? over : {}) }))); };
  const wounded = { own: { ...NO_WOUNDS, legF: 1, trauma: 32 } };
  it('is what the wall says about them', () => {
    for (let s = 0; s < 25; s++) {
      const j = plans('black-jackal', s); expect(j[0]!.tricks).toContain('sand'); expect(j[0]!.dirtyAt).toBeUndefined(); expect(j[1]!.dirtyAt).toBeDefined();
      const ma = plans('ma-calloway', s); expect(ma.every((p) => p.fakes.length > 0 && p.fakes.every((f) => f.kind === 'signal'))).toBe(true); expect(plans('ma-calloway', s, wounded)[1]!.fakes).toEqual([]);
      expect(plans('silver-bullet', s).every((p) => p.tricks.includes('glint'))).toBe(true); expect(plans('silver-bullet', s, wounded)[1]!.tricks).not.toContain('glint');
      const cards = plans('red-jack', s).map((p) => p.banner!); expect(new Set(cards).size).toBe(3); expect(cards.some((c) => /ace|king/.test(c))).toBe(true);
      const iron = plans('iron-sheriff', s).map(time); expect(Math.max(...iron) - Math.min(...iron)).toBeLessThan(0.2);
      expect(plans('widow', s)[0]!.tricks).toContain('dark'); expect(plans('widow', s, wounded)[1]!.tricks).not.toContain('dark');
      const h = plans('hangman', s); expect(h[0]!.tricks).toContain('rope'); expect(h[2]!.tricks).not.toContain('rope');
      expect(plans('undertaker', s)[0]!.fakes.some((f) => f.kind === 'signal')).toBe(true);
      expect(new Set(plans('last-reckoning', s).map((p) => p.banner)).size).toBe(3);
    }
    expect(bossProfile('iron-sheriff').traits.armor?.chest).toBe(2); expect(bossProfile('undertaker').traits.undying).toBe(1); expect(bossProfile('widow').traits.secondGun).toBe(1);
  });
  it('the last one shoots at your speed', () => {
    const shade = (best: number) => { const shadow = { name: 'You', appearance: bossProfile('widow').appearance, weaponId: 'eagle', bestShot: best }; return mean(Array.from({ length: 80 }, (_, i) => time(brainFor(bossProfile('last-reckoning', shadow), { seed: i, shadow }).plan(view())))); };
    expect(shade(0.8)).toBeLessThan(shade(1.1) - 0.05);
  });
  it('a queen brings out a second pistol, and puts it away again', () => {
    for (let s = 0; s < 40; s++) { const setup = enemySetup(bossProfile('red-jack'), { seed: s }); for (const x of [1, 2, 3]) { const p = setup.brain.plan(view({ exchange: x })); expect(setup.traits.secondGun, p.banner).toBe(p.banner!.includes('queen') ? 1 : 0); } }
  });
  it('the tailor gives back exactly what he was given', () => { const b = brainFor(legendProfile('cornelius-selvage', 20, 'dustwater'), { seed: 1 }); expect(b.plan(view()).target).toBe('hat'); expect(b.plan(view({ exchange: 2, lastEnemyZone: 'leg' })).target).toBe('leg'); });
});

describe('who wins', () => {
  // Small samples, so wide margins: the tables in src/enemies/sheets.ts were solved with far more duels than a test can afford.
  const land = (level: number, i: number) => { const t = TERRITORIES.filter((x) => level >= x.levels[0] && level <= x.levels[1]); return t[i % t.length]!; };
  const at = (level: number, n: number, skill?: BotSkill) => wins(n, (i) => drifter({ seed: i * 7919 + 13, territory: land(level, i).id, level }), (_e, i) => { const [a, b] = land(level, i).distance; return a + ((i * 0.618) % 1) * (b - a); }, skill);
  it('follows the targets of the game design', () => {
    for (const [level, average, good] of [[1, 92, 97], [18, 70, 88], [50, 45, 70]] as const) { expect(Math.abs(at(level, 260) - average), `average thumb, level ${level}`).toBeLessThan(11); expect(Math.abs(at(level, 260, GOOD_THUMB) - good), `good thumb, level ${level}`).toBeLessThan(11); }
  }, 90000);
  it('every trade can be beaten and every trade can win', () => {
    for (const a of ARCHETYPE_IDS) { const w = wins(90, (i) => drifter({ seed: i * 101 + 3, territory: TERRITORY_IDS[5]!, level: 30, archetype: a }), (_e, i) => 12 + (i % 4) * 5); expect(w, a).toBeGreaterThan(40); expect(w, a).toBeLessThan(86); }
  }, 90000);
  it('bosses are frightening and can be beaten once you know them', () => {
    const WISE: Partial<Record<string, Partial<BotSkill>>> = { 'iron-sheriff': { target: 'head' }, undertaker: { target: 'head' } };
    for (const id of BOSS_IDS) { const w = wins(110, () => bossProfile(id), () => PLACES[id]!, { ...AVERAGE_THUMB, ...WISE[id] }); expect(w, id).toBeGreaterThan(25); expect(w, id).toBeLessThan(WISE[id] ? 82 : 60); }
  }, 90000);
});
