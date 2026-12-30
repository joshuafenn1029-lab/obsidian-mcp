/** What a duel amounted to, said the way contracts, achievements and legends ask about it. */
import { weaponById } from '../content/weapons';
import type { DuelResult } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';
import type { Encounter } from '../types/modes';
import type { Profile } from '../types/profile';
import type { WeaponClass } from '../types/weapons';
import type { Backstage } from './state';

export interface Facts {
  encounter: Encounter;
  result: DuelResult;
  enemy: EnemyProfile;
  win: boolean;
  loss: boolean;
  /** Won, and he is in the ground / has his hands up. */
  killed: boolean;
  alive: boolean;
  /** Won, and every shot fired hit something. */
  clean: boolean;
  /** Won with a single bullet. */
  oneShot: boolean;
  /** Fastest shot that hit, seconds from the signal. */
  shot: number | null;
  /** The shot of the first exchange, if it hit. */
  opener: number | null;
  weaponId: string;
  weaponClass: WeaponClass;
  /** Won against this person for the first time. */
  firstWin: boolean;
  /** Won with a wounded gun arm, on a hurt leg, with a hole in the middle. */
  wrongHand: boolean;
  onOneKnee: boolean;
  gutShot: boolean;
  /** The player's own clock, minutes since midnight. */
  minute: number;
}

export function readDuel(p: Profile, back: Backstage, encounter: Encounter, result: DuelResult, minute: number): Facts {
  const { enemy } = encounter;
  const win = result.outcome === 'win';
  const killed = win && (result.how === 'killed' || result.how === 'bled-out');
  const hits = result.exchanges.filter((x) => x.shotTime !== null && x.zone !== null && x.zone !== 'miss').map((x) => x.shotTime as number);
  const first = result.exchanges[0];
  const w = result.playerWounds;
  return {
    encounter, result, enemy, win, loss: result.outcome === 'loss', killed, alive: win && !killed,
    clean: win && result.shots > 0 && result.hits >= result.shots, oneShot: win && result.shots === 1,
    shot: hits.length ? Math.min(...hits) : null, opener: first && first.shotTime !== null && first.zone !== null && first.zone !== 'miss' ? first.shotTime : null,
    weaponId: p.weapons.equipped, weaponClass: weaponById(p.weapons.equipped).class,
    // Common drifters have no record, only a short memory of who has just been beaten.
    firstWin: win && !(p.registry[enemy.id]?.wins ?? 0) && !back.beaten.includes(enemy.id),
    wrongHand: win && w.armN > 0, onOneKnee: win && w.legN + w.legF > 0, gutShot: win && w.stomach > 0, minute,
  };
}
