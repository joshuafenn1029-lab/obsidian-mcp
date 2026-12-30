// CONTRACT: `BOONS`. What can be found between two rounds of survival. `icon` names the picture the interface draws.
import type { Boon } from '../types/modes';
import type { Wounds } from '../types/duel';
import { NO_WOUNDS } from '../types/duel';

/** Changes to a duel. Numbers called `x...` multiply what the player has, the rest are added or replace. */
export interface Gear {
  xDraw?: number; xSway?: number; xSpread?: number; xFocus?: number; xNerve?: number; xHold?: number;
  toughness?: number; range?: number;
  /** Chest shots that ring instead of kill. */
  armor?: number;
  /** Added to the level of the next man. */
  level?: number;
  /** Paces of the next duel. */
  distance?: number;
  /** Seconds added to the time left for a last shot. */
  grace?: number;
  /** Multiplies the pay. */
  stake?: number;
}

/** What a survivor carries from one round to the next. */
export interface Pack { wounds: Wounds; bullets: number; /** Until the run ends. */ kept: Gear; /** Until the next duel is over. */ next: Gear }

export interface BoonDef extends Boon {
  /** How likely it is to turn up; 0 when it would be useless. */
  weight(pack: Pack): number;
  take(pack: Pack): void;
}

const hurt = (w: Wounds): boolean => w.trauma > 0 || w.stomach + w.armN + w.armF + w.legN + w.legF > 0;
const ease = (w: Wounds, by: number): Wounds => ({ ...w, trauma: Math.max(0, w.trauma - by) });
/** The wound that costs the most in a fight, first. */
const worst = (w: Wounds): keyof Wounds | null => (['stomach', 'armN', 'legN', 'legF', 'armF'] as const).find((k) => w[k] > 0) ?? null;
const mix = (gear: Gear, more: Gear): void => {
  for (const [key, value] of Object.entries(more) as [keyof Gear, number][]) gear[key] = key.startsWith('x') || key === 'stake' ? (gear[key] ?? 1) * value : key === 'distance' ? value : (gear[key] ?? 0) + value;
};
const kept = (gear: Gear) => (p: Pack): void => mix(p.kept, gear);
const next = (gear: Gear) => (p: Pack): void => mix(p.next, gear);

export const BOONS: readonly BoonDef[] = [
  { id: 'bandage', name: 'Clean bandage', text: 'Closes your worst wound.', icon: 'bandage', weight: (p) => (worst(p.wounds) ? 5 : 0),
    take: (p) => { const w = worst(p.wounds); p.wounds = ease(w ? { ...p.wounds, [w]: 0 } : p.wounds, 35); } },
  { id: 'whiskey', name: 'Half a bottle', text: 'Half the pain goes. The barrel wanders a little more next duel.', icon: 'bottle', weight: (p) => (p.wounds.trauma >= 25 ? 4 : 0),
    take: (p) => { p.wounds = { ...p.wounds, trauma: Math.floor(p.wounds.trauma / 2) }; mix(p.next, { xSway: 1.15 }); } },
  { id: 'rounds', name: 'Box of rounds', text: 'Six more bullets. They rattle nicely.', icon: 'bullets', weight: (p) => (p.bullets <= 6 ? 6 : 3), take: (p) => { p.bullets += 6; } },
  { id: 'pocket-rounds', name: 'Loose rounds', text: 'Three bullets, and your nerve steadies sooner next duel.', icon: 'bullets', weight: () => 2, take: (p) => { p.bullets += 3; mix(p.next, { xNerve: 0.7 }); } },
  { id: 'stove-lid', name: 'Stove lid', text: 'Goes under the shirt. Stops one shot to the chest next duel.', icon: 'lid', weight: () => 4, take: next({ armor: 1 }) },
  { id: 'rabbits-foot', name: 'Rabbit’s foot', text: 'The next man slept badly. He is six levels worse than he should be.', icon: 'foot', weight: () => 3, take: next({ level: -6 }) },
  { id: 'coffee', name: 'Black coffee', text: 'Your nerve steadies a fifth sooner for the rest of the run.', icon: 'cup', weight: (p) => (p.kept.xNerve ? 1 : 3), take: kept({ xNerve: 0.8 }) },
  { id: 'gun-oil', name: 'Gun oil', text: 'You draw 7 % faster for the rest of the run.', icon: 'oil', weight: (p) => (p.kept.xDraw ? 1 : 3), take: kept({ xDraw: 0.93 }) },
  { id: 'chalk', name: 'Chalk', text: 'The barrel wanders a tenth less for the rest of the run.', icon: 'chalk', weight: (p) => (p.kept.xSway ? 1 : 3), take: kept({ xSway: 0.9 }) },
  { id: 'spectacles', name: 'Somebody’s spectacles', text: 'Your shot circle is a tenth tighter for the rest of the run.', icon: 'spectacles', weight: (p) => (p.kept.xSpread ? 1 : 3), take: kept({ xSpread: 0.9 }) },
  { id: 'boiled-leather', name: 'Boiled leather', text: 'Wounds that do not kill hurt a seventh less for the rest of the run.', icon: 'leather', weight: (p) => (p.kept.toughness ? 1 : 3), take: kept({ toughness: 0.24 }) },
  { id: 'splint', name: 'Splint and string', text: 'Both arms are good again.', icon: 'splint', weight: (p) => (p.wounds.armN + p.wounds.armF ? 5 : 0), take: (p) => { p.wounds = ease({ ...p.wounds, armN: 0, armF: 0 }, 20); } },
  { id: 'crutch', name: 'Borrowed crutch', text: 'Both legs are good again. Give it back.', icon: 'crutch', weight: (p) => (p.wounds.legN + p.wounds.legF ? 5 : 0), take: (p) => { p.wounds = ease({ ...p.wounds, legN: 0, legF: 0 }, 20); } },
  { id: 'doctor', name: 'An actual doctor', text: 'Everything healed. He takes four bullets for it, and he counts them.', icon: 'doctor', weight: (p) => (hurt(p.wounds) && p.bullets >= 6 ? 3 : 0), take: (p) => { p.wounds = { ...NO_WOUNDS }; p.bullets -= 4; } },
  { id: 'ground', name: 'Pick of the ground', text: 'The next duel is at ten paces.', icon: 'boots', weight: () => 2, take: next({ distance: 10 }) },
  { id: 'side-bet', name: 'Side bet', text: 'The next man is three levels better, and pays double.', icon: 'coins', weight: () => 2, take: next({ level: 3, stake: 2 }) },
  { id: 'stopped-watch', name: 'Stopped watch', text: 'A second and a half more for your last shot, for the rest of the run.', icon: 'watch', weight: (p) => (p.kept.grace ? 0 : 2), take: kept({ grace: 1.5 }) },
  { id: 'back-door', name: 'The key to the back door', text: 'You walk in at your own pace. Your nerve holds half as long again for the rest of the run.', icon: 'key', weight: (p) => (p.kept.xHold ? 0 : 2), take: kept({ xHold: 1.5 }) },
];
export const boonById = (id: string): BoonDef | undefined => BOONS.find((b) => b.id === id);
