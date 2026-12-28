import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { juice } from '../../audio';
import { Bar, HeartCount, clockText, minutesText, mix, useHearts } from '../../components';
import { levelFor, useProgress } from '../../progression';
import { Icon, MAX_WIDTH, MIN_TOUCH, Txt, color, space, type IconName } from '../../theme';

export const HUD_HEIGHT = 100;

export interface HudProps {
  /** XP earned elsewhere is only counted once the player is looking. */
  focused: boolean;
  onHearts: () => void;
  onLantern: () => void;
  onTempi: () => void;
}

/** Hearts, nights, tempi and level, on a dark plate over the scenery. */
export const Hud = memo(function Hud({ focused, onHearts, onLantern, onTempi }: HudProps) {
  const insets = useSafeAreaInsets();
  const nights = useProgress((s) => s.streak.nights);
  const tempi = useProgress((s) => s.tempi);
  const xp = useProgress((s) => s.xp);
  const { hearts, nextIn } = useHearts();
  const [counted, setCounted] = useState(xp);

  useEffect(() => {
    if (!focused || counted === xp) return;
    const timer = setTimeout(() => setCounted(xp), 500);
    return () => clearTimeout(timer);
  }, [focused, xp, counted]);

  const { level, title, into, needed } = levelFor(counted);
  return (
    <View style={[styles.plate, { paddingTop: insets.top + 4 }]}>
      <View style={styles.column}>
        <View style={styles.counters}>
          <Pressable
            onPress={onHearts}
            onPressIn={() => juice('tap')}
            style={({ pressed }) => [styles.counter, pressed && styles.held]}
            accessibilityRole="button"
            accessibilityLabel={`${hearts} hearts${nextIn === null ? '' : `, next one in ${minutesText(nextIn)}`}`}
          >
            <HeartCount count={hearts} size={23} />
            {nextIn === null ? null : (
              <Txt variant="small" tint={color.boneDim} style={styles.time}>
                {clockText(nextIn)}
              </Txt>
            )}
          </Pressable>
          <Counter
            icon="lantern"
            value={nights}
            tint={nights > 0 ? color.lantern : color.boneDim}
            lit={nights > 0}
            label={`Lantern kept for ${nights} ${nights === 1 ? 'night' : 'nights'}`}
            onPress={onLantern}
          />
          <Counter icon="tempi" value={tempi} tint={color.lanternGlow} label={`${tempi} tempi`} onPress={onTempi} />
        </View>
        <View style={styles.level} accessible accessibilityLabel={`Level ${level}, ${title}. ${into} of ${needed} XP to the next level`}>
          <View style={styles.stone}>
            <View style={styles.diamond} />
            <Txt variant="label" tint={color.lanternGlow} maxFontSizeMultiplier={1.1}>
              {level}
            </Txt>
          </View>
          <View style={styles.xp}>
            <View style={styles.names}>
              <Txt variant="small" tint={color.bone} numberOfLines={1} style={styles.title}>
                {title}
              </Txt>
              <Txt variant="small" tint={color.boneDim}>{`${into} / ${needed} XP`}</Txt>
            </View>
            <Bar value={into / needed} height={8} label="XP to the next level" />
          </View>
        </View>
      </View>
    </View>
  );
});

function Counter({ icon, value, tint, label, lit = false, onPress }: { icon: IconName; value: number; tint: string; label: string; lit?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} onPressIn={() => juice('tap')} style={({ pressed }) => [styles.counter, pressed && styles.held]} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={23} color={tint} filled={lit} />
      <Txt variant="label">{value.toLocaleString('en-GB')}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  plate: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, backgroundColor: mix(color.soot, color.lampblack, 0.45), borderBottomWidth: 1, borderBottomColor: color.hairline },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.l, paddingBottom: space.m },
  counters: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -space.s },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: MIN_TOUCH, minWidth: MIN_TOUCH, paddingHorizontal: space.s, borderRadius: 8 },
  held: { backgroundColor: color.ash },
  time: { marginLeft: 2 },
  level: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  stone: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  diamond: { position: 'absolute', width: 26, height: 26, borderWidth: 1.5, borderColor: color.lanternDeep, backgroundColor: color.ash, transform: [{ rotate: '45deg' }] },
  xp: { flex: 1, gap: 3 },
  names: { flexDirection: 'row', justifyContent: 'space-between', gap: space.s },
  title: { flexShrink: 1 },
});
