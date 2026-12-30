// CONTRACT: colour maths and the ink-and-gouache tones everything is painted with.
import { clamp } from '../core/math';

type RGB = [number, number, number];
const parse = (hex: string): RGB => {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255) as RGB;
};
const toHex = (c: RGB): string => `#${c.map((v) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('')}`;
const lin = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055);

/** OKLab: mixing here keeps gouache colours clean instead of grey. */
export function toLab(hex: string): RGB {
  const [r, g, b] = parse(hex).map(lin) as RGB;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function fromLab([L, a, b]: RGB): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return toHex([gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)]);
}
export function mix(a: string, b: string, t: number): string {
  const x = toLab(a);
  const y = toLab(b);
  return fromLab([0, 1, 2].map((i) => (x[i] as number) + ((y[i] as number) - (x[i] as number)) * t) as RGB);
}
/** 0 black, 1 white, as the eye sees it. */
export const lightness = (hex: string): number => toLab(hex)[0];
export const rgba = (hex: string, alpha: number): string => { const [r, g, b] = parse(hex).map((v) => Math.round(v * 255)); return `rgba(${r},${g},${b},${alpha})`; };
export const toNumber = (hex: string): number => parseInt(hex.replace('#', ''), 16);

/** Never pure black: iron-gall ink, a brown-violet. */
export const INK = '#1a1216';
/** What shadows lean towards, and what light leans towards. */
export const SHADOW = '#241527';
export const SUN = '#ffe0a3';
/** Kept for blood, wax, stamps and the call to draw. Cloth reds are madder and brick, never this. */
export const BLOOD = '#a3120f';
export const BLOOD_BRIGHT = '#c81e17';

export interface Tone { base: string; shade: string; deep: string; light: string; rim: string; line: string }
/** Five steps from one colour: shadows go violet and richer, lights go warm. `gloss` 0-1 lifts the lights (leather, metal, hair). */
export function tone(base: string, gloss = 0): Tone {
  return {
    base,
    shade: mix(base, SHADOW, 0.36),
    deep: mix(base, SHADOW, 0.62),
    light: mix(base, SUN, 0.24 + gloss * 0.2),
    rim: mix(base, '#fff3d6', 0.5 + gloss * 0.3),
    line: mix(base, INK, 0.86),
  };
}
