/** Everything under the thumb: wood, paper, leather, brass. Nothing here ever beeps. */
import { add, forPhones, band, creak, dice, fall, high, hump, inSpace, line, noise, press, scatter, silence, smooth, space, struck, sweep, thump, vary } from './dsp.mjs';
import { cloth } from './flesh.mjs';
import { leather, notch, rub } from './guns.mjs';

/** A knuckle, a peg, a plank. `size` 1 is a cigar box. */
export function knock(random, size = 1, hard = 0.5) {
  const x = silence(0.16);
  add(x, struck(0.15, vary([[330 / size, 0.6, 0.06], [590 / size, 1, 0.05], [960 / size, 0.8, 0.035], [1540 / size, 0.5, 0.022], [2600 / size, 0.3 * hard * 2, 0.012]], random, 0.03)), 0, 1);
  add(x, band(noise(0.012, random, fall(0.006)), 1100, 6500), 0, hard);
  return x;
}
/** Dry paper: a thousand small folds. */
export function paper(random, length, { bright = 1, busy = 260, curve = hump(length, 0.7) } = {}) {
  const x = silence(length + 0.03);
  add(x, band(noise(length, random, (t) => curve(t) * 0.5), 900 * bright, 7000), 0, 0.5);
  scatter(x, random, (t) => busy * curve(t), () => [band(noise(random.range(0.003, 0.012), random, fall(0.006)), random.range(900, 2400) * bright, 8500), random.range(0.15, 1)], { to: length });
  return x;
}
export function coinTone(random, k = 1) {
  const x = silence(0.4);
  const f = 1 + random.bell(0.03);
  add(x, struck(0.36, [[1890, 0.45, 0.2], [3120, 0.9, 0.24], [4760, 0.65, 0.16], [6510, 0.35, 0.1], [8800, 0.16, 0.06]].map(([a, b, c]) => [a * f * k, b, c])));
  add(x, high(noise(0.004, random, fall(0.002)), 2500), 0, 0.5);
  return x;
}
const r = (name) => dice(`ui/${name}`);
export const ui = {
  tap: () => high(knock(r('tap'), 0.95, 0.45), 160),
  back: () => { const d = r('back'); const x = silence(0.24); add(x, knock(d, 1.45, 0.3), 0, 1); add(x, rub(0.1, d, 500, 2400), 0.02, 0.25); return high(x, 120); },
  open: () => { const d = r('open'); const x = silence(0.42); add(x, creak(0.2, d, line([[0, 60], [0.2, 130]]), [[420, 10, 1], [760, 12, 0.8], [1290, 10, 0.5]]), 0, 0.35); add(x, knock(d, 1.7, 0.5), 0.13, 1); add(x, paper(d, 0.2, { busy: 120 }), 0.12, 0.25); return high(x, 90); },
  equip: () => { const d = r('equip'); const x = silence(0.6); add(x, cloth(2), 0, 0.5); add(x, leather(0.2, d, { pace: line([[0, 70], [0.2, 160]]) }), 0.06, 0.9); add(x, notch(d, { f: 2300, ring: 0.06, hard: 0.7 }), 0.27, 0.7); add(x, notch(d, { f: 2700, ring: 0.05, hard: 0.5 }), 0.33, 0.35); return high(x, 120); },
  deny: () => { const d = r('deny'); const x = silence(0.4); add(x, knock(d, 2.1, 0.25), 0, 1); add(x, knock(d, 2.3, 0.2), 0.12, 0.8); add(x, thump(0.12, 150, 104, 0.09), 0, 0.4); return forPhones(high(x, 80), 0.6); },
  tab: () => { const d = r('tab'); const x = silence(0.2); add(x, rub(0.05, d, 900, 4000), 0, 0.4); add(x, knock(d, 0.72, 0.6), 0.04, 1); return high(x, 200); },
  paper: () => high(paper(r('paper'), 0.26), 300),
  page: () => { const d = r('page'); const x = silence(0.55); add(x, sweep(noise(0.32, d, hump(0.32, 1.2)), 'band', line([[0, 900], [0.3, 3600]], true), 0.9), 0, 0.7); add(x, paper(d, 0.36, { busy: 150, bright: 0.9 }), 0, 0.6); add(x, band(noise(0.05, d, fall(0.035)), 300, 2200), 0.33, 0.7); return high(x, 220); },
  pin: () => { const d = r('pin'); const x = silence(0.3); add(x, paper(d, 0.07, { busy: 200 }), 0, 0.3); add(x, knock(d, 1.1, 0.8), 0.05, 1); add(x, struck(0.12, [[3420, 0.4, 0.07], [5210, 0.3, 0.05]]), 0.05, 0.3); return high(x, 180); },
  toggle: () => { const d = r('toggle'); const x = silence(0.2); add(x, notch(d, { f: 2050, ring: 0.03, frame: 1 }), 0, 0.5); add(x, notch(d, { f: 1750, ring: 0.035, frame: 1.2 }), 0.055, 0.9); return high(x, 180); },
};
/** Lifted before it falls (the lift is somebody else's cloth), and then the whole wall knows about it. */
export function stamp() {
  const d = r('stamp');
  const x = silence(1.1);
  add(x, thump(0.4, 165, 62, 0.3, { over: 1.2 }), 0, 1.1);
  add(x, struck(0.4, vary([[104, 0.8, 0.26], [172, 1, 0.22], [268, 1, 0.18], [417, 0.8, 0.12], [655, 0.55, 0.08], [1010, 0.35, 0.05]], d, 0.03)), 0, 0.9);
  add(x, band(noise(0.09, d, fall(0.05)), 500, 5200), 0, 1.3);
  add(x, paper(d, 0.16, { busy: 420, curve: fall(0.14) }), 0.012, 0.55);
  // Nails, a frame, a lantern: everything that was hanging quietly.
  scatter(x, d, line([[0.02, 90], [0.2, 36], [0.6, 0]]), (t) => [struck(0.09, [[d.range(1900, 5400), 0.6, 0.05], [d.range(900, 1700), 0.5, 0.04]]), d.range(0.06, 0.3) * Math.exp(-t / 0.3)], { from: 0.02, to: 0.6 });
  return inSpace(high(press(forPhones(x), 1.7), 42), space({ t60: [0.5, 0.55, 0.35], pre: 0.005, seed: 95, dark: 5000 }), 0.22);
}
export function unroll() { const d = r('unroll'); const x = silence(1); add(x, paper(d, 0.72, { busy: 230, curve: (t) => smooth(t / 0.05) * (1 - t / 0.8) }), 0, 0.8); add(x, sweep(noise(0.7, d, hump(0.7)), 'band', line([[0, 700], [0.6, 2400]], true), 0.8), 0, 0.5); add(x, knock(d, 1.2, 0.5), 0.74, 0.5); return high(x, 200); }
export const coin = (n) => high(coinTone(dice(`coin/${n}`)), 400);
export function coins() { const d = r('coins'); const x = silence(0.95); [0, 0.07, 0.115, 0.19, 0.235, 0.33, 0.41].forEach((at, i) => add(x, coinTone(d), at, [0.8, 0.6, 1, 0.5, 0.7, 0.4, 0.25][i])); add(x, knock(d, 1.3, 0.2), 0, 0.5); return high(x, 250); }
export function buy() { const d = r('buy'); const x = silence(1); add(x, coins(), 0, 0.8); add(x, knock(d, 2, 0.4), 0.38, 1); add(x, struck(0.5, [[2093, 0.6, 0.5], [3322, 0.4, 0.35], [5274, 0.25, 0.2]]), 0.4, 0.4); return high(x, 150); }
export function flip() { const d = r('flip'); const x = silence(0.95); add(x, notch(d, { f: 3000, ring: 0.03 }), 0, 0.4); const ring = struck(0.9, [[3120, 0.7, 1], [4760, 0.6, 0.9], [6510, 0.3, 0.6]]); for (let i = 0; i < ring.length; i++) ring[i] *= 0.5 + 0.5 * Math.sin((i / 48000) * Math.PI * 2 * 21); add(x, ring, 0.01, 0.7); return high(x, 700); }
export const tick = () => high(knock(r('tick'), 0.62, 0.7), 300);
