/** Swindle's shop. */
import './support/undrawn';
import { screen } from '@testing-library/react-native';
import { button, openApp, openTab, pass, press, see, shows } from './support/app';
import { lessonMeta } from '../data/curriculum';
import { BOARD_THEMES, PIECE_SETS } from '../progression';

const wares = [...BOARD_THEMES, ...PIECE_SETS];
const priced = wares.flatMap((ware) => (ware.unlock.kind === 'price' ? [{ ...ware, price: ware.unlock.tempi }] : []));
const [cheapest] = priced.sort((a, b) => a.price - b.price);

const named = (name: string) => new RegExp(`^${name}\\b`, 'i');
const purse = (tempi: number) => see(new RegExp(`have ${tempi} tempi`, 'i'));

test('everything there is stands on a shelf', async () => {
  await openApp();
  await openTab('Shop');
  expect(wares.filter((ware) => !button(named(ware.name))).map((ware) => ware.name)).toEqual([]);
});

test('hearts and oil can be bought, and the purse shows it', async () => {
  await openApp({ tempi: 170, hearts: 2, heartsSince: new Date(2026, 5, 1, 11, 55).getTime() });
  await openTab('Shop');
  await purse(170);
  await press(/hearts/i);
  await purse(110);
  await see(/^5 (of 5 )?hearts/i);
  await pass(1000);
  expect(button(/hearts/i)).toBeUndefined();
  await press(/\boil\b/i);
  await purse(10);
  await see(/1 of 2/);
  expect(button(/\boil\b/i)).toBeUndefined();
});

test('something bought is paid for once, and can be put on', async () => {
  await openApp({ tempi: cheapest!.price + 5 });
  await openTab('Shop');
  await press(named(cheapest!.name));
  await see(cheapest!.pitch);
  await press(/^buy/i);
  await press(/^use/i);
  await purse(5);
  expect(screen.getAllByRole('button', { name: named(cheapest!.name) })[0]).toHaveAccessibleName(/on your board now|in use/i);

  await press(named(cheapest!.name));
  expect(button(/^buy/i)).toBeUndefined();
});

test('without the tempi nothing is sold', async () => {
  await openApp({ tempi: cheapest!.price - 1 });
  await openTab('Shop');
  await press(named(cheapest!.name));
  await see(new RegExp(`${cheapest!.price} tempi`));
  expect(button(/^buy/i)).toBeUndefined();
});

test.each(['boss', 'streak'] as const)('what has to be earned (%s) is not for sale, and says how to get it', async (kind) => {
  const guarded = wares.find((ware) => ware.unlock.kind === kind)!;
  const how = guarded.unlock.kind === 'boss' ? lessonMeta(guarded.unlock.lesson)!.boss : guarded.unlock.kind === 'streak' ? `${guarded.unlock.nights} nights` : '';
  await openApp({ tempi: 5000 });
  await openTab('Shop');
  await press(named(guarded.name));
  await pass(500);
  expect(shows(how)).toBe(true);
  expect(button(/^(buy|use)/i)).toBeUndefined();
});
