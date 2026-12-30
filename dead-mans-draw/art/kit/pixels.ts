/** Painting by the pixel: ramps of gouache, and canvases filled by a function. */
import { mix } from '../../src/art/color';

export type Paint = [r: number, g: number, b: number, a: number];

/** 256 steps through the given colours, mixed in OKLab. `stops` are 0-1 and optional. */
export function ramp(colors: string[], stops?: number[]): Uint8Array {
  const out = new Uint8Array(256 * 3);
  const at = stops ?? colors.map((_, i) => i / (colors.length - 1));
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    let k = 0;
    while (k < at.length - 2 && v > at[k + 1]) k++;
    const t = Math.min(1, Math.max(0, (v - at[k]) / (at[k + 1] - at[k] || 1)));
    const c = parseInt(mix(colors[k], colors[k + 1], t).slice(1), 16);
    out[i * 3] = c >> 16; out[i * 3 + 1] = (c >> 8) & 255; out[i * 3 + 2] = c & 255;
  }
  return out;
}
export const pick = (r: Uint8Array, v: number, out: Paint): void => {
  const i = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
  out[0] = r[i]; out[1] = r[i + 1]; out[2] = r[i + 2];
};
/** Lays `color` over what is already there. */
export const over = (out: Paint, color: readonly number[], a: number): void => {
  out[0] += (color[0] - out[0]) * a; out[1] += (color[1] - out[1]) * a; out[2] += (color[2] - out[2]) * a;
};
export const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

export function blank(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') as CanvasRenderingContext2D };
}
export function pixels(w: number, h: number, fn: (x: number, y: number, out: Paint) => void): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const page = blank(w, h);
  const image = page.ctx.createImageData(w, h);
  const { data } = image;
  const out: Paint = [0, 0, 0, 255];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    out[3] = 255;
    fn(x, y, out);
    const i = (y * w + x) * 4;
    data[i] = out[0]; data[i + 1] = out[1]; data[i + 2] = out[2]; data[i + 3] = out[3];
  }
  page.ctx.putImageData(image, 0, 0);
  return page;
}
