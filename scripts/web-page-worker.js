/* Keeps the whole game on the phone, so that it opens without a connection. `build-web-page.mjs` puts VERSION and FILES above this. */
const PREFIX = 'chessquest-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

/** Safari only plays a sound when it gets exactly the bytes it asked for. */
async function part(response, range) {
  const bytes = await response.arrayBuffer();
  const [, from, to] = /bytes=(\d*)-(\d*)/.exec(range) ?? [];
  const start = from ? Number(from) : Math.max(0, bytes.byteLength - Number(to));
  const end = from && to ? Math.min(Number(to), bytes.byteLength - 1) : bytes.byteLength - 1;
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${bytes.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function answer(request) {
  // The page itself comes from the internet first: that is how a new version gets in.
  if (request.mode === 'navigate') {
    try {
      const fresh = await fetch(request, { cache: 'no-cache' });
      if (fresh.ok) return fresh;
    } catch { /* No connection: the saved page will do. */ }
    return (await caches.match('./')) ?? Response.error();
  }
  const saved = await caches.match(request.url);
  if (!saved) return fetch(request);
  const range = request.headers.get('range');
  return range ? part(saved, range) : saved;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET' && new URL(event.request.url).origin === self.location.origin) event.respondWith(answer(event.request));
});
