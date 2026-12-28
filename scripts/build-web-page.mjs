/**
 * node scripts/build-web-page.mjs <folder>
 * Builds the browser version with relative paths only, so it can be hosted in any folder of any site.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const out = process.argv[2];
if (!out || fs.existsSync(out)) throw new Error('Name a folder that does not exist yet.');
const raw = fs.mkdtempSync(path.join(os.tmpdir(), 'chessquest-'));
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', raw], { stdio: 'inherit' });

const PLACES = [['/assets/node_modules/', 'assets/vendor/'], ['/assets/assets/', 'assets/game/']];
/** The font packages list every weight; only these are used. */
const FONTS = /_(500Medium|700Bold|800ExtraBold)\.|DoublePica_400Regular_Italic\.|PrimerSC_400Regular\./;
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const copy = (from, to) => { fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true }); fs.copyFileSync(from, path.join(out, to)); };

for (const file of files(path.join(raw, 'assets'))) {
  const at = `/${path.relative(raw, file).split(path.sep).join('/')}`;
  if (at.endsWith('.ttf') && !FONTS.test(at)) continue;
  const place = PLACES.find(([from]) => at.startsWith(from));
  if (place) copy(file, at.replace(...place));
}
const js = files(path.join(raw, '_expo')).find((f) => /index-.*\.js$/.test(f));
let code = fs.readFileSync(js, 'utf8');
for (const [from, to] of PLACES) code = code.replaceAll(from, to);
fs.writeFileSync(path.join(out, 'game.js'), code);
copy(path.join(raw, 'favicon.ico'), 'favicon.ico');
const html = fs.readFileSync(path.join(raw, 'index.html'), 'utf8')
  .replace(/src="\/_expo[^"]+"/, 'src="game.js"')
  .replace('href="/favicon.ico"', 'href="favicon.ico"')
  .replace('</title>', '</title>\n    <meta name="claude:search" content="A chess-learning adventure game. The player climbs a hundred squares through four painted worlds, solves short funny puzzles with a small pawn knight as coach, and fights a boss at the end of every lesson. Dark fantasy look, map of lanterns, hearts, streaks and a shop.">\n    <style>body { background: #15141A }</style>');
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.rmSync(raw, { recursive: true });
