// CONTRACT: every sound the game can ask for. The audio engineer makes them all and may add more; everybody else only uses these names.
import type { SignalId } from '../types/common';
import type { WeaponDef } from '../types/weapons';

export type Voice = WeaponDef['voice'];
/** What a place does with a bang. The runtime adds it to every shot by itself. */
export type Answer = 'room' | 'street' | 'canyon' | 'quarry' | 'forest' | 'open';
export type Cue =
  | `shot.${Voice}` | `cock.${Voice}`
  | 'draw' | 'holster' | 'grip' | 'click' | 'gun-drop' | 'gun-spin' | 'reload-round' | 'cylinder-spin' | 'cylinder-close'
  | 'hit.flesh' | 'hit.head' | 'hit.bone' | 'hit.armor' | 'hit.gun' | 'hit.hat' | 'whizz' | 'ricochet' | 'hit.wood' | 'hit.dirt' | 'hit.glass' | 'hit.metal'
  | 'body-fall' | 'knee' | 'grunt.male' | 'grunt.female' | 'death.male' | 'death.female' | 'step' | 'spur' | 'cloth'
  | `signal.${SignalId}` | 'signal.dirty' | 'foul' | 'heartbeat' | 'nerve-steady' | 'nerve-shake' | 'tension' | 'slowmo-in' | 'slowmo-out' | 'panel'
  | 'ui.tap' | 'ui.back' | 'ui.open' | 'ui.equip' | 'ui.deny' | 'ui.tab' | 'ui.paper' | 'ui.page' | 'ui.pin' | 'ui.toggle'
  | 'stamp' | 'poster-unroll' | 'coin' | 'coins' | 'buy' | 'upgrade' | 'unlock' | 'loot.common' | 'loot.uncommon' | 'loot.rare' | 'loot.epic' | 'loot.legendary' | 'loot.boss'
  | 'victory' | 'defeat' | 'draw-game' | 'boss-intro' | 'boss-down' | 'legend-appears' | 'territory-open' | 'rank-up' | 'achievement'
  | 'bottle-break' | 'can-hit' | 'target-ding' | 'coin-flip' | 'tick'
  | 'hat-land' | 'thud' | 'step.boards' | 'after-ring' | 'triangle' | 'breath' | `eve.${SignalId}` | `answer.${Answer}`
  | 'trick.sand' | 'trick.glint' | 'trick.dark' | 'trick.rope' | 'trick.card' | 'crow' | 'horse' | 'coyote' | 'owl' | 'wind-gust' | 'train-pass' | 'thunder-far' | 'laugh';

export type AmbienceId = 'town' | 'saloon' | 'desert' | 'forest' | 'ghost' | 'railroad' | 'ranch' | 'mine' | 'grave' | 'night';
/** `duel` is mostly silence: it follows `setTension`. */
export type MusicId = 'menu' | 'duel' | 'boss' | 'final' | 'victory-lap' | 'board' | 'map';
