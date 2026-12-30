import { describe, expect, it } from 'vitest';
import { AVERAGE_THUMB, runBot } from '../../src/combat/bot';
import { DuelSim } from '../../src/combat';
import { RISE_TIME, type Contact } from '../../src/rig/animator';
import { brain, duel, of, until } from './support';

const sharp = { ...AVERAGE_THUMB, error: 0, aimTime: 1.1 };

describe('a man who gets back up', () => {
  const shot = (exchanges = 3) => {
    const d = duel({ traits: { undying: 1 }, rules: { harmless: true, exchanges } });
    let fell = -1;
    let rose = -1;
    let next = -1;
    d.sim.events.on('impact', ({ hit }) => { if (hit.undying) fell = d.sim.time; });
    d.sim.events.on('rise', () => { rose = d.sim.time; });
    d.sim.events.on('exchange', (e) => { if (e.n === 2) next = d.sim.time; });
    return { ...d, times: () => ({ fell, rose, next }) };
  };
  it('goes down as if dead, lies there, rises, and only then does the next exchange begin', () => {
    const { sim, log, times } = shot();
    sim.events.on('exchange-over', ({ n }) => { if (n === 1) { expect(sim.enemy.intent.down).toEqual({ manner: 'killed', zone: 'chest' }); expect(sim.enemy.state).toBe('lost'); expect(sim.enemy.down).toBeNull(); } });
    const result = runBot(sim, { ...sharp, target: 'chest' });
    const { fell, rose, next } = times();
    expect(of(log, 'rise')).toEqual([{ type: 'rise', who: 'enemy' }]);
    expect(rose).toBeGreaterThan(fell + 1);
    expect(next).toBeGreaterThanOrEqual(rose + RISE_TIME - 0.01);
    expect(of(log, 'impact').map((e) => [e.hit.undying, e.hit.lethal])).toEqual([[true, false], [false, true]]);
    expect(result).toMatchObject({ outcome: 'win', how: 'killed' });
    expect(result.exchanges).toHaveLength(2);
  });
  it('keeps his wounds, and does not bleed out while he is getting up', () => {
    const { sim, log } = shot();
    sim.enemy.wounds = { ...sim.enemy.wounds, stomach: 1, trauma: 70 };
    sim.begin();
    until(sim, () => sim.phaseT > 1); sim.press(); until(sim, () => sim.phase === 'draw'); sim.move(0, -20);
    until(sim, () => { sim.move((sim.enemy.x + 6 - sim.aim.x) * 0.2, (-140 - sim.aim.y) * 0.2); return sim.aim.zone === 'chest' && sim.aim.spread < 9; }, 6);
    sim.release();
    until(sim, () => of(log, 'rise').length > 0, 6);
    expect(sim.enemy.wounds).toMatchObject({ stomach: 1, chest: 1, trauma: 100 });
    expect(of(log, 'down')).toHaveLength(0);
    until(sim, () => sim.exchange === 2, 6);
    expect(sim.enemy.state).toBe('waiting');
    expect(sim.enemy.intent.down).toBeNull();
  });
  it('stays down when there is no other exchange to get up for', () => {
    const { sim, log } = shot(1);
    expect(runBot(sim, { ...sharp, target: 'chest' })).toMatchObject({ outcome: 'win', how: 'killed' });
    expect(of(log, 'rise')).toHaveLength(0);
  });
  it('and wearing a stove lid as well, takes three chest shots', () => {
    const { sim, log } = duel({ traits: { undying: 1, armor: { chest: 1 } }, rules: { harmless: true } });
    const result = runBot(sim, { ...sharp, target: 'chest' });
    expect(of(log, 'impact').map((e) => (e.hit.armored ? 'clang' : e.hit.undying ? 'falls' : 'dies'))).toEqual(['clang', 'falls', 'dies']);
    expect(result).toMatchObject({ outcome: 'win', how: 'killed' });
  });
});

describe('a man who means to be polite', () => {
  const aimsAt = (target: 'gun' | 'hat', player = {}) => {
    const d = duel({ brain: brain({ reaction: 0.1, drawTime: 0.2, aimTime: 0.2, target, error: 0 }), player });
    d.sim.begin();
    until(d.sim, () => of(d.log, 'impact').length > 0, 12);
    return { ...d, hit: of(d.log, 'impact')[0]!.hit };
  };
  it('shoots at the arm when your gun is still in its holster, not at your chest', () => {
    const { sim, hit } = aimsAt('gun');
    expect(sim.player.animator.pose.gun).not.toBe('handN');
    expect(hit).toMatchObject({ by: 'enemy', zone: 'gunArm', lethal: false });
  });
  it('shoots over your head when you have no hat to lose', () => {
    expect(aimsAt('hat', { hasHat: false }).hit).toMatchObject({ by: 'enemy', zone: 'miss' });
    expect(aimsAt('hat').hit).toMatchObject({ zone: 'hat' });
  });
});

describe('meeting the ground', () => {
  it('reports each contact once, where it happened, and again after getting up', () => {
    const { sim, log } = duel();
    const touch = (c: Partial<Contact> = {}) => sim.enemy.animator.contacts.push({ t: 0, what: 'knee', x: 12, power: 0.5, ...c });
    sim.begin();
    touch(); touch({ what: 'body', x: -30, power: 1 });
    sim.advance(1 / 60);
    expect(of(log, 'contact')).toEqual([
      { type: 'contact', who: 'enemy', what: 'knee', at: { x: sim.enemy.x - 12, y: 0 }, power: 0.5 },
      { type: 'contact', who: 'enemy', what: 'body', at: { x: sim.enemy.x + 30, y: 0 }, power: 1 },
    ]);
    sim.advance(0.2);
    expect(of(log, 'contact')).toHaveLength(2);
    // He stands up: the animator starts a new list.
    sim.enemy.animator.contacts.length = 0;
    touch({ what: 'hand' });
    sim.advance(1 / 60);
    expect(of(log, 'contact').at(-1)).toMatchObject({ what: 'hand' });
  });
  it('changes nothing about the duel', () => {
    const run = (noisy: boolean) => { const { sim } = duel({ seed: 21 }); if (noisy) sim.events.on('level', () => { sim.player.animator.contacts.push({ t: 0, what: 'foot', x: 0, power: 1 }); }); return runBot(sim); };
    expect(run(true)).toEqual(run(false));
  });
});

describe('a touch the system took away', () => {
  it('never fires: the gun stays up and the next touch takes it over', () => {
    const { sim, log } = duel({ rules: { harmless: true } });
    sim.begin(); until(sim, () => sim.phaseT > 1); sim.press(); until(sim, () => sim.phase === 'draw');
    sim.move(0, -60); sim.cancel();
    until(sim, () => sim.player.state === 'aiming');
    expect(of(log, 'shot')).toHaveLength(0);
    sim.press(); sim.move(0, -10); sim.cancel();
    expect(of(log, 'shot')).toHaveLength(0);
    sim.press(); sim.release();
    expect(of(log, 'shot')).toHaveLength(1);
  });
  it('lets go of the grip before the signal, and costs nothing', () => {
    const { sim, log } = duel();
    sim.begin(); until(sim, () => sim.phaseT > 0.5); sim.press(); until(sim, () => sim.nerve > 0.4);
    sim.cancel();
    expect([sim.player.state, sim.nerve, sim.gripping, of(log, 'foul').length]).toEqual(['waiting', 0, false, 0]);
  });
});

describe('playing without a picture', () => {
  it('ends exactly like the duel somebody watched', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { cfg } = duel({ seed, distance: 10 + seed, assist: 0.5, brain: brain({ target: (['chest', 'leg', 'stomach'] as const)[seed % 3], error: 22 }) });
      const tell = (headless: boolean) => { const r = runBot(new DuelSim(cfg, headless)); return [r.outcome, r.how, r.zones, r.exchanges.length]; };
      expect(tell(true), `seed ${seed}`).toEqual(tell(false));
    }
  });
  it('says how far it stands between two steps, so slow motion can be drawn smoothly', () => {
    const { sim } = duel();
    sim.begin(); sim.advance(1 / 240);
    expect(sim.alpha).toBeCloseTo(0.5);
    sim.advance(1 / 240);
    expect(sim.alpha).toBeCloseTo(0);
  });
});
