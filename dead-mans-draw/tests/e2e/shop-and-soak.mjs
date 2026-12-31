// Presses the buttons that change a save (buy, train, collect, hang up, copy, load, start over), then plays duels one after
// another through the real flow, bosses included, and watches for errors and growing memory.
import { createRequire } from 'node:module';
import { site } from '../../tools/server.mjs';
const { chromium } = createRequire('/')('playwright');
const server = await site();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
let bad = 0;
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad += 1; };
async function open(coins) {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${server.url}/index.html`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 40000 });
  await page.evaluate(async (c) => {
    const [flow, router, sys, st] = await Promise.all(['/src/app/flow.ts', '/src/app/router.ts', '/src/systems/index.ts', '/src/stage/stage.ts'].map((m) => import(m)));
    window.g = { flow, nav: router.nav, go: router.go, home: router.home, systems: sys.systems, stage: st.stage };
    g.systems.see('arrived'); g.systems.setName('Test Hand'); g.systems.profile.set({ coins: c }); g.flow.enterGame();
  }, coins);
  return { page, errors, close: () => context.close(), text: async (t) => { const el = page.locator('button', { hasText: t }).last(); await el.waitFor({ timeout: 6000 }); await page.waitForTimeout(500); await el.click({ timeout: 6000 }); await page.waitForTimeout(500); } };
}

async function counter() {
  const s = await open(5000);
  const { page, text } = s;
  const get = (js) => page.evaluate(js);
  try {
    await get(`g.go({ at: 'weapons', id: 'quickhand' })`);
    await page.waitForTimeout(700);
    await page.locator('.weapons button:has-text("650"), button:has-text("Buy")').last().click({ timeout: 6000 }); await page.waitForTimeout(400);
    check(await get(`g.systems.profile.get().weapons.equipped === 'quickhand' && g.systems.profile.get().coins === 4350`), 'buying a revolver takes the money and puts it on your hip');
    await get(`g.home(); g.go({ at: 'upgrades' })`); await page.waitForTimeout(700);
    const before = await get('g.systems.profile.get().coins');
    await page.locator('.fee button').last().click({ timeout: 6000 }); await page.waitForTimeout(400);
    check(await get(`Object.values(g.systems.profile.get().upgrades).some((n) => n > 0) && g.systems.profile.get().coins < ${before}`), 'training costs money and sticks');
    await get(`g.home(); g.go({ at: 'outfit' })`); await page.waitForTimeout(900);
    await page.locator('.peg').first().click(); await text('Hang this up');
    check(await get('Boolean(g.systems.profile.get().outfits[0])'), 'an outfit can be hung on a peg');
    await get(`(() => { const p = g.systems.profile.get(); const [a, ...rest] = p.contracts.active; const goal = g.systems.contracts()[0].goal; g.systems.profile.set({ contracts: { ...p.contracts, active: [{ ...a, progress: goal, done: true }, ...rest] } }); g.home(); g.go({ at: 'contracts' }); })()`); await page.waitForTimeout(700);
    const job = await get('g.systems.profile.get().contracts.active[0].id + g.systems.profile.get().contracts.active[0].seed');
    await text('Collect');
    check((await get('g.systems.profile.get().contracts.active.map((c) => c.id + c.seed)')).includes(job) === false, 'a finished job pays and makes room for the next');
    await get(`g.home(); g.go({ at: 'settings' })`); await page.waitForTimeout(700);
    const tabs = page.locator('button', { hasText: /save/i }); if (await tabs.count()) { await tabs.first().click(); await page.waitForTimeout(500); }
    await text('Copy my save'); await page.waitForTimeout(2500);
    const code = await page.locator('textarea.code').inputValue();
    const coins = await get('g.systems.profile.get().coins');
    check(code.length > 200, `the save can be copied as a code (${code.length} characters)`);
    await get('g.systems.profile.set({ coins: 1 })');
    await text('Load this code'); await text('Replace it'); await page.waitForTimeout(2500);
    check((await get('g.systems.profile.get().coins')) === coins && (await get('g.systems.profile.get().weapons.equipped')) === 'quickhand', 'and loaded again, with everything in it');
    await get(`g.home(); g.go({ at: 'settings' })`); await page.waitForTimeout(700);
    if (await tabs.count()) { await tabs.first().click(); await page.waitForTimeout(500); }
    await page.locator('textarea.code').fill('nonsense'); await text('Load this code'); await text('Replace it'); await page.waitForTimeout(800);
    check(await page.locator('.wrong').isVisible() && (await get('g.systems.profile.get().coins')) === coins, 'a wrong code is refused with a reason and changes nothing');
    await text('Start over'); await text('Burn it'); await text('Strike the match');
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 40000 }); await page.waitForTimeout(500);
    check(await page.evaluate(async () => { const { systems } = await import('/src/systems/index.ts'); return !systems.hasSeen('arrived') && systems.profile.get().coins < 100; }), 'starting over really starts over');
  } catch (e) { check(false, `the counter: ${String(e.message).split('\n')[0]}`); await page.screenshot({ path: '.shots/counter-fail.png' }); }
  check(s.errors.length === 0, `the counter: no errors ${s.errors.slice(0, 2).join(' | ')}`);
  await s.close();
}

async function soak(duels) {
  const s = await open(0);
  const out = await s.page.evaluate(async (n) => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const { TERRITORIES } = await import('/src/content/world.ts');
    const tally = { win: 0, loss: 0, draw: 0, bosses: 0, stuck: 0, heap: [] };
    g.stage.stop();
    for (let i = 0; i < n; i++) {
      const t = TERRITORIES[i % TERRITORIES.length];
      const p = g.systems.profile.get();
      g.systems.profile.set({ territories: { ...p.territories, [t.id]: { ...p.territories[t.id], open: true, wins: 9 } } });
      g.flow.challengeTerritory(t.id, i % 2 ? { boss: true } : undefined);
      if (i % 2) tally.bosses++;
      await wait(250);
      await g.flow.faceOff();
      const scene = g.stage.scene;
      const { sim } = scene;
      let level = 0;
      for (let k = 0; k < 60 * 80 && g.nav.get().route.at === 'duel'; k++) {
        if (sim.phase === 'standoff') { level = 0; if (sim.phaseT > 0.9 && !sim.gripping) sim.press(); }
        else if (sim.phase === 'draw') {
          if (sim.player.state === 'hover' && sim.sinceSignal > 0.27) sim.move(0, -12);
          else if (sim.player.state === 'drawing' || sim.player.state === 'aiming') { sim.move((sim.enemy.x - 2 - sim.aim.x) * 0.2, (-(i % 3 ? 150 : 200) - sim.aim.y) * 0.2); if (sim.player.state === 'aiming' && (level += 1 / 60) > 0.45) sim.release(); }
        } else if (sim.phase === 'aftermath' && sim.gripping) sim.release();
        g.stage.scene?.update(1 / 60);
        if (k % 240 === 0) { g.stage.step(1 / 60); await wait(0); }
      }
      const { route } = g.nav.get();
      if (route.at !== 'outcome') { tally.stuck++; g.flow.leaveDuel(); g.home(); continue; }
      tally[route.settlement.result.outcome]++;
      g.flow.afterOutcome(route.settlement); await wait(120);
      if (g.nav.get().route.at === 'rewards') g.flow.afterRewards(route.settlement);
      await wait(120);
      if (i % 6 === 5) { await wait(6500); g.stage.step(1 / 60); window.gc?.(); tally.heap.push(Math.round(performance.memory.usedJSHeapSize / 1e6)); }
    }
    return tally;
  }, duels);
  console.log('     ', JSON.stringify(out));
  check(out.stuck === 0, `${duels} duels in all nine territories, ${out.bosses} against bosses: every one ended and led on`);
  check(out.heap.at(-1) < out.heap[0] * 1.6 + 30, `memory settles (${out.heap.join(', ')} MB)`);
  check(s.errors.length === 0, `soak: no errors ${s.errors.slice(0, 3).join(' | ')}`);
  await s.close();
}
await Promise.all([counter(), soak(18)]);
await browser.close(); await server.close();
process.exit(bad ? 1 : 0);
