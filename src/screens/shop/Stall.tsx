import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { mix } from '../../components';
import { color } from '../../theme';

const WOOD = mix('#4A2E1C', color.lampblack, 0.3);

/** Swindle's awning: striped, patched, and slightly older than the castle. */
export const Awning = memo(function Awning({ width }: { width: number }) {
  const stripe = 36;
  const count = Math.ceil(width / stripe) + 1;
  return (
    <Svg width={width} height={62} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => {
        const x = i * stripe - 8;
        const red = i % 2 === 0;
        const cloth = red ? mix(color.wax, color.lampblack, 0.28) : mix(color.bone, color.lampblack, 0.3);
        const torn = i === 6;
        return (
          <G key={i}>
            <Path d={torn ? `M${x} 0h${stripe}v40l-7 6l-5 -8l-8 10l-9 -9l-7 5z` : `M${x} 0h${stripe}v42a${stripe / 2} 15 0 0 1 -${stripe} 0z`} fill={cloth} />
            <Path d={`M${x} 40a${stripe / 2} 15 0 0 0 ${stripe} 0`} stroke={mix(cloth, color.lampblack, 0.35)} strokeWidth={torn ? 0 : 1.5} fill="none" transform="translate(0 -5)" />
          </G>
        );
      })}
      <Rect x={0} y={0} width={width} height={7} fill={WOOD} />
      <Path d="M92 14l15 -2l2 15l-15 2z" fill={mix(color.verdigris, color.lampblack, 0.45)} />
      <Path d="M92 14l15 -2l2 15l-15 2z" stroke={mix(color.bone, color.lampblack, 0.35)} strokeWidth={1.3} strokeDasharray={[3, 2.5]} fill="none" />
    </Svg>
  );
});

/** A plank that things stand on. */
export function Shelf() {
  return (
    <View style={styles.shelf} pointerEvents="none">
      <View style={styles.top} />
      <View style={styles.front} />
      <View style={[styles.bracket, { left: 22 }]} />
      <View style={[styles.bracket, { right: 22 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: { alignSelf: 'stretch', height: 24 },
  top: { height: 5, backgroundColor: mix(WOOD, color.bone, 0.14) },
  front: { height: 9, backgroundColor: WOOD },
  bracket: { position: 'absolute', top: 14, width: 9, height: 10, backgroundColor: mix(WOOD, color.lampblack, 0.4), borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
});
