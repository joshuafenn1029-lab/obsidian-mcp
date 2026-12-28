/** The pieces, drawn for this game: heavy woodcut silhouettes, hatched on the shadow side. All on a 100 x 100 grid. */
import type { Color, PieceSymbol } from 'chess.js';
import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { useBoardStyle } from '../../progression';
import type { PieceInk, PieceSet } from '../../types/cosmetics';

interface Drawing {
  body: string;
  /** Bands and creases. */
  lines: string;
  /** Eyes, slits, doors and seals. */
  marks: string;
  /** The engraver's shading. */
  hatching: string;
}

/** The right and left halves of the plinth most pieces stand on. */
const PLINTH_RIGHT = 'M26 92h48a5 5 0 0 0 5-5v-3a5 5 0 0 0-5-5h-3';
const PLINTH_LEFT = 'h-3a5 5 0 0 0-5 5v3a5 5 0 0 0 5 5z';

const DRAWINGS: Record<PieceSymbol, Drawing> = {
  p: {
    body: 'M30 92h40a5 5 0 0 0 5-5v-3a5 5 0 0 0-5-5h-1C66 72 60 67 59 60h5a4.5 4.5 0 0 0 0-9h-1.5a18 18 0 1 0-25 0H36a4.5 4.5 0 0 0 0 9h5c-1 7-7 12-10 19h-1a5 5 0 0 0-5 5v3a5 5 0 0 0 5 5z',
    lines: 'M39 60h22M36 79h28',
    marks: 'M40 34h20a3 3 0 0 1 0 6H40a3 3 0 0 1 0-6z',
    hatching: 'M47.1 24H57.1M49.8 28.6H61.1M53.1 43H63.1M50.5 47.6H61.1M45.9 64H55.8M46.3 68.6H58.3M51 73.2H61.6M57.7 77.8H64.1M60.9 84H70.8M61 88.6H70.3',
  },
  n: {
    body: `${PLINTH_RIGHT}C80 60 82 48 77 40l-1-9-7-2-1-9-9-2-4-8-9 5-6-9-3 12C28 24 21 34 16 42c-4 6-3 12 1 16 4 4 9 3 13 1l11-5c-1 7-11 13-12 25${PLINTH_LEFT}`,
    lines: 'M33 79h34M17 55l9-3M58 27c7 6 10 15 9 25',
    marks: 'M29 34c3-5 8-5 11-2-2 5-7 6-11 2z',
    hatching: 'M64.6 44H74.6M64.1 48.6H75.3M63.4 53.2H75.3M62.6 57.8H74.6M62 62.4H73.3M61.7 67H71.8M61.6 71.6H70.1M61.6 76.2H68.1M64.9 84H74.8M65 88.6H74.3',
  },
  b: {
    body: `${PLINTH_RIGHT}C67 72 61 69 60 63h5a4 4 0 0 0 0-8h-2c6-5 8-11 7-18C68 29 61 24 54.5 19a7 7 0 1 0-9 0C39 24 32 29 30 37c-1 7 1 13 7 18h-2a4 4 0 0 0 0 8h5c-1 6-7 9-11 16${PLINTH_LEFT}`,
    lines: 'M39 63h22M33 79h34',
    marks: 'M58 27l5 4-12 15a3.2 3.2 0 0 1-5-4z',
    hatching: 'M60.3 38.6H65.8M56.6 43.2H65.8M54.5 47.8H64.3M54.7 52.4H61.3M47.9 68H57.8M50.2 72.6H61.8M64.9 84H74.8M65 88.6H74.3',
  },
  r: {
    body: `${PLINTH_RIGHT}L67 47h7a4 4 0 0 0 4-4V20a3 3 0 0 0-3-3h-8a3 3 0 0 0-3 3v7h-7v-7a3 3 0 0 0-3-3h-8a3 3 0 0 0-3 3v7h-7v-7a3 3 0 0 0-3-3h-8a3 3 0 0 0-3 3v23a4 4 0 0 0 4 4h7L29 79${PLINTH_LEFT}`,
    lines: 'M35 47h30M32 79h36',
    marks: 'M44 73V60a6 6 0 0 1 12 0v13z',
    hatching: 'M63.9 23H73.8M62.1 27.6H73.8M61.9 32.2H73.8M63.3 36.8H73.8M65.9 41.4H73.8M53.4 52H63.3M58.3 56.6H63.8M59.3 61.2H64.6M59.3 65.8H65.1M59.3 70.4H65.6M59.6 75H66.3M64.9 84H74.8M65 88.6H74.3',
  },
  q: {
    body: `${PLINTH_RIGHT}C66 72 65 67 68 60l16-25a6 6 0 1 0-6-3l-10 8-3-16a6 6 0 1 0-6-1l-5 14-3-17a6.5 6.5 0 1 0-4-0l-1 17-7-14a6 6 0 1 0-6 1l-1 16-10-8a6 6 0 1 0-6 3l16 25c3 7 2 12-3 19${PLINTH_LEFT}`,
    lines: 'M34 60h32M33 79h34',
    marks: 'M50 43l5 6-5 6-5-6z',
    hatching: 'M65.4 42H75.3M60.4 46.6H72.3M58.1 51.2H69.3M58.2 55.8H66.3M52.6 63H62.6M50.1 67.6H62.1M52.3 72.2H62.8M59 76.8H65.3M64.9 84H74.8M65 88.6H74.3',
  },
  k: {
    body: `${PLINTH_RIGHT}C67 72 67 66 70 59c5-6 9-12 8-19-1-8-9-11-16-8-3 1-5 3-7 5V26h7v-9h-7V9H45v8h-7v9h7v11c-2-2-4-4-7-5-7-3-15 0-16 8-1 7 3 13 8 19 3 7 3 13-1 20${PLINTH_LEFT}`,
    lines: 'M32 60h36M33 79h34',
    marks: 'M50 41a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
    hatching: 'M61.1 34H71.1M61.7 38.6H73.3M61.8 43.2H73.8M61.8 47.8H72.8M61.6 52.4H70.6M54.4 63H64.3M51.6 67.6H63.6M53.5 72.2H64.1M59.2 76.8H65.6M64.9 84H74.8M65 88.6H74.3',
  },
};

/** One piece in given colours. Cheap enough to put thirty-two of on a board. */
export const PieceGlyph = memo(function PieceGlyph({ type, ink, size }: { type: PieceSymbol; ink: PieceInk; size: number }) {
  const { body, lines, marks, hatching } = DRAWINGS[type];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={body} fill={ink.fill} stroke={ink.stroke} strokeWidth={5} strokeLinejoin="round" />
      <Path d={hatching} fill="none" stroke={ink.detail} strokeOpacity={0.5} strokeWidth={1.6} strokeLinecap="round" />
      <Path d={lines} fill="none" stroke={ink.detail} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d={marks} fill={ink.detail} />
    </Svg>
  );
});

export const inkFor = (pieces: PieceSet, color: Color): PieceInk => (color === 'w' ? pieces.white : pieces.black);

/** One piece on its own, for the shop, portraits and results. */
export function PieceArt({ type, color, size, pieces }: { type: PieceSymbol; color: Color; size: number; pieces?: PieceSet }) {
  const equipped = useBoardStyle().pieces;
  return <PieceGlyph type={type} ink={inkFor(pieces ?? equipped, color)} size={size} />;
}
