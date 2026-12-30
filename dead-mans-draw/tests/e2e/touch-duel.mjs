// Plays duels with a real finger on the glass (CDP touch events) on an emulated phone, upright and sideways.
import { createRequire } from 'node:module';
import { site } from '../../tools/server.mjs';
const { chromium } = createRequire('/')('playwright');
const server = await site();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad += 1; };

async function phone(name, width, height, query = '') {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${server.url}/index.html?duel&manual=1&seed=5&level=1${query}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  const cdp = await context.newCDPSession(page);
  const up = height > width;
  // Game coordinates to the glass.
  const glass = ([x, y]) => (up ? { x: width - y, y: x } : { x, y });
  const self = {
    name, up, page, errors, thumb: [770, 320],
    touch: (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [glass(at)] : [] }),
    step: (t) => page.evaluate((s) => window.__dmd.step(s), t),
    read: (js) => page.evaluate(js),
    /** Grip, wait for the signal, pull, and put the sights on his chest. */
    async aimAtChest() {
      await self.step(1);
      await self.touch('touchStart', self.thumb);
      check(await self.read('__dmd.sim.gripping'), `${name}: the thumb grips the iron`);
      for (let i = 0; i < 60 && (await self.read('__dmd.sim.phase')) === 'standoff'; i++) await self.step(0.12);
      check((await self.read('__dmd.sim.phase')) === 'draw', `${name}: the signal came`);
      self.thumb = [self.thumb[0], self.thumb[1] - 14]; await self.touch('touchMove', self.thumb); await self.step(0.05);
      check((await self.read('__dmd.sim.player.state')) === 'drawing', `${name}: pulling up draws`);
      for (let i = 0; i < 40; i++) {
        const at = await self.read('(()=>{const s=__dmd.sim,c=__dmd.scene.camera;const a=c.toScreen(s.aim),b=c.toScreen({x:s.enemy.x-2,y:-146});return [b.x-a.x,b.y-a.y,s.aim.spread,s.player.state]})()');
        if (at[3] === 'aiming' && Math.hypot(at[0], at[1]) < 3 && at[2] < 11) break;
        self.thumb = [self.thumb[0] + at[0] * 0.5, self.thumb[1] + at[1] * 0.5];
        await self.touch('touchMove', self.thumb); await self.step(0.05);
      }
    },
    close: () => context.close(),
  };
  return self;
}

async function winADuel(name, width, height) {
  const p = await phone(name, width, height);
  await p.aimAtChest();
  check((await p.read('__dmd.sim.aim.zone')) === 'chest', `${name}: the sights follow the thumb to the chest`);
  await p.touch('touchEnd');
  check((await p.read('__dmd.sim.player.state')) === 'fired', `${name}: letting go fires`);
  await p.step(0.5); await p.page.screenshot({ path: `.shots/kill-${p.up ? 'up' : 'side'}-1.png` });
  await p.step(0.75); await p.page.screenshot({ path: `.shots/kill-${p.up ? 'up' : 'side'}-2.png` });
  await p.step(6);
  check((await p.read('__dmd.sim.result && __dmd.sim.result.outcome')) === 'win', `${name}: he goes down and the duel is won`);
  check(p.errors.length === 0, `${name}: no errors ${p.errors.join(' | ')}`);
  await p.close();
}

/** A call comes in, or the player pauses, with the gun up. */
async function interrupted(how) {
  const name = `interrupted by ${how}`;
  const p = await phone(name, 844, 390);
  await p.aimAtChest();
  const before = await p.read('__dmd.sim.player.bullets');
  if (how === 'pause') { await p.read('__dmd.scene.setPaused(true)'); await p.touch('touchEnd'); await p.read('__dmd.scene.setPaused(false)'); }
  else await p.touch('touchCancel');
  await p.step(0.1);
  check((await p.read('__dmd.sim.player.bullets')) === before && !(await p.read('__dmd.sim.player.shotThisExchange')), `${name}: the gun does not go off`);
  check(p.errors.length === 0, `${name}: no errors ${p.errors.join(' | ')}`);
  await p.close();
}

await Promise.all([winADuel('sideways', 844, 390), winADuel('upright (rotation lock)', 390, 844)]);
await Promise.all([interrupted('pause'), interrupted('a lost touch')]);
await browser.close(); await server.close();
process.exit(bad ? 1 : 0);
