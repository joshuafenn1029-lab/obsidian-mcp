/** The band. Every instrument is built here and tuned by arithmetic, not by ear; `pitch` in dsp.mjs checks it. */
import { add, band, cents, clamp, convolve, dice, eq, fall, high, hump, level, line, low, noise, note, press, RATE, reson, scale, sec, shape, silence, smooth, space, struck, sum, sweep, table, TAU, thump, tone, vary, wave } from './dsp.mjs';

/* ----------------------------------------------------------------- strings */

/** A string: a wave running up and down it, losing its edge at every turn. t60 at its own pitch and at 3 kHz, seconds. */
function stringLoop(hz, length, { t60, t60hi, excite, bend }) {
  const w = (TAU * hz) / RATE;
  const aim = (s) => 10 ** (-3 / (hz * s));
  const ratio = clamp(aim(t60hi) / aim(t60), 0.05, 0.9999);
  const w3 = (TAU * Math.max(3000, hz * 2)) / RATE;
  const mag = (a, x) => (1 - a) / Math.sqrt(1 - 2 * a * Math.cos(x) + a * a);
  let lo = 0, hi = 0.98;
  for (let i = 0; i < 40; i++) { const a = (lo + hi) / 2; if (mag(a, w3) / mag(a, w) > ratio) lo = a; else hi = a; }
  const a = (lo + hi) / 2;
  const g = aim(t60) / mag(a, w);
  const lag = Math.atan2(a * Math.sin(w), 1 - a * Math.cos(w)) / w;
  const size = Math.ceil(RATE / hz) * 2 + 8;
  const line_ = new Float64Array(size);
  const out = silence(length);
  let soft = 0;
  for (let i = 0; i < out.length; i++) {
    const D = RATE / (bend ? hz * bend(i / RATE) : hz) - lag;
    const whole = Math.floor(D) - 1, f = D - whole;
    const at = (k) => line_[(((i - whole - k) % size) + size) % size];
    const y = (-(f - 1) * (f - 2) * (f - 3) / 6) * at(0) + ((f * (f - 2) * (f - 3)) / 2) * at(1) + ((-f * (f - 1) * (f - 3)) / 2) * at(2) + ((f * (f - 1) * (f - 2)) / 6) * at(3);
    soft = (1 - a) * y + a * soft;
    out[i] = line_[i % size] = (i < excite.length ? excite[i] : 0) + soft * g;
  }
  return out;
}
/** Half as steep as `low`: a plucked corner loses half its level per octave, not three quarters. */
const dull = (x, f) => { const k = 1 - Math.exp((-TAU * f) / RATE); let y = 0; return x.map((v) => (y += (v - y) * k)); };
const MAKES = {
  nylon: { t60: 3.4, hi: 0.42, place: 0.2, width: 2600, grit: 0.16, slow: 0.4 },
  steel: { t60: 5.2, hi: 1.1, place: 0.14, width: 6500, grit: 0.2, slow: 0.45 },
  baritone: { t60: 7, hi: 0.75, place: 0.1, width: 4600, grit: 0.12, slow: 0.6 },
};
/** One plucked note, without its box. vel 0-1 also decides how bright. `hold`: seconds until the finger comes down again. */
export function pluck(make, name, { length = 2.4, vel = 0.7, hold, bend, seed = 1, mute = 1 } = {}) {
  const m = MAKES[make];
  const hz = note(name);
  const random = dice(`${make}/${hz.toFixed(1)}/${seed}`);
  const n = Math.ceil(RATE / hz);
  // A finger lets go at one point: the wave starts as a corner, and every tone with a resting place there is missing.
  const raw = new Float64Array(n * 2);
  const off = Math.round(n * m.place * (1 + random.bell(0.06)));
  raw[2] = 1; raw[2 + off] = -1;
  const rough = noise((n / RATE), random);
  for (let i = 0; i < rough.length && i < raw.length; i++) raw[i + 2 < raw.length ? i + 2 : i] += (rough[i] - (rough[(i + off) % rough.length] ?? 0)) * m.grit * 0.12;
  const excite = low(dull(raw, hz * 1.8), m.width * (0.55 + vel * 1.1), 0.6);
  const life = Math.min(1.25, (220 / hz) ** 0.42) * mute;
  const out = stringLoop(hz * cents(0.5), length, { t60: m.t60 * life, t60hi: m.hi * Math.min(1, mute * 1.2), excite, bend });
  sum(out, stringLoop(hz * cents(-0.7), length, { t60: m.t60 * life * m.slow * 0.6, t60hi: m.hi * 0.8, excite, bend }), 0.9);
  if (hold !== undefined) shape(out, (t) => (t < hold ? 1 : Math.exp(-(t - hold) / 0.045)));
  let e = 0;
  const upto = Math.min(out.length, sec(0.16));
  for (let i = 0; i < upto; i++) e += out[i] ** 2;
  return scale(out, (0.16 * vel ** 1.15) / (Math.sqrt(e / upto) || 1));
}

const BOXES = {
  /** Air, top plate, back plate, and then a crowd. */
  guitar: { modes: [[101, 1, 0.2], [198, 1.25, 0.16], [241, 0.7, 0.13], [287, 0.6, 0.12], [388, 0.75, 0.1], [452, 0.55, 0.09], [563, 0.6, 0.08]], from: 640, to: 5200, dry: 0.55 },
  fiddle: { modes: [[277, 1, 0.09], [405, 0.7, 0.07], [472, 1.1, 0.08], [545, 1, 0.07], [840, 0.6, 0.05]], from: 1000, to: 6000, dry: 0.35, hill: 2500 },
  cello: { modes: [[98, 1, 0.16], [177, 1.1, 0.13], [221, 0.9, 0.12], [345, 0.7, 0.1], [560, 0.6, 0.07]], from: 700, to: 4000, dry: 0.4, hill: 1200 },
  upright: { modes: [[92, 0.8, 0.22], [148, 0.9, 0.2], [214, 0.9, 0.18], [306, 0.8, 0.16], [430, 0.7, 0.13]], from: 520, to: 5000, dry: 0.7 },
};
const boxes = new Map();
export function box(name) {
  if (!boxes.has(name)) {
    const b = BOXES[name];
    const random = dice(`box/${name}`);
    const modes = b.modes.map(([f, l, t]) => [f, l * 0.05, t, random() < 0.5 ? 0.3 : Math.PI]);
    for (let f = b.from; f < b.to; f *= 1 + random.range(0.035, 0.1)) modes.push([f, 0.05 * (0.25 + random() * 0.6) * (b.from / f) ** 0.6 * (b.hill ? 0.6 + 1.6 * Math.exp(-(((f - b.hill) / (b.hill * 0.35)) ** 2)) : 1), 0.055 * (b.from / f) ** 0.4, random() * TAU]);
    const ir = struck(0.3, modes);
    ir[0] += b.dry;
    boxes.set(name, ir);
  }
  return boxes.get(name);
}
export const inBox = (sound, name, ring) => { const x = convolve(sound, box(name), ring); return ring ? x : x.slice(0, sound.length); };

/** A tired amplifier: a little too loud for itself, a twelve-inch paper cone, and a tremble. */
export function amp(sound, { drive = 1.6, tremble = 0.35, rate = 5.4, ring = false } = {}) {
  const x = eq(press(high(sound, 70, undefined, ring), drive), [['peak', 420, 0.8, -2], ['peak', 2300, 1, 5], ['low', 4300, 0.8, 0]], ring);
  const turns = Math.round((x.length / RATE) * rate) / (x.length / RATE);
  return shape(x, (t) => 1 - tremble * (0.5 - 0.5 * Math.cos(TAU * turns * t)));
}
/** Three springs in a tin: everything that goes in comes back as a chirp, again and again. */
let coils = null;
export function spring() {
  if (coils) return coils;
  const make = (delay, stretch, seed) => {
    let x = silence(2.2);
    x[0] = 1;
    // A steel coil lets low tones through faster than high ones.
    for (let s = 0; s < 70; s++) {
      const y = new Float64Array(x.length);
      const a = 0.62;
      for (let i = 0; i < x.length; i++) y[i] = a * x[i] + (i >= stretch ? x[i - stretch] - a * y[i - stretch] : 0);
      x = y;
    }
    const one = low(high(x, 120), 4100, 0.8);
    const out = silence(2.2);
    const random = dice(seed);
    for (let k = 1, g = 1; k < 26; k++, g *= -0.74) add(out, one, delay * k * (1 + random.bell(0.004)) - delay * 0.4, g);
    return scale(out, 1 / Math.sqrt(out.reduce((s, v) => s + v * v, 0)));
  };
  coils = [sum(make(0.0413, 6, 5), make(0.0357, 6, 6), 0.7), sum(make(0.0389, 6, 7), make(0.0441, 5, 8), 0.7)];
  return coils;
}

/* ------------------------------------------------------------ wind and reed */

/**
 * A line for one voice: notes [start s, length s, pitch, level?]. Returns curves of pitch and loudness with the small sins of a
 * living player: slides in, late vibrato, breath that is never quite even.
 */
export function phrase(notes, random, { glide = 0.065, scoop = 1.2, vibrato = 26, rate = 5.4, onset = 0.28, attack = 0.05, release = 0.09, gap = 0.03 } = {}) {
  const list = notes.map(([at, len, name, loud = 1]) => ({ at, end: at + len, hz: note(name), loud }));
  const length = list[list.length - 1].end + release * 3;
  const f = silence(length), a = silence(length);
  const wander = level(low(noise(length, random), 3.5)), flutter = level(low(noise(length, random), 11));
  let k = 0, p = 0, last = list[0].hz * cents(-90 * scoop);
  let from = last, since = 0;
  for (let i = 0; i < f.length; i++) {
    const t = i / RATE;
    while (k < list.length - 1 && t >= list[k + 1].at) { from = last; k++; since = 0; if (list[k].at - list[k - 1].end > gap) from = list[k].hz * cents(-90 * scoop); }
    const n = list[k];
    since = Math.max(0, t - n.at);
    const slide = smooth(since / glide);
    const deep = vibrato * smooth((since - onset) / 0.35) * (1 + 0.25 * wander[i]);
    p += (TAU * rate * (1 + 0.06 * wander[i])) / RATE;
    last = from * (n.hz / from) ** slide;
    f[i] = last * cents(deep * Math.sin(p) + 5 * wander[i]);
    const legato = k > 0 && n.at - list[k - 1].end <= gap;
    const next = list[k + 1];
    const tied = next && next.at - n.end <= gap;
    const up = legato ? 0.72 + 0.28 * smooth(since / attack) : smooth(since / attack);
    const down = tied ? 1 : smooth((n.end + release - t) / (release + 0.05));
    a[i] = n.loud * up * down * (1 + 0.07 * flutter[i] + 0.05 * smooth((since - onset) / 0.35) * Math.sin(p));
  }
  return { length, f: (t) => f[Math.min(f.length - 1, Math.round(t * RATE))], a: (t) => a[Math.min(a.length - 1, Math.round(t * RATE))] };
}
/** Somebody alone, whistling: nearly a pure tone, and the air that did not become one. */
export function whistle(notes, seed = 1) {
  const random = dice(`whistle/${seed}`);
  const l = phrase(notes, random, { glide: 0.075, vibrato: 30, rate: 5.3 });
  const out = tone(l.length, l.f, l.a, [[1, 1], [2, 0.055], [3, 0.02]]);
  const air = noise(l.length, random, (t) => l.a(t) ** 0.7);
  sum(out, sweep(air, 'band', l.f, 5), 0.42);
  sum(out, high(air, 3500), 0.014);
  return out;
}
/** Reeds behind a pair of hands. Several notes at once are several lines. */
export function harmonica(notes, seed = 1, { wah = 1.6 } = {}) {
  const random = dice(`harp/${seed}`);
  const l = phrase(notes, random, { glide: 0.05, scoop: 0.55, vibrato: 12, rate: 5.6, attack: 0.055, release: 0.07 });
  const top = Math.max(...notes.map((n) => note(n[2]))) * 1.06;
  const reed = table((n) => [1 / n ** 0.75, n * 0.7], top);
  const raw = wave(l.length, reed, l.f, l.a);
  sum(raw, wave(l.length, reed, (t) => l.f(t) * 1.0022, l.a, 0.3), 0.6);
  const hands = level(low(noise(l.length, random), 2.4));
  const cup = (t) => 1150 * 2 ** (0.35 * hands[Math.min(hands.length - 1, sec(t))] + 0.16 * Math.sin(TAU * 5.1 * t) * wah);
  const out = sweep(raw, 'band', cup, 1.1);
  sum(out, band(raw, 1900, 3600), 0.35);
  sum(out, low(raw, 700), 0.28);
  sum(out, band(noise(l.length, random, l.a), 1800, 6000), 0.03);
  return low(out, 6200);
}
/** A steel tongue in a frame, and a mouth making up its mind. `path`: t -> mouth in Hz. */
export function jawharp(name, { length = 1.1, from = 600, over = 1900, back = 800, vel = 1, seed = 1 } = {}) {
  const random = dice(`jaw/${seed}`);
  const hz = note(name);
  const tongue = table((n) => [1 / n ** 0.42, (n * n * 0.13) % TAU], hz);
  const raw = wave(length, tongue, () => hz, (t) => smooth(t / 0.003) * Math.exp(-t / (length * 0.32)));
  const mouth = line([[0, from], [length * 0.2, over], [length * 0.75, back]], true);
  const out = sweep(raw, 'band', mouth, 9);
  sum(out, sweep(raw, 'band', (t) => mouth(t) * 1.9 + 300, 8), 0.4);
  sum(out, low(raw, 420), 0.16);
  add(out, band(noise(0.02, random, fall(0.012)), 900, 5000), 0, 0.25);
  return scale(level(out), vel);
}
/** Horsehair on gut. `box`: fiddle or cello. notes as for the whistle. */
export function bowed(notes, { body = 'cello', seed = 1, vibrato = 16, attack = 0.16, release = 0.22, rosin = 0.05, glide = 0.09 } = {}) {
  const random = dice(`bow/${seed}`);
  const l = phrase(notes, random, { glide, scoop: 0.15, vibrato, rate: 5, onset: 0.35, attack, release });
  const top = Math.max(...notes.map((n) => note(n[2]))) * 1.03;
  const saw = table((n) => 1 / n ** 1.02, top);
  // No two bow strokes grip alike: a fine shiver in the pitch is most of the difference between a string and an organ.
  const shiver = level(low(noise(l.length, random), 48));
  const at = (t) => shiver[Math.min(shiver.length - 1, sec(t))];
  const raw = wave(l.length, saw, (t) => l.f(t) * (1 + 0.0022 * at(t)), (t) => l.a(t) * (1 + 0.1 * at(t)));
  sum(raw, band(noise(l.length, random, (t) => l.a(t)), 700, 5000), rosin);
  return inBox(low(raw, body === 'cello' ? 3200 : 5200), body);
}

/* ------------------------------------------------------------------- struck */

/** Three strings to a key and no two agree. `sour`: cents between them. */
export function tack(name, { length = 1.8, vel = 0.7, hold, sour = 11, seed = 1 } = {}) {
  const hz = note(name);
  const random = dice(`tack/${hz.toFixed(1)}/${seed}`);
  const modes = [];
  const lean = random.bell(4);
  for (const off of [-sour * 0.8, 1.5, sour]) for (let n = 1; n <= 24; n++) {
    const f = n * hz * cents(off + lean) * Math.sqrt(1 + 0.00042 * n * n);
    if (f > 9500) break;
    modes.push([f, (Math.abs(Math.sin((Math.PI * n) / 7.6)) + 0.08) / n ** (0.95 - vel * 0.3), (4.6 * (262 / hz) ** 0.4) / (1 + 0.22 * n), random() * 0.6]);
  }
  const out = struck(length, modes);
  if (hold !== undefined) shape(out, (t) => (t < hold ? 1 : Math.exp(-(t - hold) / 0.06)));
  level(out, 0.7);
  add(out, band(noise(0.012, random, fall(0.007)), 2300, 8000), 0, 0.35 * vel);
  add(out, struck(0.09, [[118, 0.5, 0.07], [187, 0.4, 0.06]]), 0, 0.3);
  return scale(out, vel * 0.5);
}
/** Goat skin on a hoop. `edge` 0 is the middle, 1 the rim. */
export function drum({ hz = 78, edge = 0.2, vel = 0.8, length = 0.9, seed = 1 } = {}) {
  const random = dice(`drum/${seed}`);
  const skin = [[1, 1 - edge * 0.6, 0.5], [1.59, 0.55, 0.34], [2.14, 0.5, 0.26], [2.3, 0.36, 0.22], [2.65, 0.4, 0.18], [2.92, 0.34, 0.16], [3.5, 0.26 + edge * 0.3, 0.12], [4.06, 0.2 + edge * 0.3, 0.1]];
  const out = struck(length, vary(skin.map(([r, l, t]) => [hz * r, l, t]), random, 0.01), { soft: 0.0009 * (1 - edge) });
  add(out, thump(0.3, hz * 1.7, hz, 0.3, { over: 0.8 }), 0, 0.7 * (1 - edge));
  add(out, band(noise(0.04, random, fall(0.028)), 350, 2600), 0, 0.5 + edge * 0.5);
  return scale(level(out), vel);
}
/** Wire on a snare. `swish` seconds long, or a tap when it is short. */
export function brush({ length = 0.2, vel = 0.5, seed = 1 } = {}) {
  const random = dice(`brush/${seed}`);
  const out = length < 0.12 ? band(noise(length * 2, random, fall(length * 1.3)), 1300, 8500) : band(noise(length, random, hump(length, 1.2)), 1700, 7500);
  if (length < 0.12) add(out, struck(0.08, [[190, 0.5, 0.06], [331, 0.4, 0.05]]), 0, 0.25);
  return scale(level(out), vel);
}
/** A long brass tube, or a church's bell if `church`. */
export function bell(name, { length = 3, vel = 0.7, church = false, bright = 1, t60 = 4.5, seed = 1 } = {}) {
  const hz = note(name);
  const random = dice(`bell/${seed}`);
  const parts = church
    ? [[0.5, 0.42, 1.3], [1, 0.62, 0.95], [1.19, 0.6, 0.78], [1.5, 0.3, 0.6], [2, 1, 0.62], [2.51, 0.36, 0.4], [2.66, 0.34, 0.38], [3.01, 0.62, 0.34], [4.16, 0.5, 0.24], [5.43, 0.34, 0.16], [6.8, 0.22, 0.11], [8.2, 0.14, 0.08]]
    : [[0.617, 0.22, 1.2], [1.21, 0.3, 1], [2, 1, 0.85], [2.99, 0.75, 0.62], [4.17, 0.5, 0.44], [5.56, 0.3, 0.3], [7.13, 0.16, 0.2]];
  const modes = parts.flatMap(([r, l, t]) => { const b = l * (r > 2.2 ? bright : 1); return [[hz * r * 1.0006, b, t60 * t], [hz * r * 0.9993, b * 0.8, t60 * t * 0.93]]; });
  const out = struck(length, modes, { attack: 0.0008 });
  add(out, band(noise(0.02, random, fall(0.012)), 1500, 7000), 0, 0.5 * bright);
  return scale(level(out), vel);
}
/** Eight men at the back of a chapel. chord: notes. `mouth`: 'oo' or 'ah'. */
export function choir(chord, length, { mouth = 'oo', rise = 0.7, fade = 0.9, seed = 1, vel = 0.6 } = {}) {
  const random = dice(`choir/${seed}`);
  const raw = silence(length);
  chord.forEach((name, i) => {
    const hz = note(name);
    const chest = table((n) => 1 / n ** 1.5, hz * 1.03);
    for (let s = 0; s < 3; s++) {
      const off = random.bell(7), speed = random.range(4.6, 5.8), late = random() * 0.12, p0 = random() * TAU;
      const slow = level(low(noise(length, random), 2));
      const env = (t) => smooth((t - late) / rise) * smooth((length - t) / fade);
      sum(raw, wave(length, chest, (t) => hz * cents(off + 17 * Math.sin(TAU * speed * t + p0) + 6 * slow[Math.min(slow.length - 1, sec(t))]), env, random()), 0.3 / (1 + i * 0.12));
    }
  });
  const forms = mouth === 'ah' ? [[640, 7, 1], [1080, 9, 0.55], [2500, 9, 0.2], [3300, 9, 0.12]] : [[330, 5, 1], [760, 8, 0.4], [2300, 9, 0.07], [3000, 9, 0.05]];
  const out = low(raw, 260);
  scale(out, 0.35);
  for (const [f, q, l] of forms) sum(out, reson(raw, f, q), l);
  sum(out, band(noise(length, random, (t) => smooth(t / rise) * smooth((length - t) / fade)), 500, 2500), 0.008);
  return scale(level(out), vel);
}

/** Rooms for the band. */
export const HALLS = {
  chapel: () => space({ t60: [2.6, 2.2, 1.1], pre: 0.022, build: 0.02, dark: 6000, lowcut: 140, seed: 71 }),
  plain: () => space({ t60: [2.2, 3, 1.4], pre: 0.09, build: 0.09, dark: 4800, lowcut: 200, seed: 72, early: [[0.34, 0.35, 0.6, 2200, 0.03], [0.62, 0.22, -0.6, 1700, 0.04]] }),
  parlour: () => space({ t60: [0.6, 0.75, 0.5], pre: 0.008, dark: 7000, lowcut: 120, seed: 73 }),
};
