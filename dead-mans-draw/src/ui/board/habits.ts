/** What the regulars at the bar will tell you about each kind of gunman, and what to do about it. */
import type { ArchetypeId } from '../../types/common';
export const HABITS: Record<ArchetypeId, { name: string; habit: string; advice: string }> = {
  drunk: { name: 'Drunk', habit: 'Sways. Fires anywhere between at once and never.', advice: 'Wait for the end of the sway.' },
  kid: { name: 'Kid', habit: 'Very quick hands, no aim, rattled by the first shot.', advice: 'Do not panic. Let it miss.' },
  outlaw: { name: 'Outlaw', habit: 'In a hurry. Now and then goes before the signal.', advice: 'Grip early.' },
  gunslinger: { name: 'Gunslinger', habit: 'Quick and clean. Shoots for the body.', advice: 'Be quicker.' },
  showman: { name: 'Showman', habit: 'Twitches, shouts, spins the gun before firing.', advice: 'Do not fall for it. Use the spin.' },
  heavy: { name: 'Heavy', habit: 'Slow, with iron over the chest and a shot that ends arguments.', advice: 'Anywhere but the chest. Or the chest twice.' },
  bountyhunter: { name: 'Bounty hunter', habit: 'Shoots arms and legs, and learns your timing.', advice: 'Finish it in the first exchange.' },
  trickshooter: { name: 'Trick shooter', habit: 'Goes for hats, guns and hands.', advice: 'Seldom kills. You may take your time once.' },
  sheriff: { name: 'Sheriff', habit: 'Never fakes, never early, never misses twice.', advice: 'Honest speed.' },
  gambler: { name: 'Gambler', habit: 'Turns a card before each exchange, and shoots by it.', advice: 'Read the card.' },
  preacher: { name: 'Preacher', habit: 'Slow, calm, terribly accurate. Recites.', advice: 'Be done before the amen.' },
  veteran: { name: 'Veteran', habit: 'Hardly any tell, and hard to rattle.', advice: 'Make no mistakes.' },
  duelist: { name: 'Duelist', habit: 'One perfect first shot. Ordinary after that.', advice: 'Survive the first exchange.' },
  marksman: { name: 'Marksman', habit: 'Deadly far off, clumsy close up.', advice: 'Meet in a narrow street.' },
};
