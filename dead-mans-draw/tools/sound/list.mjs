/**
 * Every file the game ships: who makes it, which cue it answers to, how loud it stands in the mix, and where it lives.
 *
 * `loud` is how loud it should seem next to everything else (LUFS over its loudest fifth of a second, half of the judgement made
 * through a phone's speaker). The files themselves are all near full scale; the difference becomes the `gain` in the bank.
 * Folders: core (installed first: the menu's taps and everything a duel needs), more, world (places), music.
 */
import * as flesh from './flesh.mjs';
import * as guns from './guns.mjs';

const sounds = [];
/** One cue, one or more takes of it. */
function cue(name, takes, spec) {
  const list = Array.isArray(takes) ? takes : [takes];
  list.forEach((make, i) => sounds.push({ name: list.length > 1 ? `${name}-${i + 1}` : name, cue: name, make, folder: 'more', rate: 48000, q: 5, ...spec }));
}
const takes = (n, make) => Array.from({ length: n }, (_, i) => () => make(i + 1));

/* the iron */
for (const v of guns.VOICE_IDS) {
  cue(`shot.${v}`, takes(3, (n) => guns.shot(v, n)), { folder: 'core', loud: { standard: -10, heavy: -9, light: -11, crisp: -10, thunder: -8, grave: -10.5, silver: -10.5 }[v], q: 2, top: 0.98 });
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
cue('step.boards', takes(3, (n) => flesh.step(n, 'boards')), { folder: 'core', loud: -27 });
cue('spur', takes(3, flesh.spur), { folder: 'core', loud: -34 });
cue('cloth', takes(3, flesh.cloth), { folder: 'core', loud: -34 });
cue('after-ring', flesh.afterRing, { folder: 'core', loud: -33 });
cue('bottle-break', takes(3, flesh.bottle), { loud: -17 });
cue('can-hit', takes(2, flesh.can), { loud: -18 });
cue('target-ding', flesh.ding, { loud: -18 });

export const SOUNDS = sounds;
