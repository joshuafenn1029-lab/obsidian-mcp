/**
 * What each trick does to the duel. Those with a number here change aim or timing and are applied by the simulation; the rest only reach
 * the player's eyes and ears, and the scene, the effects and the audio show them.
 *
 * | trick       | in the simulation                                                                 | event                          |
 * |-------------|-----------------------------------------------------------------------------------|--------------------------------|
 * | sand        | the circle opens wider and closes slower                                          | 'trick' together with 'signal' |
 * | glint       | the settled circle stays a quarter wider                                          | 'trick' as the exchange starts |
 * | rope        | once, a moment after the gun is level: drags the sights down and opens the circle | 'trick' when it lands          |
 * | mirror      | he moves when you move, or on his own clock if that is sooner                     | 'trick' as the exchange starts |
 * | fake-signal | a false signal during the wait, unless the plan already has one                   | none: it is a 'fake'           |
 * | dark        | nothing: the lamps go out                                                         | 'trick' as the exchange starts |
 * | smoke       | nothing: something drifts between you                                             | 'trick' as the exchange starts |
 * | card        | nothing: the plan itself has already changed, the banner says how                 | 'trick' as the exchange starts |
 * | heartbeat   | nothing: your own heart is louder than the signal                                 | 'trick' as the exchange starts |
 */
import type { TrickId } from '../types/duel';

export const SAND = { open: 1.45, close: 1.4 };
export const GLINT = 1.25;
/** Seconds after the gun is level, how far down it drags, how much of that to the side, and what it adds to the circle. */
export const ROPE = { after: [0.45, 0.85], drag: [55, 95], aside: 0.6, open: 0.4 } as const;
/** Seconds he needs to see that you moved. */
export const MIRROR = 0.07;
/** Where in the wait a false signal falls. */
export const FALSE_SIGNAL = [0.35, 0.7] as const;

/** Announced the moment the exchange starts. Sand and rope arrive when they are thrown, a false signal must not be announced at all. */
export const announced = (trick: TrickId): boolean => trick !== 'sand' && trick !== 'rope' && trick !== 'fake-signal';

/** How much worse somebody sees. For bots only: a person simply has to look harder. */
export const EYES: Partial<Record<TrickId, number>> = { dark: 1.6, smoke: 1.35, glint: 1.2 };
