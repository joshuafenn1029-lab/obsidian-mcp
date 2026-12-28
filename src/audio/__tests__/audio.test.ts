import fs from 'node:fs';
import path from 'node:path';
import type { JuiceEvent } from '..';
import { CUES, QUICK } from '../cues';
import { SOUNDS } from '../sounds';

const FOLDER = path.join(__dirname, '../../../assets/sounds');
const EVENTS = Object.keys(CUES) as JuiceEvent[];

interface FakePlayer {
  source: unknown;
  playing: boolean;
  removed: boolean;
  plays: number;
  finish: () => void;
}
const mockPlayers: FakePlayer[] = [];
const mockMode = jest.fn(() => Promise.resolve());
const mockPulses: string[] = [];
let mockAudioWorks = true;
let mockHapticsWork = true;
/** Ringer off: players accept the call and stay quiet, and never report an ending. */
let mockSilenced = false;

// Jest swaps every asset for the same stand-in, so give each sound a handle of its own.
jest.mock('../sounds', () => {
  const names = Object.keys((jest.requireActual('../sounds') as { SOUNDS: object }).SOUNDS);
  return { SOUNDS: Object.fromEntries(names.map((name) => [name, name])), sourceOf: (name: string) => name };
});
jest.mock('expo-audio', () => ({
  setAudioModeAsync: mockMode,
  createAudioPlayer: (source: unknown) => {
    if (!mockAudioWorks) throw new Error('no audio here');
    let tell: (status: { didJustFinish: boolean }) => void = () => {};
    const player: FakePlayer & Record<string, unknown> = {
      source, playing: false, removed: false, plays: 0,
      play: () => { player.playing = !mockSilenced; player.plays += 1; },
      pause: () => { player.playing = false; },
      seekTo: () => Promise.resolve(),
      remove: () => { player.removed = true; },
      addListener: (_: string, listener: typeof tell) => { tell = listener; },
      finish: () => { player.playing = false; tell({ didJustFinish: true }); },
    };
    mockPlayers.push(player);
    return player;
  },
}));
jest.mock('expo-haptics', () => {
  const pulse = (name: string) => () => {
    mockPulses.push(name);
    return mockHapticsWork ? Promise.resolve() : Promise.reject(new Error('no motor'));
  };
  return {
    ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Soft: 'soft', Rigid: 'rigid' },
    selectionAsync: pulse('tick'),
    impactAsync: (style: string) => pulse(style)(),
  };
});

/** A fresh copy of the module, as at start-up. */
function start() {
  jest.resetModules();
  mockPlayers.length = 0;
  mockPulses.length = 0;
  mockAudioWorks = true;
  mockHapticsWork = true;
  mockSilenced = false;
  const { useProgress, NEW_GAME } = require('../../progression') as typeof import('../../progression');
  const audio = require('..') as typeof import('..');
  const set = (settings: Partial<typeof NEW_GAME.settings>) => useProgress.setState({ settings: { ...NEW_GAME.settings, ...settings } });
  set({ sound: true, haptics: true });
  return { ...audio, set, useProgress };
}
const nameOf = (player: FakePlayer | undefined) => player?.source as string | undefined;
const heard = () => mockPlayers.filter((player) => player.plays > 0).map(nameOf);
const settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

beforeEach(() => { jest.useFakeTimers({ now: 1_800_000_000_000 }); });
afterEach(() => { jest.useRealTimers(); });

describe('the files', () => {
  const seconds = (name: string) => {
    const data = fs.readFileSync(path.join(FOLDER, `${name}.wav`));
    return (data.length - 44) / 2 / data.readUInt32LE(24);
  };

  it('has a file for every sound, a use for every file, and stays small', () => {
    const files = fs.readdirSync(FOLDER).map((file) => file.replace('.wav', '')).sort();
    expect(files).toEqual(Object.keys(SOUNDS).sort());
    expect([...new Set(EVENTS.flatMap((event) => [...CUES[event].sounds]))].sort()).toEqual(files);
    const bytes = files.reduce((sum, name) => sum + fs.statSync(path.join(FOLDER, `${name}.wav`)).size, 0);
    expect(bytes).toBeLessThan(1.55 * 1024 * 1024);
  });

  it.each(Object.keys(SOUNDS))('%s is mono, starts and ends in silence, and does not clip', (name) => {
    const data = fs.readFileSync(path.join(FOLDER, `${name}.wav`));
    expect(data.readUInt16LE(22)).toBe(1);
    expect(data.readInt16LE(44)).toBe(0);
    expect(data.readInt16LE(data.length - 2)).toBe(0);
    let peak = 0;
    for (let i = 44; i < data.length; i += 2) peak = Math.max(peak, Math.abs(data.readInt16LE(i)));
    expect(peak).toBeGreaterThan(2000);
    expect(peak).toBeLessThan(32000);
  });

  it.each(EVENTS)('%s: the pulses are in order and inside the sound', (event) => {
    const times = CUES[event].feel.map(([at]) => at);
    expect(times.length).toBeGreaterThan(0);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    for (const name of CUES[event].sounds) expect(times.at(-1)! / 1000).toBeLessThan(seconds(name));
  });
});

describe('juice', () => {
  it('plays the sound and the pattern together', () => {
    const { juice } = start();
    juice('boss-strike');
    expect(heard()).toEqual(['boss-strike']);
    expect(mockPulses).toEqual(['heavy']);
    jest.advanceTimersByTime(200);
    expect(mockPulses).toEqual(['heavy', 'heavy']);
  });

  it('respects the silent switch and leaves other music alone', () => {
    start().juice('tap');
    expect(mockMode).toHaveBeenLastCalledWith(expect.objectContaining({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }));
  });

  it('honours the settings', () => {
    const { juice, set } = start();
    set({ sound: false, haptics: true });
    juice('capture');
    expect(heard()).toEqual([]);
    expect(mockPulses).toEqual(['heavy']);
    set({ sound: true, haptics: false });
    juice('wrong');
    expect(heard()).toEqual(['wrong']);
    expect(mockPulses).toHaveLength(1);
  });

  it.each(EVENTS)('%s never throws, even where nothing works', async (event) => {
    const { juice, preloadAudio } = start();
    mockAudioWorks = false;
    mockHapticsWork = false;
    expect(() => juice(event)).not.toThrow();
    const loading = preloadAudio();
    await jest.runAllTimersAsync();
    await expect(loading).resolves.toBeUndefined();
  });

  it('lets a sound overlap itself, up to a point, and uses players again', async () => {
    const { juice } = start();
    for (let i = 0; i < 5; i++) {
      juice('boss-hit');
      jest.advanceTimersByTime(60);
    }
    await settle();
    expect(mockPlayers).toHaveLength(3);
    expect(mockPlayers.reduce((sum, player) => sum + player.plays, 0)).toBe(5);
    mockPlayers.forEach((player) => player.finish());
    await settle();
    jest.advanceTimersByTime(1000);
    juice('boss-hit');
    expect(mockPlayers).toHaveLength(3);
    expect(mockPlayers.filter((player) => player.playing)).toHaveLength(1);
  });

  it('does not pile up players while the phone is on silent', async () => {
    const { juice } = start();
    mockSilenced = true;
    for (let i = 0; i < 12; i++) {
      juice('boss-hit');
      jest.advanceTimersByTime(1000);
      await settle();
    }
    expect(mockPlayers).toHaveLength(1);
  });

  it('never holds more players than a phone allows', async () => {
    const { juice, preloadAudio } = start();
    void preloadAudio();
    await jest.advanceTimersByTimeAsync(1000);
    expect(mockPlayers).toHaveLength(QUICK.length);
    for (let round = 0; round < 3; round++) {
      for (const event of EVENTS) {
        juice(event);
        await jest.advanceTimersByTimeAsync(50);
      }
    }
    expect(mockPlayers.filter((player) => !player.removed).length).toBeLessThanOrEqual(22);
  });

  it('climbs with the combo, given or read from the session', () => {
    const { juice, useProgress } = start();
    [1, 2, 4, 6, 40].forEach((combo) => { juice('correct', { combo }); jest.advanceTimersByTime(100); });
    expect(heard()).toEqual(expect.arrayContaining(['correct-1', 'correct-2', 'correct-4', 'correct-6']));
    const before = mockPlayers.find((player) => nameOf(player) === 'correct-3')?.plays ?? 0;
    useProgress.setState({ session: { lesson: 1, practice: false, combo: 3, bestCombo: 3, mistakes: 0, hintsUsed: 0, xp: 0 } as never });
    juice('correct');
    expect(mockPlayers.find((player) => nameOf(player) === 'correct-3')?.plays).toBe(before + 1);
  });

  it('gives three stars three rising notes, and starts over next time', () => {
    const { juice } = start();
    for (const wait of [400, 400, 400, 5000, 0]) { juice('star'); jest.advanceTimersByTime(wait); }
    expect(heard()).toEqual(['star-1', 'star-2', 'star-3', 'star-3', 'star-1']);
  });

  it('never plays the same knock twice running, and takes a double report as one', () => {
    const { juice } = start();
    const order: (string | undefined)[] = [];
    for (let i = 0; i < 30; i++) {
      const before = new Map(mockPlayers.map((player) => [player, player.plays]));
      juice('move');
      juice('move');
      const changed = mockPlayers.filter((player) => player.plays !== (before.get(player) ?? 0));
      expect(changed.length).toBeLessThanOrEqual(1);
      order.push(nameOf(changed[0]));
      mockPlayers.forEach((player) => player.finish());
      jest.advanceTimersByTime(300);
    }
    order.forEach((name, i) => { if (i && name) expect(name).not.toBe(order[i - 1]); });
  });

  it('keeps playing when the phone\'s clock is set back', () => {
    const { juice } = start();
    juice('tap');
    jest.setSystemTime(Date.now() - 3_600_000);
    jest.advanceTimersByTime(100);
    juice('tap');
    expect(mockPlayers.reduce((sum, player) => sum + player.plays, 0)).toBe(2);
  });

  it('drops the rest of a pattern when the next one starts', () => {
    const { juice } = start();
    juice('victory');
    jest.advanceTimersByTime(100);
    mockPulses.length = 0;
    juice('tap');
    jest.advanceTimersByTime(4000);
    expect(mockPulses).toEqual(['tick']);
  });
});
