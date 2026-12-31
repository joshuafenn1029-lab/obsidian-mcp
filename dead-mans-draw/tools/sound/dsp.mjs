/**
 * The workbench: chance, noise, filters, echoes, spectra and loudness. Plain Node, 48 kHz inside, the same result every time.
 *
 * A sound is a Float64Array; a sound with width is [left, right]. Times are seconds, levels are plain factors unless a name says dB.
 * "Ring" versions treat the array as a circle: what runs over the end comes in at the beginning. Every loop is made that way.
 */
export const RATE = 48000;
export const TAU = Math.PI * 2;

export const sec = (s) => Math.max(0, Math.round(s * RATE));
export const silence = (s) => new Float64Array(sec(s));
export const wide = (s) => [silence(s), silence(s)];
export const dB = (d) => 10 ** (d / 20);
export const toDb = (x) => 20 * Math.log10(Math.max(1e-9, x));
export const cents = (c) => 2 ** (c / 1200);
export const clamp = (x, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };

/** 'D4', 'F#3', 'Bb2' to hertz; numbers pass through. */
export function note(name) {
  if (typeof name === 'number') return name;
  const [, letter, sign, octave] = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);
  return 440 * 2 ** ((step - 9) / 12 + Number(octave) - 4);
}

/* ------------------------------------------------------------------ chance */

export function hash(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}
/** Seeded, so that noise is the same noise every time. */
export function dice(seed) {
  const start = typeof seed === 'string' ? hash(seed) : seed >>> 0;
  let a = start;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  /** Bell curve, clipped at two and a half deviations. */
  next.bell = (sd = 1) => clamp(Math.sqrt(-2 * Math.log(Math.max(1e-9, next()))) * Math.cos(TAU * next()), -2.5, 2.5) * sd;
  next.fork = (label) => dice(hash(`${start}/${label}`));
  return next;
}

/* ------------------------------------------------------------------ mixing */

const EASE = 288;
/** Lays a sound into another from `at` seconds on. Its last six milliseconds are eased out, so no layer can end in a click. */
export function add(into, sound, at = 0, level = 1) {
  const start = Math.round(at * RATE);
  const ease = Math.min(EASE, sound.length >> 2) || 1;
  const last = Math.min(sound.length, into.length - start);
  for (let i = Math.max(0, -start); i < last; i++) into[start + i] += sound[i] * level * Math.min(1, (sound.length - 1 - i) / ease);
  return into;
}
export function addRing(into, sound, at = 0, level = 1) {
  const n = into.length;
  let to = Math.round(at * RATE) % n;
  if (to < 0) to += n;
  const ease = Math.min(EASE, sound.length >> 2) || 1;
  for (let i = 0; i < sound.length; i++) {
    into[to] += sound[i] * level * Math.min(1, (sound.length - 1 - i) / ease);
    if (++to === n) to = 0;
  }
  return into;
}
/** Whole tracks of equal length, untouched. */
export function sum(into, sound, level = 1) {
  if (Array.isArray(into)) { into.forEach((x, i) => sum(x, Array.isArray(sound) ? sound[i] : sound, level)); return into; }
  const n = Math.min(into.length, sound.length);
  for (let i = 0; i < n; i++) into[i] += sound[i] * level;
  return into;
}
/** Equal power: the middle is 3 dB down on each side. */
export const sides = (pan) => { const a = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4; return [Math.cos(a), Math.sin(a)]; };
/** Lays a plain or a wide sound into a wide one. */
export function put(into, sound, at = 0, level = 1, pan = 0, ring = false) {
  const lay = ring ? addRing : add;
  const pair = Array.isArray(sound);
  const [a, b] = pair ? [Math.min(1, 1 - pan), Math.min(1, 1 + pan)] : sides(pan);
  lay(into[0], pair ? sound[0] : sound, at, level * a);
  lay(into[1], pair ? sound[1] : sound, at, level * b);
  return into;
}
/** Any gain that changes with time; `curve` maps seconds to a factor. */
export function shape(sound, curve) {
  if (Array.isArray(sound)) { sound.forEach((x) => shape(x, curve)); return sound; }
  for (let i = 0; i < sound.length; i++) sound[i] *= curve(i / RATE);
  return sound;
}
export function scale(sound, k) {
  if (Array.isArray(sound)) { sound.forEach((x) => scale(x, k)); return sound; }
  for (let i = 0; i < sound.length; i++) sound[i] *= k;
  return sound;
}
export function peak(sound) {
  if (Array.isArray(sound)) return Math.max(...sound.map(peak));
  let m = 0;
  for (let i = 0; i < sound.length; i++) { const x = Math.abs(sound[i]); if (x > m) m = x; }
  return m;
}
/** To a peak of `top`, so that layers can be mixed by plain numbers. */
export const level = (sound, top = 1) => scale(sound, top / (peak(sound) || 1));
export const cut = (sound, length) => (Array.isArray(sound) ? sound.map((x) => x.slice(0, sec(length))) : sound.slice(0, sec(length)));
export const mono = (sound) => (Array.isArray(sound) ? sound[0].map((x, i) => (x + sound[1][i]) / 2) : sound);

/* --------------------------------------------------------------- envelopes */

/** Points [seconds, value] joined by straight lines, or by exponentials where `curved` and both ends are above zero. */
export function line(points, curved = false) {
  let k = 0;
  return (t) => {
    if (t <= points[0][0]) { k = 0; return points[0][1]; }
    if (t < points[k][0]) k = 0;
    while (k < points.length - 2 && t >= points[k + 1][0]) k++;
    const [t0, a] = points[k];
    const [t1, b] = points[k + 1] ?? points[k];
    if (t >= t1) return b;
    const u = (t - t0) / (t1 - t0);
    return curved && a > 0 && b > 0 ? a * (b / a) ** u : a + (b - a) * u;
  };
}
/** Falls to a thousandth in `t60` seconds. */
export const fall = (t60) => (t) => Math.exp((-6.9078 * t) / t60);
/** Comes up over `rise`, then falls. */
export const swell = (rise, t60) => (t) => (t < rise ? smooth(t / rise) : Math.exp((-6.9078 * (t - rise)) / t60));
/** A smooth hump from 0 to `length`. */
export const hump = (length, power = 1) => (t) => (t <= 0 || t >= length ? 0 : Math.sin((Math.PI * t) / length) ** power);
/** Up over `rise`, held, down over the last `fade` of `length`. */
export const hold = (length, rise, fade) => (t) => smooth(t / rise) * smooth((length - t) / fade);

/* ------------------------------------------------------------------- noise */

export function noise(length, random, curve) {
  const out = silence(length);
  if (curve) for (let i = 0; i < out.length; i++) out[i] = (random() * 2 - 1) * curve(i / RATE);
  else for (let i = 0; i < out.length; i++) out[i] = random() * 2 - 1;
  return out;
}
/** A slow wandering value around 0, about -1..1. `rate` is how many times per second it changes its mind. Goes round without a seam. */
export function drift(length, random, rate) {
  const n = sec(length);
  const knots = Math.max(3, Math.round(length * rate));
  const at = Array.from({ length: knots }, () => random.bell(0.55));
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const p = (i / n) * knots;
    const k = Math.floor(p);
    const u = p - k;
    const a = at[(k + knots - 1) % knots], b = at[k % knots], c = at[(k + 1) % knots], d = at[(k + 2) % knots];
    out[i] = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  }
  return out;
}
/** Reads an array made by `drift` as a curve of seconds. */
export const read = (track) => (t) => track[Math.min(track.length - 1, Math.max(0, Math.round(t * RATE)))];

/* ----------------------------------------------------------------- filters */

/** The usual cookbook. `g` is dB, only for peaks and shelves. */
export function design(kind, f, q = Math.SQRT1_2, g = 0) {
  const w = (TAU * clamp(f, 5, RATE * 0.49)) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const A = 10 ** (g / 40);
  const root = 2 * Math.sqrt(A) * alpha;
  const [b0, b1, b2, a0, a1, a2] = {
    low: () => [(1 - cos) / 2, 1 - cos, (1 - cos) / 2, 1 + alpha, -2 * cos, 1 - alpha],
    high: () => [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2, 1 + alpha, -2 * cos, 1 - alpha],
    band: () => [alpha, 0, -alpha, 1 + alpha, -2 * cos, 1 - alpha],
    notch: () => [1, -2 * cos, 1, 1 + alpha, -2 * cos, 1 - alpha],
    peak: () => [1 + alpha * A, -2 * cos, 1 - alpha * A, 1 + alpha / A, -2 * cos, 1 - alpha / A],
    lowshelf: () => [A * (A + 1 - (A - 1) * cos + root), 2 * A * (A - 1 - (A + 1) * cos), A * (A + 1 - (A - 1) * cos - root), A + 1 + (A - 1) * cos + root, -2 * (A - 1 + (A + 1) * cos), A + 1 + (A - 1) * cos - root],
    highshelf: () => [A * (A + 1 + (A - 1) * cos + root), -2 * A * (A - 1 + (A + 1) * cos), A * (A + 1 + (A - 1) * cos - root), A + 1 - (A - 1) * cos + root, 2 * (A - 1 - (A + 1) * cos), A + 1 - (A - 1) * cos - root],
  }[kind]();
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function run([b0, b1, b2, a1, a2], x, ring) {
  const out = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  // On a ring the filter has already been running when the loop begins.
  if (ring) for (let i = Math.max(0, x.length - RATE); i < x.length; i++) { const v = x[i]; const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; }
  for (let i = 0; i < x.length; i++) { const v = x[i]; const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
const each = (sound, fn) => (Array.isArray(sound) ? sound.map(fn) : fn(sound));
export const filter = (sound, kind, f, q, g, ring = false) => { const c = design(kind, f, q, g); return each(sound, (x) => run(c, x, ring)); };
export const low = (sound, f, q, ring) => filter(sound, 'low', f, q, 0, ring);
export const high = (sound, f, q, ring) => filter(sound, 'high', f, q, 0, ring);
export const band = (sound, from, to, ring) => low(high(sound, from, undefined, ring), to, undefined, ring);
/** A resonance at f, 0 dB at its top. */
export const reson = (sound, f, q, ring) => filter(sound, 'band', f, q, 0, ring);
/** Several bumps and dips in a row: [kind, hz, q, dB]. */
export const eq = (sound, list, ring) => list.reduce((x, [kind, f, q, g]) => filter(x, kind, f, q, g, ring), sound);

/** For low things that must be heard on a phone: less of what it cannot play, more of what it can. */
export const forPhones = (sound, much = 1) => eq(sound, [['lowshelf', 210, 0.7, -8 * much], ['peak', 640, 0.7, 5 * much], ['peak', 1700, 0.8, 3 * much]]);

/** A filter whose cutoff moves: `f` maps seconds to hertz. Stable at any speed (trapezoidal state variable). */
export function sweep(sound, kind, f, q = Math.SQRT1_2) {
  const out = new Float64Array(sound.length);
  const k = 1 / q;
  let s1 = 0, s2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0;
  for (let i = 0; i < sound.length; i++) {
    if (i % 12 === 0) { g = Math.tan((Math.PI * clamp(f(i / RATE), 10, RATE * 0.47)) / RATE); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v3 = sound[i] - s2;
    const v1 = a1 * s1 + a2 * v3;
    const v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1;
    s2 = 2 * v2 - s2;
    out[i] = kind === 'low' ? v2 : kind === 'band' ? v1 * k : sound[i] - k * v1 - v2;
  }
  return out;
}

/** Leans into a wall: quiet things pass, loud things are pressed together and grow overtones. */
export function press(sound, drive) {
  if (Array.isArray(sound)) { sound.forEach((x) => press(x, drive)); return sound; }
  const top = Math.tanh(drive);
  for (let i = 0; i < sound.length; i++) sound[i] = Math.tanh(sound[i] * drive) / top;
  return sound;
}
/** Rounds off only what is above `knee`. */
export function rounded(sound, knee = 0.6, top = 0.9) {
  if (Array.isArray(sound)) { sound.forEach((x) => rounded(x, knee, top)); return sound; }
  const room = top - knee;
  for (let i = 0; i < sound.length; i++) { const x = sound[i]; const m = Math.abs(x); if (m > knee) sound[i] = Math.sign(x) * (knee + room * Math.tanh((m - knee) / room)); }
  return sound;
}

/* ------------------------------------------------------------- fast fourier */

const plans = new Map();
function planFor(n) {
  let p = plans.get(n);
  if (!p) {
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), flip = new Uint32Array(n);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((TAU * i) / n); sin[i] = Math.sin((TAU * i) / n); }
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0, v = i; b < bits; b++, v >>= 1) r = (r << 1) | (v & 1); flip[i] = r; }
    plans.set(n, (p = { cos, sin, flip }));
  }
  return p;
}
/** In place, length a power of two. `inverse` includes the division. */
export function fft(re, im, inverse = false) {
  const n = re.length;
  const { cos, sin, flip } = planFor(n);
  for (let i = 0; i < n; i++) { const j = flip[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  const sign = inverse ? 1 : -1;
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = n / size;
    for (let s = 0; s < n; s += size) {
      for (let k = 0, w = 0; k < half; k++, w += step) {
        const c = cos[w], d = sign * sin[w];
        const a = s + k, b = a + half;
        const xr = re[b] * c - im[b] * d, xi = re[b] * d + im[b] * c;
        re[b] = re[a] - xr; im[b] = im[a] - xi;
        re[a] += xr; im[a] += xi;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/** Puts a sound into a space (or a box, or a spring): `ir` is that space's answer to a click, plain or [left, right]. */
export function convolve(sound, ir, ring = false) {
  const pair = Array.isArray(ir);
  const h = pair ? ir : [ir];
  const m = h[0].length;
  let n = 1024;
  while (n < m * 2 || (n < 65536 && n < m * 4)) n <<= 1;
  const hop = n - m + 1;
  const hr = new Float64Array(n), hi = new Float64Array(n);
  hr.set(h[0]);
  if (pair) hi.set(h[1]);
  fft(hr, hi);
  const total = sound.length + m - 1;
  const left = new Float64Array(total), right = pair ? new Float64Array(total) : null;
  const xr = new Float64Array(n), xi = new Float64Array(n);
  for (let at = 0; at < sound.length; at += hop) {
    xr.fill(0); xi.fill(0);
    const last = Math.min(hop, sound.length - at);
    for (let i = 0; i < last; i++) xr[i] = sound[at + i];
    fft(xr, xi);
    // The input is real, so left and right can travel as the real and the imaginary half of one signal.
    for (let i = 0; i < n; i++) { const a = xr[i], b = xi[i]; xr[i] = a * hr[i] - b * hi[i]; xi[i] = a * hi[i] + b * hr[i]; }
    fft(xr, xi, true);
    const end = Math.min(n, total - at);
    for (let i = 0; i < end; i++) left[at + i] += xr[i];
    if (right) for (let i = 0; i < end; i++) right[at + i] += xi[i];
  }
  const wrap = (x) => {
    if (!ring) return x;
    const out = x.slice(0, sound.length);
    for (let i = sound.length; i < total; i++) out[i % sound.length] += x[i];
    return out;
  };
  return right ? [wrap(left), wrap(right)] : wrap(left);
}

/* ------------------------------------------------------------------ spaces */

const energy = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s); };
/**
 * The answer of a place to a click, [left, right].
 * `t60`: seconds to die in the lows, the middle and the highs. `early`: [seconds, level, pan, hertz, spread], single walls.
 * `build`: seconds until the diffuse part is at its loudest (0 in a room, more in a forest or a canyon). `late`: how much of it there is.
 */
export function space({ t60 = [1, 0.8, 0.4], early = [], late = 1, pre = 0.01, build = 0, dark = 9000, length, seed = 1, split = [380, 2600], lowcut = 60 }) {
  const random = dice(seed);
  const n = length ?? Math.max(...t60) * 1.1 + pre;
  const out = [0, 1].map((side) => {
    const x = silence(n);
    if (!late) return x;
    const raw = noise(n, random.fork(`late${side}`));
    const bands = [low(raw, split[0]), high(low(raw, split[1]), split[0]), high(raw, split[1])];
    const from = sec(pre);
    bands.forEach((b, k) => { for (let i = from; i < x.length; i++) { const t = (i - from) / RATE; x[i] += b[i] * Math.exp((-6.9078 * t) / t60[k]) * (build ? 1 - Math.exp(-t / build) : 1); } });
    return x;
  });
  // The diffuse part is levelled first, so the single walls keep their meaning next to it.
  if (late) { const e = Math.hypot(energy(out[0]), energy(out[1])) || 1; scale(out, (late * Math.SQRT2) / e); }
  for (const [at, strength, pan = 0, hertz = 5000, spread = 0.004] of early) {
    // A close wall answers at once; a cliff is many walls, so its answer swells.
    const rise = spread > 0.008 ? spread * 0.4 : 0.0001;
    const burst = low(noise(spread * 6, random, (t) => (1 - Math.exp(-t / rise)) * Math.exp(-t / spread)), hertz);
    put(out, burst, at, strength / (energy(burst) || 1), pan);
  }
  return high(low(out, dark), lowcut);
}
/** A sound and what the place makes of it. */
export function inSpace(sound, ir, wet = 0.25, dry = 1, ring = false) {
  const pair = Array.isArray(sound) ? sound : [sound, sound];
  const out = convolve(mono(sound), ir, ring);
  out.forEach((x, side) => { scale(x, wet); const d = pair[side]; for (let i = 0; i < d.length; i++) x[i] += d[i] * dry; });
  return out;
}

/* --------------------------------------------------------- building blocks */

/**
 * The heart of it: anything struck is a handful of tones that die at their own speed. [hertz, level, seconds to silence, phase].
 * `soft` is the time of contact in seconds: a felt or a palm cannot excite what is faster than itself.
 */
export function struck(length, modes, { soft = 0, attack = 0.0003 } = {}) {
  const out = silence(length);
  const ramp = Math.max(1, sec(attack));
  for (const [f, loud, t60, phase = 0] of modes) {
    if (f > RATE * 0.45 || f < 10) continue;
    const touch = soft ? Math.exp(-((f * soft * 1.6) ** 2)) : 1;
    if (touch < 1e-4) continue;
    const r = Math.exp(-6.9078 / (t60 * RATE));
    const c = Math.cos((TAU * f) / RATE) * r, s = Math.sin((TAU * f) / RATE) * r;
    let re = Math.cos(phase) * loud * touch, im = Math.sin(phase) * loud * touch;
    const last = Math.min(out.length, sec(t60 * 1.35));
    for (let i = 0; i < last; i++) { out[i] += im * (i < ramp ? i / ramp : 1); const x = re * c - im * s; im = re * s + im * c; re = x; }
  }
  return out;
}
/** The same thing twice is never quite the same: moves every tone, level and length of a set of modes a little. */
export const vary = (modes, random, much = 0.03) => modes.map(([f, loud, t60, phase]) => [f * (1 + random.bell(much)), loud * (1 + random.bell(much * 6)), t60 * (1 + random.bell(much * 4)), phase]);
/** A tone that slides down as it dies: the chest of a heavy blow. `over` adds the overtones a phone can play. */
export function thump(length, from, to, t60, { over = 0.7, slide = 0.25, attack = 0.0015 } = {}) {
  const out = silence(length);
  let p = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    p += (TAU * (to + (from - to) * Math.exp((-6.9078 * t) / (t60 * slide * 2.4)))) / RATE;
    const quick = Math.exp((-6.9078 * t) / (t60 * 0.62));
    out[i] = (Math.sin(p) + over * quick * (0.6 * Math.sin(2.01 * p + 0.4) + 0.45 * Math.sin(3.02 * p + 0.9) + 0.26 * Math.sin(4.05 * p + 1.7) + 0.14 * Math.sin(5.1 * p))) * Math.exp((-6.9078 * t) / t60) * Math.min(1, t / attack);
  }
  return out;
}
/** A tone whose pitch and loudness move. `f` and `curve` map seconds to hertz and level; `partials` are [ratio, level]. */
export function tone(length, f, curve, partials = [[1, 1]], phase = 0) {
  const out = silence(length);
  let p = phase;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const hertz = f(t);
    p += (TAU * hertz) / RATE;
    const loud = curve(t);
    if (loud === 0) continue;
    let v = 0;
    for (const [ratio, amount] of partials) if (hertz * ratio < 21000) v += Math.sin(p * ratio) * amount;
    out[i] = v * loud;
  }
  return out;
}
/** One turn of a wave with the given harmonics (n -> level), never above what the rate can hold. Read it with `wave`. */
export function table(harmonic, top, size = 4096) {
  const last = Math.min(size / 4, Math.floor((RATE * 0.45) / top));
  const re = new Float64Array(size), im = new Float64Array(size);
  for (let n = 1; n <= last; n++) { const [a, phase = 0] = [harmonic(n)].flat(); re[n] = a * Math.sin(phase); im[n] = -a * Math.cos(phase); }
  fft(re, im, true);
  const out = new Float64Array(size + 1);
  for (let i = 0; i < size; i++) out[i] = re[i] * size;
  out[size] = out[0];
  return out;
}
/** Plays a table. `f` maps seconds to hertz. */
export function wave(length, tab, f, curve, phase = 0) {
  const out = silence(length);
  const size = tab.length - 1;
  let p = phase;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    p += f(t) / RATE;
    p -= Math.floor(p);
    const at = p * size;
    const k = at | 0;
    out[i] = (tab[k] + (tab[k + 1] - tab[k]) * (at - k)) * curve(t);
  }
  return out;
}
/** Many small things at random moments. `density` maps seconds to events per second, `make(t)` returns [sound, level, pan]. */
export function scatter(into, random, density, make, { from = 0, to, ring = false } = {}) {
  const pair = Array.isArray(into);
  const end = to ?? (pair ? into[0] : into).length / RATE;
  let most = 0.01;
  for (let i = 0; i <= 200; i++) most = Math.max(most, density(from + ((end - from) * i) / 200));
  for (let t = from; ;) {
    t -= Math.log(Math.max(1e-9, random())) / most;
    if (t >= end) return into;
    if (random() * most > density(t)) continue;
    const [sound, loud = 1, pan = 0] = make(t);
    if (pair) put(into, sound, t, loud, pan, ring); else (ring ? addRing : add)(into, sound, t, loud);
  }
}
/**
 * Two things rubbing: they stick, let go, stick again. `pace` maps seconds to slips per second; `modes` [hertz, q, level] is what they are made of.
 */
export function creak(length, random, pace, modes, { jitter = 0.18, grit = 0.25, curve = hump(length, 0.6) } = {}) {
  const slips = silence(length);
  for (let t = 0.002; t < length; t += (1 / Math.max(3, pace(t))) * Math.max(0.2, 1 + random.bell(jitter))) {
    const strength = curve(t) * random.range(0.55, 1);
    const at = sec(t);
    // A slip is quick to go and slow to settle.
    for (let i = 0; i < 40 && at + i < slips.length; i++) slips[at + i] += strength * (i < 3 ? 1 : -0.06) * (1 - i / 40);
  }
  const rub = noise(length, random);
  for (let i = 0; i < slips.length; i++) slips[i] += rub[i] * grit * 0.12 * curve(i / RATE);
  const out = new Float64Array(slips.length);
  for (const [f, q, loud] of modes) sum(out, reson(slips, f, q), loud * Math.sqrt(q));
  return out;
}

/* --------------------------------------------------------------- finishing */

const KWEIGHT = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
/** Sound as the ear weighs it (ITU-R BS.1770). With `phone`, as a phone's speaker plays it: next to nothing below 300 Hz. */
export function heard(sound, phone = false) {
  const x = KWEIGHT.reduce((s, c) => run(c, s, false), sound);
  return phone ? high(high(x, 320), 320, 0.9) : x;
}
/** Loudness in LUFS. `window` seconds: the loudest stretch of that length; 0: all of it. A plain sound counts as coming from the middle. */
export function loudness(sound, { window = 0, phone = false } = {}) {
  const sq = (Array.isArray(sound) ? sound : [sound]).map((x) => heard(x, phone));
  const n = sq[0].length;
  const size = window ? Math.min(n, sec(window)) : n;
  let now = 0, most = 0;
  const power = (i) => { let s = 0; for (const x of sq) s += x[i] * x[i]; return s; };
  for (let i = 0; i < n; i++) { now += power(i); if (i >= size) now -= power(i - size); if (now > most) most = now; }
  // A sound shorter than the window is judged over the whole window: a click is not as loud as a shout.
  return -0.691 + 10 * Math.log10(most / (window ? sec(window) : n) + 1e-12);
}
/** Turns peaks down before they arrive and lets go slowly. Never above `ceiling`. */
export function limit(sound, ceiling = 0.89, { release = 0.09, attack = 0.002, ring = false } = {}) {
  const chans = Array.isArray(sound) ? sound : [sound];
  const n = chans[0].length;
  const g = new Float64Array(n);
  for (let i = 0; i < n; i++) { let m = 0; for (const c of chans) m = Math.max(m, Math.abs(c[i])); g[i] = m > ceiling ? ceiling / m : 1; }
  const pass = (from, to, step, speed) => {
    const k = 1 - Math.exp(-1 / (speed * RATE));
    let e = 1;
    if (ring) for (let i = to - step * Math.min(n, RATE); i !== to; i += step) e = Math.min(g[i], e + (1 - e) * k);
    for (let i = from; i !== to; i += step) { e = Math.min(g[i], e + (1 - e) * k); g[i] = e; }
  };
  pass(0, n, 1, release);
  pass(n - 1, -1, -1, attack);
  for (const c of chans) for (let i = 0; i < n; i++) c[i] *= g[i];
  return sound;
}
/** Slow hands on the fader: evens out what is louder than `threshold` (dB). */
export function squeeze(sound, { threshold = -20, ratio = 3, attack = 0.012, release = 0.18, ring = false } = {}) {
  const chans = Array.isArray(sound) ? sound : [sound];
  const n = chans[0].length;
  const up = 1 - Math.exp(-1 / (attack * RATE)), down = 1 - Math.exp(-1 / (release * RATE));
  let e = 0;
  const follow = (i) => { let m = 0; for (const c of chans) m += c[i] * c[i]; m /= chans.length; e += (m - e) * (m > e ? up : down); };
  if (ring) for (let i = Math.max(0, n - RATE); i < n; i++) follow(i);
  for (let i = 0; i < n; i++) {
    follow(i);
    const over = 10 * Math.log10(e + 1e-12) - threshold;
    if (over > 0) { const g = dB(-over * (1 - 1 / ratio)); for (const c of chans) c[i] *= g; }
  }
  return sound;
}
/** Starts from nothing within `rise` seconds and ends in nothing over `tail`. */
export function trim(sound, rise = 0.0004, tail = 0.05) {
  for (const x of Array.isArray(sound) ? sound : [sound]) {
    const a = Math.max(1, sec(rise)), b = Math.max(1, Math.min(sec(tail), x.length >> 1));
    for (let i = 0; i < a; i++) x[i] *= i / a;
    for (let i = 0; i < b; i++) x[x.length - 1 - i] *= Math.sin((Math.PI / 2) * (i / b)) ** 2;
  }
  return sound;
}
/** Cuts what is quieter than `floor` dB below the peak off the end. */
export function shorten(sound, floor = -60) {
  const chans = Array.isArray(sound) ? sound : [sound];
  const top = peak(sound) * dB(floor);
  let last = chans[0].length - 1;
  while (last > 0 && chans.every((c) => Math.abs(c[last]) < top)) last--;
  const end = Math.min(chans[0].length, last + sec(0.02));
  return Array.isArray(sound) ? chans.map((c) => c.slice(0, end)) : sound.slice(0, end);
}

/* -------------------------------------------------------------- measuring */

/** Average spectrum: [hertz per step, power per step]. */
export function spectrum(sound, size = 4096) {
  const x = mono(sound);
  const power = new Float64Array(size / 2);
  const re = new Float64Array(size), im = new Float64Array(size);
  const hop = size / 2;
  for (let at = 0; at === 0 || at + hop < x.length; at += hop) {
    for (let i = 0; i < size; i++) { re[i] = (x[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((TAU * i) / size)); im[i] = 0; }
    fft(re, im);
    for (let i = 0; i < size / 2; i++) power[i] += re[i] ** 2 + im[i] ** 2;
  }
  return [RATE / size, power];
}
export function centroid(sound) {
  const [step, p] = spectrum(sound);
  let a = 0, b = 0;
  for (let i = 1; i < p.length; i++) { a += p[i] * i * step; b += p[i]; }
  return a / (b || 1);
}
/** Share of the energy between two frequencies. */
export function share(sound, from, to = RATE / 2) {
  const [step, p] = spectrum(sound);
  let inside = 0, all = 0;
  for (let i = 1; i < p.length; i++) { all += p[i]; if (i * step >= from && i * step < to) inside += p[i]; }
  return inside / (all || 1);
}
/** The pitch of a stretch, by how well the sound matches itself one period later: [hertz, how sure (0-1)]. */
export function pitch(sound, { at = 0, length = 0.2, min = 50, max = 3000 } = {}) {
  const x = mono(sound).slice(sec(at), sec(at + length));
  const from = Math.floor(RATE / max), to = Math.min(Math.ceil(RATE / min), x.length >> 1);
  const n = x.length - to - 1;
  const score = new Float64Array(to + 2);
  let e0 = 0;
  for (let i = 0; i < n; i++) e0 += x[i] * x[i];
  for (let lag = Math.max(2, from - 1); lag <= to + 1; lag++) {
    let c = 0, e = 0;
    for (let i = 0; i < n; i++) { c += x[i] * x[i + lag]; e += x[i + lag] * x[i + lag]; }
    score[lag] = c / Math.sqrt(e0 * e + 1e-20);
  }
  let best = from;
  for (let lag = from; lag <= to; lag++) if (score[lag] > score[best]) best = lag;
  // The first peak that is nearly as good is the real period; the others are its multiples.
  for (let lag = from; lag < best; lag++) if (score[lag] > score[best] * 0.94 && score[lag] >= score[lag - 1] && score[lag] >= score[lag + 1]) { best = lag; break; }
  const a = score[best - 1], b = score[best], c = score[best + 1];
  const bend = a - 2 * b + c;
  return [RATE / (best + (bend ? (0.5 * (a - c)) / bend : 0)), b];
}
export const centsOff = (hertz, target) => 1200 * Math.log2(hertz / target);
