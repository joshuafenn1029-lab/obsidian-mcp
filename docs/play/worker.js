const VERSION = '65f9f5c30ae4';
const FILES = ["./","assets/game/sounds/arrival.89b4753dd9c6e455df5c9b40e95b5b28.wav","assets/game/sounds/boss-critical.10216e12ac722c171033c8873be8c3d4.wav","assets/game/sounds/boss-hit.066c7c50b828cd9ff2a1fee792cd0e5d.wav","assets/game/sounds/boss-phase.a27c8c0aa94578201ec93272cae8bf6a.wav","assets/game/sounds/boss-strike.cc6449dd832650f5ad3004a90c27ab91.wav","assets/game/sounds/capture-1.76c6fb0cad597f819ba7ac3855f9738a.wav","assets/game/sounds/capture-2.1c99ad906382f5e29dfdd7b21c60732b.wav","assets/game/sounds/check.6d0c5c321457795c48d893cd90bf8e79.wav","assets/game/sounds/checkmate.3eab3edf87b07a74208350668b5c076a.wav","assets/game/sounds/combo.88f8977ae9f52e319b82504a6376d01e.wav","assets/game/sounds/correct-1.6cbd1088e09e4a5b2bedcbb8d367c86c.wav","assets/game/sounds/correct-2.26702275a1a4fb4db6d034a6b113dcf8.wav","assets/game/sounds/correct-3.dfc8c5b6c2cfd2d65d9f5ac6b8f3eb20.wav","assets/game/sounds/correct-4.92d9c1f7507042a917b1d33080904943.wav","assets/game/sounds/correct-5.b51a824c2b2b500f6da92217127cc6d3.wav","assets/game/sounds/correct-6.7a3b6ce60966de904d94c0f4eebc08e6.wav","assets/game/sounds/heart-gained.edadcc430faa593d78084ec1c92b77ce.wav","assets/game/sounds/heart-lost.98d4eaa0a31cfd5a8a8684301decbf4b.wav","assets/game/sounds/hint.52620c083ef86e2f0508dec1020e7380.wav","assets/game/sounds/lantern.7304fddd8f25e35acbf02e4bd5695765.wav","assets/game/sounds/level-up.8dcae00e2e1768baecc3ebf4b45593f6.wav","assets/game/sounds/move-1.6c9ddfb389b9868d8b2eafa1da28c0c4.wav","assets/game/sounds/move-2.a21f5c14f533c3b2ae788ef6adfbaede.wav","assets/game/sounds/move-3.c6ccd9a5bf6a0ce36d4b06902882a252.wav","assets/game/sounds/pickup.6c681afe590f216ea72c80fac5465d73.wav","assets/game/sounds/seal.adbc11464e670d089424995dba8786e1.wav","assets/game/sounds/star-1.4e7f5ffa1c653acc40ee1a5530e80831.wav","assets/game/sounds/star-2.83f246a1164d9da1bcc75e4326edc323.wav","assets/game/sounds/star-3.774d32726c1827c416e419ca09b9bea8.wav","assets/game/sounds/tap.8df273dbf4b1e557a12e80c07af6e591.wav","assets/game/sounds/tea.5c4540c14bec9462e8d4873e918b8d0f.wav","assets/game/sounds/tempi.463a5262e10025e8b7ff1396f6942c69.wav","assets/game/sounds/toppled.dc915fa56a2086c85b7597ac55e76153.wav","assets/game/sounds/unlock.3aeddfe8be4ad0dafcf717a8afb6a16d.wav","assets/game/sounds/victory.74205e2946d22c9b2d1a6ec475d03cee.wav","assets/game/sounds/wrong.d8fc193bd6360c6c1e4547c8e47fa7da.wav","assets/vendor/@expo-google-fonts/alegreya-sans/500Medium/AlegreyaSans_500Medium.616f53fdd19a95517555abdf2d5d6d94.ttf","assets/vendor/@expo-google-fonts/alegreya-sans/700Bold/AlegreyaSans_700Bold.7e6211a9c951c7499f305abf2d7fa69e.ttf","assets/vendor/@expo-google-fonts/alegreya-sans/800ExtraBold/AlegreyaSans_800ExtraBold.6c45e5750ad2b77f72b260c1d845e9f1.ttf","assets/vendor/@expo-google-fonts/im-fell-double-pica/400Regular_Italic/IMFellDoublePica_400Regular_Italic.306f2307137eff1e9f65be4e63ebe888.ttf","assets/vendor/@expo-google-fonts/im-fell-great-primer-sc/400Regular/IMFellGreatPrimerSC_400Regular.800f9ef61dbee6730da104dd54d930b8.ttf","assets/vendor/@react-navigation/elements/lib/module/assets/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","assets/vendor/@react-navigation/elements/lib/module/assets/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","assets/vendor/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","assets/vendor/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","assets/vendor/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","assets/vendor/@react-navigation/elements/lib/module/assets/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","assets/vendor/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","assets/vendor/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","assets/vendor/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","assets/vendor/@react-navigation/elements/lib/module/assets/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","assets/vendor/@react-navigation/elements/lib/module/assets/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","favicon.ico","game.6fabef54318f.js","icon.png","index.html","manifest.webmanifest"];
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
