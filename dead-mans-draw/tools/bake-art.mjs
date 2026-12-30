#!/usr/bin/env node
/**
 * Paints the pictures that ship with the game and saves them under public/.
 *   node tools/bake-art.mjs                 what can be painted
 *   node tools/bake-art.mjs ui              every interface surface
 *   node tools/bake-art.mjs ui wood brass   only these
 *   node tools/bake-art.mjs town dusk       one place at one time of day
 *   --out .shots/art                        save somewhere else, to look before replacing
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { site } from './server.mjs';
const { chromium } = createRequire('/')('playwright');

const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = at >= 0 ? args.splice(at, 2)[1] : 'public';
const [name, ...rest] = args;
const server = await site();
const browser = await chromium.launch({ args: ['--js-flags=--max-old-space-size=8192'] });
let failed = false;
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(0);
  page.on('pageerror', (e) => { failed = true; console.error('PAGE ERROR', e.stack ?? e.message); });
  page.on('console', (m) => console.log(m.type() === 'log' ? m.text() : `[${m.type()}] ${m.text()}`));
  await page.goto(`${server.url}/art/index.html`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  if (!name) console.log((await page.evaluate(() => window.__names)).join('\n'));
  else {
    const began = Date.now();
    const files = await page.evaluate(([n, a]) => window.__paint(n, a), [name, rest]);
    let total = 0;
    for (const f of files) {
      const to = path.join(out, f.path);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      const bytes = f.text !== undefined ? Buffer.from(f.text) : Buffer.from(f.base64, 'base64');
      fs.writeFileSync(to, bytes);
      total += bytes.length;
      console.log(`${to}  ${f.w ? `${f.w}x${f.h}  ` : ''}${(bytes.length / 1024).toFixed(0)} KB`);
    }
    console.log(`${files.length} files, ${(total / 1024).toFixed(0)} KB, ${((Date.now() - began) / 1000).toFixed(1)} s`);
  }
} catch (e) { failed = true; console.error(e.message ?? e); } finally { await browser.close(); await server.close(); }
process.exit(failed ? 1 : 0);
