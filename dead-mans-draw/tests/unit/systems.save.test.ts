import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/enemies', () => import('./systems.people'));
import { Rng } from '../../src/core/rng';
import { createSystems } from '../../src/systems/game';
import { squeeze, unfold } from '../../src/systems/pack';
import { BROKEN, KEY, NEWER, readDoc } from '../../src/systems/save';
import { bench, game, played, sound } from './systems.support';

/** A game with some history in it. */
async function lived(seed = 42, duels = 40) {
  const g = await game(bench({ seed }));
  const rng = new Rng(seed);
  for (let i = 0; i < duels; i++) { const e = g.s.frontier('dustwater', rng.chance(0.2) ? { boss: true } : undefined); g.s.meet(e); g.s.settle(e, played(e, rng, 0.9)); }
  g.s.set('music', 0.3);
  g.s.flush();
  return g;
}
const parse = (text: string | undefined): any => JSON.parse(text ?? 'null');

describe('opening a save', () => {
  it('comes back exactly as it was left, from either shelf', async () => {
    const { p, b } = await lived();
    expect((await game(bench({ shelf: b.shelf }))).p()).toEqual(p());
    // Safari threw one of them away.
    const fromMirror = await game(bench({ far: b.far.text }));
    expect(fromMirror.p()).toEqual(p());
    fromMirror.b.run();
    expect(parse(fromMirror.b.shelf.get(KEY)).profile).toEqual(p());
  });
  it('takes the newer of the two, even when the clock was put back in between', async () => {
    const { s, b, p } = await lived();
    const old = b.far.text;
    b.time.now -= 90 * 864e5;
    s.setName('Later');
    s.flush();
    const again = await game(bench({ shelf: b.shelf, far: old }));
    expect(again.p().name).toBe('Later');
    expect(again.p()).toEqual(p());
  });
  it('says whether it is new, and writes nothing before it has read', async () => {
    const b = bench();
    const s = createSystems(b);
    s.setName('Too early');
    s.flush(); b.run();
    expect(b.shelf.size).toBe(0);
    expect(await s.load()).toEqual({ isNew: true, repaired: false });
    s.flush();
    expect(await createSystems(bench({ shelf: b.shelf })).load()).toEqual({ isNew: false, repaired: false });
  });
  it('writes once for many changes, and at once when told to', async () => {
    const { s, b } = await lived();
    const { at } = parse(b.shelf.get(KEY));
    for (let i = 0; i < 50; i++) s.set('master', i / 50);
    expect(parse(b.shelf.get(KEY)).at).toBe(at);
    b.run();
    expect(parse(b.shelf.get(KEY)).profile.settings.master).toBe(0.98);
  });
  it('plays on without storage, with a full disk, and with a database that never answers', async () => {
    for (const b of [{ ...bench(), disk: null, mirror: null }, bench({ full: true })]) { const s = createSystems(b); await s.load(); s.setName('Nobody minds'); s.flush(); expect(s.profile.get().name).toBe('Nobody minds'); }
    const deaf = bench({ deaf: true });
    const loading = createSystems(deaf).load();
    await Promise.resolve();
    deaf.run();
    expect((await loading).isNew).toBe(true);
  });
  it('makes room for the save by letting the keepsakes go', async () => {
    const b = bench();
    b.shelf.set(BROKEN, 'x'.repeat(100));
    const { set } = b.disk!;
    b.disk!.set = (k, t) => { if (b.shelf.has(BROKEN)) throw new Error('quota'); set(k, t); };
    const { s } = await game(b);
    s.setName('Thrift'); s.flush();
    expect(parse(b.shelf.get(KEY)).profile.name).toBe('Thrift');
  });
  it('never touches a key of the other game', async () => {
    const shelf = new Map([['chess-quest', 'queen'], ['dmd:save', '{"v":1']]);
    const { s, b } = await game(bench({ shelf }));
    s.reset(); s.flush(); b.run();
    expect(shelf.get('chess-quest')).toBe('queen');
    expect([...shelf.keys()].filter((k) => !k.startsWith('dmd'))).toEqual(['chess-quest']);
  });
  it('asks the browser to keep the save once, after the first duel', async () => {
    const { s, b } = await game();
    expect(b.asked).toBe(0);
    for (let i = 0; i < 3; i++) { const e = s.frontier('dustwater'); s.settle(e, played(e, new Rng(i), 1)); }
    expect(b.asked).toBe(1);
  });
});

describe('a damaged save', () => {
  it('is replaced by the whole copy, and kept aside', async () => {
    const { b, p } = await lived();
    const cut = b.shelf.get(KEY)!.slice(0, 900);
    const shelf = new Map([[KEY, cut]]);
    const s = createSystems(bench({ shelf, far: b.far.text }));
    expect(await s.load()).toEqual({ isNew: false, repaired: true });
    expect(s.profile.get()).toEqual(p());
    expect(shelf.get(BROKEN)).toBe(cut);
  });
  it('that is beyond reading starts a new game and is kept', async () => {
    for (const text of ['', '{', 'null', '[]', '7', '"x"', '{"v":1}', '{"v":"1","profile":{}}', '{"v":1,"profile":[]}', '{"v":1.5,"profile":{}}']) {
      const shelf = new Map([[KEY, text]]);
      const s = createSystems(bench({ shelf }));
      expect(await s.load(), text).toEqual({ isNew: true, repaired: text !== '' });
      if (text) expect(shelf.get(BROKEN)).toBe(text);
      sound(s);
    }
  });
  it('loses only the field that makes no sense', async () => {
    const { b, p } = await lived();
    const doc = parse(b.shelf.get(KEY));
    const id = Object.keys(doc.profile.registry)[0]!;
    Object.assign(doc.profile, { coins: -50 });
    doc.profile.settings.music = 'loud'; doc.profile.appearance.items.hat = 'boots.plain-brown'; doc.profile.owned.push('hat.nonsense', null); doc.profile.stats.wins = null; doc.profile.registry[id].profile.appearance = 5; doc.profile.territories.dustwater = 'mine';
    const text = JSON.stringify(doc);
    const shelf = new Map([[KEY, text]]);
    const s = createSystems(bench({ shelf }));
    expect(await s.load()).toEqual({ isNew: false, repaired: true });
    const q = s.profile.get();
    const was = p();
    expect(q).toMatchObject({ coins: 0, name: was.name, achievements: was.achievements, notoriety: was.notoriety });
    expect(q.settings).toEqual({ ...was.settings, music: 0.8 });
    expect(q.appearance.items.hat).toBeUndefined();
    expect(q.owned).toEqual(was.owned);
    expect(q.stats).toEqual({ ...was.stats, wins: 0 });
    expect(q.registry[id]!.wins).toBe(was.registry[id]!.wins);
    expect(q.territories.dustwater.open).toBe(true);
    expect(q.territories['broken-bit']).toEqual(was.territories['broken-bit']);
    expect(shelf.get(BROKEN)).toBe(text);
  });
  it('finds somebody from the wall again when his page is unreadable', async () => {
    const { b, p } = await lived();
    const id = Object.keys(p().registry).find((k) => k.startsWith('o-'))!;
    const doc = parse(b.shelf.get(KEY));
    doc.profile.registry[id].profile = null;
    const { p: q } = await game(bench({ shelf: new Map([[KEY, JSON.stringify(doc)]]) }));
    expect(q().registry[id]).toEqual(p().registry[id]);
  });
  it('survives anything done to any field', async () => {
    const { b } = await lived(7, 25);
    const text = b.shelf.get(KEY)!;
    const rng = new Rng(99);
    const junk = [null, -1, 1e99, 'x', [], {}, true, '', 0.5, [null], { a: { b: 1 } }];
    for (let i = 0; i < 400; i++) {
      const doc = parse(text);
      for (let n = rng.int(1, 4); n > 0; n--) {
        let at = doc.profile;
        for (let d = rng.int(0, 5); d > 0; d--) { const down = Object.keys(at).filter((k) => typeof at[k] === 'object' && at[k] !== null); if (!down.length) break; at = at[rng.pick(down)]; }
        const keys = Object.keys(at);
        if (keys.length) { if (rng.chance(0.2)) delete at[rng.pick(keys)]; else at[rng.pick(keys)] = structuredClone(rng.pick(junk)); }
      }
      const s = createSystems(bench({ shelf: new Map([[KEY, JSON.stringify(doc)]]) }));
      await s.load();
      const e = s.frontier('dustwater'); s.meet(e); s.settle(e, played(e, rng, 0.8));
      s.board(); s.items(); s.weapons(); s.upgrades(); s.milestones(); s.achievements(); s.playerStats();
      const p = s.profile.get();
      expect(s.contracts()).toHaveLength(3);
      expect(p.coins).toBeGreaterThanOrEqual(0);
      expect(p.weapons.owned).toContain(p.weapons.equipped);
    }
  });
});

describe('versions', () => {
  it('climbs one step at a time', () => {
    const steps = { 1: (d: any) => ({ ...d, v: 2, profile: { ...d.profile, coins: d.profile.gold } }), 2: (d: any) => ({ ...d, v: 3, profile: { ...d.profile, coins: d.profile.coins * 10 } }) };
    expect(readDoc('{"v":1,"at":5,"profile":{"gold":7}}', 3, steps)).toMatchObject({ kind: 'read', newer: false, doc: { v: 3, at: 5, profile: { coins: 70 } } });
    expect(readDoc('{"v":2,"at":5,"profile":{"coins":7}}', 3, steps)).toMatchObject({ doc: { profile: { coins: 70 } } });
  });
  it('a step that breaks is a damaged save, not a crash', () => { expect(readDoc('{"v":1,"profile":{}}', 2, { 1: () => { throw new Error('x'); } }).kind).toBe('broken'); });
  it('keeps a save from a newer version, and plays with what it understands', async () => {
    const { b, p } = await lived();
    const doc = parse(b.shelf.get(KEY));
    doc.v = 99; doc.profile.horse = { name: 'Biscuit' };
    const text = JSON.stringify(doc);
    const shelf = new Map([[KEY, text]]);
    const s = createSystems(bench({ shelf }));
    expect((await s.load()).isNew).toBe(false);
    expect(s.profile.get()).toEqual(p());
    s.flush();
    expect(shelf.get(NEWER)).toBe(text);
  });
  it('fills in what an older save did not have, without calling it damage', async () => {
    const { b } = await lived();
    const doc = parse(b.shelf.get(KEY));
    delete doc.profile.settings.zoneLabel; delete doc.profile.stats.disarms; delete doc.profile.outfits;
    const s = createSystems(bench({ shelf: new Map([[KEY, JSON.stringify(doc)]]) }));
    expect((await s.load()).repaired).toBe(false);
    expect(s.settings().zoneLabel).toBe(true);
  });
});

describe('carrying a save by hand', () => {
  it('squeezes and unfolds anything', () => {
    const rng = new Rng(3);
    for (const n of [0, 1, 2, 255, 5000]) for (const wide of [1, 3, 256]) { const data = Uint8Array.from({ length: n }, () => rng.int(0, wide - 1)); expect(unfold(squeeze(data))).toEqual(data); }
  });
  it('moves a whole life, also through an app that breaks lines', async () => {
    const { s, p } = await lived();
    const code = s.exportCode();
    expect(code).toMatch(/^[A-Za-z0-9._-]+$/);
    const there = await game(bench({ seed: 5 }));
    expect(there.s.importCode(`Here is my save:\n${code.replace(/(.{60})/g, '$1\r\n ')}\nSee you there`)).toEqual({ ok: true });
    expect(there.p()).toEqual(p());
    // Written at once: the player may close the page straight away.
    expect(parse(there.b.shelf.get(KEY)).profile).toEqual(p());
  });
  it('explains what is wrong with a code, and changes nothing', async () => {
    const { s } = await lived();
    const code = s.exportCode();
    const { s: t, p } = await game(bench({ seed: 5 }));
    const before = p();
    const why = (c: string): string => { const r = t.importCode(c); return r.ok ? 'fine' : r.why; };
    expect(why('  ')).toMatch(/nothing in the box/);
    expect(why('hello')).toMatch(/not a code from this game/);
    expect(why(code.slice(0, 300))).toMatch(/end of the code is missing/);
    expect(why(`${code.slice(0, 200)}${code[200] === 'A' ? 'B' : 'A'}${code.slice(201)}`)).toMatch(/has changed on the way/);
    expect(why(code.replace('DMD1', 'DMD2'))).toMatch(/newer version/);
    expect(p()).toBe(before);
  });
  it('a new life keeps the settings and nothing else', async () => {
    const { s, p, b } = await lived();
    const before = p();
    s.reset();
    expect(p().settings).toEqual(before.settings);
    expect(p().worldSeed).not.toBe(before.worldSeed);
    expect(p()).toMatchObject({ coins: 0, registry: {}, name: 'Stranger' });
    expect(parse(b.shelf.get(KEY)).profile).toEqual(p());
    sound(s);
  });
});
