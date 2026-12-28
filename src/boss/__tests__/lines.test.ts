import { dealer } from '../lines';

const LINES = ['One.', 'Two.', 'Three.', 'Four.'];

test('says everything once before repeating itself', () => {
  const deal = dealer(LINES);
  for (let round = 0; round < 20; round++) {
    expect(LINES.map(deal).sort()).toEqual([...LINES].sort());
  }
});

test('never says the same thing twice in a row', () => {
  for (let game = 0; game < 200; game++) {
    const deal = dealer(LINES.slice(0, 2 + (game % 3)));
    const said = Array.from({ length: 30 }, deal);
    expect(said.filter((line, i) => line === said[i - 1])).toEqual([]);
  }
});

test('does not always open with the same line', () => {
  expect(new Set(Array.from({ length: 100 }, () => dealer(LINES)())).size).toBe(4);
});

test('copes with one line, or none', () => {
  const one = dealer(['Ha.']);
  expect([one(), one()]).toEqual(['Ha.', 'Ha.']);
  expect(dealer([])()).toBe('');
});
