// Plays one duel with a real finger on the glass (CDP touch events) on an emulated phone, upright and sideways.
import { createRequire } from 'node:module';
import { site } from '../../tools/server.mjs';
const { chromium } = createRequire('/')('playwright');
const server = await site();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad += 1; };
for (const [name, width, height] of [['sideways', 844, 390], ['upright (rotation lock)', 390, 844]]) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${server.url}/index.html?duel&manual=1&seed=5&level=1`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  const cdp = await context.newCDPSession(page);
  const up = height > width;
  // Game coordinates to the glass.
  const glass = ([x, y]) => (up ? { x: width - y, y: x } : { x, y });
  const touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [glass(at)] : [] });
  const step = (t) => page.evaluate((s) => window.__dmd.step(s), t);
  const read = (js) => page.evaluate(js);
  await step(1);
  let thumb = [770, 320];
  await touch('touchStart', thumb);
  check(await read('__dmd.sim.gripping'), `${name}: the thumb grips the iron`);
  for (let i = 0; i < 60 && (await read('__dmd.sim.phase')) === 'standoff'; i++) await step(0.12);
  check((await read('__dmd.sim.phase')) === 'draw', `${name}: the signal came`);
  thumb = [thumb[0], thumb[1] - 14]; await touch('touchMove', thumb); await step(0.05);
  check((await read('__dmd.sim.player.state')) === 'drawing', `${name}: pulling up draws`);
  for (let i = 0; i < 30; i++) {
    const at = await read('(()=>{const s=__dmd.sim,c=__dmd.scene.camera;const a=c.toScreen(s.aim),b=c.toScreen({x:s.enemy.x-2,y:-146});return [b.x-a.x,b.y-a.y,s.aim.spread]})()');
    if (Math.hypot(at[0], at[1]) < 3 && at[2] < 11) break;
    thumb = [thumb[0] + at[0] * 0.5, thumb[1] + at[1] * 0.5];
    await touch('touchMove', thumb); await step(0.05);
  }
  check((await read('__dmd.sim.aim.zone')) === 'chest', `${name}: the sights follow the thumb to the chest`);
  await touch('touchEnd');
  check((await read('__dmd.sim.player.state')) === 'fired', `${name}: letting go fires`);
  await step(0.5); await page.screenshot({ path: `.shots/kill-${up ? 'up' : 'side'}-1.png` });
  await step(0.75); await page.screenshot({ path: `.shots/kill-${up ? 'up' : 'side'}-2.png` });
  await step(5);
  check((await read('__dmd.sim.result && __dmd.sim.result.outcome')) === 'win', `${name}: he goes down and the duel is won`);
  check(errors.length === 0, `${name}: no errors ${errors.join(' | ')}`);
  await context.close();
}
await browser.close(); await server.close();
process.exit(bad ? 1 : 0);
