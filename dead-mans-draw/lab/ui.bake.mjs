#!/usr/bin/env node
/** Writes the interface sprites: node lab/ui.bake.mjs [name ...]   (all of them without names). Paints lab/ui.bake.ts in a browser, saves to src/ui/assets. */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { site } from '../tools/server.mjs';
const { chromium } = createRequire('/')('playwright');
const only = process.argv.slice(2);
const out = new URL('../src/ui/assets/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const server = await site();
const browser = await chromium.launch();
let total = 0;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.error('PAGE ERROR', e.stack ?? e.message); process.exitCode = 1; });
  await page.goto(`${server.url}/lab/ui.bake.html?silent`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  const names = (await page.evaluate(() => window.__names)).filter((n) => !only.length || only.includes(n));
  for (const name of names) {
    const data = Buffer.from(await page.evaluate((n) => window.__bake(n), name), 'base64');
    fs.writeFileSync(`${out}${name}.webp`, data);
    total += data.length;
  }
  console.log(`${names.length} pictures, ${Math.round(total / 1024)} KB`);
} finally { await browser.close(); await server.close(); }
