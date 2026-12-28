import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { mix } from '../../components';
import { dice } from '../../components/kit/dice';
import { Txt, color, space } from '../../theme';

const PAPER = mix(color.bone, color.lampblack, 0.08);
const INK = color.lampblack;

/** Cut straight at the top, torn off at the bottom. */
function sheet(width: number, height: number): string {
  const roll = dice(9);
  let edge = '';
  for (let x = width; x > 0; x -= roll(9, 22)) edge += `L${x.toFixed(0)} ${(height - roll(1, 9)).toFixed(1)}`;
  return `M0 3L${width} 0V${height - 5}${edge}L0 ${height - 4}Z`;
}

/** The pawn's score sheet, filled in by hand like every chess game deserves. */
export function ScoreSheet({ rows }: { rows: { label: string; value: string }[] }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      style={styles.page}
      onLayout={(event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
    >
      {size.width > 0 ? (
        <Svg width={size.width} height={size.height + 6} style={styles.paper} pointerEvents="none">
          <Path d={sheet(size.width, size.height + 2)} fill={color.lampblack} opacity={0.5} transform="translate(3 4)" />
          <Path d={sheet(size.width, size.height)} fill={PAPER} />
        </Svg>
      ) : null}
      <Txt variant="name" tint={INK}>
        Score sheet
      </Txt>
      {rows.map(({ label, value }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.row}>
          <Txt variant="body" tint={INK} style={styles.label}>
            {label}
          </Txt>
          <Txt variant="name" tint={mix(color.wax, color.lampblack, 0.25)}>
            {value}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: space.xl, transform: [{ rotate: '-0.7deg' }] },
  paper: { position: 'absolute', left: 0, top: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 38, borderBottomWidth: 1, borderBottomColor: mix(PAPER, color.lanternDeep, 0.42) },
  label: { flex: 1 },
});
