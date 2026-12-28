/** Small silly things that somebody left on the ledges. Each stands in a 40 x 40 box with its foot on y = 38. */
import type { ReactElement } from 'react';
import { Ellipse, Path, Text as SvgText } from 'react-native-svg';
import { mix } from '../../components';
import { color, font } from '../../theme';

type Paint = (hex: string) => string;

const PAPER = color.bone;
const WOOD = '#6B4327';
const IRON = '#6F7480';

/** The sign that says what the castle will not. */
const sign = (paint: Paint, word?: string): ReactElement => (
  <>
    <Path d="M24 7L35 37H31L20 11Z" fill={paint('#A8741C')} />
    <Path d="M16 6H25L31 38H7Z" fill={paint('#F0BE46')} />
    {word ? (
      <SvgText x={19} y={26} fontFamily={font.heavy} fontSize={10} fill={paint(color.lampblack)} textAnchor="middle">
        {word}
      </SvgText>
    ) : (
      <Path
        d="M16 13.500a2.600 2.600 0 1 0 5.200 0a2.600 2.600 0 1 0 -5.200 0M17 17.500L13 22L17.500 25.500L13.500 30M17.500 25.500L25 29M14 21.500L22 19.500M11 33.500q3 -2 5.500 0t5.500 0t5.500 0"
        stroke={paint(color.lampblack)}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    )}
  </>
);

const bucket = (paint: Paint): ReactElement => (
  <>
    <Path d="M9 21C9 8 31 8 31 21" stroke={paint(IRON)} strokeWidth={1.5} fill="none" />
    <Path d="M8 20H32L29 38H11Z" fill={paint(IRON)} />
    <Path d="M9 25H31M10.500 33H29.500" stroke={paint('#3C404A')} strokeWidth={1.4} fill="none" />
    <Ellipse cx={20} cy={20} rx={12} ry={3.6} fill={paint('#2C3B42')} />
    <Path d="M14 20q3 -1.500 6 0t6 0" stroke={paint('#9FC3C8')} strokeWidth={1.1} fill="none" />
    <Path d="M20 4C22 8 23 9.500 23 11.200a3 3 0 0 1 -6 0C17 9.500 18 8 20 4Z" fill={paint('#9FC3C8')} />
  </>
);

/** For the best view of a show that has been cancelled for a thousand years. */
const chair = (paint: Paint, reserved: boolean): ReactElement => (
  <>
    <Path d="M7 38L27 12M34 38L13 25M31 38L20 26" stroke={paint(WOOD)} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    <Path d="M10 30C15 27 22 18 26 9L33 12C30 22 23 32 14 36Z" fill={paint(PAPER)} />
    <Path d="M13.500 27.500L18 34M18.500 22.500L24.500 28.500M22.500 16.500L29.500 21" stroke={paint(color.wax)} strokeWidth={3} fill="none" />
    {reserved ? (
      <>
        <Path d="M21 19L34 22L32 30L19 27Z" fill={paint('#FFF8E6')} />
        <Path d="M22.500 22.500L31 24.500M22 25L28 26.400" stroke={paint(color.lampblack)} strokeWidth={1.2} fill="none" />
      </>
    ) : null}
  </>
);

/** One supporter. It is not clear of whom. */
const pennant = (paint: Paint): ReactElement => (
  <>
    <Path d="M12 38L14 5" stroke={paint(WOOD)} strokeWidth={2} strokeLinecap="round" fill="none" />
    <Path d="M14 5.500C20 8 26 6 36 13C27 14 21 18 13.300 17.500Z" fill={paint(color.wax)} />
    <Path d="M19 10a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0 -3 0M18 14.500l5 -.5l-1 -2h-2.600Z" fill={paint(PAPER)} />
    <Path d="M9 38q3 -5 6 0Z" fill={paint('#4B3640')} />
  </>
);

const books = (paint: Paint): ReactElement => (
  <>
    <Path d="M5 32H33V38H5Z" fill={paint('#7A3B3F')} />
    <Path d="M9 26L34 27.500L33.600 33L8.600 31.500Z" fill={paint('#C7A45B')} />
    <Path d="M8 20.500H30V26H8Z" fill={paint('#3F6B73')} />
    <Path d="M30 21.500H8M33 33H5M33 28.500L10 27" stroke={paint(PAPER)} strokeWidth={1.3} fill="none" />
    <Path d="M16 10H23V20.500H16Z" fill={paint(PAPER)} />
    <Path d="M23 12q2.500 1 2 5l-2 1ZM16 13q-2 1 -1.500 4l1.500 .5Z" fill={paint('#D8CDA9')} />
    <Path d="M19.500 1.500C22 5 22.800 6.200 22.800 7.800a3.300 3.300 0 0 1 -6.600 0C16.200 6.200 17 5 19.500 1.500Z" fill={paint(color.lanternGlow)} />
  </>
);

/** It has been lying there since the game was adjourned. */
const letter = (paint: Paint): ReactElement => (
  <>
    <Path d="M4 28L22 19L37 27L19 37Z" fill={paint(PAPER)} />
    <Path d="M4 28L21 29.500L22 19M21 29.500L37 27" stroke={paint('#A89B7C')} strokeWidth={1.2} fill="none" />
    <Ellipse cx={21} cy={29} rx={3.6} ry={2.5} fill={paint(color.wax)} />
  </>
);

const tea = (paint: Paint): ReactElement => (
  <>
    <Path d="M7 20C2 19 2 30 9 30" stroke={paint('#8FA9B5')} strokeWidth={2.4} fill="none" />
    <Path d="M24 27L31 19L33 20.500L26 32Z" fill={paint('#8FA9B5')} />
    <Path d="M7 27C7 20 11 17 16.500 17S26 20 26 27C26 33 22 38 16.500 38S7 33 7 27Z" fill={paint('#C4D3D9')} />
    <Path d="M10 20.500q6.500 -5 13 0ZM15 13.500a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0 -3.400 0" fill={paint('#8FA9B5')} />
    <Path d="M29 33H38L36.500 38H30.500Z" fill={paint(PAPER)} />
    <Path d="M31.500 30q-1.500 -2 0 -4t0 -4M35.500 30q-1.500 -2 0 -4" stroke={paint(PAPER)} strokeWidth={1.1} strokeLinecap="round" fill="none" />
  </>
);

/** By lesson: only squares whose ledge can be seen on a phone. */
const LEFTOVERS: Record<number, (paint: Paint) => ReactElement> = {
  4: (paint) => sign(paint),
  12: bucket,
  33: (paint) => chair(paint, true),
  43: pennant,
  56: books,
  66: letter,
  74: (paint) => sign(paint, 'SHH'),
  83: tea,
  89: letter,
  93: (paint) => chair(paint, false),
};

export const hasLeftover = (lesson: number): boolean => lesson in LEFTOVERS;

export function Leftover({ lesson, night, gloom }: { lesson: number; night: string; gloom: number }): ReactElement | null {
  return LEFTOVERS[lesson]?.((hex) => mix(hex, night, gloom)) ?? null;
}
