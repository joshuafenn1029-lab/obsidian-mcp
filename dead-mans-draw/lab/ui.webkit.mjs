#!/usr/bin/env node
/** The same screens in Safari's engine: node lab/ui.webkit.mjs menu,board,... */
import { webkit } from '../tools/webkit.mjs';
import { site } from '../tools/server.mjs';
const server = await site();
const b = await webkit({ w: 844, h: 390 });
try {
  await b.goto(`${server.url}/index.html`);
  await new Promise((r) => setTimeout(r, 9000));
  await b.run(`window.__go = async (at, more) => { const { nav } = await import('/src/app/router.ts'); const { showBackdrop } = await import('/src/app/backdrop.ts'); const { systems } = await import('/src/systems/index.ts'); systems.see('arrived'); showBackdrop(); nav.set({ route: { at, ...more }, stack: [{ at: 'menu' }], dir: 1 }); }; window.addEventListener('error', (e) => { (window.__errs ??= []).push(e.message); });`);
  for (const name of (process.argv[2] ?? 'title,menu,board,outfit,weapons,settings').split(',')) {
    if (name === 'draw') await b.run(`import('/src/duel/hud.ts').then(({ hud, call }) => { window.__go('duel'); hud.set({ on: true, phase: 'draw', gun: 'hover', exchange: 1, trigger: 'button', player: { ...hud.get().player, name: 'Josie Marsh', sub: 'The Frontier' }, enemy: { ...hud.get().enemy, name: 'Silas “The Rattler” Crowe', stars: 3 } }); setTimeout(() => call('draw', 'Draw!', 'The church bell'), 1850); });`);
    else await b.run(`window.__go('${name}', ${name === 'territory' ? "{ id: 'dustwater' }" : name === 'outlaw' ? "{ id: 'boss-black-jackal' }" : '{}'});`);
    await new Promise((r) => setTimeout(r, name === 'draw' ? 1950 : 3200));
    await b.shot(`.shots/wk-${name}.png`);
  }
  console.log('WebKit', b.version, 'errors:', JSON.stringify(await b.run('return window.__errs ?? []')));
} finally { await b.close(); await server.close(); }
