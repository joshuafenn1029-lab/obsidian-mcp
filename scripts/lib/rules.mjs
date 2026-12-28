// Loads the app's own chess rules into Node, so the tools and the app can never disagree.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`The lesson tools run TypeScript directly and need Node 22.18 or newer. This is ${process.version}.`);
  process.exit(2);
}
process.removeAllListeners('warning'); // Node warns about loading .ts files; there is nothing to act on

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const LESSON_DIR = path.join(ROOT, 'src/data/lessons');
export const rules = await import('../../src/rules/index.ts');
export const { kpkResult } = await import('../../src/rules/kpk.ts');
export const { Chess } = await import('chess.js');

export const lessonId = (n) => `lesson-${String(n).padStart(3, '0')}`;
// Lesson 0 is the sample in src/data/fixtures, which follows the rules of an ordinary early lesson.
export const worldOf = (n) => ['beginner-dungeon', 'tactical-arena', 'opening-wizard', 'grandmaster-citadel'][Math.max(1, Math.ceil(n / 25)) - 1];
export const tierOf = (n) => (n > 0 && n % 25 === 0 ? 'world' : n > 0 && n % 5 === 0 ? 'elite' : 'mini');
