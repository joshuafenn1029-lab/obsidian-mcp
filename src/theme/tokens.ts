/** Colours, type and spacing. See docs/art-direction.md for how to use them. */
import type { TextStyle } from 'react-native';

export const color = {
  /** The dark everything sits in. */
  lampblack: '#15141A',
  /** Panels on the dark. */
  soot: '#201E27',
  /** Raised things on panels: chips, unselected options. */
  ash: '#2E2B37',
  hairline: '#4A4656',

  /** Text on the dark. */
  bone: '#E9E1CC',
  boneDim: '#B8B09C',
  moon: '#B9C2D0',

  /** Progress, rewards, the main button. */
  lantern: '#F2A93B',
  lanternGlow: '#FFD58A',
  lanternDeep: '#9C6010',

  /** Hearts, damage, seals, the plume. `waxBright` is for text and thin shapes on the dark. */
  wax: '#B3262E',
  waxBright: '#EB6B73',
  waxDeep: '#6B161D',

  /** Correct. */
  verdigris: '#4FA08B',
  verdigrisBright: '#86D3BC',
  verdigrisDeep: '#245447',
} as const;

export const font = {
  display: 'IMFellGreatPrimerSC_400Regular',
  story: 'IMFellDoublePica_400Regular_Italic',
  body: 'AlegreyaSans_500Medium',
  strong: 'AlegreyaSans_700Bold',
  heavy: 'AlegreyaSans_800ExtraBold',
} as const;

/** Lining figures keep "e4" and "O-O" clear and stop counters from jumping about. */
const lining: TextStyle = { fontVariant: ['lining-nums'] };

export const type = {
  /** One big moment at a time: "Murrow, toppled". */
  banner: { fontFamily: font.display, fontSize: 40, lineHeight: 48 },
  /** Screen and lesson titles. */
  title: { fontFamily: font.display, fontSize: 27, lineHeight: 34 },
  /** Names of people, bosses and places. */
  name: { fontFamily: font.display, fontSize: 21, lineHeight: 27 },
  /** The narrator. Never for instructions. */
  story: { fontFamily: font.story, fontSize: 19, lineHeight: 26 },
  /** What to do, and what people say. */
  prompt: { fontFamily: font.strong, fontSize: 20, lineHeight: 26, ...lining },
  body: { fontFamily: font.body, fontSize: 18, lineHeight: 25, ...lining },
  /** Buttons, counters, chips. */
  label: { fontFamily: font.heavy, fontSize: 18, lineHeight: 23, ...lining },
  small: { fontFamily: font.strong, fontSize: 15, lineHeight: 20, ...lining },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof type;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const radius = { s: 6, m: 10, l: 16, round: 999 } as const;

/** Content never grows wider than this, so tablets and browsers get a phone-shaped column. */
export const MAX_WIDTH = 540;
/** Smallest thing a finger should have to hit. */
export const MIN_TOUCH = 44;
