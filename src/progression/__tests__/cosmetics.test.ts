import type { Unlock } from '../../types/cosmetics';
import { BOARD_THEMES, PIECE_SETS } from '../cosmetics';

/** WCAG 2 contrast: 1 is invisible, 21 is black on white. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, blue] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const pairs = BOARD_THEMES.flatMap((theme) => PIECE_SETS.map((pieces) => ({ theme, pieces, name: `${pieces.id} on ${theme.id}` })));

/** Everything below the limit, so a failure names the colours to fix. */
const tooWeak = (list: [name: string, value: number][], limit: number) => list.filter(([, value]) => value < limit).map(([name, value]) => `${name}: ${value.toFixed(2)}`);

test('contrast is measured properly', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21);
  expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
});

describe('on every board', () => {
  test('the coordinates read as text', () => {
    expect(tooWeak(BOARD_THEMES.flatMap((t): [string, number][] => [[`${t.id} light`, contrast(t.onLight, t.light)], [`${t.id} dark`, contrast(t.onDark, t.dark)]]), 4.5)).toEqual([]);
  });

  test('light and dark squares are plainly different', () => {
    expect(tooWeak(BOARD_THEMES.map((t) => [t.id, contrast(t.light, t.dark)]), 2.2)).toEqual([]);
  });
});

describe('every set on every board', () => {
  test('both colours stand out from both squares, by their body or their outline', () => {
    const list = pairs.flatMap(({ theme, pieces, name }) =>
      (['white', 'black'] as const).flatMap((side) =>
        (['light', 'dark'] as const).map((square): [string, number] => [
          `${side} ${name}, ${square} square`,
          Math.max(contrast(pieces[side].fill, theme[square]), contrast(pieces[side].stroke, theme[square])),
        ]),
      ),
    );
    expect(list).toHaveLength(BOARD_THEMES.length * PIECE_SETS.length * 4);
    expect(tooWeak(list, 3)).toEqual([]);
  });

  test('black pieces do not sink into the dark squares, outline or not', () => {
    expect(tooWeak(pairs.map(({ theme, pieces, name }) => [name, contrast(pieces.black.fill, theme.dark)]), 1.8)).toEqual([]);
  });
});

describe('every set', () => {
  test('cannot be mistaken for its own enemy', () => {
    expect(tooWeak(PIECE_SETS.map((p) => [p.id, contrast(p.white.fill, p.black.fill)]), 4.5)).toEqual([]);
  });

  test('has eyes that can be seen', () => {
    expect(tooWeak(PIECE_SETS.flatMap((p): [string, number][] => [[`${p.id} white`, contrast(p.white.detail, p.white.fill)], [`${p.id} black`, contrast(p.black.detail, p.black.fill)]]), 3)).toEqual([]);
  });
});

describe('the catalogue', () => {
  const count = (items: { unlock: Unlock }[], kind: Unlock['kind']) => items.filter((item) => item.unlock.kind === kind).length;

  test('mixes trophies, things for sale and rewards for staying up', () => {
    expect([BOARD_THEMES.length, PIECE_SETS.length]).toEqual([9, 7]);
    expect((['start', 'boss', 'price', 'streak'] as const).map((kind) => count(BOARD_THEMES, kind))).toEqual([1, 4, 3, 1]);
    expect((['start', 'boss', 'price', 'streak'] as const).map((kind) => count(PIECE_SETS, kind))).toEqual([1, 4, 1, 1]);
  });

  test('is written in colours the board can parse, with one line of patter each', () => {
    const goods = [...BOARD_THEMES, ...PIECE_SETS];
    const colours = JSON.stringify(goods).match(/"#[^"]*"/g) ?? [];
    expect(colours).toHaveLength(BOARD_THEMES.length * 5 + PIECE_SETS.length * 6);
    expect(colours.filter((c) => !/^"#[0-9A-F]{6}"$/.test(c))).toEqual([]);
    expect(goods.filter(({ pitch }) => pitch.length > 70 || !/[.?]$/.test(pitch))).toEqual([]);
    expect(new Set(goods.map(({ name }) => name)).size).toBe(goods.length);
  });
});
