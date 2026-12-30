// One dev server for everybody. Reuses the one on port 5173 if it answers, otherwise starts its own for this process.
// Hot reload is off on purpose: several people edit at once and a page must not reload while it is being photographed.
import { createServer } from 'vite';

export async function site() {
  const shared = 'http://localhost:5173';
  try { if ((await fetch(`${shared}/lab/ping.txt`, { signal: AbortSignal.timeout(1500) })).ok) return { url: shared, close: async () => {} }; } catch { /* nobody home */ }
  const server = await createServer({ server: { port: 5200 + Math.floor(Math.random() * 600), hmr: false, watch: null }, logLevel: 'error' });
  await server.listen();
  return { url: server.resolvedUrls.local[0].replace(/\/$/, ''), close: () => server.close() };
}
