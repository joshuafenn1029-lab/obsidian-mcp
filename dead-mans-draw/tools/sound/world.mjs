/** Ten places as rings: nothing in them ever begins or ends, and none of them holds anything like its own signal. */
import { add, addRing, band, creak, dice, drift, high, hump, level, line, low, mono, noise, press, put, RATE, reson, scatter, sec, shape, silence, smooth, space, struck, sum, sweep, swell, TAU, thump, tone, vary, wide, convolve } from './dsp.mjs';
import { step } from './flesh.mjs';
import { leather } from './guns.mjs';
import { tack, inBox } from './instruments.mjs';
import { throat } from './voice.mjs';

export const ROUND = 28;
const at = (track) => (t) => track[((Math.round(t * RATE) % track.length) + track.length) % track.length];
/** A moving filter on a ring: it starts a second early, so that it is already moving when the loop begins. */
function sweepRing(x, kind, f, q) {
  const lead = RATE;
  const long = new Float64Array(x.length + lead);
  long.set(x.subarray(x.length - lead)); long.set(x, lead);
  return sweep(long, kind, (t) => f(t - 1), q).slice(lead);
}
/** Air. `force` 0-1, `howl` how much it finds something to whistle on, `body` its middle pitch. */
function wind(random, { force = 0.5, howl = 0.2, body = 420, hiss = 0.2, speed = 0.22 } = {}) {
  const out = wide(ROUND);
  const push = drift(ROUND, random, speed), flutter = drift(ROUND, random, 1.6);
  const blow = (t) => Math.max(0.24, 0.52 + 0.27 * at(push)(t) + 0.1 * at(flutter)(t));
  for (const c of [0, 1]) {
    const n = noise(ROUND, random);
    const lean = drift(ROUND, random, 0.4);
    const mid = shape(sweepRing(n, 'band', (t) => body * (0.6 + 1.1 * blow(t) + 0.15 * at(lean)(t)), 0.75), (t) => blow(t) ** 1.4);
    sum(out[c], mid, force * 2);
    sum(out[c], shape(low(n, 170, undefined, true), (t) => blow(t) ** 1.7), force * 2.6);
    sum(out[c], shape(band(n, 1800, 6500, true), (t) => blow(t) ** 2.2), force * hiss);
    if (howl) for (const [f, q, k] of [[body * 1.35, 26, 1], [body * 2.03, 30, 0.55]]) sum(out[c], shape(sweepRing(n, 'band', (t) => f * (0.86 + 0.34 * blow(t)) * (1 + c * 0.012), q), (t) => blow(t) ** 2.6), force * howl * k * 7);
  }
  return out;
}
/** Lays single events round the ring. */
const events = (out, random, perSecond, make) => scatter(out, random, () => perSecond, make, { ring: true });
/** Everything in `x` heard from over there. */
function away(x, place, wet = 1, dry = 0.2, lid = 2400) {
  const y = convolve(low(mono(x), lid, undefined, true), place, true);
  y.forEach((c) => { for (let i = 0; i < c.length; i++) c[i] = c[i] * wet; });
  return sum(y, low(mono(x), lid, undefined, true), dry);
}
const field = (seed) => space({ t60: [1.2, 1.5, 0.6], pre: 0.05, build: 0.07, dark: 3600, lowcut: 160, seed });
const SIGN = [[520, 13, 0.8], [880, 16, 1], [1340, 15, 0.6], [2150, 12, 0.25]];
const BEAM = [[210, 9, 1], [380, 10, 0.9], [640, 9, 0.6], [1050, 8, 0.3]];

/** Crickets: three strokes of a comb, again and again, each at his own note. */
function crickets(random, count, k = 1) {
  const out = wide(ROUND);
  for (let i = 0; i < count; i++) {
    const f = random.range(3900, 5000), pan = random.range(-0.95, 0.95), loud = random.range(0.25, 1) * k;
    const beats = Math.round(ROUND * random.range(1.4, 2.3));
    const chirp = silence(0.12);
    for (let j = 0; j < 3; j++) add(chirp, tone(0.024, () => f, hump(0.024, 0.8), [[1, 1], [2, 0.12]]), j * 0.036);
    const mood = drift(ROUND, random, 0.15);
    for (let j = 0; j < beats; j++) { const t = (j / beats) * ROUND; const m = smooth(0.7 + at(mood)(t)); if (m > 0.05) put(out, chirp, t, loud * m, pan, true); }
  }
  return out;
}
/** Voices through a wall, or from the far end of a bar: you hear that they talk, never what. */
function murmur(random, people) {
  const x = silence(ROUND);
  for (let p = 0; p < people; p++) {
    const f = random.range(92, 135), female = p === people - 1;
    for (let t = random() * 3; t < ROUND - 0.5;) {
      const len = Math.min(random.range(0.9, 2.8), ROUND - 0.4 - t);
      const talk = drift(len + 0.1, random, 5), melody = drift(len + 0.1, random, 1.6);
      addRing(x, throat(len, random, { size: female ? 0.87 : 1, rough: 0.02, f0: (s) => f * (female ? 1.7 : 1) * (1 + 0.14 * at(melody)(s) - 0.12 * (s / len)), voice: (s) => hump(len, 0.4)(s) * Math.max(0, 0.45 + 0.9 * at(talk)(s)), breath: () => 0.03, tongue: (s) => [18 + 8 * at(melody)(s * 0.7), 2.4 + 0.6 * at(talk)(s)], lips: (s) => 1 + 0.5 * at(talk)(s) }), t, random.range(0.4, 1));
      t += len + random.range(0.5, 3.4);
    }
  }
  return x;
}
/** The tune everybody in town knows, played by somebody who has had a few. In three, twelve bars to the round. */
function barPiano(random) {
  const x = silence(ROUND);
  const beat = ROUND / 36;
  const chords = [['D3', 'F4', 'A4'], ['D3', 'F4', 'A4'], ['G2', 'D4', 'G4'], ['C3', 'E4', 'G4'], ['F2', 'C4', 'F4'], ['C3', 'E4', 'G4'], ['Bb2', 'D4', 'F4'], ['A2', 'C#4', 'G4'], ['D3', 'F4', 'A4'], ['G2', 'B3', 'G4'], ['A2', 'C#4', 'G4'], ['D3', 'F4', 'A4']];
  const lead = [[0, 'E5', 1], [1, 'A5', 2], [3, 'G5', 1.5], [4.5, 'F5', 0.5], [5, 'D5', 1], [6, 'E5', 3], [9, 'G5', 1], [10, 'E5', 1], [11, 'C5', 1], [12, 'A5', 2], [14, 'F5', 1], [15, 'G5', 2], [17, 'E5', 1], [18, 'F5', 1.5], [19.5, 'D5', 1.5], [21, 'C#5', 2], [23, 'A4', 0.5], [23.5, 'D5', 0.5], [24, 'E5', 1], [25, 'A5', 2], [27, 'B5', 1.5], [28.5, 'G5', 1.5], [30, 'E5', 1], [31, 'C#5', 2], [33, 'D5', 3]];
  const lay = (n, b, vel, hold) => addRing(x, tack(n, { vel: vel * (1 + random.bell(0.12)), hold, sour: 15 }), b * beat + random.bell(0.018), 1);
  chords.forEach(([a, b, c], i) => { lay(a, i * 3, 0.7, beat * 0.9); for (const k of [1, 2]) { lay(b, i * 3 + k, 0.4, beat * 0.5); lay(c, i * 3 + k, 0.4, beat * 0.5); } });
  for (const [b, n, len] of lead) lay(n, b, 0.75, len * beat * 0.95);
  // One wrong key. There is always one.
  lay('F#5', 14, 0.35, 0.12);
  return inBox(x, 'upright', true);
}
function mix(list) { const out = wide(ROUND); for (const [x, lufsLike, pan = 0] of list) { const [l, r] = Array.isArray(x) ? x : [x, x]; sum(out[0], l, lufsLike * Math.min(1, 1 - pan)); sum(out[1], r, lufsLike * Math.min(1, 1 + pan)); } return press(level(out, 0.7), 1.1); }
/** To a common size first: numbers in the lists below are then real proportions. */
const even = (x, top = 1) => { const c = Array.isArray(x) ? x : [x]; let e = 0; for (const y of c) for (let i = 0; i < y.length; i += 7) e += y[i] * y[i]; const k = (top * 0.1) / (Math.sqrt((e * 7) / (c.length * c[0].length)) || 1); for (const y of c) for (let i = 0; i < y.length; i++) y[i] *= k; return x; };

export const places = {
  town(r) {
    const smith = silence(ROUND);
    // Three blows and a rest, somewhere behind the livery.
    for (const start of [3.2, 6.1, 17.4, 20.2]) [0, 0.62, 1.2, 1.36].forEach((t, i) => addRing(smith, struck(0.8, vary([[1240, 0.6, 0.4], [2870, 1, 0.5], [4100, 0.6, 0.3]], r, 0.006)), start + t + r.bell(0.015), i === 3 ? 0.35 : 0.8));
    const creaks = wide(ROUND);
    for (const [t, len] of [[1.4, 0.7], [2.5, 0.6], [9.8, 0.8], [11.1, 0.7], [14, 0.5], [23.3, 0.8], [24.6, 0.6]]) put(creaks, creak(len, r, line([[0, 26], [len / 2, 58], [len, 30]]), SIGN), t, r.range(0.4, 1), 0.55, true);
    for (const t of [5.6, 13.1, 26.2]) put(creaks, creak(0.5, r, () => 34, BEAM), t, 0.7, -0.6, true);
    return mix([[even(wind(r, { force: 0.5, howl: 0.12 })), 1], [even(away(smith, field(1), 1, 0.1, 3200)), 0.2, -0.3], [even(creaks), 0.2]]);
  },
  saloon(r) {
    const wall = space({ t60: [0.5, 0.6, 0.35], pre: 0.008, dark: 5200, lowcut: 90, seed: 5 });
    const small = wide(ROUND);
    events(small, r, 0.55, () => [struck(0.3, [[r.range(2100, 3300), 0.7, 0.16], [r.range(4200, 6000), 0.4, 0.08]]), r.range(0.15, 0.6), r.range(-0.8, 0.8)]);
    events(small, r, 0.16, () => [creak(0.4, r, () => 40, BEAM), r.range(0.4, 0.9), r.range(-0.8, 0.8)]);
    events(small, r, 0.22, () => [low(step(2, 'boards'), 1300), r.range(0.4, 0.8), r.range(-0.9, 0.9)]);
    return mix([[even(away(barPiano(r), wall, 0.8, 0.5, 1050)), 0.75, 0.3], [even(away(murmur(r, 5), wall, 0.9, 0.5, 1200)), 0.8, -0.2], [even(low([noise(ROUND, r), noise(ROUND, r)], 240, undefined, true)), 0.25], [even(small), 0.3]]);
  },
  desert(r) {
    const bugs = wide(ROUND);
    for (const [f, pan, rate] of [[5300, -0.7, 118], [6100, 0.6, 143], [4700, 0.1, 96]]) {
      const mood = drift(ROUND, r, 0.2), turns = Math.round(rate * ROUND) / ROUND;
      put(bugs, shape(reson(noise(ROUND, r), f, 14, true), (t) => smooth(0.45 + at(mood)(t)) * (0.35 + 0.65 * Math.max(0, Math.sin(TAU * turns * t)))), 0, 1, pan, true);
    }
    const hawk = silence(ROUND);
    for (const [t, k] of [[8.2, 1], [21.7, 0.6]]) { const len = 1.3; const rasp = low(noise(len, r), 160); addRing(hawk, tone(len, (s) => (2950 - 850 * (s / len)) * (1 + 0.25 * rasp[Math.min(rasp.length - 1, sec(s))]), (s) => smooth(s / 0.05) * smooth((len - s) / 0.7), [[1, 1], [2, 0.3]]), t, k); }
    return mix([[even(wind(r, { force: 0.45, howl: 0.25, body: 340, hiss: 0.5 })), 1], [even(bugs), 0.24], [even(away(hawk, space({ t60: [2, 2.4, 1], pre: 0.2, build: 0.2, dark: 4000, seed: 6 }), 1, 0.3, 5000)), 0.16, 0.3]]);
  },
  forest(r) {
    const pines = wide(ROUND);
    const push = drift(ROUND, r, 0.2);
    for (const c of [0, 1]) sum(pines[c], shape(sweepRing(noise(ROUND, r), 'band', (t) => 1100 + 900 * (0.5 + 0.5 * at(push)(t)), 0.6), (t) => Math.max(0.12, 0.5 + 0.5 * at(push)(t + c * 0.3)) ** 1.5));
    const brook = wide(ROUND);
    events(brook, r, 75, () => { const f = r.range(420, 2100); const len = r.range(0.02, 0.07); return [tone(len, (t) => f * (1 + 2.2 * t), swell(0.003, len), [[1, 1]]), r.range(0.1, 1) * (700 / f) ** 0.5, r.range(-0.9, 0.1)]; });
    const wood = wide(ROUND);
    for (const [t, pan] of [[4.1, 0.6], [12.7, -0.3], [19.9, 0.8]]) put(wood, creak(0.9, r, line([[0, 18], [0.5, 36], [0.9, 20]]), BEAM), t, 0.8, pan, true);
    const birds = wide(ROUND);
    for (const [t, f, pan] of [[7.3, 3400, 0.7], [7.75, 3400, 0.7], [16.2, 2900, -0.6], [23.4, 3500, 0.4], [23.85, 3400, 0.4]]) put(birds, tone(0.22, (s) => f * (1 - 0.9 * s), hump(0.22), [[1, 1]]), t, 0.7, pan, true);
    return mix([[even(pines), 1], [even(brook), 0.42], [even(wood), 0.16], [even(away(birds, field(7), 1, 0.3, 5000)), 0.08, 0.2]]);
  },
  ghost(r) {
    const board = wide(ROUND);
    // Hinges only. The slam is worth money and is kept for later.
    for (const [t, len, k] of [[1.1, 1.3, 1], [4.8, 0.9, 0.6], [10.2, 1.5, 0.9], [13.3, 0.7, 0.5], [18.6, 1.2, 1], [22.9, 0.8, 0.6]]) { put(board, creak(len, r, line([[0, 30], [len * 0.6, 88], [len, 44]]), SIGN.map(([f, q, l]) => [f * 1.35, q, l])), t, k, 0.5, true); put(board, low(struck(0.2, [[180, 0.8, 0.12], [290, 0.6, 0.1]]), 700), t + len, 0.35 * k, 0.5, true); }
    return mix([[even(wind(r, { force: 0.8, howl: 0.75, body: 380, speed: 0.3 })), 1], [even(away(board, field(8), 0.8, 0.6, 4200)), 0.2, 0.3]]);
  },
  railroad(r) {
    const engine = wide(ROUND);
    const breaths = 14, every = ROUND / breaths;
    for (let i = 0; i < breaths; i++) {
      const t = i * every;
      put(engine, sweep(noise(0.75, r, swell(0.05, 0.6)), 'band', line([[0, 1500], [0.6, 500]], true), 0.8), t, 1.5, -0.15, true);
      put(engine, thump(0.2, 105, 64, 0.16, { attack: 0.012 }), t, 0.16, -0.15, true);
      // The pump on her side, which never quite agrees with her lungs.
      put(engine, struck(0.12, vary([[410, 0.7, 0.05], [890, 0.6, 0.04], [1520, 0.35, 0.03]], r), { soft: 0.0004, attack: 0.002 }), t + 0.86, 0.12, 0.1, true);
      put(engine, struck(0.1, vary([[360, 0.7, 0.05], [760, 0.6, 0.04]], r), { soft: 0.0004, attack: 0.002 }), t + 1.12, 0.1, 0.1, true);
    }
    const leak = wide(ROUND);
    for (const c of [0, 1]) { const m = drift(ROUND, r, 0.3); sum(leak[c], shape(band(noise(ROUND, r), 2600, 8000, true), (t) => 0.25 + 0.4 * smooth(0.4 + at(m)(t)))); sum(leak[c], low(noise(ROUND, r), 130, undefined, true), 4); }
    const iron = wide(ROUND);
    events(iron, r, 0.35, () => [struck(0.4, vary([[1300, 0.6, 0.2], [2420, 0.5, 0.15], [3900, 0.3, 0.1]], r, 0.1)), r.range(0.2, 0.7), r.range(-0.9, 0.9)]);
    return mix([[even(engine), 1], [even(leak), 0.4], [even(wind(r, { force: 0.4, howl: 0 })), 0.4], [even(iron), 0.1]]);
  },
  ranch(r) {
    const cattle = silence(ROUND);
    for (const [t, f, len, k] of [[2.4, 118, 1.7, 1], [9.7, 96, 2.1, 0.7], [16.8, 134, 1.4, 0.6], [23, 104, 1.9, 0.9]]) addRing(cattle, throat(len, r, { size: 1.55, rough: 0.025, f0: line([[0, f * 0.8], [len * 0.35, f * 1.25], [len, f * 0.75]]), tense: () => 0.55, voice: hump(len, 0.5), breath: () => 0.05, tongue: () => [22, 2.6], lips: line([[0, 0.35], [len * 0.4, 1.3], [len, 0.6]]) }), t, k);
    const mill = wide(ROUND);
    for (let i = 0; i < 12; i++) { const t = (i * ROUND) / 12; put(mill, creak(0.34, r, line([[0, 60], [0.34, 120]]), SIGN.map(([f, q, l]) => [f * 1.8, q, l])), t, 0.7, 0.55, true); put(mill, struck(0.12, vary([[640, 0.6, 0.06], [1180, 0.5, 0.05]], r)), t + 1.16, 0.4, 0.55, true); }
    const flies = wide(ROUND);
    for (const pan of [-0.6, 0.7]) { const m = drift(ROUND, r, 0.35), n = drift(ROUND, r, 0.8); put(flies, tone(ROUND, (t) => 210 * (1 + 0.08 * at(n)(t)), (t) => smooth(at(m)(t) - 0.05) * 0.5, [[1, 1], [2, 0.8], [3, 0.6], [4, 0.5], [5, 0.3], [6, 0.2]]), 0, 1, pan, true); }
    return mix([[even(wind(r, { force: 0.4, howl: 0.05, hiss: 0.9, body: 520 })), 1], [even(away(cattle, field(9), 1, 0.35, 1700)), 0.34, -0.35], [even(away(mill, field(10), 0.5, 0.8, 5000)), 0.15, 0.3], [even(flies), 0.1]]);
  },
  mine(r) {
    const works = silence(ROUND);
    const strokes = 32;
    for (let i = 0; i < strokes; i++) { const t = (i * ROUND) / strokes; addRing(works, sweep(noise(0.3, r, swell(0.02, 0.26)), 'band', line([[0, 900], [0.25, 260]], true), 0.9), t, i % 2 ? 0.8 : 1.2); addRing(works, thump(0.16, 120, 74, 0.12), t, 0.4); }
    const drops = wide(ROUND);
    events(drops, r, 0.9, () => { const f = r.range(900, 2400); return [tone(0.09, (t) => f * (1 + 3 * t), swell(0.002, 0.08), [[1, 1], [2.3, 0.2]]), r.range(0.2, 1), r.range(-0.8, 0.8)]; });
    const shaft = space({ t60: [1.8, 2.2, 1.2], pre: 0.02, build: 0.03, dark: 5200, lowcut: 200, seed: 11 });
    const cart = silence(ROUND);
    for (const start of [6.3, 19.5]) for (let i = 0; i < 9; i++) addRing(cart, struck(0.3, vary([[520, 0.7, 0.14], [1130, 0.6, 0.12], [2250, 0.3, 0.08]], r, 0.03)), start + i * 0.33 + (i % 2) * 0.06, 0.3 + 0.7 * hump(3.2)(i * 0.33 + 0.1));
    return mix([[even(wind(r, { force: 0.5, howl: 0.35, body: 260, hiss: 0.05 })), 1], [even(away(works, field(12), 1, 0.3, 1100)), 0.55, 0.3], [even(away(drops, shaft, 0.9, 0.4, 6000)), 0.17], [even(away(cart, shaft, 0.8, 0.2, 2400)), 0.12, -0.4]]);
  },
  grave(r) {
    const gate = wide(ROUND);
    for (const [t, k] of [[3.4, 1], [12.9, 0.7], [21.6, 0.9]]) put(gate, creak(1.5, r, line([[0, 14], [0.8, 40], [1.5, 16]]), SIGN.map(([f, q, l]) => [f * 0.9, q * 1.4, l])), t, k, -0.55, true);
    const rope = wide(ROUND);
    for (const t of [8.3, 17.5, 26.1]) put(rope, leather(0.6, r, { pace: 14, pitch: 0.45 }), t, 0.8, 0.4, true);
    return mix([[even(wind(r, { force: 0.6, howl: 0.5, body: 300, hiss: 0.1, speed: 0.18 })), 1], [even(away(gate, field(13), 0.7, 0.6, 3800)), 0.16, -0.2], [even(rope), 0.07], [even(crickets(r, 3)), 0.07]]);
  },
  night(r) { return mix([[even(wind(r, { force: 0.35, howl: 0.08, body: 360 })), 1], [even(crickets(r, 7)), 0.4]]); },
};
export const place = (id) => high(places[id](dice(`place/${id}`)), 45, undefined, true);
