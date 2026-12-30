/** Revolvers: seven voices, what the places answer, and everything a hand does with iron and leather. */
import { add, band, creak, dB, dice, eq, fall, filter, high, hump, inSpace, level, line, low, noise, press, put, RATE, reson, scale, scatter, sec, shape, silence, smooth, space, struck, sum, sweep, swell, thump, vary, wide } from './dsp.mjs';

/* ------------------------------------------------------------------- shots */

/** The pressure at the muzzle: up in no time, down through nothing, a little below it, and back. */
function blast(ms) {
  const out = silence((ms * 7) / 1000);
  for (let i = 0; i < out.length; i++) { const t = (i / RATE) * (1000 / ms); out[i] = (1 - t) * Math.exp(-t); }
  return out;
}

/** Burning gas: noise under a closing lid. Closing it takes level away, `keep` gives part of that back, so it gets darker before it gets quieter. */
function gas(random, cutoff, t60, keep = 0.42, q = 0.9) {
  const from = cutoff(0);
  const env = fall(t60);
  return sweep(noise(t60 * 1.3, random, (t) => env(t) * (from / cutoff(t)) ** keep), 'low', cutoff, q);
}

/**
 * crack: [length of the pressure wave in ms, level, brightness of its hiss in Hz]
 * punch: [from Hz, to Hz, seconds to silence, level]   the part you feel; its overtones are what a phone plays
 * body:  [from Hz, to Hz, seconds until it is dull, seconds to silence, level]   burning gas, falling in pitch
 * bark:  [Hz, q, seconds to silence, level]   the note of the thing
 */
const VOICES = {
  standard: { crack: [0.5, 1, 2600], punch: [205, 78, 0.2, 0.62], body: [9000, 520, 0.16, 0.5, 1], bark: [720, 1.2, 0.3, 1], drive: 1.9 },
  heavy: { crack: [0.8, 0.95, 1900], punch: [175, 55, 0.34, 0.85], body: [6800, 270, 0.25, 0.82, 1.15], bark: [450, 1.1, 0.48, 1.15], drive: 2.3 },
  light: { crack: [0.3, 1, 3600], punch: [320, 140, 0.11, 0.42], body: [12000, 1000, 0.09, 0.29, 0.92], bark: [1240, 1.5, 0.16, 0.9], drive: 1.7 },
  crisp: { crack: [0.26, 1.3, 4200], punch: [255, 104, 0.14, 0.5], body: [13500, 720, 0.075, 0.34, 0.9], bark: [1780, 2, 0.14, 0.95], drive: 2 },
  thunder: { crack: [0.7, 1.05, 2100], punch: [195, 49, 0.42, 0.8], body: [8200, 230, 0.3, 1.05, 1.2], bark: [370, 1, 0.55, 1.05], drive: 2.5 },
  grave: { crack: [0.95, 0.75, 1500], punch: [140, 62, 0.3, 0.55], body: [4600, 330, 0.2, 0.62, 0.9], bark: [455, 1.7, 0.46, 1.25], drive: 2 },
  silver: { crack: [0.34, 1.1, 3900], punch: [235, 98, 0.16, 0.5], body: [11500, 780, 0.1, 0.36, 0.9], bark: [1010, 1.7, 0.2, 0.9], drive: 1.8 },
};

/** What only one of them does. */
const EXTRA = {
  /** Second and third load going off inside the first, and grit coming down. */
  thunder(out, random) {
    for (const [at, k] of [[0.036, 0.8], [0.085, 0.62], [0.15, 0.42]]) {
      const t = at * (1 + random.bell(0.12));
      add(out, gas(random, line([[0, 3600], [0.12, 320]], true), 0.42), t, k * 0.95);
      add(out, thump(0.2, 130, 52, 0.18), t, k * 0.35);
    }
    scatter(out, random, line([[0.05, 300], [0.7, 12]]), () => [high(noise(0.004, random, fall(0.003)), 1800), random.range(0.04, 0.2)], { from: 0.05, to: 0.75 });
  },
  /** Not a gun: a heavy lid coming down on a long box. */
  grave(out, random) {
    const box = [[86, 0.4, 0.62], [128, 0.5, 0.5], [203, 0.8, 0.42], [287, 0.9, 0.38], [391, 1, 0.33], [548, 0.95, 0.27], [764, 0.75, 0.2], [1090, 0.5, 0.13], [1520, 0.3, 0.09]];
    add(out, struck(0.9, vary(box, random, 0.02), { soft: 0.0006 }), 0.004, 0.5);
    add(out, struck(0.5, vary(box, random, 0.03), { soft: 0.0009 }), 0.06, 0.2);
    // A breath of the tolling thing underneath it, a semitone apart from itself.
    add(out, shape(struck(1.1, [[146.8, 0.4, 1.2], [155.6, 0.34, 1.1], [349.2, 0.26, 0.9], [370, 0.2, 0.8]]), (t) => smooth(t / 0.09)), 0, 0.15);
  },
  /** The frame rings like a glass that has been told a secret. */
  silver(out, random) {
    const ring = [[2093, 0.55, 0.62], [2107, 0.4, 0.55], [3322, 0.5, 0.46], [4980, 0.42, 0.34], [6911, 0.26, 0.22], [9120, 0.14, 0.13]];
    add(out, shape(struck(0.8, vary(ring, random, 0.006)), (t) => smooth(t / 0.012)), 0.002, 0.2);
  },
  heavy(out, random) { add(out, gas(random, line([[0, 1200], [0.4, 150]], true), 0.7), 0.012, 0.75); },
  crisp(out, random) { add(out, struck(0.2, vary([[3140, 0.5, 0.1], [4710, 0.45, 0.08], [6890, 0.35, 0.05]], random, 0.02)), 0.0015, 0.16); },
};

export function shot(voice, n) {
  const random = dice(`shot/${voice}/${n}`);
  const near = (x, much = 0.05) => x * (1 + random.bell(much));
  const v = VOICES[voice];
  const out = silence(1.4);

  const [ms, hard, hiss] = v.crack;
  const wavefront = blast(near(ms));
  add(out, wavefront, 0, 1.5 * hard);
  // The same wave off the ground, a man's height later, without its edge.
  add(out, low(wavefront, 3800), near(0.0031, 0.12), 0.7 * hard);
  add(out, high(noise(0.03, random, fall(0.018)), hiss), 0, 1.1 * hard);
  add(out, high(noise(0.016, random, fall(0.009)), hiss * 0.7), near(0.0034, 0.2), 0.7 * hard);

  const [pf, pt, plen, plevel] = v.punch;
  // Half a tone and half a rumble: a pure tone would be a drum.
  const chest = press(thump(plen * 1.3, near(pf), near(pt, 0.03), near(plen), { over: 0.9, attack: 0.0007 }), 1.8);
  shape(chest, ((wobble) => (t) => 1 + 0.45 * wobble(t))(readNoise(random, plen * 1.3, 190)));
  add(out, chest, 0.0006, plevel);
  add(out, reson(noise(plen * 1.5, random, fall(plen * 1.2)), near(pt * 1.9), 0.9), 0.0004, plevel * 3.2);

  const [bf, bt, dull, blen, blevel] = v.body;
  const lid = line([[0, near(bf)], [near(dull, 0.08), near(bt * 1.6)], [blen, bt * 0.8]], true);
  add(out, gas(random, lid, near(blen, 0.06)), 0, blevel * 1.15);
  const [kf, kq, klen, klevel] = v.bark;
  add(out, reson(noise(klen * 1.4, random, fall(near(klen))), near(kf), kq), 0.001, klevel * Math.sqrt(kq) * 2.6);

  EXTRA[voice]?.(out, random);
  // The iron itself: hammer, cylinder and frame, after the noise has gone by.
  add(out, struck(0.12, vary([[1780, 0.5, 0.07], [2960, 0.5, 0.06], [4270, 0.35, 0.04]], random, 0.04)), near(0.047, 0.1), 0.05);

  // Everything goes through the same tired membrane: that is what makes it one sound, and loud.
  const pressed = press(eq(high(out, 40), [['lowshelf', 140, 0.7, -2], ['peak', 1150, 0.8, 3], ['peak', 2900, 0.9, 2.5]]), v.drive);
  return eq(high(pressed, 34), [['highshelf', 9500, 0.7, -2.5]]);
}
const readNoise = (random, length, hertz) => { const x = level(low(noise(length, random), hertz), 1); return (t) => x[Math.min(x.length - 1, Math.round(t * RATE))]; };

/* ----------------------------------------------------------- what answers */

/** A plain bang to throw at the walls: nothing below 60 Hz, nothing metallic. */
function bang(random) {
  const out = silence(0.4);
  add(out, blast(0.6), 0, 1.2);
  add(out, sweep(noise(0.35, random, fall(0.2)), 'low', line([[0, 9000], [0.09, 700], [0.3, 300]], true), 0.9), 0, 1.4);
  add(out, reson(noise(0.2, random, fall(0.16)), 620, 1.2), 0, 1.6);
  add(out, thump(0.3, 150, 80, 0.2), 0, 0.22);
  return eq(high(out, 95), [['peak', 850, 0.7, 4], ['peak', 2200, 0.8, 2]]);
}
/** Walls at [seconds, level, side, brightness, how rough]. */
const PLACES = {
  /** Planks close on both sides, bottles on a shelf. */
  room: { length: 1.1, ir: { t60: [0.42, 0.46, 0.34], pre: 0.004, late: 1, dark: 7500, early: [[0.006, 0.5, -0.5, 5200, 0.002], [0.0095, 0.45, 0.6, 4800, 0.002], [0.014, 0.36, 0.2, 4200, 0.003], [0.021, 0.34, -0.7, 3800, 0.004], [0.031, 0.26, 0.7, 3300, 0.005]] },
    after(out, random) { scatter(out, random, line([[0.05, 0], [0.09, 46], [0.5, 9], [0.95, 0]]), () => { const f = random.range(2300, 5200); return [struck(0.16, [[f, 0.6, 0.12], [f * 2.32, 0.4, 0.07], [f * 4.1, 0.2, 0.03]]), random.range(0.01, 0.045), random.range(-0.8, 0.8)]; }); } },
  /** False fronts across the way, then the far end of the street. */
  street: { length: 2.1, ir: { t60: [1.5, 1.15, 0.5], pre: 0.03, late: 0.62, build: 0.05, dark: 6500, early: [[0.047, 0.62, 0.75, 3600, 0.005], [0.071, 0.56, -0.8, 3200, 0.006], [0.118, 0.4, 0.5, 2700, 0.009], [0.163, 0.33, -0.55, 2300, 0.01], [0.236, 0.22, 0.3, 1900, 0.014], [0.418, 0.34, -0.1, 1500, 0.03], [0.61, 0.13, 0.35, 1100, 0.04]] } },
  /** The far wall answers, then the wall behind you, then all of them argue about it. */
  canyon: { length: 4.2, ir: { t60: [3.7, 2.8, 0.9], pre: 0.16, late: 0.66, build: 0.32, dark: 4200, early: [[0.272, 0.72, 0.7, 2400, 0.02], [0.338, 0.36, 0.35, 2000, 0.03], [0.547, 0.55, -0.75, 1700, 0.032], [0.838, 0.38, 0.55, 1300, 0.045], [1.17, 0.26, -0.5, 1000, 0.06], [1.62, 0.17, 0.3, 800, 0.08]] } },
  /** A hole somebody dug: hard walls, closer than a canyon's, and sheet iron on the sheds. */
  quarry: { length: 2.8, ir: { t60: [2.3, 1.7, 0.7], pre: 0.09, late: 0.6, build: 0.12, dark: 5200, early: [[0.083, 0.34, -0.6, 3400, 0.004], [0.168, 0.6, 0.65, 2700, 0.012], [0.247, 0.44, -0.7, 2200, 0.018], [0.395, 0.34, 0.45, 1700, 0.026], [0.58, 0.22, -0.4, 1300, 0.035], [0.83, 0.13, 0.3, 950, 0.05]] },
    after(out, random) { add(out[0], struck(0.5, vary([[412, 0.5, 0.4], [963, 0.4, 0.34], [1571, 0.3, 0.24], [2380, 0.2, 0.16]], random)), 0.086, 0.035); } },
  /** A thousand trunks, none of them an echo. */
  forest: { length: 2.5, ir: { t60: [1.5, 1.95, 1.1], pre: 0.012, late: 1, build: 0.055, dark: 6800, lowcut: 130, split: [420, 3200], early: [[0.021, 0.2, -0.6, 4200, 0.004], [0.036, 0.18, 0.7, 3800, 0.005], [0.74, 0.12, 0.2, 1200, 0.08]] } },
  /** Grass and sky. One hill, a long way off. */
  open: { length: 2.4, ir: { t60: [1.1, 0.75, 0.35], pre: 0.008, late: 0.5, dark: 4200, early: [[0.0062, 0.3, 0, 3000, 0.002], [0.115, 0.13, 0.6, 1800, 0.012], [0.93, 0.2, -0.45, 900, 0.07], [1.31, 0.09, 0.4, 650, 0.1]] } },
};
export function answer(place) {
  const random = dice(`answer/${place}`);
  const p = PLACES[place];
  const out = wide(p.length);
  const ir = space({ length: p.length, seed: 41, ...p.ir });
  const [l, r] = inSpace(bang(random), ir, 1, 0);
  add(out[0], l); add(out[1], r);
  p.after?.(out, random);
  return shape(out, (t) => smooth((p.length - t) / (p.length * 0.4)));
}

/* ---------------------------------------------------------- iron, leather */

/** A small steel part falling into its notch. `size` above 1 is a bigger revolver. */
export function notch(random, { f = 2500, size = 1, ring = 0.05, hard = 1, frame = 0.5 } = {}) {
  const out = silence(0.14);
  const g = f / Math.sqrt(size);
  // Many tones, none of them long enough to be a note.
  add(out, struck(0.12, vary([[g * 0.83, 0.45, ring * 0.8], [g, 0.7, ring], [g * 1.22, 0.5, ring * 0.7], [g * 1.47, 0.9, ring * 0.8], [g * 1.78, 0.5, ring * 0.6], [g * 2.09, 0.65, ring * 0.62], [g * 2.46, 0.45, ring * 0.45], [g * 2.83, 0.45, ring * 0.45], [g * 3.7, 0.3, ring * 0.3]], random, 0.04)));
  add(out, struck(0.1, vary([[540 / size, 0.9, 0.05], [835 / size, 0.8, 0.042], [1290 / size, 0.55, 0.03]], random, 0.04), { soft: 0.0002 }), 0, frame);
  add(out, band(noise(0.014, random, fall(0.009)), g * 0.7, g * 3), 0, 0.9 * hard);
  add(out, high(noise(0.006, random, fall(0.0032)), 1500), 0, 0.8 * hard);
  return out;
}
/** Leather is broad, dull and never quite even. */
const HIDE = [[640, 2.6, 1], [1150, 3, 0.95], [1880, 3.2, 0.65], [2900, 3, 0.3]];
export function leather(length, random, { pace = 150, pitch = 1, grit = 0.9, curve } = {}) {
  const go = typeof pace === 'function' ? pace : () => pace;
  return low(creak(length, random, (t) => go(t) * 2, HIDE.map(([f, q, l]) => [f * pitch, q, l]), { jitter: 0.6, grit, ...(curve ? { curve } : {}) }), 3400 * pitch);
}
export const rub = (length, random, from, to, curve = hump(length)) => band(noise(length, random, curve), from, to);

const HAMMER = {
  //          clicks [seconds, level, pitch], steel, size, ring
  standard: { clicks: [[0, 0.42, 1.06], [0.052, 0.36, 1.14], [0.094, 1, 0.94]], f: 2450, size: 1, ring: 0.055 },
  heavy: { clicks: [[0, 0.5, 1.05], [0.074, 0.42, 1.1], [0.136, 1.1, 0.9]], f: 1720, size: 1.55, ring: 0.075 },
  light: { clicks: [[0, 0.4, 1.05], [0.044, 1, 0.97]], f: 3500, size: 0.72, ring: 0.035 },
  crisp: { clicks: [[0, 0.5, 1.02], [0.06, 1, 0.98]], f: 3150, size: 0.9, ring: 0.028 },
  thunder: { clicks: [[0, 0.55, 1.08], [0.06, 0.5, 1.02], [0.11, 0.45, 1.12], [0.168, 1.15, 0.86]], f: 1880, size: 1.45, ring: 0.09 },
  grave: { clicks: [[0, 0.4, 1], [0.105, 1, 0.92]], f: 1480, size: 1.7, ring: 0.05 },
  silver: { clicks: [[0, 0.45, 1.06], [0.05, 1, 1]], f: 3250, size: 0.85, ring: 0.16 },
};
export function cock(voice) {
  const random = dice(`cock/${voice}`);
  const h = HAMMER[voice];
  const out = silence(0.42);
  for (const [at, loud, k] of h.clicks) add(out, notch(random, { f: h.f * k, size: h.size, ring: h.ring, frame: 0.6 }), at, loud);
  // The cylinder turning under it.
  const last = h.clicks[h.clicks.length - 1][0];
  scatter(out, random, () => 210, () => [high(noise(0.003, random, fall(0.002)), 2600), random.range(0.02, 0.09)], { from: 0.004, to: last });
  if (voice === 'grave') add(out, creak(0.12, random, () => 60, [[310, 9, 1], [540, 10, 0.8], [905, 9, 0.5]]), 0, 0.5);
  if (voice === 'silver') add(out, struck(0.35, [[4186, 0.4, 0.34], [6271, 0.3, 0.22], [8372, 0.14, 0.13]]), last, 0.12);
  return high(out, 180);
}

/** The hammer falls on nothing. The loudest small sound there is. */
export function dryClick() {
  const random = dice('click');
  const out = silence(0.36);
  add(out, notch(random, { f: 2120, size: 1.05, ring: 0.07, hard: 1.5, frame: 1.2 }), 0, 1);
  add(out, struck(0.12, [[402, 0.8, 0.07], [655, 0.6, 0.05]]), 0.0005, 0.5);
  add(out, notch(random, { f: 2900, ring: 0.05, hard: 0.4, frame: 0.2 }), 0.019, 0.22);
  add(out, struck(0.3, [[1420, 0.3, 0.22], [3380, 0.24, 0.16]]), 0, 0.1);
  return high(out, 150);
}

/** Out of the holster: the hide gives, the barrel slides, the front sight clears the lip. */
export function draw(n) {
  const random = dice(`draw/${n}`);
  const out = silence(0.34);
  const pull = 0.15 + n * 0.012;
  add(out, leather(0.09, random, { pace: line([[0, 90], [0.09, 260]]), pitch: 0.9 }), 0, 0.5);
  add(out, sweep(noise(pull, random, (t) => (t / pull) ** 0.7 * smooth((pull - t) / 0.03)), 'band', line([[0, 900], [pull, 3400]], true), 1.1), 0.016, 1.25);
  add(out, rub(pull, random, 2600, 9000, (t) => (t / pull) ** 2 * smooth((pull - t) / 0.012)), 0.016, 0.45);
  add(out, thump(0.09, 210, 130, 0.07), 0.01, 0.22);
  add(out, struck(0.16, vary([[2280, 0.5, 0.11], [3690, 0.6, 0.09], [5450, 0.4, 0.06]], random)), pull + 0.013, 0.34);
  add(out, rub(0.13, random, 500, 2600, swell(0.02, 0.12)), pull, 0.24);
  return high(out, 120);
}
export function holster() {
  const random = dice('holster');
  const out = silence(0.5);
  add(out, struck(0.1, [[2210, 0.5, 0.05], [3540, 0.5, 0.04]]), 0, 0.2);
  add(out, sweep(noise(0.2, random, (t) => smooth(t / 0.03) * smooth((0.2 - t) / 0.05)), 'band', line([[0, 3000], [0.2, 850]], true), 1), 0.012, 0.95);
  add(out, leather(0.14, random, { pace: line([[0, 230], [0.14, 90]]) }), 0.09, 0.6);
  add(out, thump(0.12, 190, 108, 0.1), 0.2, 0.62);
  add(out, low(noise(0.05, random, fall(0.035)), 1400), 0.2, 1);
  add(out, notch(random, { f: 1900, ring: 0.025, hard: 0.4 }), 0.203, 0.16);
  add(out, leather(0.12, random, { pace: 70, pitch: 0.8 }), 0.3, 0.26);
  return high(out, 80);
}
/** Fingers closing round the handle. */
export function grip() {
  const random = dice('grip');
  const out = silence(0.3);
  add(out, low(noise(0.04, random, fall(0.03)), 1100), 0, 0.8);
  add(out, thump(0.08, 170, 120, 0.06), 0, 0.3);
  add(out, leather(0.2, random, { pace: line([[0, 60], [0.2, 130]]), pitch: 0.85 }), 0.03, 0.75);
  return high(out, 90);
}
/** Three pounds of iron on dry ground, and once more on its side. */
export function gunDrop(n) {
  const random = dice(`drop/${n}`);
  const out = silence(0.85);
  const again = 0.17 + n * 0.035;
  for (const [at, k] of [[0, 1], [again, 0.45], [again + 0.082, 0.2]]) {
    add(out, thump(0.16, 175, 92, 0.12), at, 0.8 * k);
    add(out, low(noise(0.09, random, fall(0.06)), 1500), at, 1.2 * k);
    add(out, struck(0.3, vary([[470, 0.6, 0.09], [812, 0.8, 0.11], [1375, 0.9, 0.12], [2160, 0.8, 0.13], [3310, 0.55, 0.1], [4720, 0.3, 0.07]], random, 0.05), { soft: 0.00012 }), at, 0.5 * k);
  }
  scatter(out, random, line([[0, 260], [0.3, 60], [0.6, 0]]), () => [grain(random), random.range(0.05, 0.3)], { to: 0.6 });
  add(out, notch(random, { f: 2700, ring: 0.05, hard: 0.5 }), again + 0.012, 0.22);
  return high(out, 60);
}
/** A crumb of dry earth. */
export function grain(random, bright = 1) {
  const f = random.range(900, 3600) * bright;
  return reson(noise(0.008, random, fall(0.006)), f, 1.4);
}
/** Round the finger, three times, for whoever is watching. */
export function gunSpin() {
  const random = dice('spin');
  const out = silence(0.95);
  let at = 0;
  [0.2, 0.17, 0.155, 0.17].forEach((turn, i) => {
    add(out, sweep(noise(turn * 1.15, random, hump(turn * 1.15, 1.6)), 'band', line([[0, 500], [turn * 0.55, 1500], [turn, 620]], true), 1.5), at, 1.5 - i * 0.12);
    add(out, struck(0.08, vary([[1720, 0.6, 0.05], [2890, 0.6, 0.04], [4410, 0.4, 0.03]], random)), at + turn * 0.82, 0.3);
    at += turn;
  });
  add(out, leather(0.08, random, { pace: 120 }), at, 0.3);
  add(out, thump(0.1, 200, 130, 0.07), at, 0.35);
  add(out, notch(random, { f: 2300, ring: 0.04 }), at + 0.006, 0.3);
  return high(out, 110);
}
/** Brass into steel: slides, stops, rings a very little. */
export function reloadRound(n) {
  const random = dice(`round/${n}`);
  const out = silence(0.34);
  add(out, rub(0.075, random, 1800, 7000, hump(0.075, 1.4)), 0, 0.5);
  add(out, struck(0.05, vary([[2900, 0.4, 0.03], [4600, 0.5, 0.03]], random)), 0.004, 0.14);
  const seat = 0.07 + n * 0.006;
  add(out, struck(0.22, vary([[1190, 0.7, 0.05], [2380, 0.9, 0.1], [3870, 0.8, 0.11], [5620, 0.55, 0.08], [7440, 0.25, 0.05]], random, 0.03)), seat, 0.8);
  add(out, struck(0.08, [[395, 0.7, 0.05], [640, 0.6, 0.04]]), seat, 0.5);
  add(out, high(noise(0.005, random, fall(0.003)), 2200), seat, 0.7);
  add(out, notch(random, { f: 3100, ring: 0.03, hard: 0.6, frame: 0.3 }), seat + 0.105, 0.42);
  return high(out, 200);
}
/** The ratchet, running down. */
export function cylinderSpin() {
  const random = dice('cylinder');
  const out = silence(1.15);
  let gap = 0.021;
  for (let at = 0, i = 0; at < 0.98; i++) {
    const k = i % 6 === 0 ? 1.15 : 1;
    add(out, notch(random, { f: 3150 * (1 + (i % 6) * 0.012), size: 0.8, ring: 0.022, hard: 0.7, frame: 0.35 }), at, (0.42 + 0.4 * Math.min(1, gap / 0.09)) * k);
    at += gap;
    gap *= 1.085;
  }
  add(out, rub(0.8, random, 1500, 5200, (t) => 0.7 * Math.exp(-t / 0.3)), 0, 0.12);
  return high(out, 250);
}
export function cylinderClose() {
  const random = dice('close');
  const out = silence(0.36);
  add(out, rub(0.05, random, 1200, 5000, hump(0.05)), 0, 0.2);
  add(out, notch(random, { f: 1980, size: 1.15, ring: 0.075, hard: 1.4, frame: 1.1 }), 0.042, 1);
  add(out, struck(0.12, [[318, 0.9, 0.07], [512, 0.8, 0.06]]), 0.042, 0.6);
  add(out, notch(random, { f: 2850, ring: 0.05, hard: 0.6 }), 0.061, 0.4);
  return high(out, 140);
}

export const PLACE_IDS = Object.keys(PLACES);
export const VOICE_IDS = Object.keys(VOICES);
