import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { Glow, veil } from '../../components';
import { Txt, color, radius } from '../../theme';

/** Coins lying on the stone, lowest first: x, y. */
const COINS: [number, number][] = [
  [14, 27],
  [31, 29],
  [22, 32],
  [14, 23],
  [31, 25],
  [14, 19],
  [23, 28],
];

/** Tempi left behind at a door, still waiting. */
export const Pile = memo(function Pile({ x, y, tile, amount }: { x: number; y: number; tile: number; amount: number }) {
  const size = tile * 0.4;
  return (
    <View pointerEvents="none" style={[styles.pile, { left: x - size / 2, top: y - size * 0.72 }]}>
      <Glow width={size * 2} height={size * 1.4} tint={color.lanternGlow} strength={0.5} style={{ position: 'absolute', left: -size * 0.5, top: -size * 0.1 }} />
      <Svg width={size} height={size * 0.86} viewBox="0 0 44 38">
        {COINS.map(([cx, cy], i) => (
          <G key={i}>
            <Path d={`M${cx - 9} ${cy}v3.500a9 4.500 0 0 0 18 0v-3.500z`} fill={color.lanternDeep} />
            <Ellipse cx={cx} cy={cy} rx={9} ry={4.5} fill={i % 2 ? color.lanternGlow : color.lantern} />
            <Path d={`M${cx} ${cy - 2.6}v2.600l3 1.200`} stroke={color.lanternDeep} strokeWidth={1.1} fill="none" />
          </G>
        ))}
      </Svg>
      <View style={styles.tag}>
        <Txt variant="small" tint={color.lanternGlow}>
          {amount}
        </Txt>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  pile: { position: 'absolute', alignItems: 'center' },
  tag: { marginTop: -4, paddingHorizontal: 7, borderRadius: radius.s, backgroundColor: veil(color.lampblack, 0.82) },
});
