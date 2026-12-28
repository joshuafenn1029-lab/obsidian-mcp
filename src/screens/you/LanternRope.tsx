import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Glow, mix } from '../../components';
import { Icon, color } from '../../theme';

const WEEK = 7;

/** Seven lanterns on a rope. A new week starts the rope again. */
export function LanternRope({ nights, best, width }: { nights: number; best: number; width: number }) {
  const lit = nights === 0 ? 0 : ((nights - 1) % WEEK) + 1;
  const sag = 26;
  const gap = width / WEEK;
  const dip = (x: number) => 6 + sag * (1 - ((x / width) * 2 - 1) ** 2);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={nights === 0 ? 'The lantern is out' : `Lantern kept for ${nights} ${nights === 1 ? 'night' : 'nights'} in a row. The longest was ${best}`}
      style={{ width, height: 84 }}
    >
      <Svg width={width} height={40} style={styles.free}>
        <Path d={`M0 6Q${width / 2} ${6 + sag * 2} ${width} 6`} stroke={mix(color.lanternDeep, color.lampblack, 0.35)} strokeWidth={2.6} fill="none" />
      </Svg>
      {Array.from({ length: WEEK }, (_, i) => {
        const x = gap * (i + 0.5);
        const on = i < lit;
        return (
          <View key={i} style={[styles.free, { left: x - 18, top: dip(x) - 4, width: 36, height: 44, alignItems: 'center' }]}>
            {on ? <Glow width={78} tint={color.lantern} strength={0.55} style={{ position: 'absolute', left: -21, top: -14 }} /> : null}
            <Icon name="lantern" size={36} color={on ? color.lantern : color.hairline} filled={on} strokeWidth={1.7} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ free: { position: 'absolute' } });
