#!/usr/bin/env node
/**
 * Every sound in ChessQuest, made from nothing: struck wood, bells, plucked strings, cracking wax.
 *
 *   node scripts/make-sounds.mjs            writes assets/sounds/*.wav
 *   node scripts/make-sounds.mjs --check    makes them in memory and compares; exits 1 if a file differs
 *   node scripts/make-sounds.mjs --list     also prints length, peak and loudness
 *
 * Plain Node, no dependencies, the same result every time. All music here is original.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/sounds');
/** Everything is computed at this rate, then written at a lower one where the ear will not miss it. */
const RATE = 44100;
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------- basics */

const seconds = (s) => Math.round(s * RATE);
const silence = (s) => new Float64Array(seconds(s));
const note = (name) => {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
  const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + (sharp ? 1 : 0);
  return 440 * 2 ** ((step - 9) / 12 + Number(octave) - 4);
};

/** A small seeded generator, so noise is the same noise every time. */
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lays `sound` into `into`, starting at `at` seconds. Every layer is eased out, so none of them can end in a click. */
function mix(into, sound, at = 0, gain = 1) {
  const start = seconds(at);
  const last = Math.min(sound.length, into.length - start);
  const ease = Math.min(Math.round(sound.length * 0.35), seconds(0.045));
  for (let i = 0; i < last; i++) into[start + i] += sound[i] * gain * Math.min(1, (sound.length - 1 - i) / ease);
  return into;
}

/** Two-pole filter from the usual cookbook. */
function filter(sound, kind, hz, q = 0.707) {
  const w = (TAU * Math.min(hz, RATE * 0.49)) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const [b0, b1, b2] = kind === 'low' ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : kind === 'high' ? [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2] : [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  const out = new Float64Array(sound.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < sound.length; i++) {
    const x = sound[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * cos * y1 - (1 - alpha) * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}
const band = (sound, from, to) => filter(filter(sound, 'high', from), 'low', to);

/** Noise with a shape: `curve` maps seconds to loudness. */
function noise(length, random, curve) {
  const out = silence(length);
  for (let i = 0; i < out.length; i++) out[i] = (random() * 2 - 1) * curve(i / RATE);
  return out;
}
const decay = (time) => (t) => Math.exp(-t / time);
const swell = (rise, fall) => (t) => Math.min(1, t / rise) ** 2 * Math.exp(-Math.max(0, t - rise) / fall);

/** The heart of it: anything struck is a handful of tones that die at their own speed. [hertz, loudness, seconds]. */
function struck(length, modes, attack = 0.0008) {
  const out = silence(length);
  for (const [hz, gain, time] of modes) {
    if (hz > RATE * 0.45) continue;
    const last = Math.min(out.length, seconds(time * 9));
    for (let i = 0; i < last; i++) {
      const t = i / RATE;
      out[i] += Math.sin(TAU * hz * t) * gain * Math.exp(-t / time) * Math.min(1, t / attack);
    }
  }
  return out;
}

/**
 * A tone that slides from one pitch to another as it dies: the chest of a heavy blow. A phone cannot play the
 * bottom of it, but it can play its overtones, and the ear fills in the rest.
 */
function thump(length, from, to, time) {
  const out = silence(length);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += (TAU * (to + (from - to) * Math.exp(-t / (time * 0.35)))) / RATE;
    const over = Math.exp(-t / (time * 0.7));
    out[i] = (Math.sin(phase) * 0.62 + (Math.sin(phase * 2.01) * 0.5 + Math.sin(phase * 3.02) * 0.42 + Math.sin(phase * 4.03) * 0.24) * over) * Math.exp(-t / time) * Math.min(1, t / 0.002);
  }
  return out;
}

/** A stone hall: eight echoes feeding each other, each a little darker than the last. */
function hall(sound, { tail = 1.2, wet = 0.25, dark = 3200, extra = 0 }) {
  const out = new Float64Array(sound.length + seconds(extra));
  const lines = [1423, 1777, 2131, 2503, 2887, 3271, 3643, 4099].map((n) => ({ store: new Float64Array(n), at: 0, low: 0, keep: 10 ** ((-3 * n) / RATE / tail) }));
  const soften = 1 - Math.exp((-TAU * dark) / RATE);
  for (let i = 0; i < out.length; i++) {
    const dry = i < sound.length ? sound[i] : 0;
    const taps = lines.map((line) => line.store[line.at]);
    const sum = taps.reduce((a, b) => a + b, 0) / 4;
    let echo = 0;
    lines.forEach((line, n) => {
      line.low += soften * (taps[n] - sum - line.low);
      line.store[line.at] = dry * (n % 2 ? -0.5 : 0.5) + line.low * line.keep;
      line.at = (line.at + 1) % line.store.length;
      echo += taps[n] * (n % 2 ? -1 : 1);
    });
    out[i] = dry + echo * wet;
  }
  return out;
}

/* -------------------------------------------------------------- instruments */

/** A wooden piece meeting a wooden board. `size` lowers it, `hard` brightens it. */
function wood({ size = 1, hard = 0.5, seed = 1, length = 0.2 } = {}) {
  const random = dice(seed);
  const near = () => 1 + (random() - 0.5) * 0.07;
  const board = [[186, 0.34, 0.04], [402, 0.74, 0.03], [668, 0.84, 0.024], [1010, 0.8, 0.019]];
  const piece = [[1490, 0.8, 0.0155], [2230, 0.66, 0.011], [3340, 0.46, 0.007], [4800, 0.26, 0.0045]];
  const out = struck(length, [
    ...board.map(([hz, gain, time]) => [(hz / size) * near(), gain, time * size]),
    ...piece.map(([hz, gain, time]) => [(hz / Math.sqrt(size)) * near(), gain * (0.35 + hard * 1.3), time]),
  ], 0.0006);
  mix(out, band(noise(0.02, random, decay(0.0026)), 1100, 7500), 0, 0.9 * hard);
  return out;
}

/** Partials of a cast bell against its strike note: hum, prime, minor third, fifth, octave and up. */
const BELL = [[0.5, 0.2, 1], [1, 0.4, 0.66], [1.19, 0.5, 0.52], [1.5, 0.3, 0.42], [2, 1, 0.4], [2.52, 0.34, 0.28], [2.68, 0.24, 0.25], [3.01, 0.62, 0.22], [4.17, 0.42, 0.15], [5.42, 0.26, 0.1], [6.8, 0.15, 0.07]];
function bell(hz, { length = 2, time = 1.4, soft = 0.004, bright = 1 } = {}) {
  return struck(length, BELL.flatMap(([ratio, gain, share]) => {
    const loud = gain * (ratio > 2 ? bright : 1) * 0.5;
    // Two of each, a hair apart: a bell is never quite round, and that is where its slow beat comes from.
    return [[hz * ratio * 1.0007, loud, time * share], [hz * ratio * 0.9993, loud, time * share * 0.94]];
  }), soft);
}

/** A gut string: a burst of noise going round and round a loop, losing its edge on the way. */
function pluck(hz, { length = 0.9, ring = 1, warm = 0.55, gain = 1, seed = 7 } = {}) {
  const random = dice(seed + Math.round(hz * 10));
  const period = RATE / hz - 0.5;
  const size = Math.floor(period);
  const slip = period - size;
  const loop = new Float64Array(size + 1);
  let soft = 0;
  for (let i = 0; i <= size; i++) {
    soft += (random() * 2 - 1 - soft) * (1 - warm * 0.86);
    loop[i] = soft;
  }
  // Plucked near one end: the string cannot hold the tone that has its resting point under the finger.
  const finger = Math.max(1, Math.round(size * 0.18));
  const shaped = loop.map((x, i) => x - loop[(i + finger) % (size + 1)] * 0.72);
  const mean = shaped.reduce((a, b) => a + b, 0) / shaped.length;
  for (let i = 0; i <= size; i++) loop[i] = shaped[i] - mean;

  const out = silence(length);
  const keep = 0.5 ** (1 / (hz * 0.32 * ring));
  let at = 0;
  let before = 0;
  for (let i = 0; i < out.length; i++) {
    const here = loop[at];
    const next = loop[(at + 1) % (size + 1)];
    const value = here + (next - here) * (1 - slip);
    out[i] = value;
    loop[at] = (value * 0.62 + before * 0.38) * keep;
    before = value;
    at = (at + 1) % (size + 1);
  }
  // The box behind the strings.
  const body = [[212, 7, 0.5], [331, 8, 0.42], [508, 9, 0.24]].map(([f, q, g]) => [filter(out, 'band', f, q), g]);
  const top = filter(out, 'low', 3600 - warm * 900);
  const level = Math.max(...top.slice(0, seconds(0.08)).map(Math.abs)) || 1;
  for (let i = 0; i < out.length; i++) out[i] = ((top[i] + body.reduce((sum, [b, g]) => sum + b[i] * g, 0)) / level) * gain * Math.min(1, i / 40);
  return out;
}

/** Several strings under one thumb. */
function strum(names, { gap = 0.022, length = 1.4, ring = 1.3, warm = 0.55, gain = 1 } = {}) {
  const out = silence(length + gap * names.length);
  names.forEach((name, i) => mix(out, pluck(note(name), { length, ring, warm, seed: 31 + i }), i * gap, gain * (0.72 + 0.28 * (i / Math.max(1, names.length - 1)))));
  return out;
}

/** Small brass discs. The coins here are stopped clocks, so they are thin and a little sour. */
const coin = (seed, length = 0.32) => {
  const random = dice(seed);
  const pitch = 1 + (random() - 0.5) * 0.12;
  const out = struck(length, [[1710, 0.5, 0.075], [2790, 0.8, 0.09], [4230, 0.55, 0.06], [5630, 0.3, 0.04], [7480, 0.14, 0.02]].map(([hz, gain, time]) => [hz * pitch, gain, time]), 0.0004);
  return mix(out, band(noise(0.01, random, decay(0.0014)), 2500, 9000), 0, 0.4);
};

/** A crumb of something brittle letting go. */
function chip(random, { bright = 1, length = 0.03 } = {}) {
  const hz = (900 + random() * 2600) * bright;
  const out = struck(length, [[hz, 0.7, 0.003 + random() * 0.004], [hz * 1.73, 0.4, 0.002]], 0.0002);
  return mix(out, band(noise(length, random, decay(0.0012)), 1200, 8000), 0, 0.6);
}

/* ------------------------------------------------------------------- sounds */

/** The knock, then the piece rocking onto its felt. */
function placed(seed, size, hard) {
  const out = silence(0.2);
  mix(out, wood({ size, hard, seed }), 0);
  mix(out, wood({ size: size * 0.94, hard: hard * 0.7, seed: seed + 40 }), 0.031 + (seed % 3) * 0.003, 0.24);
  mix(out, wood({ size: size * 0.9, hard: hard * 0.5, seed: seed + 41 }), 0.053 + (seed % 3) * 0.004, 0.09);
  return out;
}

function snap(seed) {
  const random = dice(seed);
  const out = silence(0.25);
  const clack = struck(0.09, [[1180, 0.9, 0.015], [1840, 1, 0.013], [2710, 0.85, 0.009], [3900, 0.5, 0.0055], [620, 0.5, 0.018]].map(([hz, gain, time]) => [hz * (1 + (random() - 0.5) * 0.06), gain, time]), 0.0003);
  mix(out, clack, 0, 2);
  mix(out, band(noise(0.02, random, decay(0.0024)), 1500, 9500), 0, 1.7);
  mix(out, wood({ size: 1.12, hard: 0.6, seed: seed + 3 }), 0.058, 0.5);
  mix(out, wood({ size: 1.05, hard: 0.3, seed: seed + 4 }), 0.094, 0.14);
  return out;
}

/** Right answers climb. Each step is a small lift of two strings over a low one that never moves. */
const CLIMB = [['A3', 'D4'], ['B3', 'E4'], ['D4', 'F#4'], ['E4', 'A4'], ['F#4', 'B4'], ['A4', 'D5']];
function lift(step) {
  const [from, to] = CLIMB[step];
  const out = silence(0.74);
  mix(out, pluck(note('D3'), { length: 0.7, ring: 0.8, warm: 0.8 }), 0, 0.32);
  mix(out, pluck(note(from), { length: 0.5, ring: 0.6 }), 0, 0.62);
  mix(out, pluck(note(to), { length: 0.66, ring: 1.1, warm: 0.5 }), 0.078, 1);
  if (step >= 3) mix(out, pluck(note('D4'), { length: 0.6, ring: 0.9 }), 0.082, 0.34);
  if (step === 5) mix(out, pluck(note('F#5'), { length: 0.55, ring: 1.2, warm: 0.35 }), 0.156, 0.5);
  return hall(out, { tail: 0.7, wet: 0.09 });
}

function star(step) {
  const hz = note(['A4', 'D5', 'F#5'][step]);
  const out = silence(0.68);
  // A hammered string pair, slightly out with itself.
  mix(out, pluck(hz, { length: 0.65, ring: 1.6, warm: 0.2 }), 0, 0.7);
  mix(out, pluck(hz * 1.004, { length: 0.65, ring: 1.6, warm: 0.2, seed: 90 }), 0.004, 0.6);
  mix(out, struck(0.6, [[hz * 2, 0.24, 0.2], [hz * 3.01, 0.12, 0.12]], 0.002));
  mix(out, wood({ size: 0.62, hard: 0.5, seed: 5 + step }), 0, 0.3);
  return hall(out, { tail: 0.9, wet: 0.14 });
}

function wrong() {
  const random = dice(17);
  const out = silence(0.42);
  // A felt-wrapped knock on a thick table: all middle, no edge.
  mix(out, thump(0.4, 168, 96, 0.07), 0, 0.5);
  mix(out, struck(0.3, [[262, 0.8, 0.052], [388, 1, 0.044], [574, 0.7, 0.03], [812, 0.34, 0.018]], 0.0022));
  mix(out, filter(noise(0.12, random, decay(0.02)), 'low', 900), 0, 1.3);
  mix(out, struck(0.2, [[232, 0.6, 0.044], [344, 0.7, 0.036], [506, 0.42, 0.022]], 0.0024), 0.132, 0.62);
  return out;
}

/** Chalk on stone: the pressure stutters, so the scratch does. */
function chalk() {
  const random = dice(23);
  const out = silence(0.56);
  for (const [at, length, loud, pitch] of [[0, 0.1, 0.8, 1], [0.15, 0.08, 0.62, 1.12], [0.27, 0.24, 1, 0.92]]) {
    let grip = 0;
    const stroke = noise(length, random, (t) => {
      if (random() < 0.012) grip = 0.35 + random() * 0.65;
      grip *= 0.9985;
      return Math.sin((Math.PI * t) / length) ** 0.6 * (0.25 + grip);
    });
    mix(out, band(stroke, 1700 * pitch, 5200 * pitch), at, loud);
    mix(out, filter(stroke, 'band', 2650 * pitch, 6), at, loud * 0.9);
    mix(out, wood({ size: 0.6, hard: 0.6, seed: 60 + Math.round(at * 100), length: 0.05 }), at, 0.24);
  }
  return out;
}

function heartLost() {
  const out = silence(0.66);
  mix(out, thump(0.2, 128, 66, 0.055), 0, 0.9);
  mix(out, thump(0.22, 104, 56, 0.06), 0.16, 0.62);
  mix(out, pluck(note('F4'), { length: 0.3, ring: 0.28, warm: 0.85 }), 0.02, 0.6);
  mix(out, pluck(note('C4'), { length: 0.45, ring: 0.42, warm: 0.88 }), 0.17, 0.72);
  return out;
}
function heartGained() {
  const out = silence(0.8);
  mix(out, thump(0.2, 112, 70, 0.05), 0, 0.6);
  mix(out, thump(0.22, 128, 78, 0.055), 0.14, 0.75);
  mix(out, pluck(note('A3'), { length: 0.5, ring: 0.7, warm: 0.75 }), 0, 0.55);
  mix(out, pluck(note('D4'), { length: 0.55, ring: 0.9, warm: 0.7 }), 0.14, 0.7);
  mix(out, pluck(note('F#4'), { length: 0.5, ring: 1, warm: 0.6 }), 0.28, 0.7);
  return hall(out, { tail: 0.7, wet: 0.08 });
}

function coins() {
  const out = silence(0.5);
  [[0, 0.8], [0.074, 0.55], [0.121, 1], [0.196, 0.4], [0.231, 0.28]].forEach(([at, gain], i) => mix(out, coin(70 + i), at, gain));
  mix(out, wood({ size: 0.8, hard: 0.3, seed: 71 }), 0, 0.3);
  return out;
}

function combo() {
  const out = silence(0.96);
  mix(out, wood({ size: 0.9, hard: 0.6, seed: 81 }), 0, 0.4);
  ['D4', 'F#4', 'A4', 'D5'].forEach((name, i) => mix(out, pluck(note(name), { length: 0.85, ring: 1.2, warm: 0.45 }), i * 0.052, 0.6 + i * 0.13));
  return hall(out, { tail: 0.9, wet: 0.13 });
}

function levelUp() {
  const out = silence(1.62);
  ['D4', 'A4', 'B4', 'D5', 'E5', 'F#5'].forEach((name, i) => mix(out, pluck(note(name), { length: 0.9, ring: 1.2, warm: 0.42 }), i * 0.092, 0.6 + i * 0.07));
  mix(out, strum(['D3', 'A3', 'D4', 'F#4', 'A4'], { length: 0.95, gap: 0.016 }), 0.6, 0.62);
  mix(out, bell(note('D5'), { length: 0.98, time: 0.8, bright: 0.6 }), 0.62, 0.42);
  return hall(out, { tail: 1.3, wet: 0.18 });
}

/** A key, two pins, a heavy bolt, and then whatever was behind the door. */
function unlock() {
  const random = dice(97);
  const out = silence(1.2);
  mix(out, band(noise(0.12, random, (t) => Math.sin((Math.PI * t) / 0.12) * (0.4 + 0.6 * random())), 1400, 4800), 0, 0.22);
  mix(out, coin(98, 0.1), 0.02, 0.18);
  for (const [at, gain] of [[0.14, 0.5], [0.2, 0.62]]) mix(out, struck(0.06, [[1320, 0.6, 0.008], [2380, 0.6, 0.006], [3710, 0.3, 0.004]], 0.0003), at, gain);
  mix(out, wood({ size: 1.7, hard: 0.7, seed: 99, length: 0.3 }), 0.33, 1.25);
  mix(out, thump(0.3, 140, 72, 0.07), 0.33, 0.6);
  mix(out, strum(['D3', 'A3', 'E4', 'F#4'], { length: 0.8, gap: 0.03 }), 0.42, 0.6);
  return hall(out, { tail: 0.9, wet: 0.14 });
}

/** A spark, a breath of flame, and the glass warming up around it. */
function lantern() {
  const random = dice(113);
  const out = silence(1.84);
  mix(out, band(noise(0.05, random, decay(0.008)), 2400, 8500), 0, 0.42);
  mix(out, band(noise(0.7, random, swell(0.16, 0.13)), 180, 1100), 0.03, 0.95);
  const glass = silence(1.76);
  [['D4', 0.3, 0.26], ['A4', 0.42, 0.32], ['D5', 0.6, 0.38], ['A5', 0.62, 0.44], ['D6', 0.5, 0.5], ['F#6', 0.34, 0.56], ['B6', 0.16, 0.62]].forEach(([name, gain, rise], n) => {
    const hz = note(name);
    for (let i = 0; i < glass.length; i++) {
      const t = i / RATE;
      const breath = 1 + 0.16 * Math.sin(TAU * (2.1 + n * 0.37) * t + n);
      glass[i] += Math.sin(TAU * hz * t + 0.5 * Math.sin(TAU * 0.9 * t)) * gain * breath * Math.min(1, t / rise) ** 2 * Math.exp(-Math.max(0, t - rise) / 0.42);
    }
  });
  mix(out, glass, 0.08, 0.34);
  return hall(out, { tail: 1.4, wet: 0.2 });
}

/** Wax gives a little, then a little more, then all at once. */
function seal() {
  const random = dice(131);
  const out = silence(1.18);
  let at = 0.012;
  while (at < 0.4) {
    mix(out, chip(random, { bright: 0.75 }), at, 0.14 + at * 0.9 + random() * 0.1);
    at += 0.012 + random() * 0.075 * (1 - at * 1.9);
  }
  mix(out, band(noise(0.44, random, (t) => (t / 0.44) ** 3), 260, 900), 0, 0.28);
  mix(out, struck(0.2, [[640, 0.9, 0.018], [1090, 1, 0.014], [1730, 0.8, 0.01], [2620, 0.5, 0.006], [310, 0.7, 0.03]], 0.0003), 0.44, 1.15);
  mix(out, band(noise(0.09, random, decay(0.009)), 700, 8000), 0.44, 1.3);
  mix(out, thump(0.3, 170, 70, 0.06), 0.44, 0.85);
  mix(out, struck(0.12, [[820, 0.6, 0.012], [1490, 0.6, 0.009]], 0.0003), 0.482, 0.6);
  for (let i = 0; i < 17; i++) mix(out, chip(random, { bright: 1.1 }), 0.53 + (i / 17) ** 1.3 * 0.56 + random() * 0.03, 0.3 * (1 - i / 19) * (0.5 + random() * 0.6));
  return hall(out, { tail: 0.8, wet: 0.1 });
}

function bossHit(critical) {
  const random = dice(critical ? 151 : 149);
  const out = silence(critical ? 1 : 0.46);
  mix(out, thump(0.42, critical ? 200 : 180, critical ? 72 : 88, critical ? 0.12 : 0.085), 0, critical ? 0.6 : 0.4);
  mix(out, wood({ size: 1.4, hard: 0.9, seed: 152, length: 0.3 }), 0, 1.3);
  mix(out, struck(0.22, [[430, 0.8, 0.045], [710, 1, 0.034], [1160, 0.85, 0.022], [1890, 0.6, 0.014]], 0.0004), 0.002, 1);
  mix(out, band(noise(0.12, random, decay(0.017)), 500, 7000), 0, 1.4);
  if (critical) {
    mix(out, struck(0.8, [[587, 0.5, 0.2], [934, 0.6, 0.17], [1511, 0.5, 0.13], [2263, 0.36, 0.09], [3307, 0.2, 0.05]], 0.0006), 0.006, 0.5);
    mix(out, wood({ size: 1.2, hard: 1, seed: 153 }), 0.062, 0.7);
    for (let i = 0; i < 12; i++) mix(out, chip(random, { bright: 0.8 }), 0.16 + random() * 0.55, 0.26 * (1 - i / 14));
    return hall(out, { tail: 1.1, wet: 0.16 });
  }
  return out;
}

/** Knock, KNOCK. */
function bossStrike() {
  const random = dice(163);
  const out = silence(0.8);
  for (const [at, gain, size] of [[0, 0.62, 1.7], [0.142, 1.1, 2.1]]) {
    mix(out, thump(0.5, 165, 66, 0.11), at, gain * 0.62);
    mix(out, wood({ size, hard: 0.8, seed: 164 + Math.round(at * 10), length: 0.34 }), at, gain * 1.2);
    mix(out, struck(0.26, [[312, 0.9, 0.06], [487, 1, 0.046], [768, 0.8, 0.028], [1210, 0.5, 0.016]], 0.0008), at, gain);
    mix(out, band(noise(0.16, random, decay(0.026)), 320, 3200), at, gain * 1.2);
  }
  return hall(out, { tail: 1, wet: 0.15, dark: 2200 });
}

/** The clock remembers how to run, and runs too fast. */
function bossPhase() {
  const out = silence(1.96);
  let at = 0;
  let gap = 0.24;
  for (let i = 0; at < 1.12; i++) {
    mix(out, wood({ size: i % 2 ? 0.78 : 0.62, hard: 0.7, seed: 171 + (i % 2), length: 0.08 }), at, 0.24 + at * 0.36);
    at += gap;
    gap = Math.max(0.045, gap * 0.82);
  }
  const drone = silence(1.24);
  for (let i = 0; i < drone.length; i++) {
    const t = i / RATE;
    const rise = (t / 1.2) ** 2.4 * Math.min(1, (1.24 - t) / 0.03);
    drone[i] = rise * [[73.4, 0.3], [77.8, 0.26], [146.8, 0.42], [155.6, 0.36], [293.7, 0.5], [311, 0.46], [440, 0.3], [622, 0.22]].reduce((sum, [hz, gain]) => sum + Math.sin(TAU * hz * t) * gain, 0);
  }
  mix(out, drone, 0, 0.55);
  mix(out, thump(0.7, 180, 60, 0.18), 1.2, 0.7);
  mix(out, bell(note('D3'), { length: 0.76, time: 1.1, soft: 0.002, bright: 1.6 }), 1.2, 0.95);
  mix(out, bell(note('D#3'), { length: 0.76, time: 0.7, soft: 0.002 }), 1.2, 0.4);
  mix(out, wood({ size: 2, hard: 1, seed: 179, length: 0.3 }), 1.2, 1);
  return hall(out, { tail: 1.5, wet: 0.16, dark: 2400 });
}

/** A cup, a pour, and the small rising notes of something filling up. */
function tea() {
  const random = dice(191);
  const out = silence(1);
  mix(out, struck(0.3, [[1970, 0.5, 0.05], [3260, 0.5, 0.045], [4870, 0.26, 0.025]], 0.0005), 0, 0.42);
  mix(out, band(noise(0.72, random, (t) => Math.sin((Math.PI * t) / 0.72) ** 0.7), 500, 2600), 0.1, 0.12);
  for (let i = 0; i < 13; i++) {
    const from = 330 + i * 34 + random() * 90;
    const drop = silence(0.07);
    let phase = 0;
    for (let n = 0; n < drop.length; n++) {
      const t = n / RATE;
      phase += (TAU * (from + 2600 * t)) / RATE;
      drop[n] = Math.sin(phase) * Math.exp(-t / 0.016) * Math.min(1, t / 0.002);
    }
    mix(out, drop, 0.12 + i * 0.05 + random() * 0.018, 0.5 + random() * 0.4);
  }
  mix(out, struck(0.2, [[2130, 0.5, 0.045], [3480, 0.4, 0.035]], 0.0005), 0.84, 0.3);
  return out;
}

/** Down it goes, rolls once, and somewhere above a very large bell notices. */
function toppled() {
  const out = silence(2.8);
  mix(out, wood({ size: 1.6, hard: 0.8, seed: 201, length: 0.3 }), 0, 0.9);
  mix(out, thump(0.4, 150, 74, 0.08), 0, 0.45);
  [[0.13, 0.4], [0.21, 0.3], [0.265, 0.2], [0.3, 0.13]].forEach(([at, gain], i) => mix(out, wood({ size: 1.35 - i * 0.05, hard: 0.5, seed: 202 + i }), at, gain));
  mix(out, bell(note('A2'), { length: 2.38, time: 2.3, soft: 0.005, bright: 2.1 }), 0.42, 1.15);
  mix(out, thump(0.5, 130, 66, 0.13), 0.42, 0.3);
  return hall(out, { tail: 2.2, wet: 0.17, dark: 2000 });
}

/** The king is laid down: a wobble that gives up, and one warm chord. */
function checkmate() {
  const out = silence(1.62);
  mix(out, snap(211), 0, 0.85);
  [[0.24, 0.34], [0.35, 0.32], [0.435, 0.3], [0.5, 0.28], [0.55, 0.26]].forEach(([at, gain], i) => mix(out, wood({ size: 1.1 + i * 0.03, hard: 0.36, seed: 212 + i }), at, gain));
  mix(out, wood({ size: 1.45, hard: 0.66, seed: 219, length: 0.3 }), 0.62, 1);
  mix(out, strum(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], { length: 0.95, gap: 0.02, ring: 1.5 }), 0.66, 0.85);
  mix(out, bell(note('D4'), { length: 0.96, time: 1, bright: 0.7 }), 0.66, 0.5);
  return hall(out, { tail: 1.5, wet: 0.2 });
}

/** Our own small fanfare. Four chords, a tune that keeps climbing, and a bell when it gets there. */
function victory() {
  const out = silence(3.06);
  const beat = 0.158;
  const drum = (at, gain) => { mix(out, thump(0.4, 170, 92, 0.09), at, gain * 0.6); mix(out, wood({ size: 1.6, hard: 0.4, seed: 231 }), at, gain * 0.5); };
  [[0, ['D3', 'A3', 'D4', 'F#4'], 0.7], [4, ['G3', 'B3', 'D4', 'G4'], 0.7], [6, ['A3', 'C#4', 'E4', 'A4'], 0.75], [8, ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], 1]].forEach(([at, chord, gain]) => {
    mix(out, strum(chord, { length: at === 8 ? 1.7 : 0.8, gap: 0.016, ring: at === 8 ? 1.9 : 0.9 }), at * beat, gain * 0.62);
    drum(at * beat, gain * 0.7);
  });
  drum(7 * beat, 0.3);
  [[0, 'F#4', 0.7], [2, 'G4', 0.7], [3, 'A4', 0.75], [4, 'B4', 0.85], [6, 'C#5', 0.85], [7, 'E5', 0.8], [8, 'D5', 1], [10, 'E5', 0.6], [11, 'F#5', 0.9]].forEach(([at, name, gain]) => mix(out, pluck(note(name), { length: at >= 8 ? 1.3 : 0.55, ring: at >= 8 ? 1.8 : 1, warm: 0.32 }), at * beat, gain));
  mix(out, bell(note('D4'), { length: 1.7, time: 1.6, bright: 0.8 }), 8 * beat, 0.6);
  mix(out, bell(note('A4'), { length: 1.2, time: 1.1, bright: 0.6 }), 11 * beat, 0.3);
  return hall(out, { tail: 1.7, wet: 0.2 });
}

/** A door the size of a hill, opening on somewhere new. */
function arrival() {
  const random = dice(241);
  const out = silence(2.86);
  mix(out, bell(note('D3'), { length: 2.8, time: 2, soft: 0.01, bright: 1.1 }), 0, 0.8);
  mix(out, band(noise(2.6, random, (t) => Math.sin((Math.PI * t) / 2.6) ** 2 * (0.75 + 0.25 * Math.sin(TAU * 0.8 * t))), 240, 900), 0.1, 0.34);
  // Bowed low strings: a dull saw, two to a part, leaning into each note.
  for (const [name, from, to, gain] of [['D3', 0.1, 2.7, 0.42], ['A3', 0.35, 2.7, 0.42], ['E4', 0.75, 1.75, 0.36], ['F#4', 1.55, 2.7, 0.42]]) {
    const part = silence(to - from);
    for (const drift of [0.9985, 1.0015]) {
      const hz = note(name) * drift;
      for (let i = 0; i < part.length; i++) {
        const t = i / RATE;
        const left = part.length / RATE - t;
        const shape = Math.min(1, t / 0.42) ** 1.5 * Math.min(1, left / 0.5) ** 1.5;
        let tone = 0;
        for (let h = 1; h <= 7; h++) tone += Math.sin(TAU * hz * h * t + 0.05 * h * Math.sin(TAU * 5.1 * t)) / h ** 1.35;
        part[i] += tone * shape;
      }
    }
    mix(out, part, from, gain * 0.4);
  }
  return hall(out, { tail: 2, wet: 0.2, dark: 2600 });
}

const tap = () => struck(0.07, [[540, 0.8, 0.011], [1120, 0.9, 0.0075], [2050, 0.45, 0.004]], 0.0005);
const pickup = () => {
  const out = silence(0.1);
  mix(out, band(noise(0.05, dice(5), swell(0.012, 0.01)), 900, 4200), 0, 0.42);
  return mix(out, wood({ size: 0.72, hard: 0.5, seed: 6, length: 0.09 }), 0.014, 0.7);
};
const check = () => {
  const out = silence(1.34);
  mix(out, bell(note('A3'), { length: 1.3, time: 1.15, soft: 0.004, bright: 0.85 }), 0.006, 1);
  mix(out, wood({ size: 1.1, hard: 0.35, seed: 15 }), 0, 0.42);
  return hall(out, { tail: 1.1, wet: 0.14 });
};

/** name: [maker, loudness target, sample rate]. Quiet things happen often; loud things happen once. */
const SOUNDS = {
  tap: [tap, -35, 44100],
  pickup: [pickup, -34, 44100],
  'move-1': [() => placed(10, 1, 0.5), -26, 44100],
  'move-2': [() => placed(11, 1.06, 0.46), -26, 44100],
  'move-3': [() => placed(12, 0.95, 0.54), -26, 44100],
  'capture-1': [() => snap(20), -23, 44100],
  'capture-2': [() => snap(21), -23, 44100],
  check: [check, -22, 22050],
  checkmate: [checkmate, -19, 22050],
  ...Object.fromEntries(CLIMB.map((_, i) => [`correct-${i + 1}`, [() => lift(i), -22, 22050]])),
  wrong: [wrong, -23, 22050],
  combo: [combo, -20, 22050],
  hint: [chalk, -29, 22050],
  ...Object.fromEntries([0, 1, 2].map((i) => [`star-${i + 1}`, [() => star(i), -22, 22050]])),
  'heart-lost': [heartLost, -23, 22050],
  'heart-gained': [heartGained, -23, 22050],
  tempi: [coins, -26, 44100],
  'level-up': [levelUp, -19, 22050],
  unlock: [unlock, -20, 22050],
  lantern: [lantern, -22, 22050],
  seal: [seal, -19, 22050],
  'boss-hit': [() => bossHit(false), -19, 22050],
  'boss-critical': [() => bossHit(true), -17, 22050],
  'boss-strike': [bossStrike, -17, 22050],
  'boss-phase': [bossPhase, -17, 16000],
  tea: [tea, -26, 22050],
  toppled: [toppled, -17, 16000],
  victory: [victory, -17, 22050],
  arrival: [arrival, -19, 16000],
};

/* ---------------------------------------------------------------- finishing */

/** How loud it seems: the ear's own weighting, over the fifth of a second it takes an ear to make up its mind. */
function loudness(sound) {
  // Phones have no bass to speak of, so what lives below 250 Hz does not get to count for much.
  const heard = filter(filter(sound, 'high', 250), 'high', 180);
  const lifted = filter(heard, 'high', 1500);
  const size = seconds(0.2);
  let sum = 0;
  let most = 0;
  const energy = heard.map((x, i) => (x + lifted[i] * 0.5) ** 2);
  for (let i = 0; i < energy.length + size; i++) {
    sum += (energy[i] ?? 0) - (energy[i - size] ?? 0);
    most = Math.max(most, sum / size);
  }
  return 10 * Math.log10(most + 1e-12);
}
const peakOf = (sound) => sound.reduce((most, x) => Math.max(most, Math.abs(x)), 0);

/** Rounds off anything above `knee` so a sharp attack can be loud without clipping. */
const round = (x, knee = 0.6, top = 0.88) => {
  const size = Math.abs(x);
  return size <= knee ? x : Math.sign(x) * (knee + (top - knee) * Math.tanh((size - knee) / (top - knee)));
};

function finish(sound, target) {
  let out = filter(sound, 'high', 38);
  // Silence at both ends: it starts from nothing and the last of it is eased out.
  const fade = Math.min(Math.round(out.length * 0.3), seconds(0.06));
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / 24) * Math.sin((Math.PI / 2) * Math.min(1, (out.length - 1 - i) / fade)) ** 2;
  // Rounding peaks lowers loudness a little, so aim again until it sits still.
  let gain = 10 ** ((target - loudness(out)) / 20);
  for (let i = 0; i < 4; i++) gain *= 10 ** ((target - loudness(out.map((x) => round(x * gain)))) / 20);
  out = out.map((x) => round(x * gain));
  out[0] = 0;
  out[out.length - 1] = 0;
  return out;
}

/** Fewer samples, with everything above the new limit taken out first. */
function resample(sound, to) {
  if (to === RATE) return sound;
  const ratio = RATE / to;
  const reach = 48;
  const cut = (to * 0.455) / RATE;
  const out = new Float64Array(Math.floor(sound.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const middle = i * ratio;
    let sum = 0;
    let weight = 0;
    for (let n = Math.ceil(middle - reach); n <= middle + reach; n++) {
      const d = n - middle;
      const w = (Math.abs(d) < 1e-9 ? 2 * cut : Math.sin(TAU * cut * d) / (Math.PI * d)) * (0.54 + 0.46 * Math.cos((Math.PI * d) / reach));
      sum += (sound[n] ?? 0) * w;
      weight += w;
    }
    out[i] = sum / weight;
  }
  out[0] = 0;
  out[out.length - 1] = 0;
  return out;
}

function wav(sound, rate) {
  const data = Buffer.alloc(44 + sound.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + sound.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(sound.length * 2, 40);
  sound.forEach((x, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + i * 2));
  return data;
}

/** Same length, and no sample further off than rounding could explain. */
const same = (a, b) => {
  if (a.length !== b.length) return false;
  for (let i = 44; i < a.length; i += 2) if (Math.abs(a.readInt16LE(i) - b.readInt16LE(i)) > 1) return false;
  return true;
};

const flags = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
let total = 0;
let wrongFiles = 0;
for (const [name, [make, target, rate]] of Object.entries(SOUNDS)) {
  const sound = finish(make(), target);
  const file = wav(resample(sound, rate), rate);
  const where = path.join(OUT, `${name}.wav`);
  total += file.length;
  if (flags.includes('--check')) {
    const ok = fs.existsSync(where) && same(fs.readFileSync(where), file);
    if (!ok) { wrongFiles++; console.log(`differs: ${name}.wav`); }
  } else {
    fs.writeFileSync(where, file);
  }
  if (flags.includes('--list')) console.log(`${name.padEnd(14)} ${(sound.length / RATE).toFixed(2)} s  peak ${(20 * Math.log10(peakOf(sound))).toFixed(1).padStart(5)} dB  loudness ${loudness(sound).toFixed(1)}  ${(file.length / 1024).toFixed(0).padStart(4)} KB`);
}
console.log(`${Object.keys(SOUNDS).length} sounds, ${(total / 1024 / 1024).toFixed(2)} MB${flags.includes('--check') ? (wrongFiles ? `, ${wrongFiles} do not match` : ', all match') : ''}`);
if (wrongFiles) process.exit(1);
