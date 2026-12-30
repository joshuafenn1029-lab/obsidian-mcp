/** The effects. ?sheet shows the painted sheet. */
import { sheetCanvas } from '../src/fx/atlas';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c') as HTMLCanvasElement;
if (q.has('sheet')) {
  const t0 = performance.now();
  const sheet = sheetCanvas();
  console.info('sheet', sheet.width, sheet.height, `${(performance.now() - t0).toFixed(0)} ms`);
  canvas.width = sheet.width; canvas.height = sheet.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = q.get('bg') ?? '#8f7a62'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(sheet, 0, 0);
}
(window as unknown as { __ready: boolean }).__ready = true;
