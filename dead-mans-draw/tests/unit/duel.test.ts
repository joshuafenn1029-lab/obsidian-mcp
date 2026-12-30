import { describe, expect, it } from 'vitest';
import { runBot, AVERAGE_THUMB } from '../../src/combat/bot';
import { finished } from '../../src/combat';
import { NO_WOUNDS } from '../../src/types/duel';
import { brain, duel, of, until } from './support';

const HARMLESS = { rules: { harmless: true } };
const sharp = { ...AVERAGE_THUMB, error: 0, aimTime: 1.1 };

describe('the draw', () => {
  it('cannot be fired before the signal, however hard you pull', () => {
    const { sim, log } = duel();
    sim.begin();
    until(sim, () => sim.phaseT > 0.8);
    sim.press(); sim.move(0, -200); sim.release(); sim.fire();
    expect(of(log, 'shot')).toHaveLength(0);
    expect(of(log, 'foul')).toHaveLength(1);
    expect(sim.player.bullets).toBe(3);
  });
  it('costs a bullet the second time you jump', () => {
    const { sim, log } = duel({ rules: { wait: [6, 6] } });
    sim.begin();
    for (let i = 0; i < 2; i++) { until(sim, () => sim.player.state === 'waiting'); sim.press(); sim.move(0, -60); sim.release(); }
    expect(of(log, 'foul').map((f) => f.bulletLost)).toEqual([false, true]);
    expect(sim.player.bullets).toBe(2);
  });
  it('forgives a thumb that slides slowly while it waits', () => {
    const { sim, log } = duel({ rules: { wait: [5, 5] } });
    sim.begin(); sim.press();
    until(sim, () => { sim.move(0.08, 0.05); return sim.phase === 'draw'; });
    expect(of(log, 'foul')).toHaveLength(0);
  });
  it('is faster with a steady nerve than with a cold hand', () => {
    const time = (grip: number) => { const { sim } = duel({ rules: { wait: [3, 3], harmless: true } }); sim.begin(); until(sim, () => sim.phaseT > grip); sim.press(); until(sim, () => sim.phase === 'draw'); sim.move(0, -12); return sim.player.drawTime; };
    expect(time(1)).toBeLessThan(time(2.95) - 0.08);
  });
  it('shakes when the grip is held too long, and tells you', () => {
    const { sim, log } = duel({ rules: { wait: [9, 9] } });
    sim.begin(); sim.press();
    until(sim, () => sim.phaseT > 6);
    expect(sim.nerve).toBeLessThan(0.8);
    expect(of(log, 'nerve').map((e) => e.state)).toEqual(['steady', 'shaking']);
  });
  it('can still be made cold by grabbing the iron after the signal', () => {
    const { sim } = duel(HARMLESS);
    sim.begin(); until(sim, () => sim.phase === 'draw');
    sim.press(); sim.move(0, -20);
    expect(sim.player.state).toBe('drawing');
  });
  it('fires from the hip when the thumb lifts before the gun is level, and never loses the shot', () => {
    const { sim, log } = duel(HARMLESS);
    sim.begin(); until(sim, () => sim.phaseT > 1); sim.press(); until(sim, () => sim.phase === 'draw');
    sim.move(0, -60); sim.release();
    until(sim, () => of(log, 'shot').length > 0, 2);
    expect(of(log, 'shot')[0]?.hip).toBe(true);
  });
  it('keeps the gun up until fire() with the separate trigger', () => {
    const { sim, log } = duel({ ...HARMLESS, trigger: 'button' });
    sim.begin(); until(sim, () => sim.phaseT > 1); sim.press(); until(sim, () => sim.phase === 'draw');
    sim.move(0, -60); until(sim, () => sim.player.state === 'aiming'); sim.release();
    expect(of(log, 'shot')).toHaveLength(0);
    sim.fire();
    expect(of(log, 'shot')).toHaveLength(1);
  });
});

describe('where bullets land', () => {
  const at = (target: Parameters<typeof runBot>[1] extends infer S ? (S extends { target: infer T } ? T : never) : never, over = {}) => {
    const d = duel({ rules: { harmless: true, exchanges: 1 }, ...over });
    const result = runBot(d.sim, { ...sharp, target });
    return { ...d, result };
  };
  it('head and chest kill', () => {
    for (const zone of ['head', 'chest'] as const) { const { result } = at(zone); expect(result.zones).toEqual([zone]); expect(result.outcome).toBe('win'); expect(result.how).toBe('killed'); }
  });
  it('the leg puts him on one knee and he stays there', () => {
    const { sim, log } = duel({ rules: { harmless: true } });
    const result = runBot(sim, { ...sharp, target: 'leg', gripAt: 0.5 });
    expect(of(log, 'kneel').length).toBeGreaterThan(0);
    expect(sim.enemy.intent.kneeling).toBe(true);
    expect(result.enemyWounds.legN + result.enemyWounds.legF).toBeGreaterThan(0);
  });
  it('the gun arm takes his shot away and makes him switch hands', () => {
    const { sim, log } = duel({ brain: brain({ reaction: 0.2, drawTime: 0.3, aimTime: 4 }), rules: { exchanges: 2 } });
    sim.begin();
    const skill = { ...sharp, target: 'gunArm' as const };
    const result = runBot(sim, skill);
    expect(result.zones[0]).toBe('gunArm');
    expect(of(log, 'gun-lost')[0]).toMatchObject({ who: 'enemy', why: 'arm' });
    expect(of(log, 'hands-switched')[0]).toMatchObject({ who: 'enemy', hand: 'F' });
  });
  it('the stomach doubles him over', () => {
    const { sim } = at('stomach');
    expect(sim.enemy.intent.doubled).toBe(true);
    expect(sim.enemy.wounds.trauma).toBeGreaterThanOrEqual(55);
  });
  it('the hat comes off and nobody is hurt', () => {
    const { result, log } = at('hat');
    expect(of(log, 'hat-off')).toHaveLength(1);
    expect(result.enemyWounds).toEqual(NO_WOUNDS);
    expect(result.hatShot).toBe(true);
  });
  it('armour swallows one chest shot, not two', () => {
    const { sim, log } = duel({ traits: { armor: { chest: 1 } }, rules: { harmless: true } });
    const result = runBot(sim, { ...sharp, target: 'chest' });
    const hits = of(log, 'impact');
    expect(hits[0]?.hit).toMatchObject({ armored: true, lethal: false });
    expect(result.outcome).toBe('win');
    expect(result.exchanges).toHaveLength(2);
  });
  it('some men get back up once, but not from a head shot', () => {
    const body = duel({ traits: { undying: 1 }, rules: { harmless: true } });
    expect(runBot(body.sim, { ...sharp, target: 'chest' }).exchanges).toHaveLength(2);
    const head = duel({ traits: { undying: 1 }, rules: { harmless: true } });
    expect(runBot(head.sim, { ...sharp, target: 'head' }).exchanges).toHaveLength(1);
  });
});

describe('the enemy', () => {
  it('kills a player who never moves', () => {
    const { sim } = duel({ brain: brain({ error: 1 }) });
    sim.begin();
    until(sim, () => sim.result !== null, 40);
    expect(sim.result).toMatchObject({ outcome: 'loss', how: 'killed', shots: 0 });
  });
  it('that goes early forces the signal, so the player always gets one', () => {
    const { sim, log } = duel({ brain: brain({ dirtyAt: 0.3, reaction: 0 }) });
    sim.begin(); until(sim, () => sim.phase === 'draw');
    expect(of(log, 'signal')[0]?.dirty).toBe(true);
  });
  it('hits the player in the leg and the player goes on kneeling', () => {
    const { sim } = duel({ brain: brain({ reaction: 0.05, drawTime: 0.1, aimTime: 0.1, target: 'leg', error: 0.5 }) });
    sim.begin(); until(sim, () => sim.exchange === 2, 20);
    expect(sim.player.intent.kneeling).toBe(true);
    expect(sim.player.wounds.trauma).toBeGreaterThan(20);
  });
  it('and the player can both die: the dead man\'s draw', () => {
    const { sim, log } = duel({ brain: brain({ reaction: 0.1, drawTime: 0.2, aimTime: 30, error: 0.5 }) });
    sim.begin(); until(sim, () => sim.phaseT > 1); sim.press(); until(sim, () => sim.phase === 'draw');
    sim.move(0, -20);
    until(sim, () => sim.player.state === 'aiming');
    const chest = { x: sim.enemy.x - 2, y: -146 };
    until(sim, () => { sim.move((chest.x - sim.aim.x) * 0.2, (chest.y - sim.aim.y) * 0.2); return Math.hypot(chest.x - sim.aim.x, chest.y - sim.aim.y) < 3 && sim.aim.spread < 9; }, 6);
    (sim as unknown as { enemyAim: { left: number } }).enemyAim.left = 0.03;
    sim.release();
    until(sim, () => sim.result !== null, 10);
    expect(of(log, 'shot')).toHaveLength(2);
    expect(sim.result).toMatchObject({ outcome: 'draw', how: 'dead-mans-draw' });
  });
});

describe('the whole duel', () => {
  it('always ends, never spends more than three bullets a side, and is the same every time', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const run = () => { const d = duel({ seed, distance: 8 + (seed % 50), traits: { sway: seed % 9 }, brain: brain({ target: (['chest', 'leg', 'stomach', 'gunArm', 'head'] as const)[seed % 5] }) }); const r = runBot(d.sim, { ...AVERAGE_THUMB, target: (['chest', 'leg', 'stomach', 'gunArm', 'offArm', 'head'] as const)[seed % 6] as never }); return { r, log: d.log }; };
      const { r, log } = run();
      expect(r.exchanges.length).toBeLessThanOrEqual(3);
      expect(of(log, 'shot').filter((s) => s.by === 'player').length).toBeLessThanOrEqual(3);
      expect(of(log, 'shot').filter((s) => s.by === 'enemy').length).toBeLessThanOrEqual(3);
      expect(of(log, 'over')).toHaveLength(1);
      expect(run().r).toEqual(r);
    }
  });
  it('an interruption restarts the exchange without costing anything', () => {
    const { sim } = duel();
    sim.begin(); until(sim, () => sim.phaseT > 1);
    sim.restartExchange();
    expect(sim.exchange).toBe(1);
    expect(sim.phaseT).toBe(0);
    expect(sim.player.bullets).toBe(3);
  });
  it('knows when a body has had enough', () => {
    expect(finished(NO_WOUNDS)).toBeNull();
    expect(finished({ ...NO_WOUNDS, armN: 1, armF: 1 })).toBe('yielded');
    expect(finished({ ...NO_WOUNDS, stomach: 2 })).toBe('bled-out');
    expect(finished({ ...NO_WOUNDS, legN: 1, legF: 1 })).toBe('yielded');
  });
});
