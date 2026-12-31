// How often both die, and how often an average and a good thumb win, by level. node tools/mutual.mjs [duels per cell]
import { createServer } from 'vite';
const n = Number(process.argv[2] ?? 160);
const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, logLevel: 'error', appType: 'custom' });
const load = (p) => server.ssrLoadModule(p);
const [{ DuelSim, combatStats }, { runBot, AVERAGE_THUMB }, { drifter, enemySetup }, { weaponById }, { TERRITORIES }, { STANDARD_RULES }] = await Promise.all(['/src/combat/index.ts', '/src/combat/bot.ts', '/src/enemies/index.ts', '/src/content/weapons.ts', '/src/content/world.ts', '/src/types/duel.ts'].map(load));
const good = { ...AVERAGE_THUMB, reaction: 0.24, aimTime: 0.38, error: 4 };
const out = [];
for (const level of [1, 8, 18, 30, 42, 50]) {
  const t = TERRITORIES.filter((x) => x.levels[0] <= level).at(-1);
  const k = Math.min(1, level / 45);
  const training = { draw: 0.18 * k, steady: 0.18 * k, precision: 0.18 * k, grip: 0.18 * k, nerve: 0.18 * k, reload: 0.18 * k, tough: 0.18 * k };
  const stats = combatStats(weaponById(level < 6 ? 'frontier' : level < 28 ? 'ranch-hand' : 'river-queen'), training);
  const cell = (skill) => { let win = 0, both = 0; for (let i = 0; i < n; i++) { const e = drifter({ seed: level * 1000 + i, territory: t.id, level }); const sim = new DuelSim({ seed: i * 7 + level, distance: (t.distance[0] + t.distance[1]) / 2, signal: 'bell', rules: STANDARD_RULES, aim: { sensitivity: 1.35, assist: 0.5, trigger: 'release' }, player: { name: '', body: 'male', build: 'average', hasHat: true, stats, traits: {} }, enemy: enemySetup(e, { seed: i }) }, true); const r = runBot(sim, skill); if (r.outcome === 'win') win++; if (r.how === 'dead-mans-draw') both++; } return `${Math.round(win / n * 100)}% win ${Math.round(both / n * 100)}% both`; };
  out.push(`level ${String(level).padStart(2)}  average ${cell(AVERAGE_THUMB)}   good ${cell(good)}`);
}
console.log(out.join('\n'));
await server.close();
