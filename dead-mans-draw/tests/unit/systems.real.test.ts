import { expect, it } from 'vitest';
import { itemById } from '../../src/content/items';
import { SKINS, WEAPONS } from '../../src/content/weapons';
import { Rng } from '../../src/core/rng';
import { LEGENDS } from '../../src/enemies';
import { hasCall } from '../../src/systems/legends';
import { bench, game, played, sound } from './systems.support';

// The other systems tests bring their own people. This one meets whoever really lives in src/enemies.
it('gets along with the real people of the frontier', async () => {
  const { s, p } = await game(bench({ seed: 12 }));
  const rng = new Rng(12);
  expect(s.board()).toHaveLength(81 + LEGENDS.length);
  for (let i = 0; i < 80; i++) {
    const land = s.territories().filter((t) => t.open).at(-1)!;
    const e = s.frontier(land.def.id, land.bossReady && !land.bossBeaten ? { boss: true } : undefined);
    s.meet(e);
    s.settle(e, played(e, rng, 0.85));
    sound(s);
  }
  expect(p().stats.duels).toBe(80);
  expect(s.items().every((i) => i.hint)).toBe(true);
});
it('knows what calls every legend, and can hand over what he leaves', () => {
  for (const l of LEGENDS) {
    expect(hasCall(l.key), l.key).toBe(true);
    expect(Boolean(itemById(l.reward)) || [...WEAPONS, ...SKINS].some((x) => x.id === l.reward), `${l.key}: ${l.reward}`).toBe(true);
  }
});
