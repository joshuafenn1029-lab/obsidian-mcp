/**
 * The music. All of it grows out of four notes, A D E A: a question with no third in it, so nobody can say whether it is sad.
 * Everything lives in D, so a sting may fall on top of any piece.
 */
import { addRing, add, dB, eq, filter, dice, fall, high, hold, line, loudness, low, note, peak, scale, shape, sides, silence, squeeze, limit, sum, wide, convolve } from './dsp.mjs';
import { amp, bell, bowed, brush, choir, drum, HALLS, harmonica, inBox, jawharp, pluck, spring, tack, whistle } from './instruments.mjs';

/**
 * A take with several players. Each has a track of his own; `mix` sets them against each other by how loud they seem, not by numbers
 * that mean nothing. On a ring, what rings on after the last bar is heard in the first.
 */
class Band {
  constructor(length, seed, ring = true) { this.length = length; this.ring = ring; this.random = dice(seed); this.tracks = {}; this.n = 0; }
  /** Nobody plays exactly on the beat; `loose` is how far off, in seconds. */
  play(track, sound, at, vel = 1, loose = 0.007) { (this.ring ? addRing : add)((this.tracks[track] ??= silence(this.length)), sound, Math.max(this.ring ? -9 : 0, at + this.random.bell(loose)), vel * (1 + this.random.bell(0.05))); return this; }
  pluck(track, make, name, at, { vel = 0.7, hold: h, length = 2.4, ...rest } = {}) { return this.play(track, pluck(make, name, { vel: Math.min(1, vel * (1 + this.random.bell(0.08))), hold: h, length: h ? Math.min(length, h + 0.35) : length, seed: ++this.n % 7, ...rest }), at); }
  strum(track, make, names, at, { gap = 0.017, vel = 0.7, up = false, ...rest } = {}) { (up ? [...names].reverse() : names).forEach((n, i) => this.pluck(track, make, n, at + i * gap, { vel: vel * (0.82 + 0.18 * (i / names.length)), ...rest })); return this; }
  /** desk: track -> [loudness in LUFS over its loudest second, pan, reverb send, effect] */
  mix(desk, hall, { wet = -8 } = {}) {
    const out = wide(this.length), send = silence(this.length);
    for (const [name, [lufs, pan, sendTo, fx]] of Object.entries(desk)) {
      let x = this.tracks[name];
      if (!x) continue;
      if (fx) x = fx(x, this.ring);
      scale(x, dB(lufs - loudness(x, { window: 1 })));
      const [l, r] = sides(pan);
      sum(out[0], x, l); sum(out[1], x, r); sum(send, x, sendTo);
    }
    const [a, b] = convolve(send, hall(), this.ring);
    const back = dB(wet);
    sum(out[0], a, back); sum(out[1], b, back);
    squeeze(out, { threshold: -19, ratio: 2.2, attack: 0.02, release: 0.25, ring: this.ring });
    const top = peak(out);
    return limit(high(scale(out, 1 / top), 32, undefined, this.ring), 0.62, { ring: this.ring });
  }
}
const guitar = (x, ring) => high(inBox(x, 'guitar', ring), 75, undefined, ring);
const twang = (dry, ring) => { const x = filter(dry, 'lowshelf', 120, 0.7, -5, ring); const wetted = convolve(x, spring()[0], ring); const y = amp(x, { ring, drive: 1.7 / Math.max(0.2, peak(x)) }); scale(wetted, 0.2 * (peak(y) / (peak(wetted) || 1))); const z = y.slice(); sum(z, low(high(wetted, 200, undefined, ring), 3600, undefined, ring)); return z; };
const upright = (x, ring) => inBox(x, 'upright', ring);
const plain = null;
/** A phone cannot play the bottom of a cello, and a pair of headphones should not have to play too much of it. */
const lean = (x, ring) => eq(x, [['lowshelf', 160, 0.7, -9], ['peak', 700, 0.8, 3]], ring);

/* ------------------------------------------------------------ the menu tune */

/** [bar, beat, beats, note]: the tune as it is whistled, in three. Bars count from 0. */
const HEAD = [[-1, 2, 0.5, 'A5'], [-1, 2.5, 0.5, 'D6'], [0, 0, 1, 'E6'], [0, 1, 2, 'A6'], [1, 0, 1.5, 'G6'], [1, 1.5, 0.5, 'F6'], [1, 2, 1, 'D6'], [2, 0, 2.9, 'E6', 0.9]];
const TAIL_ONE = [[3, 2, 0.5, 'A5'], [3, 2.5, 0.5, 'D6'], [4, 0, 1, 'E6'], [4, 1, 2, 'G6'], [5, 0, 1.5, 'F6'], [5, 1.5, 0.5, 'E6'], [5, 2, 1, 'C6'], [6, 0, 3.8, 'D6', 0.85]];
const TAIL_TWO = [[3, 2, 0.5, 'A5'], [3, 2.5, 0.5, 'D6'], [4, 0, 1, 'E6'], [4, 1, 2, 'A6', 1.05], [5, 0, 1.5, 'C7', 1.1], [5, 1.5, 0.5, 'B6'], [5, 2, 1, 'G6'], [6, 0, 1.5, 'A6'], [6, 1.5, 0.5, 'G6'], [6, 2, 1, 'E6'], [7, 0, 2.7, 'D6', 0.85]];
/** Chords as a hand holds them: bass first. */
const C = {
  Dm: ['D3', 'A3', 'D4', 'F4'], Dsus: ['D3', 'A3', 'D4', 'E4'], G: ['G2', 'B3', 'D4', 'G4'], C: ['C3', 'G3', 'C4', 'E4'], Am: ['A2', 'A3', 'C4', 'E4'], Asus: ['A2', 'A3', 'D4', 'E4'],
  F: ['F2', 'A3', 'C4', 'F4'], CE: ['E2', 'G3', 'C4', 'E4'], Bb: ['Bb2', 'F3', 'Bb3', 'D4'], A7: ['A2', 'G3', 'C#4', 'E4'], Eb: ['Eb3', 'G3', 'Bb3', 'Eb4'], Gm: ['G2', 'G3', 'Bb3', 'D4'], D: ['D3', 'A3', 'D4', 'F#4'], G6: ['G2', 'B3', 'E4', 'G4'],
};
const tune = (parts, beat, from, k = 1, shift = 0) => parts.map(([bar, b, len, n, v = 1]) => [(from + bar) * 3 * beat + b * beat, len * beat * 0.97, shift ? note(n) * 2 ** shift : n, v * k]);
/** A voice whose first note may lie before its section: rendered on its own clock, then laid where it belongs. */
const sing = (b, track, make, notes, vel = 1) => { const at = notes[0][0]; b.play(track, make(notes.map(([t, ...r]) => [t - at, ...r])), at, vel, 0); };

export const MENU = 73.8;
export function menu() {
  const beat = MENU / 36 / 3, bar = beat * 3;
  const b = new Band(MENU, 'menu');
  const song = ['Dm', 'Dsus', 'Dm', 'Dsus', 'Dm', 'G', 'C', 'Asus', 'CE', 'F', 'Dm', 'Asus', 'Dm', 'G', 'C', 'Am', 'Dm', 'G', 'C', 'Dm', 'F', 'C', 'Bb', 'Dm', 'F', 'CE', 'Bb', 'A7', 'Dm', 'G', 'C', 'Am', 'Dm', 'G', 'C', 'Dsus'];
  song.forEach((name, i) => {
    const [bass, x, y, z] = C[name];
    const t = i * bar, k = i < 4 ? 0.72 : i < 20 ? 0.8 : 0.95;
    b.pluck('nylon', 'nylon', bass, t, { vel: 0.8 * k, length: 2.6 });
    // The hand rolls through the chord; every other bar it leaves something out.
    [[x, 0.5], [y, 1], [z, 1.5], [y, 2], [i % 2 ? z : x, 2.5]].forEach(([n, at], j) => { if (!(i % 4 === 3 && j === 4)) b.pluck('nylon', 'nylon', n, t + at * beat, { vel: (0.42 + (j === 2 ? 0.14 : 0)) * k, length: 1.9 }); });
    if (i >= 4) b.play('drum', drum({ hz: 74, vel: 0.8, edge: 0.15, seed: i % 3 }), t, i % 2 ? 0.55 : 0.8);
    if (i >= 12) b.play('drum', drum({ hz: 120, vel: 0.35, edge: 0.9, seed: 4 }), t + 2 * beat, 0.5);
    if (i >= 12) b.play('brush', brush({ length: 0.5, vel: 0.5, seed: i % 4 }), t + beat, 0.7);
    if (i >= 28) b.strum('steel', 'steel', C[name], t + beat, { vel: 0.5, hold: beat * 1.6 });
  });
  sing(b, 'whistle', (n) => whistle(n, 1), tune([...HEAD, ...TAIL_ONE], beat, 4));
  sing(b, 'whistle', (n) => whistle(n, 2), tune([...HEAD, ...TAIL_TWO], beat, 12));
  sing(b, 'whistle', (n) => whistle(n, 3), tune([...HEAD, ...TAIL_TWO], beat, 28, 1.05));
  // Eight bars somebody else has to say something: low, and in no hurry.
  for (const [i, bt, n, len] of [[0, 0, 'A3', 3], [1, 0, 'G3', 2], [1, 2, 'E3', 1], [2, 0, 'F3', 3], [3, 0, 'D3', 2], [3, 2, 'E3', 1], [4, 0, 'F3', 2], [4, 2, 'G3', 1], [5, 0, 'G3', 2], [5, 2, 'C4', 1], [6, 0, 'D4', 1.5], [6, 1.5, 'Bb3', 1.5], [7, 0, 'A3', 1.5], [7, 1.5, 'C#4', 1.5]]) b.pluck('baritone', 'baritone', n, (20 + i) * bar + bt * beat, { vel: 0.85, hold: len * beat * 1.05, length: 3, ...(bt === 0 ? { bend: line([[0, 0.972], [0.07, 1]]) } : {}) });
  for (const i of [0, 2]) b.pluck('baritone', 'baritone', 'D2', i * bar, { vel: 0.8, length: 4 });
  for (const [i, n] of [[4, 'D2'], [12, 'D2'], [28, 'D2'], [35, 'A1']]) b.pluck('baritone', 'baritone', n, i * bar, { vel: 0.7, length: 3 });
  for (const [i, ch] of [[20, ['F2', 'C3', 'A3']], [22, ['Bb2', 'F3', 'D4']], [24, ['F2', 'C3', 'A3']], [26, ['Bb2', 'D3', 'F3']], [27, ['A2', 'E3', 'G3']]]) b.play('choir', choir(ch, (i > 25 ? 1 : 2) * bar + 0.7, { seed: i }), i * bar - 0.15, 1);
  for (const [i, ch] of [[28, ['D3', 'A3']], [30, ['C3', 'G3']], [32, ['D3', 'A3']], [34, ['C3', 'G3']]]) b.play('choir', choir(ch, 2 * bar + 0.7, { seed: i }), i * bar - 0.15, 0.9);
  for (const [i, n] of [[20, 'F2'], [22, 'Bb2'], [24, 'F2'], [26, 'Bb2'], [28, 'D2'], [30, 'C2'], [32, 'D2'], [34, 'C2']]) b.play('cello', bowed([[0, bar * 2, n]], { seed: i, attack: 0.4, release: 0.5 }), i * bar, 1);
  sing(b, 'harp', (n) => harmonica(n, 5), [[22.33 * bar, beat * 0.9, 'D5'], [22.67 * bar, beat * 0.9, 'E5'], [23 * bar, beat * 2.6, 'A4']]);
  sing(b, 'harp', (n) => harmonica(n, 6), [[31.33 * bar, beat * 0.9, 'E5'], [31.67 * bar, beat * 0.9, 'C5'], [32 * bar, bar * 0.95, 'D5'], [33 * bar, bar * 0.95, 'B4'], [34 * bar, bar * 0.95, 'C5'], [35 * bar, bar * 0.8, 'D5']]);
  for (const i of [4, 20, 28]) b.play('bell', bell('D4', { length: 4, vel: 0.7 }), i * bar, 1);
  for (const i of [1, 3, 21, 25]) b.play('jaw', jawharp('D2', { from: 500, over: i % 4 === 1 ? 1700 : 2300, back: 700, seed: i }), i * bar + 2 * beat, 1);
  return b.mix({ nylon: [-20, -0.25, 0.35, guitar], steel: [-26, 0.35, 0.3, guitar], whistle: [-17.5, 0.08, 1, plain], baritone: [-20, 0.28, 0.35, twang], choir: [-25, 0, 0.8, lean], cello: [-25, -0.15, 0.4, lean], harp: [-24, -0.4, 0.8, plain], drum: [-24, 0, 0.4, plain], brush: [-33, 0.3, 0.3, plain], bell: [-29, 0.2, 1, plain], jaw: [-29, -0.35, 0.5, plain] }, HALLS.plain, { wet: -7 });
}

/* ------------------------------------------------------------------ duels */

export const DUEL = 48;
/** Almost nothing. A bow that never lifts, and now and then somebody remembers a note. */
export function duel() {
  const b = new Band(DUEL, 'duel');
  for (let i = 0; i < 4; i++) { b.play('cello', bowed([[0, 13.2, 'D2']], { seed: 20 + i, attack: 2.2, release: 2.4, vibrato: 3 }), i * 12, 1, 0); b.play('cello', bowed([[0, 13.2, i % 2 ? 'G#2' : 'A2']], { seed: 30 + i, attack: 3, release: 3, vibrato: 4 }), i * 12 + 1.5, 0.45, 0); }
  for (const [t, n, v] of [[1.2, 'D3', 0.8], [6.9, 'A3', 0.5], [7.5, 'Eb4', 0.55], [14.3, 'D2', 0.85], [20.1, 'F3', 0.5], [20.8, 'E3', 0.6], [27.6, 'A2', 0.8], [33.2, 'Eb3', 0.6], [34.1, 'D3', 0.7], [41, 'C4', 0.4], [41.9, 'A3', 0.5]]) b.pluck('baritone', 'baritone', n, t, { vel: v, length: 5 });
  b.play('jaw', jawharp('D2', { from: 420, over: 1500, back: 600, length: 1.6, seed: 2 }), 24.2); b.play('bell', bell('D4', { length: 5, vel: 0.5 }), 38.5);
  return b.mix({ cello: [-27, 0, 0.5, lean], baritone: [-21, 0.12, 0.8, twang], jaw: [-31, -0.5, 0.8, plain], bell: [-33, 0.5, 1, plain] }, HALLS.plain, { wet: -5 });
}
/** The same forty-eight seconds with somebody standing right behind you. */
export function duelNear() {
  const b = new Band(DUEL, 'near');
  for (let i = 0; i < 6; i++) for (const [n, p] of [['A4', 1], ['Bb4', 0.8], ['D4', 0.7]]) { const x = bowed([[0, 9, n]], { seed: 40 + i + n.charCodeAt(0), attack: 0.8, release: 1.2, vibrato: 10, body: 'fiddle' }); const r = 11.5 + i * 0.3; b.play('fiddle', shape(x, (t) => 0.55 + 0.45 * Math.sin(t * Math.PI * 2 * r)), i * 8, p, 0); }
  for (let i = 0; i < 96; i++) b.pluck('mute', 'baritone', i % 8 === 7 ? 'Eb2' : 'D2', i * 0.5, { vel: i % 4 ? 0.5 : 0.8, mute: 0.06, length: 0.4 });
  for (let i = 0; i < 24; i++) b.play('drum', drum({ hz: 62, vel: 0.8, edge: 0, seed: i % 3 }), i * 2, 1);
  return b.mix({ fiddle: [-21, 0, 0.5, plain], mute: [-22, 0.2, 0.3, twang], drum: [-24, 0, 0.4, plain] }, HALLS.plain, { wet: -8 });
}

export const BOSS = 51.36;
export function boss() {
  const bar = BOSS / 24, beat = bar / 4, e = beat / 2;
  const b = new Band(BOSS, 'boss');
  const riff = ['D2', 'D2', 'A2', 'D2', 'Eb2', 'D2', 'C2', 'D2'], lift = ['D2', 'D2', 'A2', 'Bb2', 'A2', 'G2', 'F2', 'Eb2'];
  for (let i = 0; i < 24; i++) {
    const t = i * bar, thin = i >= 16 && i < 20;
    (i % 4 === 3 ? lift : riff).forEach((n, j) => { if (!thin || j % 4 === 0) b.pluck('baritone', 'baritone', n, t + j * e, { vel: j % 4 === 0 ? 0.95 : 0.68, hold: e * (j % 4 === 0 ? 1.4 : 0.75) }); });
    // A horse that does not get tired: long, short-short.
    for (let k = 0; k < 4; k++) { const at = t + k * beat; b.play('drum', drum({ hz: 66, vel: 1, edge: 0.1, seed: k }), at, k % 2 ? 0.55 : 0.95); if (!thin) { b.play('drum', drum({ hz: 104, vel: 0.6, edge: 0.6, seed: k + 5 }), at + e, 0.5); b.play('drum', drum({ hz: 104, vel: 0.6, edge: 0.6, seed: k + 6 }), at + e * 1.5, 0.6); } b.play('brush', brush({ length: 0.07, vel: 0.7, seed: k }), at + e, 0.6); if (k % 2) b.play('brush', brush({ length: 0.09, vel: 1, seed: k + 3 }), at, 1); }
    if (i % 4 === 0) { b.play('bell', bell(i % 8 ? 'Eb4' : 'D4', { length: 4 }), t); b.play('choir', choir(i % 8 ? ['Eb2', 'Bb2', 'G3'] : ['D2', 'A2', 'D3'], bar * 2, { mouth: 'ah', rise: 0.15, seed: i }), t); }
    b.play('cello', bowed([[0, bar * 0.98, ['D2', 'D2', 'Eb2', 'C2'][i % 4]], [0, 0.01, 'D2']].slice(0, 1), { seed: i, attack: 0.08 }), t);
    if (i % 2 && i >= 4) b.strum('steel', 'steel', i % 4 === 3 ? ['A2', 'E3', 'Bb3', 'D4'] : ['D3', 'A3', 'D4', 'Eb4'], t + 3 * beat, { vel: 0.8, gap: 0.011, hold: beat * 0.8 });
  }
  const wail = [[0, 0, 3.6, 'A4'], [1, 0, 1, 'Bb4'], [1, 1, 1, 'A4'], [1, 2, 1.8, 'G4'], [2, 0, 3.6, 'A4'], [3, 0, 1.5, 'Eb5'], [3, 1.5, 2.2, 'D5'], [4, 0, 2, 'D5'], [4, 2, 1.8, 'C5'], [5, 0, 1, 'Bb4'], [5, 1, 1, 'A4'], [5, 2, 1.8, 'F4'], [6, 0, 1.5, 'G4'], [6, 1.5, 2.2, 'Eb4'], [7, 0, 3.4, 'D4']];
  sing(b, 'harp', (n) => harmonica(n, 9), wail.map(([i, k, len, n]) => [(8 + i) * bar + k * beat, len * beat, n]));
  // The four notes, with the third of them bent the wrong way.
  sing(b, 'whistle', (n) => whistle(n, 8), [['A5', 0, 1], ['D6', 1, 1], ['Eb6', 2, 1.9], ['A6', 4, 3.6], ['G6', 8, 1.4], ['Eb6', 9.4, 0.6], ['D6', 10, 5]].map(([n, at, len]) => [16 * bar + at * beat, len * beat, n]));
  return b.mix({ baritone: [-17.5, 0.12, 0.25, twang], steel: [-23, -0.4, 0.3, guitar], drum: [-18, 0, 0.3, plain], brush: [-27, 0.35, 0.25, plain], choir: [-23, 0, 0.7, lean], cello: [-23, -0.2, 0.3, lean], bell: [-25, 0.3, 0.9, plain], harp: [-19, -0.25, 0.7, plain], whistle: [-20, 0.1, 1, plain] }, HALLS.plain, { wet: -8 });
}

export const FINAL = 57.6;
/** The tune you have been whistling, from underneath. */
export function final() {
  const bar = FINAL / 20, beat = bar / 3;
  const b = new Band(FINAL, 'final');
  const roots = ['D2', 'Eb2', 'C2', 'D2', 'D2', 'Eb2', 'Bb1', 'A1', 'G2', 'D2', 'Eb2', 'Bb1', 'D2', 'Eb2', 'C2', 'A1', 'D2', 'Eb2', 'A1', 'D2'];
  roots.forEach((n, i) => {
    const t = i * bar, big = i >= 8;
    b.pluck('baritone', 'baritone', n, t, { vel: 0.95, length: 3.2 });
    b.play('drum', drum({ hz: 56, vel: 1, edge: 0, seed: i % 3, length: 1.2 }), t); b.play('drum', drum({ hz: 56, vel: 0.6, edge: 0, seed: 3, length: 1 }), t + 0.24, 0.55);
    if (big) b.play('drum', drum({ hz: 92, vel: 0.7, edge: 0.5, seed: 5 }), t + 2 * beat, 0.6);
    b.play('low', bowed([[0, bar, n]], { seed: 60 + i, attack: 0.25, release: 0.4, vibrato: 6 }), t);
    if (i % 2 === 0) b.play('choir', choir({ D2: ['D2', 'A2', 'D3', 'F3'], Eb2: ['Eb2', 'Bb2', 'G3'], C2: ['C2', 'G2', 'Eb3'], Bb1: ['Bb2', 'D3', 'F3'], A1: ['A2', 'E3', 'G3'], G2: ['G2', 'Bb2', 'D3'] }[n], bar * 2 + 0.6, { mouth: big ? 'ah' : 'oo', seed: i, rise: 0.6 }), t - 0.15);
    if (i % 4 === 0) b.play('bell', bell('D3', { length: 6, church: true, bright: 1.4, t60: 7 }), t);
    [0.5, 1, 1.5, 2, 2.5].forEach((k, j) => b.pluck('nylon', 'nylon', { D2: ['A3', 'D4', 'F4'], Eb2: ['Bb3', 'Eb4', 'G4'], C2: ['G3', 'C4', 'Eb4'], Bb1: ['F3', 'Bb3', 'D4'], A1: ['G3', 'C#4', 'E4'], G2: ['G3', 'Bb3', 'D4'] }[n][[0, 1, 2, 1, 0][j]], t + k * beat, { vel: 0.5, length: 1.7 }));
  });
  const dark = (notes) => notes.map(([i, k, len, n, v]) => [i, k, len, { E6: 'Eb6', B6: 'Bb6' }[n] ?? n, v]);
  sing(b, 'tune', (n) => bowed(n, { seed: 77, vibrato: 24, attack: 0.09, release: 0.2 }), tune(dark([...HEAD, ...TAIL_ONE]), beat, 0, 1, -2).map((n, i) => (i < 2 ? [n[0] + 0, ...n.slice(1)] : n)));
  sing(b, 'tune', (n) => bowed(n, { seed: 78, vibrato: 28, attack: 0.09, release: 0.2 }), tune(dark([...HEAD, ...TAIL_TWO]), beat, 12, 1, -2));
  sing(b, 'whistle', (n) => whistle(n, 12), [[8, 0, 2.8, 'D6'], [9, 0, 1.5, 'F6'], [9, 1.5, 1.4, 'E6'], [10, 0, 2.8, 'Eb6'], [11, 0, 2.6, 'D6']].map(([i, k, len, n]) => [i * bar + k * beat, len * beat, n]));
  return b.mix({ tune: [-17.5, -0.05, 0.6, plain], baritone: [-20, 0.2, 0.4, twang], low: [-22, 0, 0.3, lean], choir: [-21, 0, 0.8, lean], drum: [-18.5, 0, 0.4, plain], bell: [-24, 0.15, 0.8, plain], nylon: [-26, -0.35, 0.4, guitar], whistle: [-21, 0.2, 1, plain] }, HALLS.plain, { wet: -6 });
}

/* ---------------------------------------------------------------- at rest */

export const BOARD = 52;
/** One guitar, one lamp, everybody you ever met on the wall. */
export function board() {
  const bar = BOARD / 20, beat = bar / 3;
  const b = new Band(BOARD, 'board');
  const song = ['Dm', 'Am', 'Bb', 'F', 'Gm', 'Dm', 'Asus', 'A7', 'Dm', 'C', 'G6', 'Bb', 'Dm', 'Am', 'Bb', 'F', 'Gm', 'Asus', 'Dsus', 'Dm'];
  const top = [['A4', 0], ['C5', 0], ['D5', 0], ['A4', 0], ['Bb4', 0], ['A4', 0], ['E4', 0], ['G4', 1], ['F4', 0], ['G4', 0], ['B4', 0], ['D5', 0], ['A4', 0], ['E5', 0], ['D5', 0], ['C5', 0], ['Bb4', 0], ['D5', 0], ['E4', 0], ['D4', 0]];
  song.forEach((name, i) => {
    const [bass, x, y, z] = C[name], t = i * bar;
    b.pluck('nylon', 'nylon', bass, t, { vel: 0.7, length: 2.8 });
    [[x, 0.5], [y, 1], [z, 1.5], [y, 2], [x, 2.5]].forEach(([n, at]) => b.pluck('nylon', 'nylon', n, t + at * beat, { vel: 0.34, length: 2 }));
    b.pluck('lead', 'nylon', top[i][0], t + top[i][1] * beat + 0.02, { vel: 0.72, length: 2.6 });
    if (i % 4 === 1) b.pluck('lead', 'nylon', C[name][3], t + 2 * beat, { vel: 0.5, length: 1.6 });
  });
  sing(b, 'harp', (n) => harmonica(n, 21, { wah: 1 }), [[8, 0, 2.8, 'F4'], [9, 0, 2, 'E4'], [9, 2, 0.9, 'G4'], [10, 0, 2.8, 'B4'], [11, 0, 2.6, 'A4'], [12, 0, 2.6, 'D4']].map(([i, k, len, n]) => [i * bar + k * beat, len * beat, n]));
  for (const [i, n] of [[0, 'D2'], [4, 'G2'], [8, 'D2'], [12, 'D2'], [16, 'G2']]) b.play('cello', bowed([[0, bar * 3.4, n]], { seed: i, attack: 0.9, release: 1.2 }), i * bar, 1);
  return b.mix({ nylon: [-22, -0.2, 0.4, guitar], lead: [-19, 0.12, 0.5, guitar], harp: [-25, -0.35, 0.8, plain], cello: [-29, 0.1, 0.4, lean] }, HALLS.parlour, { wet: -8 });
}
export const MAP = 48;
/** Hooves, a thumb that keeps time, and a tune that is looking out of the window. */
export function map() {
  const bar = MAP / 20, beat = bar / 4;
  const b = new Band(MAP, 'map');
  const song = ['D', 'D', 'G', 'D', 'D', 'C', 'G', 'D', 'Dm', 'F', 'C', 'G', 'Dm', 'F', 'Asus', 'A7', 'D', 'C', 'G', 'D'];
  song.forEach((name, i) => {
    const [bass, x, y, z] = C[name], t = i * bar;
    [bass, x, bass, x].forEach((n, k) => b.pluck('steel', 'steel', n, t + k * beat, { vel: k % 2 ? 0.45 : 0.75, hold: beat * 1.1, mute: 0.6 }));
    [[y, 0.5], [z, 1], [y, 1.5], [z, 2.5], [y, 3], [z, 3.5]].forEach(([n, at]) => b.pluck('steel', 'steel', n, t + at * beat, { vel: 0.5, length: 1.5 }));
    for (let k = 0; k < 4; k++) { b.play('brush', brush({ length: 0.06, vel: 0.7, seed: k }), t + k * beat, k % 2 ? 1 : 0.4); b.play('brush', brush({ length: 0.05, vel: 0.5, seed: k + 4 }), t + (k + 0.5) * beat, 0.35); }
    b.play('drum', drum({ hz: 82, vel: 0.8, edge: 0.2, seed: i % 3 }), t, 0.9); b.play('drum', drum({ hz: 82, vel: 0.7, edge: 0.3, seed: 4 }), t + 2 * beat, 0.6);
  });
  const ride = [[0, 0, 1, 'A4'], [0, 1, 1, 'D5'], [0, 2, 2, 'E5'], [1, 0, 1.5, 'F#5'], [1, 1.5, 0.5, 'E5'], [1, 2, 1.8, 'D5'], [2, 0, 1, 'B4'], [2, 1, 1, 'D5'], [2, 2, 1.8, 'G5'], [3, 0, 3.2, 'F#5'], [4, 0, 1, 'A4'], [4, 1, 1, 'D5'], [4, 2, 1.8, 'E5'], [5, 0, 1.5, 'G5'], [5, 1.5, 0.5, 'E5'], [5, 2, 1.8, 'C5'], [6, 0, 1, 'D5'], [6, 1, 1, 'C5'], [6, 2, 1.8, 'B4'], [7, 0, 3.4, 'A4']];
  sing(b, 'harp', (n) => harmonica(n, 31), ride.map(([i, k, len, n]) => [i * bar + k * beat, len * beat * 0.96, n]));
  sing(b, 'whistle', (n) => whistle(n, 32), [[8, 0, 1, 'A5'], [8, 1, 1, 'D6'], [8, 2, 1.9, 'E6'], [9, 0, 1.5, 'F6'], [9, 1.5, 0.5, 'E6'], [9, 2, 1.8, 'C6'], [10, 0, 1, 'E6'], [10, 1, 1, 'G6'], [10, 2, 1.9, 'E6'], [11, 0, 3.4, 'D6'], [12, 0, 1, 'A5'], [12, 1, 1, 'D6'], [12, 2, 1.9, 'E6'], [13, 0, 1.5, 'A6'], [13, 1.5, 0.5, 'G6'], [13, 2, 1.8, 'F6'], [14, 0, 2, 'E6'], [14, 2, 1.9, 'D6'], [15, 0, 3, 'C#6']].map(([i, k, len, n]) => [i * bar + k * beat, len * beat * 0.97, n]));
  sing(b, 'harp', (n) => harmonica(n, 33), [[16, 0, 1, 'A4'], [16, 1, 1, 'D5'], [16, 2, 1.8, 'E5'], [17, 0, 1.5, 'G5'], [17, 1.5, 0.5, 'E5'], [17, 2, 1.8, 'C5'], [18, 0, 1.9, 'B4'], [18, 2, 1.8, 'G4'], [19, 0, 2.8, 'A4']].map(([i, k, len, n]) => [i * bar + k * beat, len * beat * 0.96, n]));
  for (const [i, n] of [[7, 'D2'], [11, 'G2'], [15, 'A2'], [19, 'D2']]) b.pluck('baritone', 'baritone', n, i * bar, { vel: 0.8, length: 2.6 });
  return b.mix({ steel: [-19, -0.22, 0.3, guitar], harp: [-20, 0.2, 0.7, plain], whistle: [-19.5, 0.05, 0.9, plain], baritone: [-22, 0.3, 0.5, twang], brush: [-28, 0.3, 0.2, plain], drum: [-24, 0, 0.3, plain] }, HALLS.plain, { wet: -9 });
}
export const LAP_OF_HONOUR = 24;
/** The saloon has heard. Nobody has told the piano it is out of tune. */
export function victoryLap(ring = true) {
  const bar = LAP_OF_HONOUR / 12, beat = bar / 4;
  const b = new Band(LAP_OF_HONOUR, 'lap', ring);
  const song = ['D', 'D', 'G', 'D', 'C', 'G', 'D', 'A7', 'D', 'G', 'A7', 'D'];
  song.forEach((name, i) => {
    const [bass, x, y, z] = C[name], t = i * bar;
    b.play('piano', tack(bass, { vel: 0.8, hold: beat * 0.7 }), t); b.play('piano', tack(note(x) / 2, { vel: 0.65, hold: beat * 0.7 }), t + 2 * beat);
    for (const k of [1, 3]) for (const n of [x, y, z]) b.play('piano', tack(n, { vel: 0.5, hold: beat * 0.4 }), t + k * beat, 0.7);
    for (let k = 0; k < 4; k++) b.play('brush', brush({ length: 0.06, vel: 0.7, seed: k }), t + k * beat + (k % 2 ? 0 : beat / 2), k % 2 ? 1 : 0.5);
  });
  const jig = [[0, 0, 'A4'], [0, 0.5, 'D5'], [0, 1, 'E5'], [0, 1.5, 'A5'], [0, 2.5, 'F#5'], [0, 3, 'E5'], [0, 3.5, 'D5'], [1, 0, 'F#5'], [1, 1, 'A5'], [1, 1.5, 'F#5'], [1, 2, 'D5'], [2, 0, 'B4'], [2, 0.5, 'D5'], [2, 1, 'G5'], [2, 1.5, 'B5'], [2, 2.5, 'A5'], [2, 3, 'G5'], [3, 0, 'F#5'], [3, 1, 'D5'], [3, 2, 'A5'], [4, 0, 'G5'], [4, 0.5, 'E5'], [4, 1, 'C5'], [4, 1.5, 'E5'], [4, 2, 'G5'], [4, 3, 'E5'], [5, 0, 'D5'], [5, 0.5, 'B4'], [5, 1, 'G4'], [5, 2, 'B4'], [5, 3, 'D5'], [6, 0, 'A4'], [6, 0.5, 'D5'], [6, 1, 'F#5'], [6, 2, 'A5'], [7, 0, 'G5'], [7, 0.5, 'E5'], [7, 1, 'C#5'], [7, 2, 'A4'], [8, 0, 'A4'], [8, 0.5, 'D5'], [8, 1, 'E5'], [8, 1.5, 'A5'], [8, 2.5, 'F#5'], [8, 3, 'D5'], [9, 0, 'B4'], [9, 1, 'D5'], [9, 2, 'G5'], [10, 0, 'E5'], [10, 1, 'C#5'], [10, 2, 'E5'], [11, 0, 'D5'], [11, 1, 'A4'], [11, 1.5, 'B4'], [11, 2, 'D5']];
  for (const [i, k, n] of jig) { b.play('right', tack(n, { vel: 0.75, hold: beat * 0.9 }), i * bar + k * beat); if (k % 1 === 0) b.play('right', tack(note(n) * 2, { vel: 0.4, hold: beat * 0.6 }), i * bar + k * beat, 0.5); }
  return b.mix({ piano: [-21, -0.2, 0.4, upright], right: [-18, 0.15, 0.4, upright], brush: [-29, 0.3, 0.3, plain] }, HALLS.parlour, { wet: -9 });
}

/* ----------------------------------------------------------------- stings */

const sting = (length, seed, desk, fn, hall = HALLS.plain, wet = -7) => { const b = new Band(length, seed, false); fn(b); return shape(b.mix(desk, hall, { wet }), hold(length, 0.0002, length * 0.25)); };
const DESK = { nylon: [-20, -0.15, 0.4, guitar], steel: [-19, 0.15, 0.4, guitar], whistle: [-18, 0.05, 0.9, plain], baritone: [-18, 0.1, 0.4, twang], bell: [-21, 0.2, 0.8, plain], choir: [-21, 0, 0.7, lean], drum: [-18, 0, 0.4, plain], cello: [-21, -0.1, 0.4, lean], harp: [-20, -0.2, 0.7, plain], jaw: [-24, -0.3, 0.6, plain], tack: [-20, 0.1, 0.4, upright], fiddle: [-22, 0.2, 0.6, plain] };
const four = (b, track, make, at, step, names = ['A4', 'D5', 'E5', 'A5'], vel = 0.8) => names.forEach((n, i) => b.pluck(track, make, n, at + i * step, { vel: vel * (0.85 + i * 0.07), length: i === names.length - 1 ? 3 : 1.4 }));

export const stings = {
  victory: () => sting(4.2, 'victory', DESK, (b) => { b.strum('steel', 'steel', C.D, 0, { vel: 0.95, length: 3 }); b.play('drum', drum({ hz: 74, vel: 1 }), 0); four(b, 'nylon', 'nylon', 0.1, 0.16); sing(b, 'whistle', (n) => whistle(n, 41), [[0.75, 0.3, 'A5'], [1.05, 0.3, 'D6'], [1.35, 0.3, 'E6'], [1.65, 1.5, 'A6']]); b.strum('steel', 'steel', C.G, 1.02, { vel: 0.7, length: 2 }); b.strum('steel', 'steel', C.D, 1.66, { vel: 1, length: 2.6 }); b.play('bell', bell('D5', { length: 2.4 }), 1.66); b.pluck('baritone', 'baritone', 'D2', 1.66, { vel: 0.9, length: 2.5 }); }),
  defeat: () => sting(4.8, 'defeat', DESK, (b) => { ['A2', 'F2', 'E2', 'D2'].forEach((n, i) => b.pluck('baritone', 'baritone', n, i * 0.62, { vel: 0.95 - i * 0.05, length: i === 3 ? 3 : 1.4, bend: line([[0, 1.03], [0.08, 1]]) })); b.play('cello', bowed([[0, 1.8, 'D3'], [1.85, 2.2, 'D2']], { seed: 5, attack: 0.3, release: 0.6 }), 0.05); b.play('drum', drum({ hz: 58, vel: 1, edge: 0, length: 1.3 }), 1.86); b.play('bell', bell('D3', { church: true, length: 2.9, bright: 1.6 }), 1.88); }),
  'draw-game': () => sting(4, 'draw-game', DESK, (b) => { b.strum('nylon', 'nylon', C.Dsus, 0, { gap: 0.09, vel: 0.75, length: 3 }); b.pluck('nylon', 'nylon', 'A4', 0.62, { vel: 0.6, length: 2.6 }); sing(b, 'harp', (n) => harmonica(n, 42), [[0.9, 0.7, 'E5'], [1.6, 1.5, 'D5']]); b.pluck('baritone', 'baritone', 'G2', 1.6, { vel: 0.7, length: 2.3 }); }),
  'boss-intro': () => sting(5, 'boss-intro', DESK, (b) => { for (const [t, v] of [[0, 1], [0.36, 0.6], [0.54, 0.7], [0.9, 1]]) b.play('drum', drum({ hz: 56, vel: v, edge: 0, length: 1.2 }), t, v, 0.002); b.play('choir', choir(['D2', 'A2', 'Eb3', 'A3'], 3.6, { mouth: 'ah', rise: 0.12, fade: 1.6 }), 0.86); for (const n of ['D2', 'A2', 'Eb3']) b.pluck('baritone', 'baritone', n, 0.9, { vel: 1, length: 4 }); b.play('bell', bell('D3', { church: true, length: 4, bright: 1.7 }), 0.9); b.play('cello', bowed([[0, 3, 'D2']], { attack: 0.05, release: 0.8 }), 0.9); sing(b, 'whistle', (n) => whistle(n, 44), [[1.9, 0.32, 'A5'], [2.22, 0.32, 'D6'], [2.54, 0.4, 'Eb6'], [2.94, 1.3, 'A6']]); }),
  'boss-down': () => sting(6, 'boss-down', DESK, (b) => { b.play('drum', drum({ hz: 60, vel: 1, edge: 0 }), 0); b.strum('steel', 'steel', C.Bb, 0, { vel: 0.95, length: 2.4 }); b.strum('steel', 'steel', C.C, 0.9, { vel: 0.95, length: 2.4 }); b.strum('steel', 'steel', C.D, 1.8, { vel: 1, length: 4 }); b.play('choir', choir(['Bb2', 'F3', 'D4'], 1.2, { mouth: 'ah', rise: 0.15, fade: 0.3 }), 0); b.play('choir', choir(['C3', 'G3', 'E4'], 1.2, { mouth: 'ah', rise: 0.15, fade: 0.3 }), 0.9); b.play('choir', choir(['D3', 'A3', 'F#4'], 3.6, { mouth: 'ah', rise: 0.2, fade: 1.6 }), 1.8); sing(b, 'whistle', (n) => whistle(n, 45), [[0, 0.8, 'D6'], [0.9, 0.8, 'E6'], [1.8, 0.45, 'A6'], [2.25, 0.3, 'G6'], [2.55, 1.9, 'A6']]); for (const t of [0, 0.9, 1.8]) b.play('drum', drum({ hz: 66, vel: 1, edge: 0.1 }), t); b.play('bell', bell('D4', { length: 4 }), 1.8); b.pluck('baritone', 'baritone', 'D2', 1.8, { vel: 1, length: 4 }); }),
  'legend-appears': () => sting(5.6, 'legend', DESK, (b) => { b.play('jaw', jawharp('D2', { from: 400, over: 2100, back: 600, length: 1.6 }), 0); sing(b, 'whistle', (n) => whistle(n, 46), [[0.35, 0.6, 'A5'], [0.95, 0.6, 'D6'], [1.55, 0.6, 'E6'], [2.15, 2.1, 'A6']]); b.play('cello', bowed([[0, 4.2, 'D2']], { attack: 1.2, release: 1 }), 0.1); b.play('choir', choir(['D3', 'A3', 'E4'], 3, { rise: 1, fade: 1.4 }), 1.6); b.play('bell', bell('A4', { length: 3.2 }), 2.15); b.strum('nylon', 'nylon', C.Dsus, 2.15, { gap: 0.06, length: 3 }); }),
  'territory-open': () => sting(4.6, 'territory', DESK, (b) => { [['D', 0], ['C', 0.5], ['G', 1], ['D', 1.5]].forEach(([c, t]) => { b.strum('steel', 'steel', C[c], t, { vel: t === 1.5 ? 1 : 0.8, length: t === 1.5 ? 3 : 1 }); b.play('drum', drum({ hz: 76, vel: 0.9 }), t); }); sing(b, 'harp', (n) => harmonica(n, 47), [[0, 0.24, 'A4'], [0.25, 0.24, 'D5'], [0.5, 0.48, 'E5'], [1, 0.48, 'G5'], [1.5, 1.9, 'A5']]); b.play('bell', bell('D4', { length: 3 }), 1.5); }),
  'rank-up': () => sting(3, 'rank', DESK, (b) => { four(b, 'steel', 'steel', 0, 0.12); b.strum('steel', 'steel', C.D, 0.48, { vel: 0.9, length: 2.4 }); b.play('drum', drum({ hz: 80, vel: 1 }), 0.48); b.play('bell', bell('A4', { length: 2 }), 0.48); }),
  achievement: () => sting(2.4, 'achievement', DESK, (b) => { [['A5', 0], ['D6', 0.11], ['E6', 0.22]].forEach(([n, t]) => b.play('tack', tack(n, { vel: 0.8, sour: 5 }), t)); b.pluck('nylon', 'nylon', 'D4', 0.22, { vel: 0.8 }); b.play('bell', bell('D5', { length: 1.8, vel: 0.6 }), 0.24); }, HALLS.parlour),
  unlock: () => sting(2, 'unlock', DESK, (b) => { b.pluck('steel', 'steel', 'D4', 0.02, { vel: 0.8 }); b.pluck('steel', 'steel', 'A4', 0.12, { vel: 0.9 }); }, HALLS.parlour),
  upgrade: () => sting(1.8, 'upgrade', DESK, (b) => { b.pluck('steel', 'steel', 'A3', 0, { vel: 0.8 }); b.pluck('steel', 'steel', 'D4', 0.09, { vel: 0.85 }); b.pluck('steel', 'steel', 'E4', 0.18, { vel: 0.95 }); }, HALLS.parlour),
};
/** One family: the four notes, one more of them each time, and more people who stop talking to listen. */
export const loot = {
  common: () => sting(1.3, 'loot1', DESK, (b) => { b.pluck('nylon', 'nylon', 'A4', 0, { vel: 0.7 }); b.pluck('nylon', 'nylon', 'D4', 0, { vel: 0.5 }); }, HALLS.parlour),
  uncommon: () => sting(1.6, 'loot2', DESK, (b) => { b.pluck('nylon', 'nylon', 'A4', 0, { vel: 0.7 }); b.pluck('nylon', 'nylon', 'D5', 0.13, { vel: 0.85 }); b.pluck('nylon', 'nylon', 'D4', 0.13, { vel: 0.5 }); }, HALLS.parlour),
  rare: () => sting(2.4, 'loot3', DESK, (b) => { four(b, 'steel', 'steel', 0, 0.12, ['A4', 'D5', 'E5']); b.strum('nylon', 'nylon', C.Dsus, 0.24, { vel: 0.7 }); b.play('bell', bell('D5', { length: 1.8, vel: 0.5 }), 0.24); }),
  epic: () => sting(3.4, 'loot4', DESK, (b) => { four(b, 'steel', 'steel', 0, 0.13); b.strum('steel', 'steel', C.G, 0.02, { vel: 0.5, length: 0.6 }); b.strum('steel', 'steel', C.D, 0.39, { vel: 0.9, length: 3 }); b.play('choir', choir(['D3', 'A3', 'F#4'], 2.6, { rise: 0.4, fade: 1.3 }), 0.3); b.play('bell', bell('A4', { length: 2.6 }), 0.39); b.play('drum', drum({ hz: 76, vel: 0.9 }), 0.39); }),
  legendary: () => sting(5.2, 'loot5', DESK, (b) => { b.play('drum', drum({ hz: 60, vel: 1, edge: 0 }), 0); b.pluck('baritone', 'baritone', 'D2', 0, { vel: 1, length: 4 }); sing(b, 'whistle', (n) => whistle(n, 51), [[0.05, 0.26, 'A5'], [0.31, 0.26, 'D6'], [0.57, 0.26, 'E6'], [0.83, 1.9, 'A6']]); four(b, 'steel', 'steel', 0.05, 0.26); b.strum('steel', 'steel', C.D, 0.83, { vel: 1, length: 4 }); b.play('choir', choir(['D3', 'A3', 'D4', 'F#4'], 3.8, { mouth: 'ah', rise: 0.5, fade: 1.8 }), 0.6); b.play('bell', bell('D4', { length: 4 }), 0.83); b.play('bell', bell('A4', { length: 3.5 }), 1.09); b.strum('nylon', 'nylon', ['D4', 'F#4', 'A4', 'D5', 'E5', 'A5'], 1.35, { gap: 0.09, vel: 0.6 }); }),
  boss: () => sting(5.2, 'loot6', DESK, (b) => { b.play('drum', drum({ hz: 52, vel: 1, edge: 0, length: 1.4 }), 0); b.play('bell', bell('D3', { church: true, length: 5, bright: 1.7 }), 0); sing(b, 'whistle', (n) => whistle(n, 52), [[0.3, 0.32, 'A5'], [0.62, 0.32, 'D6'], [0.94, 0.42, 'Eb6'], [1.36, 1.8, 'A6']]); for (const n of ['D2', 'A2']) b.pluck('baritone', 'baritone', n, 0, { vel: 1, length: 4.5 }); b.pluck('baritone', 'baritone', 'Eb3', 0.94, { vel: 0.8, length: 1 }); b.pluck('baritone', 'baritone', 'D3', 1.36, { vel: 0.95, length: 3.5 }); b.play('choir', choir(['D2', 'A2', 'D3', 'F3'], 3.9, { mouth: 'ah', rise: 0.4, fade: 1.8 }), 1.0); b.play('drum', drum({ hz: 52, vel: 1, edge: 0, length: 1.4 }), 1.36); }),
};
