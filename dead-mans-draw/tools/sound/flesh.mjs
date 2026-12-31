/** What bullets do to things and people, and how people meet the ground. Heard once and gone: nobody lingers here. */
import { add, forPhones, band, creak, dB, dice, fall, high, hump, level, line, low, noise, press, reson, scale, scatter, shape, silence, smooth, struck, sum, sweep, swell, thump, tone, vary } from './dsp.mjs';
import { grain, leather, rub } from './guns.mjs';

/** The slap every hit begins with: lead, going very fast, arriving at something. */
function smack(random, { from = 400, to = 4200, t60 = 0.06, edge = 0.5 } = {}) {
  const out = silence(0.2);
  add(out, band(noise(0.16, random, fall(t60)), from, to), 0, 1.6);
  add(out, high(noise(0.012, random, fall(0.006)), 2200), 0, edge);
  return out;
}

/** Cloth, then meat. */
export function flesh(n) {
  const random = dice(`flesh/${n}`);
  const out = silence(0.42);
  add(out, smack(random, { from: 380, to: 2600, t60: 0.075, edge: 0.45 }), 0, 1.15);
  add(out, thump(0.2, 240, 105, 0.13, { over: 1 }), 0.0005, 0.75);
  add(out, reson(noise(0.12, random, fall(0.09)), 760 * (1 + random.bell(0.06)), 2), 0, 2);
  // Wet, but short: a few bubbles of it, falling.
  for (let i = 0; i < 4; i++) {
    const f = random.range(420, 900);
    add(out, tone(0.045, line([[0, f * 1.7], [0.04, f * 0.7]]), swell(0.004, 0.05), [[1, 1], [2.1, 0.35]]), 0.028 + i * random.range(0.017, 0.026), 0.13 * (1 - i * 0.18));
  }
  add(out, rub(0.13, random, 300, 1700, swell(0.03, 0.14)), 0.05, 0.3);
  return high(press(out, 1.3), 70);
}
export function head(n) {
  const random = dice(`head/${n}`);
  const out = silence(0.4);
  add(out, smack(random, { from: 700, to: 5200, t60: 0.045, edge: 1 }), 0, 1.1);
  add(out, struck(0.14, vary([[610, 0.8, 0.06], [930, 1, 0.052], [1480, 0.8, 0.04], [2350, 0.55, 0.028], [3480, 0.3, 0.02]], random, 0.04)), 0, 1.1);
  add(out, struck(0.05, vary([[1900, 0.8, 0.016], [2900, 0.8, 0.013], [4300, 0.5, 0.01]], random, 0.06)), 0.0055, 0.8);
  add(out, thump(0.18, 210, 90, 0.12, { over: 1 }), 0.001, 0.62);
  add(out, band(noise(0.12, random, swell(0.012, 0.1)), 500, 2300), 0.02, 0.5);
  return high(press(out, 1.5), 70);
}
/** A green stick, broken indoors. */
export function bone() {
  const random = dice('bone');
  const out = silence(0.34);
  [0, 0.0048, 0.0112, 0.0165, 0.031].forEach((at, i) => {
    add(out, struck(0.05, vary([[1240, 0.8, 0.022], [2070, 1, 0.018], [3260, 0.7, 0.012], [4890, 0.35, 0.008]], random, 0.08)), at, [1, 0.6, 0.85, 0.4, 0.28][i]);
    add(out, high(noise(0.006, random, fall(0.0035)), 1600), at, 0.8 * [1, 0.6, 0.8, 0.35, 0.2][i]);
  });
  add(out, flesh(9), 0.002, 0.5);
  return high(press(out, 1.3), 90);
}
/** A stove lid under a shirt: cast iron, held against a chest, so it rings hard and not for long. */
export function armor(n) {
  const random = dice(`armor/${n}`);
  const out = silence(1.05);
  const lid = [[318, 0.5, 0.5], [547, 0.8, 0.62], [861, 1, 0.66], [1234, 0.9, 0.6], [1702, 0.85, 0.5], [2296, 0.7, 0.4], [2987, 0.5, 0.3], [3874, 0.4, 0.22], [5130, 0.28, 0.15], [6720, 0.16, 0.1]];
  add(out, struck(1, vary(lid, random, 0.02)), 0, 0.62);
  add(out, struck(1, vary(lid, random, 0.004)), 0, 0.3);
  add(out, smack(random, { from: 1200, to: 9000, t60: 0.03, edge: 1.2 }), 0, 0.8);
  add(out, thump(0.2, 200, 98, 0.13), 0, 0.5);
  add(out, struck(0.12, vary(lid, random, 0.03).map(([f, l]) => [f, l, 0.05])), 0.041, 0.2);
  return high(press(out, 1.4), 90);
}
/** Bullet on revolver: a hard bright clang, then the thing turning over in the air. */
export function hitGun() {
  const random = dice('hit-gun');
  const out = silence(0.95);
  const steel = [[1130, 0.5, 0.2], [1760, 0.8, 0.3], [2540, 1, 0.34], [3390, 0.9, 0.3], [4630, 0.7, 0.22], [6180, 0.5, 0.15], [8050, 0.25, 0.1]];
  add(out, struck(0.5, vary(steel, random, 0.02)), 0, 0.7);
  add(out, struck(0.1, vary([[520, 0.8, 0.06], [840, 0.7, 0.05]], random, 0.03)), 0, 0.6);
  add(out, smack(random, { from: 1500, to: 11000, t60: 0.025, edge: 1.4 }), 0, 0.9);
  const turning = struck(0.8, vary(steel, random, 0.01).map(([f, l, t]) => [f, l, t * 2.6]));
  add(out, shape(turning, (t) => Math.max(0, Math.sin(Math.PI * 2 * (11 * t - 3 * t * t))) ** 2 * smooth(t / 0.05)), 0.03, 0.2);
  add(out, band(noise(0.7, random, (t) => Math.max(0, Math.sin(Math.PI * 2 * (11 * t - 3 * t * t))) ** 2 * Math.exp(-t / 0.3)), 500, 2400), 0.04, 0.16);
  return high(press(out, 1.3), 150);
}
/** Felt has no opinion about bullets. Then the hat goes for a walk. */
export function hat() {
  const random = dice('hat');
  const out = silence(0.8);
  add(out, band(noise(0.05, random, fall(0.034)), 350, 3000), 0, 1.7);
  add(out, thump(0.08, 260, 150, 0.05), 0, 0.42);
  add(out, high(noise(0.006, random, fall(0.004)), 2500), 0, 0.4);
  const turn = (t) => 0.5 + 0.5 * Math.sin(Math.PI * 2 * (9.5 * t - 3.6 * t * t));
  add(out, sweep(noise(0.72, random, (t) => turn(t) ** 2 * smooth(t / 0.06) * Math.exp(-t / 0.28)), 'band', (t) => 560 + 700 * turn(t), 1), 0.04, 0.85);
  return high(out, 140);
}
/** Lands on its brim, thinks about it, lies down. */
export function hatLands() {
  const random = dice('hat-lands');
  const out = silence(0.42);
  for (const [at, k] of [[0, 1], [0.11, 0.5], [0.17, 0.28]]) { add(out, band(noise(0.06, random, fall(0.045)), 220, 1500), at, k); add(out, thump(0.06, 190, 120, 0.05), at, 0.3 * k); }
  add(out, rub(0.16, random, 700, 3000, hump(0.16)), 0.14, 0.12);
  return high(out, 100);
}

/** Past the ear. The faster it goes the shorter it is; what you hear is where it has already been. */
export function whizz(n) {
  const random = dice(`whizz/${n}`);
  const pass = [0.05, 0.062, 0.044][n - 1];
  const out = silence(0.42);
  const top = [5200, 4400, 6100][n - 1];
  const fly = (t) => 1 / (1 + Math.exp((t - pass) / 0.012));
  const loud = (t) => (t < pass ? Math.exp((t - pass) / 0.017) : Math.exp(-(t - pass) / 0.042));
  add(out, sweep(noise(0.4, random, loud), 'band', (t) => 1150 + (top - 1150) * fly(t), 2.4), 0, 3.2);
  add(out, sweep(noise(0.4, random, (t) => loud(t) ** 1.4), 'high', (t) => 3000 + 4000 * fly(t)), 0, 0.5);
  // The buzz of a lead slug that is no longer round.
  add(out, tone(0.32, (t) => 620 + 1500 * fly(t), (t) => loud(t) * (0.6 + 0.4 * Math.sin(t * Math.PI * 2 * 170)), [[1, 0.6], [2, 0.4], [3, 0.28], [4, 0.16]]), 0, 0.34);
  add(out, high(noise(0.004, random, fall(0.003)), 1500), pass, 0.8);
  return high(out, 300);
}
/** Off a stone and away, end over end, slowing down. */
export function ricochet(n) {
  const random = dice(`ricochet/${n}`);
  const [from, to, length, spin] = [[3400, 1250, 0.62, 74], [2700, 980, 0.78, 58], [4100, 1700, 0.5, 92]][n - 1];
  const out = silence(length + 0.2);
  add(out, struck(0.09, vary([[1350, 0.7, 0.03], [2280, 0.8, 0.024], [3900, 0.6, 0.016]], random, 0.05)), 0, 0.7);
  add(out, smack(random, { from: 900, to: 8000, t60: 0.03, edge: 1 }), 0, 0.9);
  const bend = (t) => to + (from - to) * Math.exp(-t / (length * 0.34));
  const tumble = (t) => 0.55 + 0.45 * Math.sin(Math.PI * 2 * (spin * t - spin * 0.38 * t * t / length));
  const loud = (t) => smooth(t / 0.025) * Math.exp((-3.6 * t) / length) * tumble(t);
  const wobble = level(low(noise(length + 0.1, random), 38), 1);
  add(out, tone(length, (t) => bend(t) * (1 + 0.012 * wobble[Math.round(t * 48000)]), loud, [[1, 0.7], [2.01, 0.22], [2.98, 0.1]]), 0.006, 0.42);
  add(out, sweep(noise(length, random, loud), 'band', bend, 7), 0.006, 2.6);
  for (let i = 0; i < 5; i++) add(out, grain(random), 0.03 + random() * 0.12, 0.2);
  return high(out, 350);
}

const PLANK = [[212, 0.8, 0.13], [347, 1, 0.12], [528, 0.95, 0.095], [806, 0.8, 0.07], [1180, 0.62, 0.05], [1730, 0.42, 0.034], [2560, 0.24, 0.02]];
/** A splinter letting go. */
const splinter = (random) => add(silence(0.03), struck(0.026, vary([[1600, 0.7, 0.014], [2700, 0.7, 0.01], [4400, 0.4, 0.007]], random, 0.18)), 0, 1);
export function wood(n) {
  const random = dice(`wood/${n}`);
  const out = silence(0.48);
  add(out, struck(0.3, vary(PLANK, random, 0.05)), 0, 0.85);
  add(out, smack(random, { from: 500, to: 5200, t60: 0.04, edge: 0.9 }), 0, 1.1);
  add(out, thump(0.12, 230, 130, 0.08), 0, 0.4);
  scatter(out, random, line([[0, 190], [0.12, 60], [0.36, 0]]), () => [splinter(random), random.range(0.06, 0.34)], { from: 0.006, to: 0.38 });
  return high(press(out, 1.3), 90);
}
export function dirt(n) {
  const random = dice(`dirt/${n}`);
  const out = silence(0.6);
  add(out, low(noise(0.16, random, fall(0.11)), 1300), 0, 2.2);
  add(out, thump(0.14, 170, 85, 0.1), 0, 0.7);
  add(out, sweep(noise(0.34, random, swell(0.02, 0.3)), 'band', line([[0, 2300], [0.3, 700]], true), 0.8), 0.004, 0.9);
  scatter(out, random, line([[0, 30], [0.05, 240], [0.25, 90], [0.5, 0]]), () => [grain(random), random.range(0.1, 0.5)], { to: 0.52 });
  return high(out, 60);
}
/** One thin tone and its two or three relatives: a piece of glass. */
export function shard(random, size = 1) {
  const f = random.range(2100, 6800) / size;
  return struck(0.3, [[f, 0.6, random.range(0.05, 0.2)], [f * random.range(1.5, 1.8), 0.45, random.range(0.04, 0.13)], [f * random.range(2.2, 2.7), 0.3, random.range(0.03, 0.08)]], { attack: 0.0002 });
}
export function glass(n = 1, { heavy = 1, spill = 0 } = {}) {
  const random = dice(`glass/${n}/${heavy}`);
  const out = silence(1.15);
  add(out, high(noise(0.05, random, fall(0.032)), 2100), 0, 1.3);
  add(out, struck(0.1, vary([[1420 / heavy, 0.9, 0.05], [2360 / heavy, 1, 0.05], [3790 / heavy, 0.9, 0.04], [5600 / heavy, 0.6, 0.03]], random, 0.03)), 0, 0.8);
  add(out, thump(0.08, 300, 170, 0.05), 0, 0.3 * heavy);
  scatter(out, random, line([[0, 420], [0.05, 200], [0.25, 52], [0.6, 14], [1, 0]]), (t) => [shard(random, heavy), random.range(0.08, 0.42) * Math.exp(-t / 0.4)], { from: 0.001, to: 1 });
  if (spill) add(out, sweep(noise(0.4, random, swell(0.05, 0.36)), 'band', line([[0, 2600], [0.35, 900]], true), 0.8), 0.02, spill);
  return high(out, 260);
}
export function metal() {
  const random = dice('metal');
  const out = silence(0.75);
  const sheet = [[388, 0.5, 0.3], [702, 0.8, 0.36], [1133, 1, 0.38], [1587, 0.85, 0.33], [2214, 0.8, 0.28], [3060, 0.6, 0.2], [4170, 0.45, 0.15], [5700, 0.3, 0.1]];
  add(out, struck(0.6, vary(sheet, random, 0.02)), 0, 0.75);
  add(out, smack(random, { from: 1400, to: 9500, t60: 0.025, edge: 1.2 }), 0, 0.9);
  add(out, struck(0.3, vary(sheet, random, 0.03)), 0.075, 0.12);
  return high(press(out, 1.2), 160);
}

/* ------------------------------------------------------------- the ground */

const thud = (random, { from = 135, to = 62, t60 = 0.2, dust = 1, cloth = 1 } = {}) => {
  const out = silence(0.45);
  add(out, thump(0.36, from, to, t60, { over: 1.1, attack: 0.004 }), 0, 0.9);
  add(out, low(noise(0.2, random, fall(0.13)), 620), 0, 2.6);
  add(out, band(noise(0.14, random, fall(0.075)), 500, 2300), 0, 0.55 * cloth);
  scatter(out, random, line([[0, 150], [0.3, 0]]), () => [grain(random, 0.8), random.range(0.04, 0.24) * dust], { to: 0.32 });
  return out;
};
/** All of him at once: hip, back, then what he was carrying. */
export function bodyFall(n) {
  const random = dice(`body/${n}`);
  const out = silence(0.95);
  add(out, thud(random, { from: 150, to: 66, t60: 0.24 }), 0, 1);
  add(out, thud(random, { from: 128, to: 58, t60: 0.27 }), 0.058 + n * 0.012, 0.95);
  add(out, thud(random, { from: 178, to: 92, t60: 0.14, dust: 0.6 }), 0.17 + n * 0.02, 0.36);
  add(out, rub(0.32, random, 280, 2100, hump(0.32, 0.8)), 0, 0.42);
  add(out, leather(0.14, random, { pace: 80, pitch: 0.8 }), 0.09, 0.3);
  add(out, low(noise(0.55, random, swell(0.09, 0.5)), 900), 0.12, 0.35);
  return forPhones(high(press(out, 1.5), 42));
}
/** A hand, a head, an elbow. */
export function thudSmall(n) {
  const random = dice(`thud/${n}`);
  const out = silence(0.4);
  add(out, thud(random, { from: 215, to: 118, t60: 0.1, dust: 0.7, cloth: 0.8 }), 0, 1);
  add(out, struck(0.08, vary([[340, 0.8, 0.045], [560, 0.6, 0.035]], random)), 0, 0.3);
  return forPhones(high(out, 70), 0.7);
}
export function knee() {
  const random = dice('knee');
  const out = silence(0.55);
  add(out, thud(random, { from: 185, to: 92, t60: 0.13 }), 0, 1);
  add(out, rub(0.2, random, 350, 2400, hump(0.2)), 0.01, 0.34);
  add(out, jingle(random, 2), 0.035, 0.12);
  add(out, leather(0.1, random, { pace: 110 }), 0.07, 0.26);
  return forPhones(high(out, 60), 0.8);
}

/** A boot: heel, sole, and the ground giving way. `on`: dirt or boards. */
export function step(n, on = 'dirt') {
  const random = dice(`step/${on}/${n}`);
  const out = silence(0.4);
  const roll = random.range(0.062, 0.085);
  if (on === 'boards') {
    add(out, struck(0.26, vary([[118, 0.8, 0.15], [196, 1, 0.14], [318, 0.9, 0.11], [505, 0.55, 0.07], [840, 0.3, 0.045]], random, 0.05), { soft: 0.0012 }), 0, 1);
    add(out, struck(0.2, vary([[164, 0.8, 0.12], [262, 0.8, 0.1], [420, 0.4, 0.07]], random, 0.05), { soft: 0.0016 }), roll, 0.5);
    add(out, band(noise(0.03, random, fall(0.02)), 700, 3800), 0, 0.5);
    if (n % 2) add(out, creak(0.17, random, line([[0, 42], [0.17, 74]]), [[430, 9, 1], [790, 10, 0.7], [1260, 9, 0.4]]), 0.1, 0.16);
    return forPhones(high(out, 90), 1.7);
  }
  add(out, low(noise(0.08, random, fall(0.05)), 1000), 0, 1.8);
  add(out, thump(0.1, 160, 88, 0.075), 0, 0.6);
  add(out, band(noise(0.1, random, swell(0.012, 0.07)), 600, 2600), roll, 0.6);
  scatter(out, random, line([[0, 260], [roll, 330], [0.2, 90], [0.32, 0]]), () => [grain(random), random.range(0.1, 0.5)], { to: 0.32 });
  return high(out, 80);
}
/** A rowel turning: thin steel, loosely pinned. */
export function jingle(random, count = 3) {
  const out = silence(0.36);
  let at = 0;
  for (let i = 0; i < count; i++) {
    const f = random.range(3500, 4300);
    add(out, struck(0.2, [[f, 0.7, 0.12], [f * 1.53, 0.8, 0.1], [f * 2.18, 0.5, 0.07], [f * 2.71, 0.3, 0.05]], { attack: 0.0002 }), at, 1 - i * 0.24);
    at += random.range(0.035, 0.075);
  }
  return out;
}
export const spur = (n) => high(jingle(dice(`spur/${n}`), 2 + (n % 3)), 1200);
export function cloth(n) {
  const random = dice(`cloth/${n}`);
  const length = random.range(0.2, 0.3);
  const out = silence(length + 0.05);
  const ruffle = level(low(noise(length + 0.05, random), 26), 1);
  const curve = (t) => hump(length, 0.8)(t) * (0.55 + 0.45 * ruffle[Math.round(t * 48000)]);
  add(out, band(noise(length, random, curve), 420, 3600), 0, 1);
  add(out, high(noise(length, random, (t) => curve(t) ** 2), 4500), 0, 0.18);
  if (n === 2) add(out, leather(0.12, random, { pace: 95 }), 0.05, 0.4);
  return high(out, 200);
}

/* ------------------------------------------------------- for the practice */

export function bottle(n) {
  const random = dice(`bottle/${n}`);
  const out = silence(1.1);
  add(out, glass(20 + n, { heavy: 1.25 }), 0, 1);
  // The neck's own note, for as long as there is a neck.
  add(out, struck(0.12, [[1040 * (1 + n * 0.04), 0.7, 0.07], [2210, 0.5, 0.05]]), 0, 0.6);
  return out;
}
export function can(n) {
  const random = dice(`can/${n}`);
  const out = silence(0.7);
  const tin = [[620, 0.8, 0.09], [1015, 1, 0.12], [1640, 0.9, 0.11], [2480, 0.8, 0.09], [3720, 0.6, 0.07], [5350, 0.35, 0.05]];
  add(out, struck(0.3, vary(tin, random, 0.05)), 0, 0.9);
  add(out, smack(random, { from: 1200, to: 9000, t60: 0.022, edge: 1 }), 0, 0.7);
  for (const [at, k] of [[0.2, 0.32], [0.33, 0.2], [0.42, 0.13], [0.48, 0.08]]) add(out, struck(0.12, vary(tin, random, 0.06).map(([f, l, t]) => [f * 1.05, l, t * 0.7])), at + random.bell(0.012), k);
  return high(out, 250);
}
/** A plate on a chain. */
export function ding() {
  const random = dice('ding');
  const out = silence(1.5);
  const plate = [[1174.7, 1, 1.25], [1178.2, 0.7, 1.1], [2790, 0.62, 0.8], [4390, 0.42, 0.5], [6480, 0.25, 0.3], [590, 0.3, 0.5]];
  add(out, struck(1.45, plate), 0, 0.7);
  add(out, smack(random, { from: 1600, to: 9000, t60: 0.015, edge: 1 }), 0, 0.55);
  return shape(high(out, 260), (t) => 1 - 0.12 * Math.sin(t * Math.PI * 2 * 4.1) * smooth(t / 0.3));
}

/** Cloth over ears: the world after a gun went off next to your head. */
export function afterRing() {
  const out = tone(3.2, () => 3520, (t) => smooth(t / 0.03) * Math.exp(-t / 0.75) * (1 - smooth((t - 2.4) / 0.8)), [[1, 0.8]]);
  sum(out, tone(3.2, () => 3527.5, (t) => smooth(t / 0.03) * Math.exp(-t / 0.6)), 0.5);
  sum(out, tone(3.2, () => 5930, (t) => smooth(t / 0.02) * Math.exp(-t / 0.3)), 0.25);
  return scale(out, dB(-3));
}
