// CONTRACT: `ACHIEVEMENTS`. Small things worth a nod. `count` reads the saved game; `moment` is asked right after a duel and only once has to be true.
import { bossesBeaten, legendsBeaten, outlawsBeaten } from '../systems/counts';
import type { Facts } from '../systems/facts';
import type { Profile } from '../types/profile';
import { itemById } from './items';
import { UPGRADES } from './upgrades';
import { SKINS, WEAPONS } from './weapons';

export interface AchievementDef {
  id: string;
  name: string;
  text: string;
  /** Not shown until it has happened. */
  secret?: boolean;
  goal: number;
  count?(p: Profile): number;
  moment?(f: Facts, p: Profile): boolean;
  /** Something to pin on. */
  prize?: string;
}

const counted = (id: string, name: string, text: string, goal: number, count: (p: Profile) => number, extra: Partial<AchievementDef> = {}): AchievementDef => ({ id, name, text, goal, count, ...extra });
const once = (id: string, name: string, text: string, moment: (f: Facts, p: Profile) => boolean, extra: Partial<AchievementDef> = {}): AchievementDef => ({ id, name, text, goal: 1, moment, ...extra });
const wearing = (p: Profile): number => p.owned.length;
const beat = (id: string) => (f: Facts): boolean => f.win && f.enemy.bossId === id;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  counted('first-win', 'Still standing', 'Win a duel.', 1, (p) => p.stats.wins),
  counted('ten-wins', 'The barber knows your hat', 'Win ten duels.', 10, (p) => p.stats.wins),
  counted('hundred-wins', 'The barber has moved', 'Win a hundred duels.', 100, (p) => p.stats.wins),
  counted('head', 'Above the eyebrows', 'Land a head shot.', 1, (p) => p.stats.headshots),
  counted('heads', 'What size is your hat', 'Land twenty-five head shots.', 25, (p) => p.stats.headshots),
  counted('hat', 'Good day to you', 'Shoot a hat off.', 1, (p) => p.stats.hatsShot),
  counted('hats', 'Haberdasher', 'Shoot ten hats off.', 10, (p) => p.stats.hatsShot),
  counted('disarm', 'You dropped this', 'Take a man’s gun out of the fight without killing him.', 1, (p) => p.stats.disarms),
  counted('disarms', 'Please leave it at the door', 'Disarm twenty outlaws.', 20, (p) => p.stats.disarms),
  counted('alive', 'Come quietly', 'Bring somebody in alive.', 1, (p) => p.stats.spared),
  counted('alive-many', 'The jail is full', 'Bring in twenty-five alive.', 25, (p) => p.stats.spared),
  counted('untouched', 'Good laundry', 'Win ten duels without a scratch.', 10, (p) => p.stats.untouched),
  counted('streak', 'Next', 'Win five in a row.', 5, (p) => p.stats.bestStreak),
  counted('streak-long', 'Nobody wants to be next', 'Win fifteen in a row.', 15, (p) => p.stats.bestStreak),
  once('one-bullet', 'Thrift', 'Win a duel with a single bullet.', (f) => f.oneShot),
  once('fast', 'Before the echo', 'Hit somebody within 0.85 seconds of the signal and win.', (f) => f.win && f.shot !== null && f.shot <= 0.85),
  once('faster', 'Before the bell', 'Hit somebody within 0.60 seconds of the signal and win.', (f) => f.win && f.shot !== null && f.shot <= 0.6),
  counted('far', 'Was that you', 'Win a duel at forty paces or more.', 40, (p) => p.stats.longestWin),
  once('near', 'He had onions for lunch', 'Win a duel at eight paces.', (f) => f.win && f.result.distance <= 8.5),
  once('gut', 'That was a good shirt', 'Win with a hole in your stomach.', (f) => f.gutShot),
  once('left', 'The other hand', 'Win after your gun arm has been hit.', (f) => f.wrongHand),
  once('knee', 'From down here', 'Win on one knee.', (f) => f.onOneKnee),
  once('last-bullet', 'It is always the last one', 'Win in the third exchange, with your last bullet.', (f) => f.win && f.result.exchanges.length === 3 && f.result.bulletsLeft === 0),
  once('jumpy', 'Too soon, too soon, just right', 'Win a duel after jumping the signal twice.', (f) => f.win && f.result.fouls >= 2, { secret: true }),
  counted('dead-mans-draw', 'So that is what it is called', 'Kill each other. Get up. Never speak of it.', 1, (p) => p.stats.deadMansDraws, { secret: true }),
  once('midnight', 'Go to bed', 'Win a duel in the first hour after midnight, by your own clock.', (f) => f.win && f.minute < 60, { secret: true }),
  once('stubborn', 'Conspicuous stubbornness', 'Lose twenty-five duels, then win one.', (f, p) => f.win && p.stats.losses >= 25, { prize: 'chest.medal-valor' }),
  once('settled', 'Settled', 'Beat somebody who has beaten you.', (f, p) => f.win && (p.registry[f.enemy.id]?.losses ?? 0) > 0),
  once('personal', 'It is personal now', 'Beat the same outlaw three times.', (f, p) => f.win && (p.registry[f.enemy.id]?.wins ?? 0) >= 3),

  once('jackal', 'Bad dog', 'Beat the Black Jackal.', beat('black-jackal')),
  once('ma', 'Yes, Ma’am', 'Bring Ma Calloway in alive.', (f) => beat('ma-calloway')(f) && f.alive),
  once('sheriff', 'Contempt of court', 'Beat the Iron Sheriff.', beat('iron-sheriff')),
  once('undertaker', 'He measured wrong', 'Beat the Undertaker.', beat('undertaker')),
  once('reckoning', 'You, only slower', 'Beat the Last Reckoning.', beat('last-reckoning')),
  once('boss-clean', 'Is that all', 'Beat a boss without a scratch.', (f) => f.win && f.enemy.kind === 'boss' && f.result.untouched),
  once('as-you-came', 'As you came', 'Beat a boss with the gun and the clothes you arrived in.', (f, p) => f.win && f.enemy.kind === 'boss' && f.weaponId === 'frontier' && Object.values(p.appearance.items).every((id) => itemById(id ?? '')?.source === 'start'), { secret: true }),
  counted('bosses', 'Vacancies', 'Beat five bosses.', 5, bossesBeaten),
  counted('legend', 'The songs need a new verse', 'Beat a legendary outlaw.', 1, legendsBeaten),
  counted('wall', 'Half a wall', 'Beat forty different outlaws off the wall.', 40, outlawsBeaten),

  counted('clothes', 'More hats than heads', 'Own sixty things to wear.', 60, wearing),
  counted('trunk', 'A second trunk', 'Own a hundred and twenty things to wear.', 120, wearing),
  counted('guns', 'Armed, broadly', 'Own eight revolvers.', 8, (p) => p.weapons.owned.length),
  counted('cupboard', 'The cupboard is full', 'Own every revolver there is.', WEAPONS.length, (p) => p.weapons.owned.length),
  counted('finishes', 'Vain', 'Own six finishes.', Math.min(6, SKINS.length), (p) => p.skins.length),
  counted('purse', 'Heavy pockets', 'Hold five thousand coins at once.', 5000, (p) => p.coins),
  counted('trained', 'Nothing left to learn here', 'Train one skill all the way.', 1, (p) => UPGRADES.filter((u) => (p.upgrades[u.id] ?? 0) >= u.costs.length).length),
  counted('trained-all', 'Nothing left to learn anywhere', 'Train every skill all the way.', UPGRADES.length, (p) => UPGRADES.filter((u) => (p.upgrades[u.id] ?? 0) >= u.costs.length).length),
  counted('contract', 'Odd jobs', 'Finish a contract.', 1, (p) => p.stats.contractsDone),
  counted('contracts', 'Steady work', 'Finish fifteen contracts.', 15, (p) => p.stats.contractsDone),

  counted('endless', 'They kept coming', 'Win ten in one endless run.', 10, (p) => p.bests.endless?.wins ?? 0),
  counted('survival', 'Mostly bandage', 'Reach round eight of survival.', 8, (p) => p.bests.survival?.round ?? 0),
  counted('distance', 'Postal delivery', 'Win at fifty paces or more in the Long Walk.', 50, (p) => p.bests.distance?.paces ?? 0),
  counted('closerange', 'Five men, one watch', 'Beat all five in Spitting Distance.', 5, (p) => p.bests.closerange?.wins ?? 0),
  counted('bossrush', 'Reunion', 'Beat five bosses in one rush.', 5, (p) => p.bests.bossrush?.bosses ?? 0),
  counted('gallery', 'Sorry about the bottles', 'Take gold at the Shooting Gallery.', 3, (p) => p.bests.accuracy?.medal ?? 0),
  counted('drill', 'Faster than manners', 'Take gold in the Quick-Draw Drill.', 3, (p) => p.bests.quickdraw?.medal ?? 0),
];
export const achievementById = (id: string): AchievementDef | undefined => ACHIEVEMENTS.find((a) => a.id === id);
