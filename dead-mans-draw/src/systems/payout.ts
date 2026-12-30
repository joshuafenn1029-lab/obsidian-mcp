/** What a won duel pays, line by line, in the order a man would count it out on a table. */
import { payoutBonus } from '../combat';
import { worthOf } from '../content/upgrades';
import { weaponById } from '../content/weapons';
import type { Profile } from '../types/profile';
import type { Facts } from './facts';

export interface Line { label: string; amount: number }

/** `bounty` is the first line, the part that counts as his poster being paid. */
export function payout(p: Profile, f: Facts): { lines: Line[]; bounty: number } {
  if (!f.win || f.encounter.mode === 'practice') return { lines: [], bounty: 0 };
  const { enemy: e, result: r } = f;
  const old = !f.firstWin;
  const bounty = Math.max(1, Math.round((e.bounty * f.encounter.stake) / (old ? 3 : 1)));
  const lines: Line[] = [{ label: old ? 'Bounty, a third for an old face' : e.kind === 'drifter' ? 'Bounty' : 'Bounty, in full', amount: bounty }];
  let style = 0;
  const add = (label: string, share: number, fine = true): void => { const amount = Math.round(bounty * share); if (amount > 0) { lines.push({ label, amount }); if (fine) style += amount; } };
  if (f.alive) add('Brought in alive', 0.25, false);
  if (f.opener !== null && f.opener < 1) add(`First shot in ${f.opener.toFixed(2)} s`, 0.1);
  if (r.untouched) add('Not a scratch', 0.1);
  if (f.oneShot) add('One bullet', 0.1);
  if (r.hatShot) add('Shot the hat off', 0.05);
  if (r.disarmed) add('Disarmed', 0.05);
  if (r.distance >= 30) add(`From ${Math.round(r.distance)} paces`, r.distance >= 45 ? 0.15 : 0.1);
  if (p.stats.streak > 1) add(`${p.stats.streak} in a row`, Math.min(0.5, (p.stats.streak - 1) * 0.05), false);
  const { passive } = weaponById(f.weaponId);
  const bonus = payoutBonus(passive.id, r);
  const extra = Math.round(bounty * (bonus.bounty - 1) + style * (bonus.style - 1));
  if (extra > 0) lines.push({ label: passive.name, amount: extra });
  add('Silver tongue', worthOf('silver-tongue', p.upgrades), false);
  return { lines, bounty };
}
