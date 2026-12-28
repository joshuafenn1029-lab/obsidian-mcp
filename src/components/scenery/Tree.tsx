import { memo, useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from '../../theme';
import { useSvgId } from '../kit/Glow';
import { mix } from '../kit/ink';
import { BARK, BRANCHES, HOLLOW, THICK, TRUNK, lightPath } from './branches';

/** Width of the box for a height of 1. */
export const TREE_SHAPE = 430 / 384;

export interface TreeProps {
  height: number;
  /** Trunk and branches. The foot fades into `ground`. */
  ink: string;
  /** Light along one side of the trunk and the great branches. */
  rim: string;
  /** Lessons finished, 0 to 100. A light wakes for each. */
  lights: number;
  /** From how far up, 0 to 1, the foot dissolves. */
  buried?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * The Tree of Might-Have-Beens: one branch for every game that could be played. It has not put out a leaf since the
 * king left the table, but somebody is lighting lanterns down there.
 */
export const Tree = memo(function Tree({ height, ink, rim, lights, buried = 0.1, style }: TreeProps) {
  const id = useSvgId('tree');
  const near = useMemo(() => lightPath(lights, 2.9), [lights]);
  const halo = useMemo(() => lightPath(lights, 8.5), [lights]);
  const bark = `url(#${id})`;
  return (
    <Svg width={height * TREE_SHAPE} height={height} viewBox="0 36 430 384" pointerEvents="none" style={style}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={420 - 384 * buried} x2={0} y2={416}>
          <Stop offset="0" stopColor={ink} />
          <Stop offset="1" stopColor={ink} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {BRANCHES.slice(0, 4).map((d, i) => <Path key={i} d={d} stroke={rim} strokeWidth={THICK[i]} strokeLinejoin="round" strokeLinecap="round" fill="none" transform="translate(1.5 -1)" />)}
      <Path d={TRUNK} fill={rim} transform="translate(1.8 -0.8)" opacity={0.8} />
      {BRANCHES.map((d, i) => <Path key={i} d={d} stroke={ink} strokeWidth={THICK[i]} strokeLinejoin="round" strokeLinecap="round" fill="none" />)}
      <Path d={TRUNK} fill={bark} />
      <Path d={BARK} stroke={mix(ink, rim, 0.4)} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      <Path d={HOLLOW} fill={mix(ink, rim, 0.55)} transform="translate(1.100 0.700)" />
      <Path d={HOLLOW} fill={lights >= 100 ? color.lanternGlow : mix(ink, color.lampblack, 0.55)} />
      {lights > 0 ? (
        <>
          <Path d={halo} fill={color.lantern} opacity={0.2} />
          <Path d={near} fill={color.lanternGlow} />
        </>
      ) : null}
    </Svg>
  );
});
