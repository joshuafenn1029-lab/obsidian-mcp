/**
 * How anybody here thinks: what he knows before an exchange (Moment), what he means to do (Act), and the body that turns one into the other.
 * The fourteen trades, the bosses and the legends only bend an Act. Everything that is true of all of them lives here.
 *
 * Every exchange has its own random stream, so an exchange that is restarted after a phone call is the same exchange.
 */
import { clamp, lerp } from '../core/math';
import { Rng } from '../core/rng';
import type { BodyType } from '../types/appearance';
import type { ArchetypeId } from '../types/common';
import type { Brain, BrainView, CombatStats, ExchangePlan, FakeKind, Traits, TrickId, Wounds, Zone } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';

/** The habits of one person. They come from the seed, so he has them again next time. */
export interface Quirk {
  temper: 'hasty' | 'even' | 'patient';
  /** What a wound does to him. */
  hurt: 'hurries' | 'steadies' | 'cheats' | 'folds';
  /** The one feint he always uses, and when: a fraction of the wait. */
  fake: FakeKind;
  fakeAt: number;
  /** Where he would rather put it, all things being equal. */
  favourite: Zone;
}
const HURT: Partial<Record<ArchetypeId, Quirk['hurt'][]>> = {
  drunk: ['steadies', 'folds', 'hurries'], kid: ['folds', 'folds', 'hurries'], outlaw: ['cheats', 'cheats', 'hurries'], gunslinger: ['hurries', 'steadies'],
  showman: ['folds', 'hurries', 'cheats'], heavy: ['steadies'], sheriff: ['steadies'], preacher: ['steadies'], veteran: ['steadies'], gambler: ['steadies', 'hurries', 'cheats'], duelist: ['folds', 'hurries'],
};
export function quirkOf(e: Pick<EnemyProfile, 'seed' | 'archetype'>): Quirk {
  const rng = new Rng(e.seed).fork('habits');
  return {
    temper: rng.pick(['hasty', 'even', 'even', 'patient'] as const),
    hurt: rng.pick(HURT[e.archetype] ?? ['hurries', 'steadies']),
    fake: rng.pick(['twitch', 'reach', 'step', 'shout'] as const),
    fakeAt: rng.range(0.58, 0.86),
    favourite: rng.pick(['chest', 'stomach', 'gunArm', 'leg'] as const),
  };
}

export interface Moment {
  v: BrainView;
  rng: Rng;
  level: number;
  quirk: Quirk;
  /** 0-1. */
  cunning: number;
  /** 0-1: how well the player has learned him. */
  known: number;
  first: boolean;
  last: boolean;
  /** Points he is ahead by. Below zero he is losing. */
  lead: number;
  /** His last shot drew blood. Null before the first exchange. */
  landed: boolean | null;
  /** The player hit him in the last exchange. */
  hurt: boolean;
  /** The player jumped too soon in the last exchange. */
  fouled: boolean;
  /** The player's quickest shot so far. */
  quickest: number | null;
  /** Fixed for the whole duel, for decks of cards and the like. */
  luck: Rng;
  /** His own body. A mind may change it between exchanges, e.g. bring out a second pistol. */
  traits: Traits;
  he: string;
  his: string;
}

export interface Act {
  /** Seconds from signal to shot, how much that varies (a share of it), and the shares spent reacting and drawing. */
  pace: number;
  spread: number;
  split: readonly [number, number];
  /** Units at 20 paces. */
  error: number;
  aims: Partial<Record<Zone, number>>;
  fakes: ExchangePlan['fakes'];
  dirtyAt?: number;
  tricks: TrickId[];
  misfire?: boolean;
  banner?: string;
}
export type Mind = (m: Moment, a: Act) => void;

/* ------------------------------------------------------------------ things to do */

/** A feint. The crafty wait until the street has gone quiet and the thumb is itching; the others do it whenever they think of it. */
export function feint(m: Moment, a: Act, kind: FakeKind = m.quirk.fake, at?: number): void {
  // A man you know well does it less, because he has seen you not fall for it.
  if (m.rng.chance(m.known * 0.7)) return;
  const when = at ?? (m.rng.chance(0.25 + m.cunning * 0.7) ? clamp(m.quirk.fakeAt + m.rng.range(-0.08, 0.08), 0.5, 0.88) : m.rng.range(0.2, 0.55));
  const taken = a.fakes.some((f) => Math.abs(f.at - when) < 0.1);
  a.fakes.push({ at: taken ? clamp(when - 0.16, 0.15, 0.9) : when, kind });
}
/** Goes before the signal. He gives himself away with his feet a moment earlier, sooner and more plainly the better you know him. */
export function cheat(m: Moment, a: Act, from = 0.5, to = 0.82): void {
  const at = m.rng.range(from, to);
  a.dirtyAt = at;
  a.fakes = a.fakes.filter((f) => f.at < at - 0.2);
  a.fakes.push({ at: Math.max(0.15, at - m.rng.range(0.09, 0.14) * (1 + m.known)), kind: 'step' });
  // Nobody shoots his best in a hurry like that.
  a.error *= 1.2;
}
/** Quicker or slower, and what it costs or earns him. */
export function press(a: Act, pace: number, error: number): void { a.pace *= pace; a.error *= error; }

/* ------------------------------------------------------------- what everybody does */

const TEMPER: Record<Quirk['temper'], readonly [number, number]> = { hasty: [0.95, 1.14], even: [1, 1], patient: [1.05, 0.88] };

/** A wound changes a man, and not every man the same way. */
function bleed(m: Moment, a: Act): void {
  const { own } = m.v;
  if (own.trauma < 15) return;
  if (m.quirk.hurt === 'hurries') press(a, 0.88, 1.2);
  else if (m.quirk.hurt === 'steadies') press(a, 1.05, 0.82);
  else if (m.quirk.hurt === 'folds') press(a, 1.08, 1.3);
  else if (a.dirtyAt === undefined && m.rng.chance(0.3 + m.cunning * 0.35)) cheat(m, a);
  // With the wrong hand nobody tries anything clever.
  if (m.v.hand === 'F') a.aims = { chest: 3, stomach: 2 };
}
/** Three exchanges, and then somebody counts the holes. */
function count(m: Moment, a: Act): void {
  if (!m.last) return;
  if (m.lead <= -12) { press(a, 0.93, 1.05); a.aims = { ...a.aims, chest: (a.aims.chest ?? 0) + 3 }; }
  else if (m.lead >= 12) press(a, 1.04, 0.95);
}

const total = (w: Wounds): number => w.trauma + w.chest * 100 + w.head * 100;

export interface Self {
  e: EnemyProfile;
  /** His revolver, as numbers. */
  gun: CombatStats;
  /** What he can do on an ordinary day, before habit, wounds and nerves. */
  day(): Act;
  mind: Mind;
  /** Bosses and legends keep to their script: no moods, no quirks. */
  scripted?: boolean;
}

export const pronouns = (body: BodyType): { he: string; his: string } => (body === 'female' ? { he: 'she', his: 'her' } : { he: 'he', his: 'his' });

export function brainOf(self: Self, traits: Traits, seed: number, familiarity: number): Brain {
  const { e } = self;
  const root = new Rng(seed).fork('brain');
  const quirk = quirkOf(e);
  const seen = new Map<number, { own: number; foe: number; times: number; fouls: number }>();
  return {
    plan(v: BrainView): ExchangePlan {
      const before = seen.get(v.exchange - 1);
      seen.set(v.exchange, { own: total(v.own), foe: total(v.foe), times: v.playerTimes.length, fouls: v.playerFouls });
      const rng = root.fork(`exchange ${v.exchange}`);
      const m: Moment = {
        v, rng, level: e.level, quirk, cunning: e.skill.cunning, known: clamp(familiarity),
        first: v.exchange === 1, last: v.exchange >= v.exchanges, lead: v.foe.trauma - v.own.trauma,
        landed: before ? total(v.foe) > before.foe : null, hurt: before ? total(v.own) > before.own : false,
        fouled: v.playerFouls > (before?.fouls ?? 0), quickest: v.playerTimes.length ? Math.min(...v.playerTimes) : null,
        luck: root.fork('luck'), traits, ...pronouns(e.appearance.body),
      };
      const a = self.day();
      if (!self.scripted) {
        press(a, ...TEMPER[quirk.temper]);
        if (a.aims[quirk.favourite]) a.aims[quirk.favourite] = (a.aims[quirk.favourite] as number) * 1.8;
      }
      self.mind(m, a);
      if (!self.scripted) { bleed(m, a); count(m, a); }
      // Somebody you have faced before is a little easier to read, and a little less sure of himself.
      press(a, 1 + 0.06 * m.known, 1 + 0.12 * m.known);
      return perform(m, a);
    },
  };
}

/** Turns intentions into seconds and units, inside what a human being can do. */
function perform(m: Moment, a: Act): ExchangePlan {
  const { rng } = m;
  const time = Math.max(0.4, rng.normal(a.pace, a.pace * a.spread * (1 - m.known * 0.25)));
  const dirty = a.dirtyAt !== undefined;
  const reaction = dirty ? 0 : Math.max(0.04, time * a.split[0] * rng.range(0.9, 1.1));
  const drawTime = Math.max(0.14, time * a.split[1]);
  const aimTime = Math.max(0.06, time - time * a.split[0] - drawTime);
  const zones = (Object.keys(a.aims) as Zone[]).filter((z) => (a.aims[z] ?? 0) > 0);
  return {
    reaction, drawTime, aimTime,
    target: zones.length ? rng.weighted(zones, (z) => a.aims[z] ?? 0) : 'chest',
    error: Math.max(1.5, a.error),
    fakes: a.fakes.filter((f) => f.at > 0.05 && f.at < (a.dirtyAt ?? 0.97)).map((f) => ({ at: Math.min(0.95, f.at), kind: f.kind })).sort((x, y) => x.at - y.at),
    tricks: a.tricks,
    ...(dirty ? { dirtyAt: a.dirtyAt } : {}),
    ...(a.misfire ? { misfire: true } : {}),
    ...(a.banner ? { banner: a.banner } : {}),
  };
}
export const blend = (aims: Partial<Record<Zone, readonly [number, number]>>, k: number): Partial<Record<Zone, number>> =>
  Object.fromEntries(Object.entries(aims).map(([zone, w]) => [zone, lerp(w[0], w[1], k)]));
