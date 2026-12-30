#!/usr/bin/env node
/** A newcomer's first ten minutes with a real thumb: node lab/ui.play.mjs [--upright]. Fails on any console error or dead end. */
import { createRequire } from 'node:module';
import { site } from '../tools/server.mjs';
const { chromium } = createRequire('/')('playwright');
const up = process.argv.includes('--upright');
const [W, H] = up ? [390, 844] : [844, 390];
const server = await site();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad += 1; };
try {
  const context = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${server.url}/index.html`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 40000 });
  const cdp = await context.newCDPSession(page);
  const at = () => page.evaluate(async () => (await import('/src/app/router.ts')).nav.get().route.at);
  const until = async (where) => { for (let i = 0; i < 60; i++) { if ((await at()) === where) return true; await page.waitForTimeout(150); } return false; };
  const tap = async (sel) => { const el = page.locator(sel).first(); await el.waitFor(); await page.waitForTimeout(450); const b = await el.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const glass = ([x, y]) => (up ? { x: W - y, y: x } : { x, y });
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [glass(p)] : [] });
  const snap = (n) => page.screenshot({ path: `.shots/play-${up ? 'up-' : ''}${n}.png` });
  const sim = (js) => page.evaluate(`(async () => { const { stage } = await import('/src/stage/stage.ts'); const { scene } = stage; const s = scene.sim; ${js} })()`);

  check((await at()) === 'title', 'the cover is up'); await tap('.title');
  check(await until('arrival'), 'a newcomer signs the register');
  await tap('.looks .tag >> nth=1'); await tap('.swatch >> nth=5'); await tap('.sign-here .round'); await page.waitForTimeout(700); await snap('1-register');
  await tap('.sign-in');
  check(await until('versus'), 'the first lesson is announced'); await page.waitForTimeout(900); await snap('2-versus'); await tap('.versus');
  check(await until('duel'), 'into the street');
  await sim('stage.stop(); for (let i = 0; i < 90; i++) stage.step(1/60);'); await page.waitForTimeout(150); await snap('3-hold');
  for (let round = 0; round < 6 && !(await sim('return Boolean(s.result)')); round++) {
    for (let i = 0; i < 80 && (await sim('return s.phase')) !== 'standoff' && !(await sim('return Boolean(s.result)')); i++) await sim('for (let i = 0; i < 6; i++) stage.step(1/60);');
    if (await sim('return Boolean(s.result)')) break;
    let thumb = [W > H ? W - 74 : H - 74, 320]; await touch('touchStart', thumb); await sim('stage.step(1/60);'); await page.waitForTimeout(80); if (!round) await snap('4-wait');
    for (let i = 0; i < 120 && (await sim('return s.phase')) === 'standoff'; i++) await sim('for (let i = 0; i < 5; i++) stage.step(1/60);');
    await page.waitForTimeout(110); if (!round) await snap('5-draw');
    thumb = [thumb[0], thumb[1] - 16]; await touch('touchMove', thumb); await sim('for (let i = 0; i < 4; i++) stage.step(1/60);');
    for (let i = 0; i < 40; i++) {
      const a = await sim('const c = scene.camera, a = c.toScreen(s.aim), b = c.toScreen({ x: s.enemy.x - 2, y: -146 }); return [b.x - a.x, b.y - a.y, s.aim.spread, s.player.state];');
      if (a[3] === 'aiming' && Math.hypot(a[0], a[1]) < 4 && a[2] < 13) break;
      thumb = [thumb[0] + a[0] * 0.5, thumb[1] + a[1] * 0.5]; await touch('touchMove', thumb); await sim('for (let i = 0; i < 3; i++) stage.step(1/60);');
    }
    await page.waitForTimeout(80); if (!round) await snap('6-aim');
    await touch('touchEnd');
    for (let i = 0; i < 40 && (await at()) === 'duel' && (await sim('return s.phase')) !== 'standoff'; i++) await sim('for (let i = 0; i < 10; i++) stage.step(1/60);');
  }
  for (let i = 0; i < 40 && (await at()) === 'duel'; i++) await sim('for (let i = 0; i < 12; i++) stage.step(1/60);');
  await sim('stage.start();').catch(() => {});
  check(await until('outcome'), 'the front page'); await page.waitForTimeout(2200); await snap('7-outcome');
  await tap('.page-one .plate:not(.iron)');
  if (await until('rewards')) { await page.waitForTimeout(1300); await snap('8-hat'); await tap('.told-of .plate:not(.iron)'); }
  await page.waitForTimeout(700); console.log('     then:', await at());
  for (let i = 0; i < 4 && (await at()) !== 'menu'; i++) await tap('.back');
  check((await at()) === 'menu', 'back at the crossroads'); await page.waitForTimeout(900); await snap('9-menu');
  for (const [sel, where] of [['.b2', 'outfit'], ['.b3', 'weapons'], ['.b4', 'upgrades'], ['.b5', 'modes'], ['.b6', 'ledger'], ['.b7', 'settings'], ['.b1', 'board']]) { await tap(`.crossroads ${sel}`); check(await until(where), `the ${where} board leads there`); if (where !== 'board') await tap('.back'); }
  // The wall under a thumb.
  await page.waitForTimeout(1200);
  const left = () => page.evaluate(() => document.querySelector('.wall').scrollLeft);
  const before = await left(); await touch('touchStart', [600, 200]); for (let i = 1; i <= 10; i++) { await touch('touchMove', [600 - i * 30, 200]); await page.waitForTimeout(16); } await touch('touchEnd'); await page.waitForTimeout(900);
  check((await left()) > before + 200, `the wall follows the thumb and glides (${Math.round((await left()) - before)} px for 300)`); await snap('10-wall');
  await tap('.hung .tag'); await tap('.clip .group .tag >> nth=0'); await tap('.clip .plate:not(.iron)'); await page.waitForTimeout(900); await snap('11-filter');
  await tap('.pinned.boss'); check(await until('outlaw'), 'a poster comes off the wall'); await tap('.back'); await tap('.hung .plate'); await tap('.back');
  await tap('.play'); check(await until('map'), 'the map'); await tap('.town.now'); check(await until('territory'), 'Dustwater'); await tap('.go .plate'); check(await until('versus'), 'somebody is waiting there');
  await tap('.versus'); check(await until('duel'), 'and a real duel starts'); await page.waitForTimeout(600); await tap('.pause'); await page.waitForTimeout(300); await snap('12-pause');
  await tap('.walk .plate >> nth=0'); check(await until('settings'), 'settings from the pause sheet'); await tap('.back'); check(await until('duel'), 'and back into the duel'); await tap('.paused .big'); await page.waitForTimeout(400);
  check(!(await page.locator('.paused').count()), 'the duel goes on');
  check(errors.length === 0, `no errors ${[...new Set(errors)].join(' | ')}`);
} catch (e) { check(false, String(e).split('\n').slice(0, 3).join(' ')); } finally { await browser.close(); await server.close(); }
process.exit(bad ? 1 : 0);
