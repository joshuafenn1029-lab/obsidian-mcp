/** Throats: a pair of vocal folds and a pipe that changes shape. People, a crow, a horse, a coyote, an owl. */
import { add, band, clamp, dice, eq, fall, high, hump, inSpace, level, line, low, noise, press, RATE, reson, scatter, sec, silence, smooth, space, sum, swell, TAU, thump, tone } from './dsp.mjs';

/** One opening and closing of the folds (Liljencrants-Fant). `tense` 0 is a sigh, 1 is a man lifting an anvil. */
function folds(tense) {
  const rd = clamp(3 * (1 - tense), 0.5, 2.7);
  const ra = -0.01 + 0.048 * rd, rk = 0.224 + 0.118 * rd;
  const rg = ((rk / 4) * (0.5 + 1.2 * rk)) / (0.11 * rd - ra * (0.5 + 1.2 * rk));
  const tp = 1 / (2 * rg), te = tp + tp * rk, eps = 1 / ra, shift = Math.exp(-eps * (1 - te)), delta = 1 - shift;
  const lower = -(te - tp) / 2 + ((1 / eps) * (shift - 1) + (1 - te) * shift) / delta;
  const omega = Math.PI / tp, s = Math.sin(omega * te);
  const alpha = Math.log((-Math.PI * s * -lower) / (tp * 2)) / (tp / 2 - te);
  const e0 = -1 / (s * Math.exp(alpha * te));
  return (t) => (t > te ? (-Math.exp(-eps * (t - te)) + shift) / delta : e0 * Math.exp(alpha * t) * Math.sin(omega * t));
}
/**
 * f0, tense, voice, breath: curves of seconds. tongue: t -> [place 10-30, height 1.6 closed - 3.4 open]. lips: t -> opening 0.2-1.8.
 * `size` 1 is a man, 0.86 a woman. `rough`: how badly the folds keep time.
 */
export function throat(length, random, { f0, tense = () => 0.6, voice, breath = () => 0, tongue = () => [13, 2.5], lips = () => 1.5, size = 1, rough = 0.03 }) {
  const n = Math.round(47 * size);
  const out = silence(length);
  const R = new Float64Array(n), L = new Float64Array(n), jr = new Float64Array(n + 1), jl = new Float64Array(n + 1), k = new Float64Array(n + 1);
  const mold = (t) => {
    const [place, tall] = tongue(t), lip = lips(t);
    let before = 0;
    for (let i = 0; i < n; i++) {
      const at = (i / n) * 44;
      let d = at < 7 ? 0.62 : at < 12 ? 1.1 : 1.5;
      if (at >= 10 && at < 39) { const fixed = 2 + (tall - 2) / 1.5; d = 1.5 - (1.5 - fixed + 1.7) * Math.cos((1.1 * Math.PI * (place - at)) / 22) * 0.92; }
      if (at >= 39) d = lip;
      const area = Math.max(0.05, d) ** 2;
      if (i) k[i] = (before - area) / (before + area);
      before = area;
    }
  };
  const air = band(noise(length, random), 350, 5200);
  let p = 0, wave = folds(tense(0)), strength = 1, beat = 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    if (i % 96 === 0) mold(t);
    p += (f0(t) * beat) / RATE;
    if (p >= 1) { p -= 1; wave = folds(tense(t)); beat = 1 + random.bell(rough); strength = 1 + random.bell(rough * 4); }
    const open = 0.3 + 0.7 * Math.max(0, Math.sin(TAU * p));
    const source = wave(p) * voice(t) * strength + air[i] * breath(t) * (voice(t) > 0.02 ? open : 1) * 1.6;
    for (let half = 0; half < 2; half++) {
      jr[0] = L[0] * 0.75 + source; jl[n] = R[n - 1] * -0.85;
      for (let j = 1; j < n; j++) { const w = k[j] * (R[j - 1] + L[j]); jr[j] = R[j - 1] - w; jl[j] = L[j] + w; }
      for (let j = 0; j < n; j++) { R[j] = jr[j] * 0.998; L[j] = jl[j + 1] * 0.998; }
      out[i] += R[n - 1] / 2;
    }
  }
  return high(out, 90);
}

const PEOPLE = { male: { size: 1, pitch: 1 }, female: { size: 0.86, pitch: 1.72 } };
/** The air goes out of somebody. Mostly breath; the voice is only what could not be held back. */
export function grunt(who, n) {
  const random = dice(`grunt/${who}/${n}`);
  const { size, pitch } = PEOPLE[who];
  const [len, top, end, place] = [[0.21, 142, 96, 14], [0.27, 128, 84, 17], [0.17, 158, 118, 12.5]][n - 1];
  const out = silence(len + 0.34);
  add(out, throat(len + 0.3, random, {
    size, rough: 0.05, f0: line([[0, top * pitch * 0.92], [0.035, top * pitch], [len, end * pitch]]), tense: line([[0, 0.86], [len, 0.62]]),
    voice: (t) => smooth(t / 0.012) * smooth((len - t) / (len * 0.62)), breath: line([[0, 0.55], [0.03, 0.22], [len * 0.7, 0.4], [len + 0.06, 0.3], [len + 0.28, 0]]),
    tongue: line2([[0, place, 2.3], [len, place + 4, 2.7]]), lips: line([[0, 1], [0.05, 1.35], [len, 0.7]]),
  }), 0, 1);
  return press(level(high(out, 130)), 1.2);
}
const line2 = (points) => { const a = line(points.map(([t, x]) => [t, x])), b = line(points.map(([t, , y]) => [t, y])); return (t) => [a(t), b(t)]; };
/** One short sound, then breath going out and none coming in. */
export function lastBreath(who, n) {
  const random = dice(`death/${who}/${n}`);
  const { size, pitch } = PEOPLE[who];
  const f = [118, 104][n - 1];
  const sigh = [0.85, 1.05][n - 1];
  const length = 0.25 + sigh + 0.1;
  return press(level(high(throat(length, random, {
    size, rough: 0.09, f0: line([[0, f * pitch * 1.12], [0.05, f * pitch * 1.18], [0.24, f * pitch * 0.8], [length, f * pitch * 0.52]]), tense: line([[0, 0.8], [0.25, 0.45], [length, 0.35]]),
    voice: line([[0, 0], [0.014, 0.9], [0.1, 0.7], [0.24, 0.16], [0.3, 0.07], [0.25 + sigh * 0.5, 0.05], [length - 0.1, 0]]),
    breath: line([[0, 0.5], [0.05, 0.2], [0.22, 0.42], [0.4, 0.46], [0.25 + sigh * 0.6, 0.24], [length - 0.06, 0]]),
    tongue: line2([[0, 14, 2.4], [0.25, 17, 2.8], [length, 21, 2.9]]), lips: line([[0, 1.1], [0.1, 1.4], [length, 0.75]]),
  }), 130)), 1.15);
}
/** In, through the teeth. */
export function breath(n) {
  const random = dice(`breath/${n}`);
  const len = [0.42, 0.55, 0.34][n - 1];
  const air = throat(len, random, { f0: () => 100, voice: () => 0, breath: (t) => hump(len, 0.8)(t) ** 1.3, tongue: () => [24, 2.1], lips: () => 0.85 });
  return high(sum(level(air), band(noise(len, random, hump(len, 1.6)), 2200, 6500), 0.12), 250);
}
/** Not amused. Four short ones, going down. */
export function laugh() {
  const random = dice('laugh');
  const starts = [0.02, 0.2, 0.37, 0.55];
  const at = (t) => starts.filter((s) => s <= t).length - 1;
  const since = (t) => (at(t) < 0 ? 9 : t - starts[at(t)]);
  const out = throat(0.86, random, {
    rough: 0.045, f0: (t) => (124 - at(t) * 9) * (1.06 - 0.9 * Math.min(0.2, since(t))), tense: () => 0.62,
    voice: (t) => smooth(since(t) / 0.012) * smooth((0.095 - since(t)) / 0.06) * (1 - 0.14 * at(t)), breath: (t) => 0.32 * smooth((0.17 - since(t)) / 0.12) + (t < 0.02 ? 0.3 : 0),
    tongue: () => [19, 2.35], lips: () => 1.15,
  });
  return high(level(out), 130);
}

/** A long way off, over open ground. */
const FAR = () => space({ t60: [1.4, 1.8, 0.7], pre: 0.06, build: 0.08, dark: 3600, lowcut: 180, seed: 91 });

/** A crow has a sore throat and an opinion. */
export function caw(random, { length = 0.3, f = 560 } = {}) {
  const wobble = level(low(noise(length + 0.05, random), 90));
  const pitchAt = (t) => f * (0.84 + 0.26 * hump(length, 0.7)(t)) * (1 + 0.05 * wobble[Math.min(wobble.length - 1, sec(t))]);
  const loud = (t) => smooth(t / 0.012) * smooth((length - t) / 0.08) * (0.7 + 0.3 * Math.sin(TAU * 78 * t));
  const raw = tone(length, pitchAt, loud, Array.from({ length: 14 }, (_, i) => [i + 1, 1 / (i + 1) ** 0.55]));
  sum(raw, noise(length, random, loud), 1.3);
  const out = silence(length);
  for (const [hz, q, l] of [[1250, 2.6, 1], [1850, 3.2, 0.85], [3100, 3, 0.4], [620, 2, 0.35]]) sum(out, reson(raw, hz, q), l);
  return level(press(level(out), 1.6));
}
export function crow() {
  const random = dice('crow');
  const out = silence(1.5);
  for (const [at, l, f, k] of [[0, 0.31, 548, 0.9], [0.44, 0.29, 560, 1], [0.92, 0.36, 530, 0.7]]) add(out, caw(random, { length: l, f }), at, k);
  return high(out, 300);
}
export function owl() {
  const random = dice('owl');
  const out = silence(2.6);
  for (const [at, len, f, k] of [[0, 0.34, 318, 0.7], [0.52, 0.12, 330, 0.5], [0.72, 0.5, 336, 1], [1.5, 0.3, 322, 0.75], [1.98, 0.42, 316, 0.7]]) {
    add(out, tone(len, (t) => f * (0.96 + 0.05 * hump(len, 0.5)(t)), hump(len, 0.55), [[1, 1], [2, 0.1], [3, 0.035]]), at, k);
    add(out, reson(noise(len, random, hump(len)), f * 1.02, 8), at, k * 0.5);
  }
  return high(out, 180);
}
export function coyote() {
  const random = dice('coyote');
  const out = silence(3.3);
  const cry = (len, points, k, at) => add(out, tone(len, ((f) => (t) => f(t) * (1 + 0.012 * Math.sin(TAU * 6.2 * t) * smooth(t / 0.5)))(line(points)), (t) => smooth(t / 0.05) * smooth((len - t) / (len * 0.4)), [[1, 1], [2, 0.3], [3, 0.12], [4, 0.05]]), at, k);
  cry(0.14, [[0, 520], [0.05, 900], [0.14, 640]], 0.5, 0);
  cry(0.15, [[0, 560], [0.05, 980], [0.15, 700]], 0.6, 0.26);
  cry(2.1, [[0, 430], [0.25, 860], [0.7, 940], [1.4, 880], [2.1, 560]], 1, 0.6);
  cry(0.9, [[0, 700], [0.12, 1240], [0.9, 780]], 0.35, 1.9);
  return inSpace(high(add(out, reson(noise(2.1, random, hump(2.1)), 880, 4), 0.6, 0.1), 250), FAR(), 0.8, 0.7);
}
/** Blows through its lips, stamps once, shakes its head. */
export function horse() {
  const random = dice('horse');
  const out = silence(1.7);
  const flap = (t) => 0.35 + 0.65 * Math.max(0, Math.sin(TAU * (27 * t - 7 * t * t))) ** 1.5;
  add(out, eq(band(noise(0.75, random, (t) => swell(0.05, 0.85)(t) * flap(t)), 240, 4200), [['peak', 620, 1.4, 8], ['peak', 1500, 1.8, 6]]), 0, 1);
  add(out, thump(0.07, 95, 80, 0.06), 0.02, 0.2);
  add(out, thump(0.16, 170, 92, 0.12), 0.98, 0.7);
  add(out, low(noise(0.1, random, fall(0.07)), 1200), 0.98, 1);
  scatter(out, random, line([[0.95, 0], [1.02, 40], [1.35, 26], [1.6, 0]]), () => [tone(0.09, () => random.range(3200, 6200), fall(0.08), [[1, 1], [1.52, 0.6]]), random.range(0.03, 0.1)], { from: 0.95, to: 1.6 });
  return high(out, 80);
}
