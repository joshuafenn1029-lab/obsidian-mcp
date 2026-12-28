import { act, render, renderHook, screen } from '@testing-library/react-native';
import type { PieceSymbol } from 'chess.js';
import { BossFigure, Portrait } from '..';
import { useProgress } from '../../progression';
import type { BossHat, BossLook, BossPortraitId, BossSkin, Mood, Speaker } from '../../types/lesson';
import { eyePath } from '../art/face';
import { useBlows, type BlowProps } from '../art/boss/blows';
import { BODIES } from '../art/boss/bodies';
import { topOf } from '../art/boss/hats';
import { SKINS } from '../art/boss/skins';
import { feather } from '../art/feather';

const MOODS: Mood[] = ['happy', 'excited', 'thinking', 'smug', 'shocked', 'sad', 'proud', 'determined'];
const HATS: BossHat[] = ['none', 'horns', 'crown', 'pointed-hat', 'bandana', 'eyepatch', 'monocle', 'bucket-helm', 'top-hat', 'jester-cap', 'hood', 'laurel', 'moustache', 'candles'];
const PIECES = Object.keys(BODIES) as PieceSymbol[];
const MATERIALS = Object.keys(SKINS) as BossSkin[];
const WORLD: BossPortraitId[] = ['murrow', 'oktavia', 'incipit', 'king'];

interface Node { type: string; props: Record<string, unknown>; children: (Node | string)[] | null }
const nodes = (tree: unknown): Node[] => {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (typeof tree !== 'object' || tree === null) return [];
  const node = tree as Node;
  return [node, ...nodes(node.children)];
};
const drawn = () => nodes(screen.toJSON());
/** NaN in a path draws nothing and says nothing, on a phone and in a browser alike. */
const expectSound = () => {
  const all = drawn();
  expect(all.length).toBeGreaterThan(20);
  for (const { props } of all) {
    for (const [name, value] of Object.entries(props)) {
      if (typeof value === 'number' && Number.isNaN(value)) throw new Error(`${name} is not a number`);
      if (typeof value === 'string' && /NaN|undefined/.test(value)) throw new Error(`${name}: ${value.slice(0, 80)}`);
    }
  }
};

describe('portraits', () => {
  it.each(['coach', 'arbiter', 'hobble', 'swindle', 'nona'] as Speaker[])('%s has every mood', async (who) => {
    const looks = new Set<string>();
    for (const mood of MOODS) {
      const view = await render(<Portrait who={who} mood={mood} size={72} still />);
      expectSound();
      looks.add(JSON.stringify(view.toJSON()));
      await view.unmount();
    }
    expect(looks.size).toBe(MOODS.length);
  });

  it.each(PIECES)('boss %s wears every hat and every material', async (piece) => {
    const looks: BossLook[] = [...HATS.map((hat) => ({ piece, skin: 'stone' as const, hat })), ...MATERIALS.map((skin) => ({ piece, skin, hat: 'none' as const }))];
    for (const look of looks) {
      const view = await render(<Portrait who="boss" look={look} mood="determined" size={120} still />);
      expectSound();
      await view.unmount();
    }
  });

  it('fits every dressed boss into its box', () => {
    for (const piece of PIECES) for (const hat of HATS) expect(196 - topOf(BODIES[piece], hat, piece)).toBeLessThan(290);
  });

  it('never gives two gradients on one page the same name', async () => {
    await render(<>{MOODS.map((mood) => <Portrait key={mood} who="coach" mood={mood} size={200} still />)}{WORLD.map((portrait) => <BossFigure key={portrait} size={200} look={{ piece: 'k', skin: 'bone', hat: 'none', portrait }} />)}</>);
    const names = drawn().filter(({ type }) => /Gradient|ClipPath/.test(type)).map(({ props }) => props.name as string);
    expect(names.length).toBeGreaterThan(40);
    expect(new Set(names).size).toBe(names.length);
  });

  it('mounts Sir Pawnsalot once the last square is lit', async () => {
    const before = await render(<Portrait who="coach" mood="proud" size={72} still />);
    const pawn = drawn().length;
    await before.unmount();
    useProgress.setState({ lessons: { 100: { stars: 1, clears: 1, atDoor: false, doorStars: 1, falls: 0 } } });
    await render(<Portrait who="coach" mood="proud" size={72} still />);
    expect(drawn().length).toBeGreaterThan(pawn);
    useProgress.setState({ lessons: {} });
  });

  it('keeps out of the way of screen readers', async () => {
    await render(<Portrait who="nona" mood="happy" size={72} still />);
    expect(screen.root).toHaveProp('accessibilityElementsHidden', true);
    expect(screen.root).toHaveProp('importantForAccessibility', 'no-hide-descendants');
  });
});

describe('the four who matter', () => {
  it.each(WORLD)('%s survives a whole fight', async (portrait) => {
    jest.useFakeTimers();
    const look: BossLook = { piece: 'k', skin: 'bone', hat: 'none', portrait };
    const view = await render(<BossFigure look={look} size={240} />);
    for (const state of [{ windup: 0.5 }, { windup: 1 }, { strikes: 1 }, { hits: 1 }, { hits: 1, secondPhase: true }, { hits: 2, secondPhase: true, windup: 0.9 }, { hits: 3, secondPhase: true, toppled: true }]) {
      await view.rerender(<BossFigure look={look} size={240} {...state} />);
      await act(() => jest.advanceTimersByTimeAsync(700));
      expectSound();
    }
    jest.useRealTimers();
  });
});

describe('taking and giving blows', () => {
  const start = async (props: BlowProps) => renderHook((next: BlowProps) => useBlows(next), { initialProps: props });
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it('pulls a face when hit and when striking, then goes back to its mood', async () => {
    const { result, rerender } = await start({ mood: 'smug', hits: 0, strikes: 0 });
    expect(result.current.mood).toBe('smug');
    await rerender({ mood: 'smug', hits: 1, strikes: 0 });
    expect(result.current.mood).toBe('shocked');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(result.current.mood).toBe('smug');
    await rerender({ mood: 'smug', hits: 1, strikes: 1 });
    expect(result.current.mood).toBe('excited');
  });

  it('does not flinch at the score it starts with, or when a new fight resets it', async () => {
    const { result, rerender } = await start({ mood: 'smug', hits: 4, strikes: 2 });
    expect(result.current.mood).toBe('smug');
    await rerender({ mood: 'smug', hits: 0, strikes: 0 });
    expect(result.current.mood).toBe('smug');
  });

  it('is only angry while it is standing', async () => {
    const { result, rerender } = await start({ mood: 'determined', secondPhase: true });
    expect(result.current).toMatchObject({ angry: true, fallen: false });
    await rerender({ mood: 'determined', secondPhase: true, toppled: true });
    expect(result.current).toMatchObject({ angry: false, fallen: true });
  });

  it('is not redrawn while the wind-up ticks', async () => {
    const { result, rerender } = await start({ mood: 'determined', windup: 0 });
    const before = result.current;
    for (const windup of [0.2, 0.4, 0.6, 1]) await rerender({ mood: 'determined', windup });
    expect(result.current).toBe(before);
  });

  it('winds up to where it is told, stays in range, and forgets it when it falls', async () => {
    const { result, rerender } = await start({ mood: 'determined', windup: 0.5 });
    await act(() => jest.advanceTimersByTimeAsync(500));
    expect(result.current.wind.value).toBeCloseTo(0.5, 1);
    await rerender({ mood: 'determined', windup: 7 });
    await act(() => jest.advanceTimersByTimeAsync(500));
    expect(result.current.wind.value).toBe(1);
    await rerender({ mood: 'determined', windup: 7, toppled: true });
    await act(() => jest.advanceTimersByTimeAsync(2500));
    expect(result.current.down.value).toBe(1);
    expect(result.current.wind.value).toBe(0);
  });

  it('cuts to the end when calm: no shake, no flash, straight to the floor', async () => {
    useProgress.getState().set('calm', true);
    const { result, rerender } = await start({ mood: 'determined', hits: 0 });
    await rerender({ mood: 'determined', hits: 1, strikes: 1, toppled: true });
    expect(result.current.hit.value).toBe(0);
    expect(result.current.flash.value).toBe(0);
    expect(result.current.strike.value).toBe(0);
    expect(result.current.down.value).toBe(1);
    useProgress.getState().set('calm', false);
  });
});

describe('shapes', () => {
  it('draws eyes that stay inside their own outline however far the lids close', () => {
    for (const lid of [[0, 0], [0.5, 0.1], [1, 1], [0.1, 0.9]] as const) {
      const numbers = (eyePath(100, 100, { w: 10, h: 12, lid, cheek: 0.3 }).match(/-?[\d.]+/g) ?? []).map(Number);
      expect(numbers.every((n) => n >= 87 && n <= 113)).toBe(true);
    }
  });

  it('draws a feather from its root to its tip', () => {
    const d = feather({ spine: [[0, 0], [0, -20], [10, -40], [20, -60]], width: 10, tufts: 5 });
    expect(d).toMatch(/^M.*Z$/);
    expect(d).toContain('20 -60');
    expect(d).not.toMatch(/NaN|undefined/);
  });
});
