/*
 * Keeps the game on the phone. `tools/build-site.mjs` puts VERSION, CORE and LATER above this.
 * CORE (page, code, fonts, first street, first sounds) is installed at once; LATER (everything else) follows in the
 * background when the page asks for it, so one picture that will not load can never stop the game from installing.
 */
const PREFIX = 'dmd-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const previous = await olderCache();
    await Promise.all(CORE.map((file) => keep(cache, previous, file, true)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Only our own old caches. Another game lives on this address.
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function olderCache() {
  const names = (await caches.keys()).filter((n) => n.startsWith(PREFIX) && n !== CACHE);
  return names.length ? caches.open(names[names.length - 1]) : null;
}

/** File names carry a fingerprint, so a file we already have under the same name is the same file: no need to fetch it again. */
async function keep(cache, previous, file, must) {
  const url = new URL(file, self.registration.scope).href;
  if (await cache.match(url)) return true;
  const stable = /-[\w-]{8}\.\w+$/.test(file) || HASHES[file];
  const old = stable && previous && (await previous.match(url));
  if (old && (!HASHES[file] || old.headers.get('x-dmd') === HASHES[file])) { await cache.put(url, old); return true; }
  try {
    const got = await fetch(new Request(url, { cache: 'reload' }));
    if (!got.ok) throw new Error(`${got.status} ${file}`);
    if (HASHES[file]) {
      const headers = new Headers(got.headers);
      headers.set('x-dmd', HASHES[file]);
      await cache.put(url, new Response(await got.blob(), { status: 200, headers }));
    } else await cache.put(url, got);
    return true;
  } catch (error) {
    if (must) throw error;
    return false;
  }
}

/** The page asks: fetch the rest, a few at a time, and say how far along we are. */
self.addEventListener('message', (event) => {
  if (event.data !== 'dmd:fetch-all') return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const previous = await olderCache();
    const queue = [...LATER];
    let done = 0;
    let missing = 0;
    const tell = async () => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ type: 'dmd:offline', done, total: LATER.length, missing }); };
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (queue.length) { const ok = await keep(cache, previous, queue.shift(), false); done += 1; if (!ok) missing += 1; if (done % 5 === 0) await tell(); }
    }));
    await tell();
  })());
});

/** Safari asks for sound in slices and only plays it when it gets exactly the bytes it asked for. */
async function slice(response, range) {
  const bytes = await response.arrayBuffer();
  const [, from, to] = /bytes=(\d*)-(\d*)/.exec(range) ?? [];
  const start = from ? Number(from) : Math.max(0, bytes.byteLength - Number(to));
  const end = from && to ? Math.min(Number(to), bytes.byteLength - 1) : bytes.byteLength - 1;
  return new Response(bytes.slice(start, end + 1), { status: 206, headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream', 'Content-Range': `bytes ${start}-${end}/${bytes.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}

async function answer(request) {
  const cache = await caches.open(CACHE);
  if (request.mode === 'navigate') {
    // The page itself comes from the internet first: that is how a new version gets in. Not for long, though: a bad connection must not keep anybody waiting.
    try {
      const fresh = await Promise.race([fetch(request, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
      if (fresh.ok) return fresh;
    } catch { /* The saved page will do. */ }
    return (await cache.match(new URL('./', self.registration.scope).href)) ?? fetch(request);
  }
  const saved = await cache.match(request.url, { ignoreSearch: true });
  if (saved) { const range = request.headers.get('range'); return range ? slice(saved, range) : saved; }
  return fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request));
});
