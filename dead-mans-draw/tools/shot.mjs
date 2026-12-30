#!/usr/bin/env node
/**
 * Photographs a page of the game or the lab.
 *   node tools/shot.mjs <path> <out.png> [--w 844] [--h 390] [--dpr 1] [--wait 300] [--eval "js run in the page"] [--then "js" --out2 b.png] [--touch] [--clip x,y,w,h]
 *   node tools/shot.mjs "lab/rig.html?stance=aim" .shots/rig.png
 * The page may set window.__ready = true when it has finished drawing; the shot waits for it (at most 20 s) if window.__ready is defined as false first.
 * Prints console errors. Exits 1 if the page threw.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { site } from './server.mjs';
const { chromium } = createRequire('/')('playwright');

const args = process.argv.slice(2);
const flags = {};
const plain = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) { const next = args[i + 1]; flags[args[i].slice(2)] = next === undefined || next.startsWith('--') ? true : args[++i]; } else plain.push(args[i]); }
const [page_, out] = plain;
if (!page_ || !out) { console.error('usage: node tools/shot.mjs <path> <out.png> [flags]'); process.exit(2); }
const server = await site();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = false;
try {
  const context = await browser.newContext({ viewport: { width: Number(flags.w ?? 844), height: Number(flags.h ?? 390) }, deviceScaleFactor: Number(flags.dpr ?? 1), hasTouch: Boolean(flags.touch), isMobile: Boolean(flags.touch) });
  const page = await context.newPage();
  page.on('pageerror', (e) => { failed = true; console.error('PAGE ERROR', e.stack ?? e.message); });
  page.on('console', (m) => { if (m.type() === 'error' || flags.log) console.log(`[${m.type()}]`, m.text()); });
  await page.goto(/^https?:/.test(page_) ? page_ : `${server.url}/${page_}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready !== false, null, { timeout: 20000 }).catch(() => console.error('page never became ready'));
  await page.waitForTimeout(Number(flags.wait ?? 300));
  const snap = async (file) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); const clip = flags.clip ? (([x, y, width, height]) => ({ x, y, width, height }))(String(flags.clip).split(',').map(Number)) : undefined; await page.screenshot({ path: file, clip }); console.log('saved', file); };
  if (flags.eval) { const r = await page.evaluate(flags.eval); if (r !== undefined) console.log('eval:', typeof r === 'string' ? r : JSON.stringify(r)); await page.waitForTimeout(Number(flags.wait2 ?? 200)); }
  await snap(out);
  if (flags.then) { const r = await page.evaluate(flags.then); if (r !== undefined) console.log('then:', typeof r === 'string' ? r : JSON.stringify(r)); await page.waitForTimeout(Number(flags.wait3 ?? 300)); await snap(flags.out2 ?? out.replace(/\.png$/, '-2.png')); }
} finally { await browser.close(); await server.close(); }
process.exit(failed ? 1 : 0);
