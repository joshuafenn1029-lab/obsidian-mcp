/** Things that stand on the squares: lanterns and boss doors. All drawn as shapes for the SVG of a flight. */
import type { PieceSymbol } from 'chess.js';
import { G, Path } from 'react-native-svg';
import { mix, veil } from '../../components/kit/ink';
import { SealArt } from '../../components/kit/WaxSeal';
import { RUINS } from '../../components/scenery/shapes';
import { color } from '../../theme';

/** Who guards the end of each world, and so whose piece is pressed into its seals. */
export const EMBLEMS: PieceSymbol[] = ['r', 'n', 'b', 'k'];

/** Post, cage and bars in one path, so that a lantern costs three shapes and not six. */
const IRON =
  'M6 64L7.500 20C8 9 16 3 24 6L23 8.600C17 6.500 11 11 10.600 20L10 64ZM17 15L24 10L31 15ZM16.500 33H31.500V36H16.500ZM23.300 15H24.700V33H23.300ZM17.800 23.300H30.200V24.700H17.800Z';
const GLASS = 'M18.500 15H29.500L31 33H17Z';

/** Foot of the post at 0,0. About 64 units tall, leaning out over the edge when `side` is -1 or 1. */
export function LanternArt({ lit, stone, side }: { lit: boolean; stone: string; side: 1 | -1 }) {
  const iron = lit ? mix(stone, color.lampblack, 0.55) : mix(stone, color.lampblack, 0.35);
  return (
    <G transform={`scale(${side} 1) translate(-8 -64)`}>
      <Path d={GLASS} fill={lit ? color.lanternGlow : mix(stone, color.lampblack, 0.72)} />
      {lit ? <Path d="M24 18.500C27 22 28 24.500 28 27A4 4 0 0 1 20 27C20 24.500 21 22 24 18.500Z" fill="#FFF6DF" /> : null}
      <Path d={IRON} fill={iron} />
    </G>
  );
}

const FRAME = 'M4 140V58C4 28 26 8 50 0C74 8 96 28 96 58V140Z';
const OPENING = 'M19 140V62C19 42 33 26 50 18C67 26 81 42 81 62V140Z';
const VOUSSOIRS = 'M4 60H19M5 44L21 52M13 28L27 40M27 13L37 28M50 0V18M73 13L63 28M87 28L73 40M95 44L79 52M96 60H81M4 84H19M4 112H19M96 84H81M96 112H81';
const PLANKS = 'M29.500 140V38M40 140V25M50 140V18M60 140V25M70.500 140V38';
const BANDS = 'M19 72H81M19 122H81';
const LEAF_LEFT = 'M19 140V62C19 50 24 40 31 32L35 44V134Z';
const LEAF_RIGHT = 'M81 140V62C81 50 76 40 69 32L65 44V134Z';

export interface DoorArtProps {
  open: boolean;
  /** The stone of its world, already darkened if it lies ahead. */
  stone: string;
  rim: string;
  emblem: PieceSymbol;
  /** The gradient behind an open door. */
  light: string;
}

/** A pointed door in a 100 x 140 box, foot on y = 140. */
export function DoorArt({ open, stone, rim, emblem, light }: DoorArtProps) {
  const joint = mix(stone, color.lampblack, 0.5);
  const wood = mix(mix(stone, '#5A3420', 0.5), color.lampblack, 0.45);
  return (
    <>
      <Path d={FRAME} fill={rim} transform="translate(1.600 -1.200)" />
      <Path d={FRAME} fill={stone} />
      <Path d={VOUSSOIRS} stroke={joint} strokeWidth={1.6} fill="none" />
      <Path d={OPENING} fill={open ? color.lampblack : wood} />
      {open ? (
        <>
          <Path d={OPENING} fill={light} />
          <Path d={LEAF_LEFT} fill={wood} />
          <Path d={LEAF_RIGHT} fill={wood} />
          <G transform="translate(24 104) scale(0.52 0.4)">
            <SealArt emblem={emblem} cracked />
          </G>
        </>
      ) : (
        <>
          <Path d={PLANKS} stroke={mix(wood, color.lampblack, 0.5)} strokeWidth={1.5} fill="none" />
          <Path d={BANDS} stroke={mix(wood, color.lampblack, 0.7)} strokeWidth={5} fill="none" />
          <G transform="translate(23 66) scale(0.54)">
            <SealArt emblem={emblem} />
          </G>
        </>
      )}
    </>
  );
}

/** The end of a world: two of its giants stand guard over a door as tall as they are. 260 x 200, foot on y = 200. */
export function GreatDoorArt(props: DoorArtProps) {
  const { stone, rim, emblem } = props;
  const giant = mix(stone, color.lampblack, 0.14);
  const ink = mix(stone, color.lampblack, 0.62);
  const guard = (at: string) => (
    <G transform={at}>
      <Path d={RUINS[emblem].body} fill={rim} transform="translate(1.700 -0.800)" />
      <Path d={RUINS[emblem].body} fill={giant} />
      <Path d={RUINS[emblem].lines} stroke={ink} strokeWidth={1.1} fill="none" />
      <Path d={RUINS[emblem].slits} fill={props.open ? veil(color.lanternGlow, 0.9) : ink} />
    </G>
  );
  return (
    <>
      {guard('translate(-6 16) scale(0.9)')}
      {guard('translate(266 16) scale(-0.9 0.9)')}
      <G transform="translate(66 21) scale(1.28)">
        <DoorArt {...props} />
      </G>
    </>
  );
}
