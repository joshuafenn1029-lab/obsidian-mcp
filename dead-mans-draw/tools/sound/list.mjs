/**
 * Every file the game ships: who makes it, which cue it answers to, how loud it stands in the mix, and where it lives.
 *
 * `loud` is how loud it should seem next to everything else (LUFS over its loudest fifth of a second, half of the judgement made
 * through a phone's speaker). The files themselves are all near full scale; the difference becomes the `gain` in the bank.
 * Folders: core (installed first: the menu's taps and everything a duel needs), more, world (places), music.
 */
import * as flesh from './flesh.mjs';
import * as guns from './guns.mjs';
import * as moments from './moments.mjs';
import * as music from './music.mjs';
import * as parlour from './parlour.mjs';
import * as voice from './voice.mjs';
import { place, places, ROUND } from './world.mjs';

const sounds = [];
/** One cue, one or more takes of it. */
function cue(name, takes, spec) {
  const list = Array.isArray(takes) ? takes : [takes];
  list.forEach((make, i) => sounds.push({ name: list.length > 1 ? `${name}-${i + 1}` : name, cue: name, make, folder: 'more', rate: 48000, q: 5, ...spec }));
}
const takes = (n, make) => Array.from({ length: n }, (_, i) => () => make(i + 1));

/* the iron */
for (const v of guns.VOICE_IDS) {
  cue(`shot.${v}`, takes(3, (n) => guns.shot(v, n)), { folder: 'core', loud: { standard: -10, heavy: -9, light: -11, crisp: -10, thunder: -8, grave: -10.5, silver: -10.5 }[v], q: 3, top: 0.98 });
  cue(`cock.${v}`, () => guns.cock(v), { folder: 'core', loud: -24, q: 5 });
}
for (const p of guns.PLACE_IDS) cue(`answer.${p}`, () => guns.answer(p), { folder: p === 'street' || p === 'room' ? 'core' : 'world', loud: { room: -16, street: -18, canyon: -17.5, quarry: -17.5, forest: -18.5, open: -21 }[p], rate: 32000, q: 5 });
cue('draw', takes(2, guns.draw), { folder: 'core', loud: -25 });
cue('holster', guns.holster, { folder: 'core', loud: -28 });
cue('grip', guns.grip, { folder: 'core', loud: -29 });
cue('click', guns.dryClick, { folder: 'core', loud: -20 });
cue('gun-drop', takes(2, guns.gunDrop), { folder: 'core', loud: -22 });
cue('gun-spin', guns.gunSpin, { loud: -26 });
cue('reload-round', takes(3, guns.reloadRound), { loud: -25 });
cue('cylinder-spin', guns.cylinderSpin, { loud: -26 });
cue('cylinder-close', guns.cylinderClose, { loud: -23 });

/* what it hits */
cue('hit.flesh', takes(3, flesh.flesh), { folder: 'core', loud: -15 });
cue('hit.head', takes(2, flesh.head), { folder: 'core', loud: -14 });
cue('hit.bone', flesh.bone, { folder: 'core', loud: -16 });
cue('hit.armor', takes(2, flesh.armor), { folder: 'core', loud: -13.5 });
cue('hit.gun', flesh.hitGun, { folder: 'core', loud: -14 });
cue('hit.hat', flesh.hat, { folder: 'core', loud: -18 });
cue('hat-land', flesh.hatLands, { folder: 'core', loud: -29 });
cue('whizz', takes(3, flesh.whizz), { folder: 'core', loud: -15 });
cue('ricochet', takes(3, flesh.ricochet), { folder: 'core', loud: -18.5 });
cue('hit.wood', takes(2, flesh.wood), { folder: 'core', loud: -17 });
cue('hit.dirt', takes(2, flesh.dirt), { folder: 'core', loud: -19 });
cue('hit.glass', takes(2, (n) => flesh.glass(n)), { folder: 'core', loud: -17 });
cue('hit.metal', flesh.metal, { folder: 'core', loud: -17 });
cue('body-fall', takes(2, flesh.bodyFall), { folder: 'core', loud: -17.5 });
cue('thud', takes(2, flesh.thudSmall), { folder: 'core', loud: -25 });
cue('knee', flesh.knee, { folder: 'core', loud: -21 });
cue('step', takes(4, (n) => flesh.step(n)), { folder: 'core', loud: -28 });
cue('step.boards', takes(3, (n) => flesh.step(n, 'boards')), { loud: -27 });
cue('spur', takes(3, flesh.spur), { folder: 'core', loud: -34 });
cue('cloth', takes(3, flesh.cloth), { folder: 'core', loud: -34 });
cue('after-ring', flesh.afterRing, { folder: 'core', loud: -33 });
cue('bottle-break', takes(3, flesh.bottle), { loud: -17 });
cue('can-hit', takes(2, flesh.can), { loud: -18 });
cue('target-ding', flesh.ding, { loud: -18 });

/* who it hits */
for (const who of ['male', 'female']) {
  cue(`grunt.${who}`, takes(3, (n) => voice.grunt(who, n)), { folder: 'core', loud: -20 });
  cue(`death.${who}`, takes(2, (n) => voice.lastBreath(who, n)), { folder: 'core', loud: -20.5 });
}
cue('breath', takes(3, voice.breath), { folder: 'core', loud: -31, rate: 32000 });
cue('laugh', voice.laugh, { loud: -22 });

/* the moment itself */
for (const id of Object.keys(moments.signals)) {
  const first = id === 'bell' ? 'core' : 'world';
  cue(`signal.${id}`, moments.signals[id], { folder: first, loud: { thunder: -12, steam: -14, whistle: -14 }[id] ?? -13, q: 5, tail: 0.5, floor: -50 });
  cue(`eve.${id}`, () => moments.eve(id), { folder: first, loud: -31 });
}
cue('signal.dirty', moments.dirty, { folder: 'core', loud: -13 });
cue('triangle', moments.triangle, { folder: 'world', loud: -20 });
cue('foul', moments.foul, { folder: 'core', loud: -18 });
cue('heartbeat', moments.heartbeat, { folder: 'core', loud: -23, rate: 24000 });
cue('nerve-steady', moments.nerveSteady, { folder: 'core', loud: -29 });
cue('nerve-shake', moments.nerveShake, { folder: 'core', loud: -28 });
cue('tension', moments.tension, { folder: 'core', loud: -25, rate: 32000, q: 6 });
cue('slowmo-in', moments.slowIn, { folder: 'core', loud: -19 });
cue('slowmo-out', moments.slowOut, { folder: 'core', loud: -23 });
cue('panel', moments.panel, { folder: 'core', loud: -10.5, q: 6, tail: 0.6 });
for (const id of Object.keys(moments.tricks)) cue(`trick.${id}`, () => moments.trick(id), { loud: { sand: -19, glint: -24, dark: -18, rope: -18, card: -22 }[id] });

/* under the thumb */
for (const id of Object.keys(parlour.ui)) cue(`ui.${id}`, parlour.ui[id], { folder: 'core', loud: { deny: -25, equip: -26, open: -26, pin: -26, paper: -30, page: -29 }[id] ?? -28 });
cue('stamp', parlour.stamp, { loud: -13 });
cue('poster-unroll', parlour.unroll, { loud: -27 });
cue('coin', takes(3, parlour.coin), { loud: -27 });
cue('coins', parlour.coins, { loud: -23 });
cue('buy', parlour.buy, { loud: -21 });
cue('coin-flip', parlour.flip, { loud: -25 });
cue('tick', parlour.tick, { loud: -30 });

/* told in notes */
for (const id of Object.keys(music.stings)) cue(id, music.stings[id], { loud: { unlock: -22, upgrade: -21, achievement: -20, 'rank-up': -19, 'boss-intro': -15, 'boss-down': -15.5 }[id] ?? -17.5, window: 0.8, rate: 44100, q: 5, tail: 0.6, floor: -52 });
for (const id of Object.keys(music.loot)) cue(`loot.${id}`, music.loot[id], { loud: { common: -23, uncommon: -22, rare: -20, epic: -18.5, legendary: -16.5, boss: -16 }[id], window: 0.6, rate: 44100, q: 5, tail: 0.6, floor: -52 });

/* what happens by itself */
cue('crow', voice.crow, { loud: -26 });
cue('horse', voice.horse, { loud: -25 });
cue('coyote', voice.coyote, { loud: -28, rate: 32000 });
cue('owl', voice.owl, { loud: -29, rate: 24000 });
cue('wind-gust', moments.gust, { loud: -29, rate: 24000, q: 6 });
cue('train-pass', moments.trainPass, { loud: -27, rate: 24000, q: 6 });
cue('thunder-far', moments.farThunder, { loud: -28, rate: 24000, q: 6 });

/* places and pieces */
for (const id of Object.keys(places)) cue(`ambience.${id}`, () => place(id), { folder: 'world', loop: ROUND, loud: { desert: -31, night: -32, forest: -30, grave: -31 }[id] ?? -28.5, rate: 32000, kbps: 64 });
const piece = (name, make, loop, loud, kbps = 88) => cue(`music.${name}`, make, { folder: 'music', loop, loud, rate: 32000, kbps });
piece('menu', music.menu, music.MENU, -18);
piece('duel', music.duel, music.DUEL, -28, 64);
piece('duel-near', music.duelNear, music.DUEL, -23, 64);
piece('boss', music.boss, music.BOSS, -17.5);
piece('final', music.final, music.FINAL, -17.5);
piece('board', music.board, music.BOARD, -21, 80);
piece('map', music.map, music.MAP, -19);
piece('victory-lap', music.victoryLap, music.LAP_OF_HONOUR, -18.5, 80);

export const SOUNDS = sounds;
