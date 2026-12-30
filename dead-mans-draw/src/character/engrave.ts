// Turns a coloured picture into a wood engraving: one ink, outlines solid, tones as lines that swell in the dark and break in the light.
/** Works on the pixels of `ctx` in place. `round` lets the lines bulge like the ones on a banknote portrait. */
export function engrave(ctx: CanvasRenderingContext2D, w: number, h: number, round: boolean): void {
  const img = ctx.getImageData(0, 0, w, h);
  const { data } = img;
  const tone = new Float32Array(w * h);
  for (let i = 0; i < tone.length; i++) { const a = data[i * 4 + 3]! / 255; tone[i] = a < 0.1 ? 1.2 : (0.3 * data[i * 4]! + 0.55 * data[i * 4 + 1]! + 0.15 * data[i * 4 + 2]!) / 255; }
  // Local average: an ink line is a pixel much darker than what is around it, whatever the cloth.
  const r = Math.max(2, Math.round(w / 60));
  const sum = new Float32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += Math.min(1, tone[y * w + x]!); sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1]! + row; } }
  const mean = (x: number, y: number): number => { const [x0, y0, x1, y1] = [Math.max(0, x - r), Math.max(0, y - r), Math.min(w, x + r + 1), Math.min(h, y + r + 1)]; return (sum[y1 * (w + 1) + x1]! - sum[y0 * (w + 1) + x1]! - sum[y1 * (w + 1) + x0]! + sum[y0 * (w + 1) + x0]!) / ((x1 - x0) * (y1 - y0)); };
  const gap = Math.max(3.4, w / 62);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const alpha = data[i * 4 + 3]! / 255;
    const L = Math.min(1, tone[i]!);
    // Stretch the middle so that faces, shirts and coats stay apart.
    const t = Math.min(1, Math.max(0, (L - 0.09) / 0.66)) ** 0.8;
    const u = (x / w - 0.52) * 2;
    const phase = round ? y + u * u * h * 0.075 + Math.sin(x * 0.012) * 3 : x * 0.62 + y * 0.78;
    const wave = Math.abs(((phase / gap) % 1 + 1) % 1 - 0.5) * 2;
    const cross = Math.abs((((x * 0.7 - y * 0.72) / (gap * 1.05)) % 1 + 1) % 1 - 0.5) * 2;
    const swell = (1 - t) * 1.12;
    let ink = Math.min(1, Math.max(0, (swell - wave * 0.98) * gap * 0.55));
    if (t < 0.4) ink = Math.max(ink, Math.min(1, Math.max(0, ((0.4 - t) * 1.7 - cross * 0.75) * gap * 0.55)));
    if (t < 0.12) ink = 1;
    if (t > 0.86) ink = 0;
    const edge = mean(x, y) - L;
    ink = Math.max(ink, Math.min(1, Math.max(0, (edge - 0.1) * 7)));
    data[i * 4] = 0x1f; data[i * 4 + 1] = 0x15; data[i * 4 + 2] = 0x14;
    data[i * 4 + 3] = Math.round(255 * ink * alpha * 0.94);
  }
  ctx.putImageData(img, 0, 0);
}
