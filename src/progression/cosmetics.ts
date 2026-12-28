/**
 * Everything Swindle has under her wing. Contrast is tested for every theme with every set, so run
 * `npx jest src/progression` after touching a colour.
 */
import type { BoardTheme, PieceSet } from '../types/cosmetics';

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'tournament', name: 'Club Night', unlock: { kind: 'start' },
    pitch: 'Every church hall has one. This one is haunted.',
    light: '#D8CDA9', dark: '#557560', frame: '#2A2622', onLight: '#2F4A3A', onDark: '#FFF9E8',
  },
  {
    id: 'candle-end', name: 'Candle End', unlock: { kind: 'price', tempi: 120 },
    pitch: 'Smells faintly of bees. The bees were paid.',
    light: '#F0DDB0', dark: '#AD7B41', frame: '#4A2F14', onLight: '#5C3A14', onDark: '#1E1206',
  },
  {
    id: 'soot-and-copper', name: 'Soot and Copper', unlock: { kind: 'streak', nights: 7 },
    pitch: 'You cannot buy this one. I tried, with my own money.',
    light: '#E3A971', dark: '#6A6675', frame: '#1C1A21', onLight: '#3B1E0B', onDark: '#FFF1E2',
  },
  {
    id: 'damp-cellar', name: 'Damp Cellar', unlock: { kind: 'boss', lesson: 25 },
    pitch: 'Smells of Murrow. You stop noticing after a century.',
    light: '#AEB7A2', dark: '#5B6E61', frame: '#1D2520', onLight: '#25322A', onDark: '#F4F8EA',
  },
  {
    id: 'borrowed-marble', name: 'Borrowed Marble', unlock: { kind: 'price', tempi: 300 },
    pitch: 'Borrowed. The cathedral has not asked for it back yet.',
    light: '#E8E6E1', dark: '#8F969D', frame: '#3A3F45', onLight: '#3A3F45', onDark: '#101315',
  },
  {
    id: 'arena-sand', name: 'Arena Sand', unlock: { kind: 'boss', lesson: 50 },
    pitch: 'The red is paint. I asked once, and then I stopped asking.',
    light: '#E6C092', dark: '#A9533F', frame: '#3A1513', onLight: '#6B2417', onDark: '#FFF6EA',
  },
  {
    id: 'magpie', name: 'Magpie', unlock: { kind: 'price', tempi: 500 },
    pitch: 'My own pattern. Shiny things sit very well on it.',
    light: '#DDE6E8', dark: '#3D7680', frame: '#10181C', onLight: '#174750', onDark: '#F6FDFF',
  },
  {
    id: 'chapter-one', name: 'Chapter One', unlock: { kind: 'boss', lesson: 75 },
    pitch: 'Lovely first page. I would not ask about the second.',
    light: '#C6CFE8', dark: '#5C6CA6', frame: '#1A2245', onLight: '#2A3568', onDark: '#FAFBFF',
  },
  {
    id: 'first-light', name: 'First Light', unlock: { kind: 'boss', lesson: 100 },
    pitch: 'A genuine sunrise. Do not look straight at the e-file.',
    light: '#F8DDB2', dark: '#9A6079', frame: '#3B2340', onLight: '#653349', onDark: '#FFF9F0',
  },
];

export const PIECE_SETS: PieceSet[] = [
  {
    id: 'lacquer', name: 'Lacquer', unlock: { kind: 'start' },
    pitch: 'Classic. Slightly chewed.',
    white: { fill: '#F4ECD8', stroke: '#3A2F28', detail: '#3A2F28' },
    black: { fill: '#2B2730', stroke: '#0D0B10', detail: '#C9BFA8' },
  },
  {
    id: 'six-spoons', name: 'Six Spoons', unlock: { kind: 'price', tempi: 250 },
    pitch: 'Real pewter. I melted down six spoons and one mistake.',
    white: { fill: '#DDE3E8', stroke: '#2B333B', detail: '#5F6B76' },
    black: { fill: '#363F49', stroke: '#0B0E11', detail: '#D5DDE4' },
  },
  {
    id: 'quarried', name: 'Quarried', unlock: { kind: 'boss', lesson: 25 },
    pitch: 'Carved out of a wall. The wall is fine about it now.',
    white: { fill: '#D9D7CB', stroke: '#2E312B', detail: '#566B4B' },
    black: { fill: '#2D342E', stroke: '#0B0D0B', detail: '#A9BD99' },
  },
  {
    id: 'tourney-paint', name: 'Tourney Paint', unlock: { kind: 'boss', lesson: 50 },
    pitch: 'Oktavia chose the colours. Nobody dared to choose others.',
    white: { fill: '#FBE9D0', stroke: '#5A1A1C', detail: '#B3262E' },
    black: { fill: '#6B161D', stroke: '#1B0507', detail: '#F2A93B' },
  },
  {
    id: 'ink-and-vellum', name: 'Ink and Vellum', unlock: { kind: 'boss', lesson: 75 },
    pitch: 'Do not get them wet. Do not get them talking.',
    white: { fill: '#F5EDD8', stroke: '#1F2A52', detail: '#33458A' },
    black: { fill: '#1F2A52', stroke: '#070A17', detail: '#E9D9A8' },
  },
  {
    id: 'dawn-gilt', name: 'Dawn Gilt', unlock: { kind: 'boss', lesson: 100 },
    pitch: 'Solid gold. Bite one. Not the king.',
    white: { fill: '#FFE3A0', stroke: '#4F2B0B', detail: '#8F5212' },
    black: { fill: '#3B2340', stroke: '#0F0712', detail: '#FFB870' },
  },
  {
    id: 'night-shift', name: 'Night Shift', unlock: { kind: 'streak', nights: 30 },
    pitch: 'They glow a little. So would you, after thirty nights.',
    white: { fill: '#FFF3C9', stroke: '#6B3706', detail: '#A35A10' },
    black: { fill: '#17141C', stroke: '#F2A93B', detail: '#FFD58A' },
  },
];
