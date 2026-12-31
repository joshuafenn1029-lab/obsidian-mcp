/** Fourteen trades, fourteen questions. Each mind bends an ordinary day into one that asks the player something else. */
import { clamp, invLerp, lerp } from '../core/math';
import { combatStats } from '../combat/stats';
import { weaponById } from '../content/weapons';
import type { ArchetypeId } from '../types/common';
import type { CombatStats } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';
import { blend, cheat, feint, press, type Act, type Mind, type Moment, type Self } from './mind';
import { errorOf, paceOf, SHEETS, talentOf } from './sheets';

const Word = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** Most people try a feint now and then. It takes some practice before it is worth anything. */
const maybeFeint = (m: Moment, a: Act, eager = 1): void => { if (m.rng.chance((0.04 + m.cunning * 0.4) * eager)) feint(m, a); };

/** Wait for the end of the sway. He may shoot at once, much later, or discover that he never loaded it. */
const drunk: Mind = (m, a) => {
  const { rng } = m;
  // The one empty chamber of the evening, if there is one, was decided at the bar.
  const empty = m.luck.chance(lerp(0.34, 0.1, m.level / 50)) ? m.luck.int(1, 2) : 0;
  if (empty === m.v.exchange) a.misfire = true;
  const mood = rng.next();
  if (mood < 0.16) press(a, 0.58, 1.3);
  else if (mood < lerp(0.34, 0.24, m.level / 50)) press(a, 1.55, 1);
  a.error *= rng.range(0.62, 1.45);
  if (rng.chance(0.5)) feint(m, a, 'step', rng.range(0.2, 0.85));
};

/** Do not panic. He is quicker than you and he knows it, and that is all he knows. */
const kid: Mind = (m, a) => {
  if (m.rng.chance(0.3)) feint(m, a, 'twitch', m.rng.range(0.25, 0.85));
  if (m.landed) { press(a, 0.98, 0.92); a.aims = { ...a.aims, head: (a.aims.head ?? 0) + 2 }; }
  if (m.hurt || (m.v.playerTimes.length > 0 && !m.landed)) {
    press(a, 0.95, 1.28);
    if (m.rng.chance(0.14)) press(a, 1.7, 1);
  }
};

/** Grip early. Now and then he does not wait for the signal, more often when it is not going well. */
const outlaw: Mind = (m, a) => {
  const itch = lerp(0.12, 0.34, m.cunning) * (m.first ? invLerp(2, 14, m.level) * 0.7 : 1) + (m.lead < 0 ? 0.12 : 0);
  if (m.rng.chance(itch * (1 - m.known * 0.3))) cheat(m, a);
  else maybeFeint(m, a, 0.8);
};

/** Be quicker. No tricks, two buttons above the belt, and if you beat him to it he tries harder. */
const gunslinger: Mind = (m, a) => {
  if (m.quickest !== null && m.quickest < a.pace) press(a, 0.95, 1.06);
  maybeFeint(m, a, 0.35);
};

/** Do not fall for it. Once he has seen you jump he cannot stop. The gun is out early and goes round twice before it means anything. */
const showman: Mind = (m, a) => {
  const kinds = m.rng.shuffle(['shout', 'twitch', 'reach'] as const);
  const n = 1 + (m.rng.chance(m.cunning) ? 1 : 0) + (m.v.playerFouls > 0 ? 1 : 0);
  for (let i = 0; i < Math.min(3, n); i++) feint(m, a, kinds[i]);
  // Applause goes to his head.
  if (m.landed) press(a, 1.1, 0.94);
};

/** Anywhere but the chest, or the chest twice. When the plate rings he starts walking into it. */
const heavy: Mind = (m, a) => {
  if (m.hurt) press(a, 0.93, 1);
};

/** Finish it in the first exchange. He is paid for the living too, he watches you once, and after that he is always a little earlier than you. */
const bountyhunter: Mind = (m, a) => {
  if (m.quickest === null) { press(a, 1.08, 1); maybeFeint(m, a, 0.5); }
  else {
    const mark = m.quickest - lerp(0.02, 0.14, m.cunning) * (1 - m.known * 0.4);
    const pace = clamp(mark, a.pace * 0.78, a.pace * 1.12);
    // Time he does not need for running he spends on aiming.
    press(a, pace / a.pace, clamp(1.12 - (pace / a.pace - 0.78) * 0.9, 0.8, 1.12));
    a.spread *= 0.6;
  }
  if (m.v.foe.armN > 0) a.aims = { gunArm: 5, leg: 2 };
};

/** He rarely kills, so you can take your time once. Hats first, then hands. Only blood makes him serious. */
const trickshooter: Mind = (m, a) => {
  if (m.first) a.aims = { hat: lerp(3.5, 0.8, m.level / 50), gun: 1, gunArm: 4, stomach: m.level / 50 };
  else if (m.v.own.trauma > 20 || (m.last && m.lead <= 0)) a.aims = { ...a.aims, hat: 0, chest: 4 };
  else a.aims = { ...a.aims, hat: 0 };
  maybeFeint(m, a, 0.6);
};

/** Honest speed. The same time in every exchange, no feints, never early. He may miss once. He has never missed twice. */
const sheriff: Mind = (m, a) => {
  a.pace *= 1 + m.luck.normal(0, 0.15);
  if (m.landed === false) press(a, 1, 0.42);
};

const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
type Card = 'ace' | 'king' | 'queen' | 'jack' | 'ten' | 'seven' | 'two';
const CARDS: Record<Card, { says: (m: Moment) => string; play: Mind }> = {
  ace: { says: (m) => `${Word(m.he)} wants your head.`, play: (_m, a) => { a.aims = { head: 1 }; press(a, 1.02, 0.85); } },
  king: { says: (m) => `${Word(m.he)} will be quick.`, play: (_m, a) => press(a, 0.82, 1.15) },
  queen: { says: () => 'A steady hand.', play: (_m, a) => press(a, 1.08, 0.6) },
  jack: { says: (m) => `${Word(m.he)} is bluffing.`, play: (m, a) => { feint(m, a, 'reach'); feint(m, a, 'signal', m.rng.range(0.35, 0.7)); } },
  ten: { says: () => 'Nothing special.', play: () => { /* that is the point of a ten */ } },
  seven: { says: () => 'Lucky, for one of you.', play: (m, a) => { if (m.rng.chance(0.5)) press(a, 0.88, 0.6); else press(a, 1.2, 1.7); } },
  two: { says: (m) => `Not ${m.his} night.`, play: (_m, a) => press(a, 1.3, 1.5) },
};
/** Read the card. It is turned where you can see it, and it does not lie. The gambler might, the card does not. */
const gambler: Mind = (m, a) => {
  const deck = m.luck.shuffle<Card>(['ace', 'king', 'queen', 'jack', 'ten', 'seven', 'two']);
  const card = deck[(m.v.exchange - 1) % deck.length] as Card;
  CARDS[card].play(m, a);
  a.tricks.push('card');
  a.banner = `The ${card} of ${m.luck.pick(SUITS)}. ${CARDS[card].says(m)}`;
};

const VERSES = [
  ['“Ashes to ashes.”', '“Dust to dust.”'], ['“Let us bow our heads.”', '“Let us close our eyes.”'], ['“The book is open.”', '“This is your page.”'],
  ['“A time to be born.”', '“A time to die.”'], ['“We are gathered here.”', '“One of us is leaving.”'], ['“First reading.”', '“Second reading.”'],
] as const;
/** Be done before he says amen. Slow, exact, and not to be interrupted. The third verse is the last. */
const preacher: Mind = (m, a) => {
  const verse = m.luck.pick(VERSES);
  a.banner = m.last ? '“Amen.”' : (verse[(m.v.exchange - 1) % 2] as string);
  if (m.last) press(a, 0.84, 0.6);
};

/** No mistakes. He does not race a faster hand, he takes it away; and when you fumble he simply takes aim. */
const veteran: Mind = (m, a) => {
  if (m.fouled) { press(a, 1.05, 0.72); return; }
  if (m.quickest !== null && m.quickest < a.pace - 0.05) { press(a, 0.93, 1.05); a.aims = { gunArm: 3, chest: 2, stomach: 1 }; }
  else if (m.landed === false && !m.hurt) press(a, 1.03, 0.82);
  if (m.level >= 25 && m.rng.chance(0.18)) feint(m, a, 'reach');
};

/** Survive the first exchange. He has practised one shot all his life, and he only has the one. */
const duelist: Mind = (m, a) => {
  if (m.first) { press(a, 0.93, 0.55); a.spread *= 0.6; }
  else press(a, 1.16, 1.5);
};

/** It depends where you met him. Across a gorge he is a surgeon. Across a table he is looking for his glasses. */
const marksman: Mind = (m, a) => {
  const far = invLerp(10, 40, m.v.distance);
  // The street already spreads every shot with distance. For him it does not.
  press(a, lerp(1.17, 0.95, far), lerp(1.75, 0.62, far));
  maybeFeint(m, a, 0.3);
};

const MINDS: Record<ArchetypeId, Mind> = { drunk, kid, outlaw, gunslinger, showman, heavy, bountyhunter, trickshooter, sheriff, gambler, preacher, veteran, duelist, marksman };

/** What his revolver is worth compared with the one the starter carries. */
const PLAIN = combatStats(weaponById('frontier'));

/** An ordinary day of an ordinary person: the sheet of his trade, bent by his own talent and by his gun. */
export function ordinary(e: EnemyProfile, gun: CombatStats): Self {
  const sheet = SHEETS[e.archetype];
  const usual = talentOf(e.archetype, e.level);
  const off = (key: keyof typeof usual): number => clamp(e.skill[key] - usual[key], -0.15, 0.15);
  const pace = paceOf(e.archetype, e.level) * (1 - 0.35 * off('reaction') - 0.3 * off('draw') + 0.1 * off('nerve')) + (gun.drawTime - PLAIN.drawTime) * 0.55;
  const error = errorOf(e.archetype, e.level) * (1 - 1.1 * off('accuracy') - 0.5 * off('steadiness')) * (gun.spread / PLAIN.spread) ** 0.4;
  // The better they are, the harder their timing is to read.
  const spread = sheet.spread * lerp(1, 1.35, (e.level - 1) / 49);
  const aims = blend(sheet.aims, (e.level - 1) / 49);
  return { e, gun, mind: MINDS[e.archetype], day: () => ({ pace, spread, split: sheet.split, error, aims: { ...aims }, fakes: [], tricks: [...e.tricks] }) };
}
