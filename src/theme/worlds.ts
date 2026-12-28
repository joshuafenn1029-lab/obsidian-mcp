import type { WorldId } from '../types/lesson';

export interface WorldTheme {
  id: WorldId;
  /** 1-4, bottom of the climb to the top. */
  order: number;
  name: string;
  region: string;
  /** Shown under the region name on arrival. */
  hour: string;
  /** One line from the narrator on arrival. */
  arrival: string;
  /** Backdrop, top to bottom. */
  sky: readonly [string, string, string];
  /** Far silhouettes, then near ones. */
  ruins: readonly [string, string];
  /** The two colours of the path's board squares, and the lip below each. */
  squareLight: string;
  squareDark: string;
  squareLip: string;
  /** Mist, glows and the thin line under headings. */
  accent: string;
}

export const WORLDS: Record<WorldId, WorldTheme> = {
  'beginner-dungeon': {
    id: 'beginner-dungeon',
    order: 1,
    name: 'Beginner Dungeon',
    region: 'The Undercroft',
    hour: 'Midnight',
    arrival: 'Nobody has moved down here in a thousand years. You take one step.',
    sky: ['#1C2924', '#131B1A', '#0B0F10'],
    ruins: ['#22322C', '#0F1716'],
    squareLight: '#8B9583',
    squareDark: '#4A574E',
    squareLip: '#232C27',
    accent: '#8FB39A',
  },
  'tactical-arena': {
    id: 'tactical-arena',
    order: 2,
    name: 'Tactical Arena',
    region: 'The Broken Lists',
    hour: 'The red hour',
    arrival: 'The crowd left centuries ago. The arena still expects a show.',
    sky: ['#7A2F20', '#3F1717', '#1A0D0F'],
    ruins: ['#5A2320', '#240F11'],
    squareLight: '#C08A66',
    squareDark: '#713B30',
    squareLip: '#34181A',
    accent: '#F08A5B',
  },
  'opening-wizard': {
    id: 'opening-wizard',
    order: 3,
    name: 'Opening Wizard',
    region: 'The Unfinished Library',
    hour: 'The blue hour',
    arrival: 'Ten thousand books. Every one of them stops after the first chapter.',
    sky: ['#3C5190', '#1D2A56', '#10142B'],
    ruins: ['#31437C', '#151B3A'],
    squareLight: '#9DA9CF',
    squareDark: '#4B5788',
    squareLip: '#20284C',
    accent: '#9DB7FF',
  },
  'grandmaster-citadel': {
    id: 'grandmaster-citadel',
    order: 4,
    name: 'Grandmaster Citadel',
    region: 'The Eighth Rank',
    hour: 'First light',
    arrival: 'The last few squares. Something behind the hills is thinking about becoming morning.',
    sky: ['#E3A765', '#8A5E62', '#2F2742'],
    ruins: ['#A06F62', '#3E2F45'],
    squareLight: '#E2CDA6',
    squareDark: '#957457',
    squareLip: '#4B3640',
    accent: '#FFD58A',
  },
};

export const WORLD_ORDER: WorldId[] = ['beginner-dungeon', 'tactical-arena', 'opening-wizard', 'grandmaster-citadel'];

export const worldOfLesson = (number: number): WorldId => WORLD_ORDER[Math.max(0, Math.min(3, Math.ceil(number / 25) - 1))]!;
