#!/usr/bin/env node
/**
 * Walks through the real game with a made-up career and photographs its screens in one go, then lays them on one sheet.
 *   node lab/ui.shots.mjs menu,map,territory [--size 844x390,667x375] [--out .shots/ui] [--duels 40] [--dpr 1] [--insets]
 * Prints every console error. Scenes are listed below.
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { site } from '../tools/server.mjs';
const { chromium } = createRequire('/')('playwright');
const args = process.argv.slice(2);
const flag = (n, or) => { const i = args.indexOf(`--${n}`); return i < 0 ? or : (args[i + 1] ?? true); };
const out = flag('out', '.shots/ui');
const duels = Number(flag('duels', 40));

/** Runs in the page: a career of `n` duels through the real systems. */
const career = async (n) => {
  const { systems } = await import('/src/systems/index.ts');
  const wounds = { head: 0, chest: 0, stomach: 0, armN: 0, armF: 0, legN: 0, legF: 0, trauma: 0 };
  window.__result = (win, o = {}) => ({ outcome: win ? 'win' : 'loss', how: 'killed', exchanges: [{ n: 1, reaction: 0.241, shotTime: 0.83, zone: win ? 'chest' : 'miss', enemyShotTime: 1.1, enemyZone: win ? 'miss' : 'stomach', foul: false, nerve: 1 }], shots: 2, hits: win ? 2 : 0, zones: win ? ['hat', 'chest'] : [], headshots: 0, bestReaction: 0.241, bestShotTime: 0.83, fouls: 0, hatShot: win, disarmed: false, untouched: win, quality: 0.8, playerWounds: { ...wounds, stomach: win ? 0 : 1 }, enemyWounds: { ...wounds, chest: win ? 1 : 0 }, bulletsLeft: 1, distance: 18, duration: 9, ...o });
  systems.setName('Josie Marsh'); systems.see('arrived'); systems.see('lesson'); systems.see('tip.board');
  for (let i = 0; i < n; i++) {
    const all = systems.territories(); const t = all.find((x) => x.open && !x.bossBeaten) ?? all[all.length - 1];
    const e = systems.frontier(t.def.id, t.bossReady && !t.bossBeaten ? { boss: true } : undefined);
    systems.meet(e); systems.settle(e, window.__result(i % 7 !== 3, i % 3 === 0 ? { how: 'yielded', enemyWounds: { ...wounds, legN: 1, armN: 1 }, zones: ['gunArm', 'leg'] } : {}));
  }
};
const at = (route) => async (page) => page.evaluate(async (r) => { const { nav } = await import('/src/app/router.ts'); const { showBackdrop } = await import('/src/app/backdrop.ts'); showBackdrop(); nav.set({ route: r, stack: [{ at: 'menu' }], dir: 1 }); }, route);
const settle = (territory, target, win, over) => async (page) => page.evaluate(async ([territory, target, win, over]) => {
  const { systems } = await import('/src/systems/index.ts'); const { nav } = await import('/src/app/router.ts');
  const e = systems.frontier(territory, target ?? undefined); systems.meet(e);
  window.__s = systems.settle(e, window.__result(win, over ?? {}));
  nav.set({ route: { at: 'outcome', settlement: window.__s }, stack: [], dir: 1 });
}, [territory, target, win, over]);
const versus = (kind) => async (page) => page.evaluate(async (kind) => {
  const { nav } = await import('/src/app/router.ts'); const { systems } = await import('/src/systems/index.ts'); const E = await import('/src/enemies/index.ts');
  const e = systems.frontier('dustwater'); if (kind === 'legend') { e.enemy = E.LEGENDS.length ? E.legendProfile(E.LEGENDS[0].key, 20, 'dustwater') : { ...e.enemy, bossId: undefined, id: 'legend-nobody', kind: 'legendary', rarity: 'legendary', stars: 5 }; systems.meet(e); } else if (kind) { e.enemy = E.bossProfile(kind); systems.meet(e); }
  nav.set({ route: { at: 'versus', encounter: { ...e, id: `v${kind}` }, isNew: true, legendary: kind === 'legend' }, stack: [], dir: 1 });
}, kind);
const hud = (patch) => async (page) => page.evaluate(async (patch) => { const { hud, call } = await import('/src/duel/hud.ts'); const { nav } = await import('/src/app/router.ts'); nav.set({ route: { at: 'duel' }, stack: [], dir: 1 }); const h = hud.get(); hud.set({ on: true, paused: false, zone: null, hint: null, call: null, exchange: 2, phase: 'standoff', gun: 'hover', trigger: 'button', player: { ...h.player, name: 'Josie Marsh', sub: 'The Frontier', bullets: 2, wounds: { ...h.player.wounds, legN: 1 } }, enemy: { ...h.enemy, name: 'Silas “The Rattler” Crowe', bullets: 1, wounds: { ...h.enemy.wounds, armN: 1, stomach: 1 }, hat: false, stars: 3 }, ...patch.set }); if (patch.call) call(...patch.call); }, patch);
const SCENES = {
  title: at({ at: 'title' }), arrival: at({ at: 'arrival' }), menu: at({ at: 'menu' }), map: at({ at: 'map' }), territory: at({ at: 'territory', id: 'dustwater' }), territory2: at({ at: 'territory', id: 'broken-bit' }),
  outfit: at({ at: 'outfit', slot: 'hat' }), collection: at({ at: 'collection' }), weapons: at({ at: 'weapons' }), upgrades: at({ at: 'upgrades' }), modes: at({ at: 'modes' }), board: at({ at: 'board' }), contracts: at({ at: 'contracts' }), settings: at({ at: 'settings' }),
  unknown: at({ at: 'outlaw', id: 'o-last-mile-3' }), outlaw2: async (page) => page.evaluate(async () => { const { nav } = await import('/src/app/router.ts'); const { systems } = await import('/src/systems/index.ts'); const v = systems.board({ kind: 'outlaw' }).find((x) => x.record?.wins); systems.markStampSeen(v.id); nav.set({ route: { at: 'outlaw', id: v.id }, stack: [], dir: 1 }); }),
  seen: async (page) => page.evaluate(async () => { const { systems } = await import('/src/systems/index.ts'); for (const v of systems.board()) if (v.stampDue) systems.markStampSeen(v.id); }),
  wall: async (page) => page.evaluate((x) => { document.querySelector('.wall').scrollBy(x, 0); }, 760), wallleft: async (page) => page.evaluate((x) => { document.querySelector('.wall').scrollBy(x, 0); }, -1500),
  filter: async (page) => { await page.locator('.hung .tag').click(); }, one: at({ at: 'board', filter: { status: 'defeated' } }),
  hands: async (page) => { await page.locator('.rules nav button').nth(1).click(); }, save: async (page) => { await page.locator('.rules nav button').nth(3).click(); }, phone: async (page) => { await page.locator('.rules nav button').nth(4).click(); },
  boons: async (page) => page.evaluate(async () => { const { nav } = await import('/src/app/router.ts'); const { BOONS } = await import('/src/content/boons.ts'); nav.set({ route: { at: 'boons', boons: [BOONS[1], BOONS[4], BOONS[2]], run: { mode: 'survival', seed: 1, round: 4, wins: 3, shots: 6, hits: 5, bestStreak: 3, bulletsLeft: 5, wounds: { head: 0, chest: 0, stomach: 0, armN: 1, armF: 0, legN: 0, legF: 0, trauma: 40 }, boons: [], coins: 210, territory: 'dustwater' } }, stack: [], dir: 1 }); }),
  runover: at({ at: 'run-over', won: false, best: true, run: { mode: 'endless', seed: 1, round: 8, wins: 7, shots: 15, hits: 11, bestStreak: 7, boons: [], coins: 640, territory: 'dustwater' } }),
  galleryover: at({ at: 'gallery-over', best: true, coins: 60, score: { points: 1840, hits: 22, shots: 27, bestCombo: 8, seconds: 60, medal: 2 } }), quickover: at({ at: 'quickdraw-over', best: false, coins: 40, score: { times: [212, 240, 198, 305, 260, 221, 219], fouls: 1, best: 198, average: 236, medal: 3 } }),
  teach: async (page) => { await hud({ set: { phase: 'standoff', gripping: false, exchange: 1 } })(page); await page.evaluate(async () => { const { fight } = await import('/src/ui/fight.ts'); const { systems } = await import('/src/systems/index.ts'); const { hud } = await import('/src/duel/hud.ts'); fight.encounter = systems.startRun('practice').encounter; hud.set({ trigger: 'release', phase: 'draw', gripping: true }); }); },
  deeds: async (page) => { await page.locator('.leaves .tag').nth(1).click(); }, far: async (page) => { await page.locator('.leaves .tag').nth(2).click(); }, fine: async (page) => { await page.evaluate(async () => { const { systems } = await import('/src/systems/index.ts'); const E = await import('/src/enemies/index.ts'); for (let i = 0; i < 8; i++) { const e = systems.frontier('dustwater'); e.enemy = E.drifter({ seed: 90 + i, territory: 'dustwater', level: 6 + i * 4, atLeast: i % 2 ? 'epic' : 'rare' }); e.id = `f${i}`; systems.meet(e); } }); await at({ at: 'board', filter: { status: 'active' } })(page); },
  gallery: async (page) => page.evaluate(async () => { const { hud } = await import('/src/duel/hud.ts'); hud.set({ on: false }); const { startGallery } = await import('/src/app/flow.ts'); await startGallery(); }), drill: async (page) => page.evaluate(async () => { const { startQuickdraw } = await import('/src/app/flow.ts'); await startQuickdraw(); }),
  range: async (page) => page.evaluate(async () => { const { hud } = await import('/src/duel/hud.ts'); hud.set({ on: false }); const { nav } = await import('/src/app/router.ts'); const { challengeHud } = await import('/src/challenge/hud.ts'); nav.set({ route: { at: 'gallery' }, stack: [], dir: 1 }); challengeHud.set({ on: true, mode: 'accuracy', title: 'Bottles at twelve paces', seconds: 9, points: 1240, combo: 4, rounds: 2, call: null, hint: null }); }),
  splits: async (page) => page.evaluate(async () => { const { challengeHud } = await import('/src/challenge/hud.ts'); challengeHud.set({ mode: 'quickdraw', title: 'Draw 4 of 7', times: [212, null, 198] }); }), off: async (page) => page.evaluate(async () => { (await import('/src/challenge/hud.ts')).challengeHud.set({ on: false }); }),
  lefty: hud({ set: { handed: 'left', hint: 'Hold the iron' } }),
  ledger: at({ at: 'ledger' }), achievements: at({ at: 'ledger', tab: 'achievements' }), milestones: at({ at: 'ledger', tab: 'milestones' }),
  outlaw: at({ at: 'outlaw', id: 'boss-black-jackal' }),
  win: settle('dustwater', null, true), loss: settle('dustwater', null, false), both: settle('dustwater', null, false, { outcome: 'draw', how: 'dead-mans-draw' }), boss: settle('dustwater', { boss: true }, true),
  rewards: async (page) => page.evaluate(async () => { const { nav } = await import('/src/app/router.ts'); nav.set({ route: { at: 'rewards', settlement: window.__s }, stack: [], dir: 1 }); }),
  ceremony1: at({ at: 'board' }), ceremony2: async () => {}, ceremony3: async () => {},
  versus: versus(null), jackal: versus('black-jackal'), widow: versus('widow'), legend: versus('legend'),
  hud: hud({ set: { hint: 'Hold the iron' } }), draw: hud({ set: { phase: 'draw' }, call: ['draw', 'Draw!', 'The church bell'] }), dirty: hud({ set: {}, call: ['dirty', 'He’s drawing!'] }), foul: hud({ set: {}, call: ['foul', 'Too soon', 'You fumble the grip'] }), card: hud({ set: {}, call: ['card', 'The Ace of spades. He goes for the head.'] }), grade: hud({ set: { gun: 'aiming', zone: 'chest' }, call: ['grade', 'Lightning'] }), pause: hud({ set: { paused: true } }),
};
const WAIT = { seen: 100, title: 2600, map: 2200, deeds: 400, far: 400, fine: 3200, wallleft: 4200, hands: 400, save: 400, phone: 400, wall: 2200, one: 2600, filter: 500, ceremony1: 700, ceremony2: 330, ceremony3: 500, draw: 150, dirty: 220, foul: 1000, card: 700, grade: 400, versus: 1100, jackal: 2600, widow: 2600, legend: 2600, board: 2600, win: 2600, boss: 2800, rewards: 1300 };
const names = args[0].split(',');
const server = await site();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const files = [];
try {
  for (const size of String(flag('size', '844x390')).split(',')) {
    const [width, height] = size.split('x').map(Number);
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(flag('dpr', 1)), hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => { process.exitCode = 1; console.error('PAGE ERROR', e.stack ?? e.message); });
    page.on('console', (m) => { if (m.type() === 'error') console.error('[console]', m.text()); });
    await page.goto(`${server.url}/index.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 40000 });
    await page.evaluate(career, duels);
    if (args.includes('--insets')) await page.evaluate(() => { const g = document.getElementById('game').style; g.setProperty('--safe-left', '47px'); g.setProperty('--safe-right', '47px'); g.setProperty('--safe-bottom', '21px'); });
    for (const name of names) {
      try { await SCENES[name](page); } catch (e) { console.error('scene', name, 'failed:', String(e).split('\n')[0]); process.exitCode = 1; continue; }
      await page.waitForTimeout(WAIT[name] ?? 1500);
      const file = `${out}-${name}-${size}.png`;
      await page.screenshot({ path: file });
      files.push(file);
    }
    await context.close();
  }
} finally { await browser.close(); await server.close(); }
execFileSync('python3', ['-c', `
import sys
from PIL import Image
fs=sys.argv[2:]; ims=[Image.open(f).convert('RGB') for f in fs]
cols=2 if len(ims)>1 else 1; w=max(i.width for i in ims); 
rows=[ims[i:i+cols] for i in range(0,len(ims),cols)]
H=sum(max(i.height for i in r)+8 for r in rows); s=Image.new('RGB',(w*cols+8*(cols-1),H),(255,0,255)); y=0
for r in rows:
    x=0
    for i in r: s.paste(i,(x,y)); x+=w+8
    y+=max(i.height for i in r)+8
s.save(sys.argv[1])`, `${out}-sheet.png`, ...files]);
console.log(`${files.length} pictures on ${out}-sheet.png`);
