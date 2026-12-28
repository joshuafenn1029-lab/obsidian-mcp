// Lesson briefs live in docs/briefs/world-1.json ... world-4.json, 25 per file.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './rules.mjs';

const SAMPLE = {
  number: 0, title: 'Two on One Line',
  duel: { fen: '4k3/8/8/8/8/8/8/R2QK3 w - - 0 1', objective: 'checkmate', maxMoves: 10, botLevel: 1 },
  boss: { name: 'Warden Onefile', title: 'Enemy of All Queues', look: { piece: 'r', skin: 'rust', hat: 'bucket-helm' } },
};

let cache;
export function allBriefs() {
  if (cache) return cache;
  cache = new Map([[0, SAMPLE]]);
  for (const world of [1, 2, 3, 4]) {
    const file = path.join(ROOT, `docs/briefs/world-${world}.json`);
    if (!fs.existsSync(file)) continue;
    for (const brief of JSON.parse(fs.readFileSync(file, 'utf8'))) cache.set(brief.number, brief);
  }
  return cache;
}
export const briefFor = (n) => allBriefs().get(n) ?? null;
