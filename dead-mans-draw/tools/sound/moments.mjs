/** Signals, liars, the heart, slow motion, and what bosses do to your senses. A signal begins with its first sample. */
import { add, forPhones, band, creak, dice, fall, high, hump, inSpace, level, line, low, noise, press, put, scale, scatter, sec, shape, silence, smooth, space, struck, sum, sweep, swell, TAU, thump, tone, vary, wide } from './dsp.mjs';
import { cloth, glass, thudSmall } from './flesh.mjs';
import { draw, grain, leather, notch, rub } from './guns.mjs';
import { amp, bell, bowed, drum, pluck, spring } from './instruments.mjs';
import { caw } from './voice.mjs';

const STREET = () => space({ t60: [1.3, 1.1, 0.5], pre: 0.03, build: 0.04, dark: 5200, lowcut: 150, seed: 81, early: [[0.05, 0.35, 0.7, 3200, 0.004], [0.08, 0.3, -0.7, 2800, 0.005]] });
const HILL = () => space({ t60: [2.6, 2.1, 0.8], pre: 0.09, build: 0.15, dark: 3800, lowcut: 90, seed: 82, early: [[0.5, 0.3, 0.6, 1500, 0.05]] });

const WOOD = [[310, 9, 1], [540, 11, 0.85], [905, 10, 0.55], [1480, 9, 0.3]];
const HINGE = [[760, 14, 0.7], [1180, 18, 1], [1890, 18, 0.7], [2740, 15, 0.35]];

export const signals = {
  bell() {
    const x = bell('A4', { length: 3.4, church: true, vel: 1, bright: 1.25, t60: 4.2, seed: 1 });
    add(x, struck(0.1, [[1830, 0.6, 0.05], [2950, 0.6, 0.04], [4720, 0.4, 0.03]]), 0, 0.5);
    return inSpace(x, STREET(), 0.4);
  },
  toll() {
    const x = bell('D3', { length: 5, church: true, vel: 1, bright: 1.9, t60: 7.5, seed: 2 });
    add(x, thump(0.4, 170, 96, 0.3), 0, 0.3);
    add(x, struck(0.12, [[880, 0.6, 0.08], [1410, 0.7, 0.06], [2260, 0.5, 0.04]]), 0, 0.55);
    return inSpace(x, HILL(), 0.45);
  },
  glass() { return inSpace(glass(7, { heavy: 1.35, spill: 0.5 }), space({ t60: [0.4, 0.5, 0.4], pre: 0.004, seed: 83 }), 0.25); },
  whistle() {
    const random = dice('whistle');
    const rise = (t) => 2 ** ((-0.9 * Math.exp(-t / 0.05) - 0.5 * smooth((t - 1.25) / 0.4)) / 12);
    const loud = (t) => smooth(t / 0.02) * (0.93 + 0.07 * Math.sin(TAU * 13 * t)) * smooth((1.65 - t) / 0.32);
    const x = silence(1.9);
    [[369.99, 1], [440, 0.9], [523.25, 0.85], [659.26, 0.6]].forEach(([f, k], i) => add(x, tone(1.7, (t) => f * rise(t) * (1 + 0.0035 * Math.sin(TAU * (4 + i) * t)), loud, [[1, 1], [2, 0.42], [3, 0.2], [4, 0.08]], i), 0, k * 0.3));
    add(x, band(noise(1.75, random, (t) => loud(t) * (0.35 + 1.6 * Math.exp(-t / 0.05))), 900, 9000), 0, 0.26);
    return inSpace(x, HILL(), 0.5);
  },
  crow() {
    const random = dice('startled');
    const x = silence(1.6);
    add(x, caw(random, { length: 0.34, f: 610 }), 0, 1);
    add(x, caw(random, { length: 0.24, f: 640 }), 0.5, 0.65);
    // Wings, in a hurry.
    for (let i = 0; i < 11; i++) add(x, band(noise(0.085, random, hump(0.085, 1.4)), 260, 2600), 0.09 + i * 0.094 * (1 + i * 0.012), 0.75 * (1 - i / 13));
    return inSpace(high(x, 180), space({ t60: [1.6, 1.4, 0.6], pre: 0.12, build: 0.1, dark: 3800, seed: 84, early: [[0.31, 0.4, 0.6, 2200, 0.02]] }), 0.35);
  },
  thunder() {
    const random = dice('thunder');
    const x = wide(4.2);
    for (const side of [0, 1]) {
      // The near end of the bolt first, all of it at once; then the rest of its length arriving.
      add(x[side], high(noise(0.5, random, fall(0.3)), 500), 0, 0.85);
      scatter(x[side], random, line([[0, 160], [0.2, 70], [0.7, 8], [1, 0]]), () => [sweep(noise(0.05, random, fall(0.04)), 'low', line([[0, 9000], [0.04, 900]], true)), random.range(0.4, 1.5)], { to: 1 });
      const roll = level(low(noise(4.2, random), 3.2));
      add(x[side], sweep(noise(4.2, random, (t) => Math.max(0, 0.45 + roll[Math.min(roll.length - 1, sec(t))]) * smooth(t / 0.1) * Math.exp(-t / 1.25)), 'low', line([[0, 2600], [0.8, 700], [4, 170]], true), 0.8), 0.02, 3.4);
      add(x[side], thump(1.2, 90, 48, 1), 0.01, 0.7);
    }
    return high(press(scale(x, 0.5), 2), 34);
  },
  coin() {
    const x = silence(1.4);
    let at = 0, gap = 0.21;
    for (let i = 0; i < 14; i++) {
      add(x, struck(0.6, [[2637, 0.6, 0.42], [2651, 0.4, 0.38], [4870, 0.9, 0.34], [7310, 0.5, 0.2], [9900, 0.25, 0.12]]), at, 0.86 ** (i * 1.4) * (i ? 0.75 : 1));
      add(x, struck(0.06, [[420, 0.6, 0.03], [690, 0.5, 0.025]]), at, 0.4 * 0.8 ** i);
      at += gap; gap *= 0.76;
    }
    return inSpace(high(x, 250), STREET(), 0.2);
  },
  anvil() {
    const random = dice('anvil');
    const x = silence(2.6);
    const iron = [[884, 0.35, 1.1], [1975, 0.8, 2.1], [3163, 1, 1.9], [4318, 0.85, 1.4], [5870, 0.6, 0.9], [7640, 0.35, 0.5], [9880, 0.2, 0.3]];
    add(x, struck(2.5, iron), 0, 0.6);
    add(x, high(noise(0.02, random, fall(0.008)), 1500), 0, 1);
    add(x, thump(0.12, 280, 170, 0.08), 0, 0.4);
    add(x, struck(1.2, vary(iron, random, 0.002)), 0.27, 0.13);
    return inSpace(x, STREET(), 0.25);
  },
  shutter() {
    const random = dice('shutter');
    const x = silence(1.7);
    const board = [[148, 0.8, 0.2], [236, 1, 0.18], [367, 1, 0.15], [571, 0.85, 0.11], [890, 0.6, 0.07], [1370, 0.4, 0.05]];
    for (const [at, k] of [[0, 1], [0.135, 0.52], [0.235, 0.25], [0.31, 0.12]]) {
      add(x, struck(0.4, vary(board, random, 0.03)), at, k);
      add(x, band(noise(0.06, random, fall(0.035)), 500, 6000), at, 1.2 * k);
      add(x, thump(0.2, 180, 88, 0.14), at, 0.55 * k);
    }
    scatter(x, random, line([[0, 120], [0.4, 0]]), () => [struck(0.05, [[random.range(1800, 3600), 0.6, 0.03]]), random.range(0.05, 0.25)], { to: 0.4 });
    add(x, creak(0.75, random, line([[0, 120], [0.75, 38]]), HINGE), 0.42, 0.22);
    return inSpace(high(press(x, 1.4), 70), STREET(), 0.35);
  },
  steam() {
    const random = dice('steam');
    const f = (t) => 1240 * 2 ** ((-5 * Math.exp(-t / 0.055)) / 12) * (1 + 0.004 * Math.sin(TAU * 7 * t));
    const loud = (t) => smooth(t / 0.014) * smooth((1.35 - t) / 0.3);
    const x = tone(1.5, f, loud, [[1, 0.7], [1.012, 0.5], [2, 0.32], [3.01, 0.16]]);
    sum(x, high(noise(1.5, random, (t) => loud(t) * (0.4 + 1.8 * Math.exp(-t / 0.06))), 1300), 0.3);
    return inSpace(x, HILL(), 0.4);
  },
};

/** The moment before: rope, intake, wood. */
export const eves = {
  bell: (r) => creak(0.45, r, line([[0, 34], [0.45, 62]]), WOOD),
  toll: (r) => add(creak(0.6, r, line([[0, 22], [0.6, 40]]), WOOD.map(([f, q, l]) => [f * 0.7, q, l])), leather(0.3, r, { pace: 40, pitch: 0.6 }), 0.1, 0.5),
  glass: (r) => add(rub(0.4, r, 1800, 5200, hump(0.4, 0.7)), struck(0.2, [[2310, 0.4, 0.1], [3900, 0.3, 0.07]]), 0.28, 0.12),
  whistle: (r) => sweep(noise(0.5, r, hump(0.5, 0.8)), 'band', line([[0, 700], [0.5, 2600]], true), 1.2),
  steam: (r) => sweep(noise(0.45, r, hump(0.45, 0.8)), 'band', line([[0, 1200], [0.45, 4200]], true), 1.4),
  crow: (r) => add(add(silence(0.5), cloth(1), 0, 1), band(noise(0.12, r, hump(0.12)), 300, 1800), 0.25, 0.7),
  thunder: (r) => low(noise(0.6, r, hump(0.6)), 420),
  coin: (r) => shape(struck(0.45, [[4870, 0.8, 0.5], [7310, 0.4, 0.4]]), (t) => (0.5 + 0.5 * Math.sin(TAU * 23 * t)) * smooth(t / 0.03) + 0 * r()),
  anvil: (r) => add(add(silence(0.4), struck(0.2, vary([[1450, 0.6, 0.1], [2700, 0.5, 0.08]], r)), 0, 0.5), cloth(2), 0.08, 0.5),
  shutter: (r) => creak(0.5, r, line([[0, 48], [0.5, 105]]), HINGE),
};
export const eve = (id) => high(eves[id](dice(`eve/${id}`)), 120);

/** He did not wait. No bell, no crow: boots, leather, and a string that is out of tune with everything. */
export function dirty() {
  const random = dice('dirty');
  const x = silence(1.7);
  add(x, band(noise(0.16, random, fall(0.12)), 500, 4200), 0, 1.4);
  scatter(x, random, line([[0, 300], [0.2, 0]]), () => [grain(random), random.range(0.2, 0.6)], { to: 0.2 });
  add(x, level(draw(2)), 0.02, 0.6);
  for (const [n, k] of [['D3', 1], ['Eb3', 0.9], ['A3', 0.7], ['Bb3', 0.6]]) add(x, level(pluck('baritone', n, { length: 1.6, vel: 1, seed: 3 })), 0, k * 0.8);
  add(x, level(bowed([[0, 1, 'G#4']], { attack: 0.02, vibrato: 30, body: 'fiddle' })), 0, 0.4);
  add(x, drum({ hz: 70, vel: 1 }), 0, 1.1);
  const out = press(level(x), 1.8);
  return inSpace(out, spring(), 0.16);
}
export function foul() {
  const random = dice('foul');
  const x = silence(0.95);
  add(x, leather(0.12, random, { pace: 130 }), 0, 0.7);
  add(x, notch(random, { f: 1700, ring: 0.05 }), 0.06, 0.8);
  add(x, thudSmall(1), 0.13, 0.7);
  // The string agrees that this was not your best work.
  add(x, level(pluck('baritone', 'F2', { length: 0.7, mute: 0.12, vel: 0.9, bend: line([[0, 1], [0.35, 0.93]]) })), 0.1, 0.9);
  add(x, level(pluck('baritone', 'E2', { length: 0.6, mute: 0.12, vel: 0.8 })), 0.32, 0.7);
  return high(x, 80);
}
export function heartbeat() {
  const x = silence(0.55);
  add(x, thump(0.26, 98, 56, 0.17, { over: 1.5, attack: 0.008 }), 0, 1);
  add(x, thump(0.24, 118, 68, 0.13, { over: 1.4, attack: 0.007 }), 0.2, 0.7);
  add(x, low(noise(0.12, dice('heart'), hump(0.12)), 260), 0, 1.2);
  return press(low(x, 700), 2.2);
}
export function nerveSteady() {
  const random = dice('steady');
  const x = silence(1.3);
  add(x, leather(0.13, random, { pace: 100, pitch: 0.8 }), 0, 0.35);
  // A string touched, not pressed.
  add(x, struck(1.2, [[587.3, 1, 1.3], [1174.7, 0.35, 0.9], [1762, 0.14, 0.5], [146.8, 0.3, 0.8]], { attack: 0.004 }), 0.03, 0.8);
  return inSpace(x, STREET(), 0.2);
}
export function nerveShake() {
  const random = dice('shake');
  const x = silence(0.9);
  for (let i = 0; i < 13; i++) add(x, notch(random, { f: 3000 + random.bell(300), ring: 0.02, hard: 0.4, frame: 0.2 }), i * 0.056 * (1 + random.bell(0.16)), 0.2 + 0.5 * hump(0.8)(i * 0.056 + 0.05));
  add(x, shape(bowed([[0, 0.8, 'Eb3']], { vibrato: 45, attack: 0.1 }), (t) => 0.6 + 0.4 * Math.sin(TAU * 11 * t)), 0, 0.04);
  return high(x, 140);
}
/** One held breath, 1.35 seconds long, that does not end by itself. */
export function tension() {
  const random = dice('tension');
  const x = wide(1.7);
  const rise = (t) => (t / 1.35) ** 1.8 * smooth((1.7 - t) / 0.25);
  for (const [n, pan, k] of [['D4', -0.5, 0.7], ['Eb4', 0.5, 0.65], ['A4', 0, 0.4]]) put(x, shape(level(bowed([[0, 1.5, n]], { seed: 9, attack: 0.05, vibrato: 8, body: 'fiddle' })), rise), 0, k, pan);
  put(x, shape(level(bowed([[0, 1.5, 'D2']], { seed: 8, attack: 0.05, vibrato: 4 })), rise), 0, 0.9, 0);
  put(x, sweep(noise(1.7, random, rise), 'band', line([[0, 300], [1.4, 1400]], true), 1.5), 0, 0.35, 0);
  return x;
}
/** Time drags its heels. */
export function slowIn() {
  const random = dice('slow-in');
  const x = silence(1.1);
  add(x, sweep(noise(1, random, (t) => smooth(t / 0.03) * Math.exp(-t / 0.3)), 'band', line([[0, 3800], [0.9, 160]], true), 1.6), 0, 1.7);
  add(x, tone(1, line([[0, 240], [0.8, 46]], true), (t) => smooth(t / 0.02) * Math.exp(-t / 0.4), [[1, 1], [2.01, 0.5], [3.02, 0.35], [4, 0.2]]), 0, 0.55);
  return high(press(x, 1.6), 40);
}
export function slowOut() {
  const random = dice('slow-out');
  const x = silence(0.8);
  const up = (t) => (t / 0.55) ** 2 * smooth((0.72 - t) / 0.15);
  add(x, sweep(noise(0.75, random, up), 'band', line([[0, 200], [0.6, 3600]], true), 1.4), 0, 1.4);
  add(x, tone(0.75, line([[0, 60], [0.6, 230]], true), up, [[1, 1], [2, 0.5], [3, 0.3]]), 0, 0.4);
  return high(x, 60);
}
/** The red page. One hit the size of a barn, and a string nobody lets go of. */
export function panel() {
  const random = dice('panel');
  const x = silence(3.4);
  add(x, thump(1.6, 130, 44, 1.3, { over: 1.2 }), 0, 1);
  add(x, drum({ hz: 58, vel: 1, length: 1.4 }), 0, 0.9);
  add(x, sweep(noise(1, random, fall(0.8)), 'low', line([[0, 5000], [0.5, 200]], true)), 0, 1.4);
  const press1 = press(level(x), 2.4);
  const held = silence(3.4);
  for (const [n, k, b] of [['D2', 1, 1], ['A2', 0.8, 0.994], ['D3', 0.7, 1.007], ['Eb3', 0.55, 1]]) add(held, level(pluck('baritone', n, { length: 3.3, vel: 1, seed: 7, bend: line([[0, 1], [3, b * 0.985]]) })), 0.012, k);
  add(held, level(bowed([[0.02, 2.4, 'D2'], [2.42, 0.4, 'D2']], { seed: 4, attack: 0.2 })), 0, 0.6);
  sum(press1, amp(level(held), { drive: 2, tremble: 0.45, rate: 6.1 }), 0.75);
  return shape(inSpace(press(level(forPhones(press1, 1.3)), 1.5), spring(), 0.14), (t) => smooth((3.6 - t) / 1.6));
}

export const tricks = {
  sand(r) {
    const x = silence(0.75);
    add(x, sweep(noise(0.3, r, hump(0.3, 1.2)), 'band', line([[0, 700], [0.25, 3400]], true), 1), 0, 1.2);
    scatter(x, r, line([[0.1, 0], [0.17, 900], [0.35, 420], [0.65, 0]]), () => [high(noise(0.004, r, fall(0.003)), 2200), r.range(0.1, 0.5)], { to: 0.66 });
    return high(x, 250);
  },
  glint: () => inSpace(shape(struck(1.4, [[3136, 0.6, 1.5], [3148, 0.5, 1.4], [4699, 0.5, 1.2], [6272, 0.4, 0.9], [7902, 0.3, 0.7], [9397, 0.2, 0.5]]), (t) => smooth(t / 0.09) * (0.8 + 0.2 * Math.sin(TAU * 9 * t))), HILL(), 0.4),
  dark(r) {
    const x = silence(1.6);
    // One lamp after another.
    for (const [at, k] of [[0, 1], [0.2, 0.85], [0.37, 0.9]]) { add(x, sweep(noise(0.3, r, swell(0.02, 0.22)), 'low', line([[0, 1900], [0.2, 160]], true), 1), at, 2 * k); add(x, struck(0.2, [[1870, 0.3, 0.12], [3240, 0.2, 0.08]]), at, 0.16 * k); }
    add(x, level(bowed([[0, 0.9, 'Bb2']], { attack: 0.3 })), 0.42, 0.45);
    return high(x, 70);
  },
  rope(r) {
    const x = silence(0.95);
    add(x, sweep(noise(0.26, r, hump(0.26, 1.6)), 'band', line([[0, 400], [0.2, 2400]], true), 1.8), 0, 1.6);
    add(x, high(noise(0.014, r, fall(0.007)), 900), 0.235, 1.6);
    add(x, creak(0.5, r, line([[0, 150], [0.5, 46]]), WOOD.map(([f, q, l]) => [f * 1.3, q * 0.6, l]), { grit: 0.8 }), 0.27, 0.8);
    return high(x, 150);
  },
  card(r) {
    const x = silence(0.6);
    add(x, high(noise(0.02, r, fall(0.012)), 1200), 0, 0.9);
    for (let i = 0; i < 6; i++) add(x, band(noise(0.012, r, fall(0.008)), 900, 5200), 0.02 + i * 0.013, 0.5);
    add(x, struck(0.12, [[210, 0.8, 0.07], [390, 0.7, 0.05], [720, 0.4, 0.03]]), 0.19, 0.8);
    add(x, band(noise(0.03, r, fall(0.02)), 500, 4000), 0.19, 0.9);
    return high(x, 120);
  },
};
export const trick = (id) => tricks[id](dice(`trick/${id}`));
/** Four sons, one bent steel bar. */
export function triangle() {
  const r = dice('triangle');
  const x = silence(1.6);
  for (let i = 0; i < 7; i++) add(x, struck(1.1, vary([[1396, 0.5, 0.7], [3520, 0.9, 0.8], [5985, 0.7, 0.55], [8820, 0.3, 0.3]], r, 0.004)), i * 0.092, 0.6 + 0.4 * (i % 2));
  return high(x, 500);
}
export function gust() {
  const r = dice('gust');
  const len = 3.6;
  const push = (t) => hump(len, 1.3)(t);
  const x = wide(len);
  for (const c of [0, 1]) {
    add(x[c], sweep(noise(len, r, push), 'band', (t) => 260 + 700 * push(t), 0.8), 0, 1);
    add(x[c], sweep(noise(len, r, (t) => push(t) ** 2), 'band', (t) => 480 + 420 * push(t) + c * 14, 14), 0, 0.8);
  }
  return high(x, 110);
}
export function farThunder() {
  const r = dice('far-thunder');
  const x = wide(4.6);
  for (const c of [0, 1]) { const roll = level(low(noise(4.6, r), 2.6)); add(x[c], sweep(noise(4.6, r, (t) => Math.max(0, 0.35 + roll[Math.min(roll.length - 1, sec(t))]) * hump(4.6, 0.8)(t)), 'low', line([[0, 260], [1.4, 520], [4.6, 150]], true), 0.9), 0, 1); }
  return high(x, 45);
}
export function trainPass() {
  const r = dice('train');
  const len = 7;
  const x = wide(len);
  const near = hump(len, 1.4);
  for (const c of [0, 1]) add(x[c], low(noise(len, r, near), 420), 0, 0.9);
  for (let i = 0, t = 0.3; t < len - 0.4; i++) { const w = near(t); for (const d of [0, 0.11]) put(x, struck(0.12, vary([[310, 0.7, 0.05], [640, 0.6, 0.04], [1220, 0.3, 0.03]], r)), t + d, 0.35 * w, (t / len) * 1.4 - 0.7); t += 0.62 - 0.001 * i; }
  for (let t = 0.2; t < len - 0.3; t += 0.235) put(x, band(noise(0.16, r, swell(0.02, 0.14)), 300, 1700), t, 0.7 * near(t), (t / len) * 1.4 - 0.7);
  return low(high(x, 70), 3200);
}
