/**
 * The boss fight as a pure reducer: what happened goes in, how things stand comes out. It knows no clocks, sounds or
 * pictures. The screen times the wind-up, shows each blow, and says when to go on.
 */
import { bossRules, type BossRules } from '../progression';
import type { BossBattle, BossTrait } from '../types/lesson';

const MAX_EXTRA_ROUNDS = 2;
const HASTE = 0.9;
const SHORTEST_WINDUP = 0.6;
/** Solving within this share of a wind-up counts as full speed. */
const FULL_SPEED = 0.2;

export type Stage =
  /** The player is thinking and the wind-up runs. */
  | 'round'
  /** The boss was just hit. Waits for 'next'. */
  | 'hit'
  /** The second phase begins. Waits for 'next'. */
  | 'phase'
  | 'won'
  | 'fallen';

export type Blow =
  | { kind: 'hit'; critical: boolean }
  | { kind: 'strike'; damage: number; cause: 'mistake' | 'windup'; mended: boolean }
  | { kind: 'tea'; healed: number };

export interface Fight {
  rules: BossRules;
  trait: BossTrait | null;
  /** Rounds in the lesson. The boss's health is split evenly over them. */
  rounds: number;
  stage: Stage;
  /** The rounds in playing order, as indexes into the lesson. Ones that come back are added at the end. */
  order: readonly number[];
  /** Where we are in `order`. */
  at: number;
  /** Rounds' worth of health the boss has left. */
  bossLeft: number;
  health: number;
  tea: number;
  secondPhase: boolean;
  /** Counts every wind-up since the start. A new number means a new wind-up. */
  windup: number;
  /** Nothing has gone wrong in this round yet. */
  clean: boolean;
  /** Wind-up already used in this round, in whole wind-ups. */
  spent: number;
  /** Sum of the speed of every solved round, each 0 to 1. */
  quickness: number;
  solved: number;
  /** Blows given and taken, for the figure on stage. */
  hits: number;
  strikes: number;
  /** The last thing that landed. A new object each time. */
  blow: Blow | null;
  /** Goes up with every retry. */
  attempt: number;
}

export type FightEvent =
  /** The round is solved. `windup` is how full the wind-up was, 0 to 1. */
  | { type: 'solve'; firstTry: boolean; windup: number }
  | { type: 'mistake'; windup: number }
  | { type: 'windup-full' }
  | { type: 'tea' }
  /** The screen is done showing a hit, or the second phase, and goes on. */
  | { type: 'next' }
  | { type: 'retry' };

type Battle = Pick<BossBattle, 'tier' | 'trait'> & { rounds: readonly unknown[] };

export function startFight({ tier, trait, rounds }: Battle): Fight {
  return freshFight(bossRules(tier), trait ?? null, rounds.length, 1);
}

function freshFight(rules: BossRules, trait: BossTrait | null, rounds: number, attempt: number): Fight {
  return {
    rules, trait, rounds, attempt,
    stage: 'round', order: Array.from({ length: rounds }, (_, i) => i), at: 0, bossLeft: rounds,
    health: rules.health, tea: rules.tea, secondPhase: false,
    windup: 0, clean: true, spent: 0, quickness: 0, solved: 0, hits: 0, strikes: 0, blow: null,
  };
}

export function fightReducer(fight: Fight, event: FightEvent): Fight {
  switch (event.type) {
    case 'solve': return fight.stage === 'round' ? solve(fight, event.firstTry, event.windup) : fight;
    case 'mistake': return fight.stage === 'round' ? strike(fight, mend(fight), 'mistake', event.windup) : fight;
    case 'windup-full': return fight.stage === 'round' ? strike(fight, fight, 'windup', 1) : fight;
    case 'tea': return drink(fight);
    case 'next': return goOn(fight);
    case 'retry': return fight.stage === 'fallen' ? freshFight(fight.rules, fight.trait, fight.rounds, fight.attempt + 1) : fight;
  }
}

function solve(fight: Fight, firstTry: boolean, windup: number): Fight {
  const bossLeft = fight.bossLeft - 1;
  const quick = (1 - fight.spent - windup) / (1 - FULL_SPEED);
  return {
    ...fight,
    stage: bossLeft === 0 ? 'won' : 'hit',
    bossLeft,
    hits: fight.hits + 1,
    solved: fight.solved + 1,
    quickness: fight.quickness + Math.min(1, Math.max(0, quick)),
    blow: { kind: 'hit', critical: firstTry && fight.clean && windup < 0.5 },
  };
}

/** Trait 'mends': the boss heals one round's worth, and a round it already lost comes back at the end to pay for it. */
function mend(fight: Fight): Fight {
  if (fight.trait !== 'mends' || fight.order.length >= fight.rounds + MAX_EXTRA_ROUNDS) return fight;
  const ahead = fight.order.slice(fight.at);
  const back = fight.order.slice(0, fight.at).find((round) => !ahead.includes(round));
  return back === undefined ? fight : { ...fight, order: [...fight.order, back], bossLeft: fight.bossLeft + 1 };
}

function strike(before: Fight, fight: Fight, cause: 'mistake' | 'windup', windup: number): Fight {
  const damage = damageOf(fight);
  const health = Math.max(0, fight.health - damage);
  return {
    ...fight,
    stage: health === 0 ? 'fallen' : 'round',
    health,
    windup: fight.windup + 1,
    clean: false,
    spent: fight.spent + windup,
    strikes: fight.strikes + 1,
    blow: { kind: 'strike', damage, cause, mended: fight !== before },
  };
}

function drink(fight: Fight): Fight {
  const healed = Math.min(fight.rules.teaHeals, fight.rules.health - fight.health);
  if (fight.tea === 0 || healed === 0 || (fight.stage !== 'round' && fight.stage !== 'hit')) return fight;
  return { ...fight, tea: fight.tea - 1, health: fight.health + healed, blow: { kind: 'tea', healed } };
}

function goOn(fight: Fight): Fight {
  if (fight.stage === 'phase') return { ...fight, stage: 'round' };
  if (fight.stage !== 'hit') return fight;
  const at = fight.at + 1;
  const turns = at === fight.rules.secondPhaseAt;
  return { ...fight, stage: turns ? 'phase' : 'round', at, secondPhase: fight.secondPhase || turns, windup: fight.windup + 1, clean: true, spent: 0 };
}

/** What the boss's next blow takes. */
export const damageOf = (fight: Fight): number => fight.rules.hits[fight.secondPhase ? 1 : 0];

/** Index of the round being played. */
export const roundOf = (fight: Fight): number => fight.order[fight.at]!;

/** How long this wind-up takes, as a share of the lesson's. Trait 'hastens': each a tenth shorter than the last. */
export const windupScale = (fight: Fight): number => (fight.trait === 'hastens' ? Math.max(SHORTEST_WINDUP, HASTE ** fight.windup) : 1);

/** 0 (slow) to 1 (fast), for the speed bonus. */
export const speedOf = (fight: Fight): number => (fight.solved === 0 ? 0 : fight.quickness / fight.solved);
