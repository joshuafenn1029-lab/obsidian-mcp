#!/usr/bin/env node
/**
 * Opens the game in WebKitGTK, the closest thing to iPhone Safari that runs here (same engine, different system around it).
 *   node tools/webkit.mjs <path> <out.png> [--w 844] [--h 390] [--wait 1500] [--eval "return ..."]
 * Needs: apt-get install webkit2gtk-driver xvfb gstreamer1.0-libav gstreamer1.0-plugins-good
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { site } from './server.mjs';

export async function webkit({ w = 844, h = 390 } = {}) {
  const display = `:${90 + Math.floor(Math.random() * 400)}`;
  const port = 4500 + Math.floor(Math.random() * 400);
  const x = spawn('Xvfb', [display, '-screen', '0', `${w + 40}x${h + 160}x24`, '+extension', 'GLX'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 700));
  const driver = spawn('WebKitWebDriver', [`--port=${port}`], { stdio: 'ignore', env: { ...process.env, DISPLAY: display, LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', NO_AT_BRIDGE: '1', http_proxy: '', https_proxy: '', HTTP_PROXY: '', HTTPS_PROXY: '', no_proxy: '*' } });
  const call = async (method, url, body) => {
    const res = await fetch(`http://127.0.0.1:${port}${url}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const { value } = await res.json();
    if (value?.error) throw new Error(`${value.error}: ${value.message}`);
    return value;
  };
  for (let i = 0; i < 40; i++) { try { await call('GET', '/status'); break; } catch { await new Promise((r) => setTimeout(r, 150)); } }
  const { sessionId, capabilities } = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
  const s = `/session/${sessionId}`;
  await call('POST', `${s}/window/rect`, { width: w, height: h }).catch(() => {});
  return {
    version: capabilities.browserVersion,
    goto: (url) => call('POST', `${s}/url`, { url }),
    run: (script, args = []) => call('POST', `${s}/execute/sync`, { script, args }),
    size: (width, height) => call('POST', `${s}/window/rect`, { width, height }),
    pointer: (actions) => call('POST', `${s}/actions`, { actions: [{ type: 'pointer', id: 'thumb', parameters: { pointerType: 'mouse' }, actions }] }),
    shot: async (file) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, Buffer.from(await call('GET', `${s}/screenshot`), 'base64')); },
    close: async () => { await call('DELETE', s).catch(() => {}); driver.kill(); x.kill(); },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [page, out, ...rest] = process.argv.slice(2);
  const flag = (name, or) => { const i = rest.indexOf(`--${name}`); return i < 0 ? or : rest[i + 1]; };
  const server = await site();
  const b = await webkit({ w: Number(flag('w', 844)), h: Number(flag('h', 390)) });
  try {
    await b.goto(/^https?:/.test(page) ? page : `${server.url}/${page}`);
    await new Promise((r) => setTimeout(r, Number(flag('wait', 1500))));
    console.log('WebKit', b.version, await b.run('return [innerWidth, innerHeight, navigator.userAgent]'));
    const js = flag('eval');
    if (js) console.log('eval:', JSON.stringify(await b.run(js)));
    await b.shot(out);
    console.log('saved', out);
  } finally { await b.close(); await server.close(); }
}
