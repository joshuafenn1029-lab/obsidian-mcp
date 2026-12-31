import { describe, expect, it } from 'vitest';
import { combatStats } from '../../src/combat';
import { CYLINDER, Gallery, MEDALS, struck, type GalleryEvent, type Target } from '../../src/challenge/gallery';
import { DRAWS, Drill, type DrillEvent } from '../../src/challenge/quickdraw';
import { Rng } from '../../src/core/rng';
import { PLAIN } from './support';

const stats = combatStats(PLAIN);
const AIM = { sensitivity: 1.35, assist: 0.5, trigger: 'release' as const };
const H = 1 / 60;

/** A thumb for the gallery: goes to the nearest target, waits for the circle, fires. */
export function shootGallery(seed: number, error: number, patience: number, speed: number) {
  const g = new Gallery(seed, stats, AIM);
  const log: GalleryEvent[] = [];
  g.events.onAny((e) => log.push(e));
  const rng = new Rng(seed).fork('thumb');
  let off = { x: 0, y: 0 }; let on = 0;
  const middle = (t: Target) => t.kind === 'board' ? { x: t.x + { head: 0, chest: 0, arm: -33, leg: -11 }[t.ask!], y: { head: -170, chest: -139, arm: -134, leg: -45 }[t.ask!] } : { x: t.x + t.vx * 0.05, y: t.y + t.vy * 0.05 - (t.kind === 'bottle' ? 14 : t.kind === 'can' ? 10 : 0) };
  g.events.on('shot', () => { on = 0; off = { x: rng.normal(0, error), y: rng.normal(0, error) }; });
  for (let i = 0; i < 80 / H && !g.score; i++) {
    const t = g.targets.filter((q) => !q.gone && q.wait <= 0).sort((a, b) => Math.hypot(a.x - g.hand.aim.x, a.y - g.hand.aim.y) - Math.hypot(b.x - g.hand.aim.x, b.y - g.hand.aim.y))[0];
    if (t) {
      const m = middle(t);
      const [dx, dy] = [m.x + off.x - g.hand.aim.x, m.y + off.y - g.hand.aim.y];
      const far = Math.hypot(dx, dy) || 1;
      const s = Math.min(far * 0.35, speed * H);
      g.steer((dx / far) * s, (dy / far) * s);
      on = far < 9 ? on + H : 0;
      if (on > patience) g.fire();
    }
    g.advance(H);
  }
  return { g, log };
}
export function runDrill(seed: number, o: { reaction: number; aim: number; error: number; jump?: number }) {
  const d = new Drill(seed, stats, AIM);
  const log: DrillEvent[] = [];
  d.events.onAny((e) => log.push(e));
  const rng = new Rng(seed).fork('thumb');
  let off = { x: 0, y: 0 }; let level = 0;
  d.events.on('set', () => { level = 0; off = { x: rng.normal(0, o.error), y: rng.normal(0, o.error) }; });
  for (let i = 0; i < 120 / H && !d.score; i++) {
    if (d.phase === 'wait') { if (!d.gripping && d.phaseT > 0.9) d.press(); if (o.jump === d.n && d.phaseT > 1.2) d.move(0, -40); }
    else if (d.phase === 'draw') {
      if (!d.gripping) d.press();
      if (d.gun === 'hover' && d.phaseT >= o.reaction) d.move(0, -10);
      else if (d.gun === 'drawing' || d.gun === 'aiming') {
        const [dx, dy] = [d.bottle.x + off.x - d.hand.aim.x, d.bottle.y - 14 + off.y - d.hand.aim.y];
        const far = Math.hypot(dx, dy) || 1; const s = Math.min(far * 0.35, 620 * H);
        d.move((dx / far) * s, (dy / far) * s);
        if (d.gun === 'aiming' && (level += H) >= o.aim) { level = 0; off = { x: 0, y: 0 }; d.release(); }
      }
    } else if (d.phase === 'shown' && d.gripping) d.cancel();
    d.advance(H);
  }
  return { d, log };
}

describe('the shooting gallery', () => {
  it('lasts sixty seconds, ends once, and is the same for the same seed', () => {
    const a = shootGallery(4, 4, 0.3, 700);
    expect(a.log.filter((e) => e.type === 'over')).toHaveLength(1);
    expect(a.g.score).toMatchObject({ seconds: 60 });
    expect(shootGallery(4, 4, 0.3, 700).g.score).toEqual(a.g.score);
    const { points } = a.g; a.g.fire(); a.g.advance(1);
    expect(a.g.points).toBe(points);
  });
  it('holds six rounds, then reloads for as long as the revolver takes, and nothing fires meanwhile', () => {
    const g = new Gallery(1, stats, AIM);
    g.advance(0.25); g.advance(0.25); g.advance(0.25); g.advance(0.25);
    let shots = 0; g.events.on('shot', () => shots++);
    for (let i = 0; i < CYLINDER; i++) { g.fire(); g.fire(); g.advance(0.25); }
    expect(shots).toBe(CYLINDER);
    expect(g.reloading).toBeGreaterThan(0);
    let t = 0; while (g.reloading > 0) { g.fire(); g.advance(1 / 120); t += 1 / 120; }
    expect(shots).toBe(CYLINDER);
    expect(t + 0.25).toBeCloseTo(stats.reloadTime, 1);
    expect(g.rounds).toBe(CYLINDER);
  });
  it('tops up faster than it fills, and a full cylinder has nothing to reload', () => {
    const g = new Gallery(1, stats, AIM);
    g.advance(0.25); g.reload(); expect(g.reloading).toBe(0);
    g.fire(); g.reload();
    expect(g.reloading).toBeGreaterThan(0); expect(g.reloading).toBeLessThan(stats.reloadTime * 0.6);
  });
  it('pays for the part that was called and charges for any other', () => {
    const { log } = shootGallery(9, 0, 0.5, 900);
    for (const e of log) if (e.type === 'hit' && e.target.kind === 'board') expect(struck({ ...e.target, gone: false }, e.at)).toBe(e.target.ask);
    const board = { id: 1, kind: 'board', x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, wait: 0, hits: 0, gone: false, ask: 'leg', a: 0, v: 0, px: 0, look: 0 } as Target;
    expect([[0, -170], [0, -140], [-34, -134], [11, -40], [60, -100]].map(([x, y]) => struck(board, { x: x!, y: y! }))).toEqual(['head', 'chest', 'arm', 'leg', null]);
    const g = new Gallery(3, stats, AIM);
    g.advance(0.25); g.points = 500; g.combo = 4; g.hand.loose = 0; g.targets = [{ ...board, x: g.stand }];
    g.hand.place({ x: g.stand, y: -170 }); g.advance(0.02); g.hand.aim.spread = 0;
    let wrong = 0; g.events.on('wrong', (e) => { wrong = e.points; }); g.fire();
    expect([wrong, g.points, g.combo]).toEqual([-100, 400, 0]);
  });
  it('gives an average thumb silver and a good one gold', () => {
    const mean = (e: number, p: number, s: number) => { let sum = 0; for (let i = 0; i < 24; i++) sum += shootGallery(i + 1, e, p, s).g.score!.points; return sum / 24; };
    const [average, good] = [mean(6, 0.34, 520), mean(3, 0.16, 900)];
    console.info(`gallery: average ${Math.round(average)}, good ${Math.round(good)}`);
    expect(average).toBeGreaterThan(MEDALS[1]); expect(average).toBeLessThan(MEDALS[2]); expect(good).toBeGreaterThan(MEDALS[2]);
  });
});

describe('the quick-draw drill', () => {
  it('asks for seven draws and times each from the signal to the shot that breaks the bottle', () => {
    const { d, log } = runDrill(5, { reaction: 0.3, aim: 0.45, error: 0 });
    expect(d.times).toHaveLength(DRAWS);
    expect(log.filter((e) => e.type === 'over')).toHaveLength(1);
    for (const t of d.score!.times) { expect(t).toBeGreaterThan(0.6); expect(t).toBeLessThanOrEqual(4); }
    expect(d.score!.best).toBe(Math.min(...d.score!.times));
  });
  it('writes a foul down as nothing and goes on', () => {
    const { d } = runDrill(5, { reaction: 0.3, aim: 0.45, error: 0, jump: 2 });
    expect(d.times[2]).toBeNull();
    expect(d.score).toMatchObject({ fouls: 1 }); expect(d.score!.times).toHaveLength(6); expect(d.score!.medal).toBeLessThan(3);
  });
  it('starts a draw over when somebody was called away, without counting it', () => {
    const d = new Drill(2, stats, AIM);
    for (let i = 0; i < 100; i++) d.advance(1 / 60);
    d.press(); d.restart();
    expect([d.n, d.phase, d.times.length, d.gun]).toEqual([0, 'rest', 0, 'waiting']);
  });
  it('gives an average thumb copper or better and a good one gold now and then', () => {
    const medals = (o: Parameters<typeof runDrill>[1]) => Array.from({ length: 24 }, (_, i) => runDrill(i + 1, o).d.score!);
    const avg = (s: ReturnType<typeof medals>) => s.reduce((a, b) => a + b.average!, 0) / s.length;
    const [average, good] = [medals({ reaction: 0.32, aim: 0.45, error: 4 }), medals({ reaction: 0.22, aim: 0.26, error: 2 })];
    console.info(`drill: average ${avg(average).toFixed(2)} s, medals ${average.map((s) => s.medal).join('')}; good ${avg(good).toFixed(2)} s, medals ${good.map((s) => s.medal).join('')}`);
    expect(average.filter((s) => s.medal >= 1).length).toBeGreaterThan(18);
    expect(good.filter((s) => s.medal >= 2).length).toBeGreaterThan(18);
  });
});
