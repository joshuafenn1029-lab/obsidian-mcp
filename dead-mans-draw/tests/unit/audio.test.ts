import { existsSync, readFileSync, statSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import bank from '../../src/audio/bank.json';
import { CLIPS, ears, type Cue } from '../../src/audio';
import { WEAPONS } from '../../src/content/weapons';
import { ENVIRONMENTS } from '../../src/content/world';
import { wireSound } from '../../src/duel/sound';
import { AVERAGE_THUMB, runBot } from '../../src/combat/bot';
import { brain, duel, PLAIN } from './support';

type Clip = { file: string; seconds: number; rate: number; gain: number; loop?: number };
const clips = Object.values(bank as Record<string, Clip[]>).flat();
const source = readFileSync('src/audio/cues.ts', 'utf8');

describe('the bank', () => {
  it('has a file for every name in the contract', () => {
    const plain = [...source.slice(source.indexOf('export type Cue'), source.indexOf('export type AmbienceId')).matchAll(/'([a-z][\w.-]*)'/g)].map((m) => m[1] as string);
    expect(plain.length).toBeGreaterThan(80);
    expect(plain.filter((c) => !CLIPS[c]?.length)).toEqual([]);
    const wanted = [...WEAPONS.flatMap((w) => [`shot.${w.voice}`, `cock.${w.voice}`]), ...Object.values(ENVIRONMENTS).flatMap((e) => [`signal.${e.signal}`, `eve.${e.signal}`, `ambience.${e.ambience}`]), ...['menu', 'duel', 'boss', 'final', 'victory-lap', 'board', 'map'].map((m) => `music.${m}`)];
    expect(wanted.filter((c) => !CLIPS[c]?.length)).toEqual([]);
  });
  it('agrees with what is in the folder and with the manifest', () => {
    const manifest = JSON.parse(readFileSync('public/audio/manifest.json', 'utf8')) as { bytes: number; files: { file: string; bytes: number }[] };
    expect(manifest.files.map((f) => f.file).sort()).toEqual(clips.map((c) => c.file).sort());
    for (const f of manifest.files) { expect(existsSync(`public/audio/${f.file}`), f.file).toBe(true); expect(statSync(`public/audio/${f.file}`).size).toBe(f.bytes); }
  });
  it('stays small enough to be fetched on a bad road', () => {
    const size = (test: RegExp) => clips.filter((c) => test.test(c.file)).reduce((n, c) => n + statSync(`public/audio/${c.file}`).size, 0);
    expect(size(/./)).toBeLessThan(9.2e6);
    expect(size(/^core\//)).toBeLessThan(740e3);
  });
  it('has loops whose length is a whole number of samples on every phone', () => {
    for (const c of clips) if (c.loop) for (const rate of [44100, 48000]) expect(Math.abs(c.loop * rate - Math.round(c.loop * rate)), c.file).toBeLessThan(1e-6);
  });
});

describe('without a speaker', () => {
  it('never throws', async () => {
    await expect(ears.prepare()).resolves.toBeUndefined();
    expect(() => { ears.unlock(); ears.play('shot.standard'); ears.play('step', { delay: 0.01 }); ears.music('menu'); ears.music('nonsense' as never); ears.ambience('town'); ears.ambience(null); ears.setTension(0.5); ears.setTension(0); ears.setTimeScale(0.1); ears.setTimeScale(1); ears.apply({ master: 1, music: 0, effects: 0, ambience: 0, mute: true, ignoreSilent: true }); ears.suspend(); ears.resume(); ears.play('no such thing' as Cue); }).not.toThrow();
  });
});

describe('a duel', () => {
  let heard: string[] = [];
  beforeEach(() => { heard = []; vi.restoreAllMocks(); vi.spyOn(ears, 'play').mockImplementation((cue) => { heard.push(cue); }); });
  const fight = (over: Parameters<typeof duel>[0], skill = {}) => { const { sim } = duel(over); const off = wireSound(sim, { player: PLAIN, enemy: { ...PLAIN, voice: 'heavy' } }); runBot(sim, { ...AVERAGE_THUMB, ...skill }); off(); return sim; };
  it('only asks for sounds that exist', () => {
    for (let seed = 1; seed <= 60; seed++) fight({ seed, brain: brain({ target: (['chest', 'leg', 'gunArm', 'stomach', 'hat', 'gun'] as const)[seed % 6], fakes: (['twitch', 'reach', 'shout', 'step', 'signal'] as const).map((kind, i) => ({ at: 0.2 + i * 0.12, kind })) }) }, { target: (['chest', 'leg', 'gunArm', 'hat', 'gun', 'head'] as const)[seed % 6] });
    expect([...new Set(heard)].filter((c) => !CLIPS[c]?.length)).toEqual([]);
    expect(new Set(heard).size).toBeGreaterThan(28);
  });
  it('gives each side his own revolver, and says when to draw exactly once an exchange', () => {
    const sim = fight({ seed: 5, brain: brain({ target: 'leg' }) }, { target: 'leg' });
    expect(heard).toContain('shot.standard');
    expect(heard.filter((c) => c === 'signal.bell')).toHaveLength(sim.exchange);
  });
  it('goes quiet when the scene is gone', () => {
    const { sim } = duel();
    wireSound(sim, { player: PLAIN, enemy: PLAIN })();
    heard = [];
    sim.begin(); for (let i = 0; i < 900; i++) sim.advance(1 / 60);
    expect(heard).toEqual([]);
    expect(ears.onTension).toBeNull();
  });
});
