#!/usr/bin/env node
/**
 * node tools/build-site.mjs [folder]
 * Builds the finished website into docs/ (or the folder given), ready for GitHub Pages: relative paths only, a manifest,
 * and a service worker that knows every file. Works from any folder of any site.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.argv[2] ?? 'docs');
if (fs.existsSync(out) && !fs.existsSync(path.join(out, 'worker.js')) && fs.readdirSync(out).length) throw new Error(`${out} holds something that is not a build of this game.`);
await build({ root, logLevel: 'warn', build: { outDir: out, emptyOutDir: true } });
fs.writeFileSync(path.join(out, '.nojekyll'), '');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = walk(out).map((f) => path.relative(out, f).split(path.sep).join('/')).filter((f) => f !== '.nojekyll' && f !== 'worker.js').sort();
const hash = (f) => createHash('sha256').update(fs.readFileSync(path.join(out, f))).digest('hex').slice(0, 10);

/** Installed before anything else counts as installed: enough to start and fight on Main Street. */
const core = files.filter((f) => /\.(html|js|css|woff2|webmanifest)$/.test(f) || /^icons\//.test(f) || /^art\/env\/town[-/]/.test(f) || /^art\/ui\/(title|wood|paper|leather|brass)/.test(f) || /^audio\/(core|sfx)\//.test(f));
const later = files.filter((f) => !core.includes(f));
const hashes = Object.fromEntries(files.filter((f) => !/-[\w-]{8}\.\w+$/.test(f)).map((f) => [f, hash(f)]));
const worker = fs.readFileSync(path.join(root, 'src/pwa/worker.js'), 'utf8');
const version = createHash('sha256').update(worker);
for (const f of files) version.update(f).update(hash(f));
fs.writeFileSync(path.join(out, 'worker.js'), `const VERSION = '${version.digest('hex').slice(0, 12)}';\nconst CORE = ${JSON.stringify(['./', ...core])};\nconst LATER = ${JSON.stringify(later)};\nconst HASHES = ${JSON.stringify(hashes)};\n${worker}`);

const size = (list) => (list.reduce((sum, f) => sum + fs.statSync(path.join(out, f)).size, 0) / 1e6).toFixed(2);
console.log(`built ${path.relative(root, out) || out}: ${files.length} files, ${size(files)} MB (installed first: ${core.length} files, ${size(core)} MB)`);
const heavy = files.map((f) => [f, fs.statSync(path.join(out, f)).size]).sort((a, b) => b[1] - a[1]).slice(0, 6);
for (const [f, s] of heavy) console.log(`  ${(s / 1e3).toFixed(0).padStart(6)} kB  ${f}`);
