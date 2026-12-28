import type { BossTier, BossTrait } from '../../types/lesson';
import { fightReducer, roundOf, speedOf, startFight, windupScale, type Fight, type FightEvent } from '../fight';

const ROUNDS: Record<BossTier, number> = { mini: 3, elite: 5, world: 7 };
const start = (tier: BossTier, trait?: BossTrait): Fight => startFight({ tier, trait, rounds: Array.from({ length: ROUNDS[tier] }) });

/** Refuses to let the reducer touch what it was given. */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) Object.values(Object.freeze(value)).forEach(freeze);
  return value;
}
const play = (fight: Fight, ...events: FightEvent[]): Fight => events.reduce((state, event) => freeze(fightReducer(freeze(state), event)), fight);

const solve = (windup = 0.1, firstTry = true): FightEvent => ({ type: 'solve', firstTry, windup });
const mistake = (windup = 0.1): FightEvent => ({ type: 'mistake', windup });
const full: FightEvent = { type: 'windup-full' };
const tea: FightEvent = { type: 'tea' };
const next: FightEvent = { type: 'next' };
const retry: FightEvent = { type: 'retry' };
/** Solves a number of rounds and walks into the next one, through the second phase if it comes. */
const pass = (fight: Fight, rounds: number): Fight => {
  let state = fight;
  for (let i = 0; i < rounds; i++) {
    state = play(state, solve(), next);
    if (state.stage === 'phase') state = play(state, next);
  }
  return state;
};
const blowOf = (fight: Fight) => fight.blow;

describe.each<[BossTier, number, number, number, number | null]>([
  ['mini', 3, 1, 2, null],
  ['elite', 5, 2, 2, 3],
  ['world', 7, 3, 3, 4],
])('a %s boss', (tier, rounds, teas, lateDamage, phaseAt) => {
  test('goes down after exactly as many rounds as it has, a share of its health at a time', () => {
    let fight = start(tier);
    const left = [fight.bossLeft / fight.rounds];
    while (fight.stage !== 'won') {
      fight = play(fight, solve());
      left.push(fight.bossLeft / fight.rounds);
      if (fight.stage === 'hit') fight = play(fight, next);
      if (fight.stage === 'phase') fight = play(fight, next);
    }
    expect(left).toEqual(Array.from({ length: rounds + 1 }, (_, i) => (rounds - i) / rounds));
    expect(fight).toMatchObject({ solved: rounds, hits: rounds, strikes: 0, health: 5 });
  });

  test('starts with full health and its share of tea', () => {
    expect(start(tier)).toMatchObject({ stage: 'round', health: 5, tea: teas, secondPhase: false, at: 0, attempt: 1 });
  });

  test('turns into its second phase at the right round, once, and then hits as hard as the table says', () => {
    const seen: number[] = [];
    let fight = start(tier);
    for (let round = 0; round < rounds; round++) {
      if (fight.stage === 'phase') {
        seen.push(round);
        expect(fight.secondPhase).toBe(true);
        fight = play(fight, next);
      }
      expect(fight.stage).toBe('round');
      const struck = play(fight, mistake());
      expect(blowOf(struck)).toMatchObject({ kind: 'strike', damage: phaseAt !== null && round >= phaseAt ? lateDamage : 2 });
      fight = play(fight, solve(), next);
    }
    expect(seen).toEqual(phaseAt === null ? [] : [phaseAt]);
  });
});

describe('a mistake', () => {
  test('costs health, starts the wind-up over and leaves the round where it was', () => {
    const before = pass(start('mini'), 1);
    const after = play(before, mistake());
    expect(after).toMatchObject({ stage: 'round', at: 1, health: 3, bossLeft: 2, strikes: 1, hits: 1, windup: before.windup + 1 });
    expect(after.blow).toEqual({ kind: 'strike', damage: 2, cause: 'mistake', mended: false });
  });

  test('three of them topple you, and health never goes below nothing', () => {
    const fight = play(start('mini'), mistake(), mistake());
    expect(fight).toMatchObject({ health: 1, stage: 'round' });
    expect(play(fight, mistake())).toMatchObject({ health: 0, stage: 'fallen' });
  });

  test('a world boss in its second phase needs only two', () => {
    const late = pass(start('world'), 4);
    expect(late.secondPhase).toBe(true);
    expect(play(late, mistake())).toMatchObject({ health: 2, stage: 'round' });
    expect(play(late, mistake(), mistake())).toMatchObject({ health: 0, stage: 'fallen' });
  });
});

describe('the wind-up running out', () => {
  test('is a strike like any other', () => {
    const fight = play(start('mini'), full);
    expect(fight).toMatchObject({ stage: 'round', at: 0, health: 3, windup: 1, strikes: 1 });
    expect(fight.blow).toEqual({ kind: 'strike', damage: 2, cause: 'windup', mended: false });
    expect(play(fight, full, full).stage).toBe('fallen');
  });

  test('cannot touch a player whose answer already landed', () => {
    const hit = play(start('elite'), solve());
    expect(play(hit, full)).toBe(hit);
    const phase = play(pass(start('elite'), 2), solve(), next);
    expect(phase.stage).toBe('phase');
    expect(play(phase, full)).toBe(phase);
  });
});

describe('a critical hit', () => {
  const critical = (...events: FightEvent[]) => blowOf(play(start('mini'), ...events));

  test('takes a first try in the first half of the wind-up', () => {
    expect(critical(solve(0))).toEqual({ kind: 'hit', critical: true });
    expect(critical(solve(0.49))).toEqual({ kind: 'hit', critical: true });
    expect(critical(solve(0.5))).toEqual({ kind: 'hit', critical: false });
    expect(critical(solve(0.1, false))).toEqual({ kind: 'hit', critical: false });
  });

  test('is gone once the boss has struck in this round, and back in the next', () => {
    expect(critical(full, solve(0.1))).toEqual({ kind: 'hit', critical: false });
    expect(critical(full, solve(0.1), next, solve(0.1))).toEqual({ kind: 'hit', critical: true });
  });

  test('takes no more health than any other hit', () => {
    expect(play(start('mini'), solve(0)).bossLeft).toBe(play(start('mini'), solve(0.9)).bossLeft);
  });
});

describe('tea', () => {
  test('heals 2, up to full, and disturbs nothing else', () => {
    const hurt = play(start('world'), mistake(), mistake());
    const after = play(hurt, tea);
    expect(after).toEqual({ ...hurt, health: 3, tea: 2, blow: { kind: 'tea', healed: 2 } });
    expect(play(after, tea)).toMatchObject({ health: 5, tea: 1 });
  });

  test('heals 1 when only 1 is missing', () => {
    const almost = play(start('world'), mistake(), mistake(), tea, tea, mistake(), tea);
    expect(almost).toMatchObject({ health: 5, tea: 0 });
    const world = play(pass(start('world'), 4), mistake(), tea);
    expect(world).toMatchObject({ health: 4, tea: 2 });
    expect(play(world, tea)).toMatchObject({ health: 5, tea: 1, blow: { kind: 'tea', healed: 1 } });
  });

  test('cannot be wasted on a healthy player, poured from an empty pot, or drunk after the end', () => {
    const fresh = start('mini');
    expect(play(fresh, tea)).toBe(fresh);
    const empty = play(fresh, mistake(), tea, mistake());
    expect(empty).toMatchObject({ health: 3, tea: 0 });
    expect(play(empty, tea)).toBe(empty);
    const fallen = play(start('elite'), mistake(), mistake(), mistake());
    expect(play(fallen, tea)).toBe(fallen);
  });

  test('may be drunk while the boss is still reeling', () => {
    expect(play(start('mini'), mistake(), solve(), tea)).toMatchObject({ stage: 'hit', health: 5 });
  });
});

describe("trait 'mends'", () => {
  test('a mistake heals a round and brings back the oldest one already beaten', () => {
    const second = pass(start('mini', 'mends'), 1);
    const after = play(second, mistake());
    expect(after).toMatchObject({ bossLeft: 3, health: 3, order: [0, 1, 2, 0], blow: { mended: true } });
    const later = play(pass(after, 1), mistake());
    expect(later).toMatchObject({ bossLeft: 3, order: [0, 1, 2, 0, 1] });
    expect([2, 3, 4].map((at) => roundOf({ ...later, at }))).toEqual([2, 0, 1]);
  });

  test('has nothing to give back in the first round, or twice for the same round', () => {
    expect(play(start('mini', 'mends'), mistake())).toMatchObject({ bossLeft: 3, order: [0, 1, 2], blow: { mended: false } });
    const once = play(pass(start('mini', 'mends'), 1), mistake());
    expect(play(once, mistake())).toMatchObject({ bossLeft: 3, order: [0, 1, 2, 0], blow: { mended: false } });
  });

  test('stops at two extra rounds, however long it goes on', () => {
    let fight = pass(start('world', 'mends'), 3);
    fight = play(fight, mistake(), tea, mistake(), tea, mistake(), tea);
    expect(fight.order).toEqual([0, 1, 2, 3, 4, 5, 6, 0, 1]);
    expect(fight.bossLeft).toBe(6);
  });

  test('does not mend when only the time ran out, and no other boss mends at all', () => {
    expect(play(pass(start('mini', 'mends'), 1), full)).toMatchObject({ bossLeft: 2, order: [0, 1, 2] });
    expect(play(pass(start('mini', 'dims'), 1), mistake())).toMatchObject({ bossLeft: 2, order: [0, 1, 2] });
  });

  test('the second phase still comes only once', () => {
    let fight = play(pass(start('elite', 'mends'), 3), mistake());
    expect(fight.secondPhase).toBe(true);
    const stages: string[] = [];
    while (fight.stage !== 'won') {
      fight = play(fight, fight.stage === 'round' ? solve() : next);
      stages.push(fight.stage);
    }
    expect(stages).not.toContain('phase');
    expect(fight.solved).toBe(6);
  });
});

describe("trait 'hastens'", () => {
  test('each wind-up is a tenth shorter than the last, down to 60%', () => {
    let fight = start('world', 'hastens');
    const scales = [windupScale(fight)];
    for (let i = 0; i < 6; i++) {
      fight = pass(fight, 1);
      scales.push(windupScale(fight));
    }
    [1, 0.9, 0.81, 0.729, 0.6561, 0.6, 0.6].forEach((scale, i) => expect(scales[i]).toBeCloseTo(scale));
  });

  test('strikes hurry it along as well', () => {
    expect(windupScale(play(start('mini', 'hastens'), mistake(), full))).toBeCloseTo(0.81);
  });

  test('the second phase does not count twice, and nobody else hurries', () => {
    expect(pass(start('elite', 'hastens'), 3).windup).toBe(3);
    expect(windupScale(pass(start('world', 'mends'), 5))).toBe(1);
  });
});

describe('speed', () => {
  const speedAfter = (...events: FightEvent[]) => speedOf(play(start('mini'), ...events));

  test('is full for a quick win and nothing for one at the last moment', () => {
    expect(speedAfter(solve(0), next, solve(0.2), next, solve(0.1))).toBe(1);
    expect(speedAfter(solve(1), next, solve(1), next, solve(1))).toBe(0);
    expect(speedAfter(solve(0.6), next, solve(0.6), next, solve(0.6))).toBeCloseTo(0.5);
  });

  test('counts all the time a round took, strikes included', () => {
    expect(speedAfter(full, solve(0.1))).toBe(0);
    expect(speedAfter(mistake(0.4), solve(0.2))).toBeCloseTo(0.5);
    expect(speedAfter(mistake(0.9), solve(0.9), next, solve(0.1))).toBeCloseTo(0.5);
  });

  test('is nothing before anything happened', () => {
    expect(speedOf(start('mini'))).toBe(0);
  });
});

describe('falling and trying again', () => {
  const fallen = play(pass(start('elite', 'mends'), 1), mistake(), mistake(), mistake());

  test('nothing more happens to someone who is lying down', () => {
    expect(fallen.stage).toBe('fallen');
    for (const event of [solve(), mistake(), full, tea, next]) expect(play(fallen, event)).toBe(fallen);
  });

  test('trying again is a whole new fight from round one', () => {
    expect(play(fallen, retry)).toEqual({ ...start('elite', 'mends'), attempt: 2 });
  });

  test('there is no trying again in the middle of a fight, or after winning', () => {
    const middle = pass(start('mini'), 1);
    expect(play(middle, retry)).toBe(middle);
    const won = play(pass(start('mini'), 2), solve());
    expect(won.stage).toBe('won');
    for (const event of [solve(), mistake(), full, tea, next, retry]) expect(play(won, event)).toBe(won);
  });
});

test('a round only ends when the screen says so', () => {
  const hit = play(start('mini'), solve());
  expect(hit).toMatchObject({ stage: 'hit', at: 0 });
  expect([play(hit, solve()), play(hit, mistake())]).toEqual([hit, hit]);
  expect(play(hit, next)).toMatchObject({ stage: 'round', at: 1, clean: true, spent: 0, windup: 1 });
  const round = play(hit, next);
  expect(play(round, next)).toBe(round);
});

test('ten thousand clumsy fights never break the rules', () => {
  // A small seeded generator, so a failure can be repeated.
  let seed = 20261228;
  const roll = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const tiers: BossTier[] = ['mini', 'elite', 'world'];
  const traits: (BossTrait | undefined)[] = [undefined, 'mends', 'hastens', 'dims'];
  let wins = 0;
  for (let game = 0; game < 10_000; game++) {
    const tier = tiers[game % 3]!;
    const trait = traits[game % 4];
    const skill = roll();
    let fight = start(tier, trait);
    let phases = 0;
    for (let i = 0; fight.stage !== 'won' && fight.stage !== 'fallen'; i++) {
      if (i > 200) throw new Error(`${tier} ${trait} never ended`);
      const before = fight;
      const event: FightEvent = fight.stage !== 'round' ? next : roll() < 0.2 ? tea : roll() < skill ? solve(roll()) : roll() < 0.5 ? full : mistake(roll());
      fight = fightReducer(fight, event);
      if (fight.stage === 'phase' && before.stage !== 'phase') phases++;
      const inHand = fight.stage === 'hit' || fight.stage === 'won' ? 1 : 0;
      if (
        fight.health < 0 || fight.health > 5 || fight.tea < 0 || fight.tea > before.tea ||
        fight.bossLeft !== fight.order.length - fight.at - inHand || fight.bossLeft > fight.rounds ||
        fight.order.length > fight.rounds + (trait === 'mends' ? 2 : 0) || fight.quickness > fight.solved || windupScale(fight) < 0.6 ||
        (fight.stage === 'fallen') !== (fight.health === 0) || (fight.stage === 'won') !== (fight.bossLeft === 0)
      ) throw new Error(`${tier} ${trait} after ${JSON.stringify(event)}: ${JSON.stringify(fight)}`);
    }
    if (fight.stage === 'won') wins++;
    if (phases > 1 || (fight.stage === 'won' && tier !== 'mini' && phases !== 1)) throw new Error(`${tier}: ${phases} second phases`);
  }
  // Clumsy, not hopeless: the generator has to have visited both endings.
  expect(wins).toBeGreaterThan(1500);
  expect(wins).toBeLessThan(8500);
});
