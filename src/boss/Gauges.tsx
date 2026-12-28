/** The numbers of the fight: who has how much health left, how much tea, and how close the next blow is. */
import { memo, useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { juice } from '../audio';
import { Bar, mix, veil } from '../components';
import { useCalm } from '../progression';
import { Icon, MIN_TOUCH, Txt, color, radius, space } from '../theme';
import { EDGE, TOP_ROW } from './layout';

export interface FrontProps {
  height: number;
  /** Everything sits to the right of a boss this wide, instead of around it. */
  beside: number | null;
  plate: ReactNode;
  leave: ReactNode;
  health: ReactNode;
  tea: ReactNode;
}

/** Where the gauges go: around the boss, or next to it when there is hardly any height. */
export function StageFront({ height, beside, plate, leave, health, tea }: FrontProps) {
  if (beside !== null) {
    return (
      <View style={[styles.row, { height, paddingLeft: beside }]}>
        <View style={styles.beside}><View style={styles.row}>{plate}</View><View style={styles.row}>{health}</View></View>
        <View style={styles.touches}><View style={styles.leave}>{leave}</View>{tea}</View>
      </View>
    );
  }
  return (
    <View style={{ height }}>
      <View style={[styles.row, styles.top]}>{leave}{plate}</View>
      <View style={[styles.row, styles.corners]}>{health}{tea}</View>
    </View>
  );
}

/** One notch per round, so it is plain how many hits are still to come. */
export function BossHealth({ name, left, rounds }: { name: string; left: number; rounds: number }) {
  return (
    <View style={styles.plate}>
      <Txt variant="name" numberOfLines={1} style={styles.name}>{name}</Txt>
      <View>
        <Bar value={left / rounds} tint={color.wax} height={14} trail label={`Health of ${name}`} />
        {Array.from({ length: rounds - 1 }, (_, i) => <View key={i} pointerEvents="none" style={[styles.cut, { left: `${((i + 1) / rounds) * 100}%` }]} />)}
      </View>
    </View>
  );
}

const SPLIT = 0.5;

/** The attack building up. The first half is lantern-coloured: that is how long a critical hit is on offer. */
export const WindupBar = memo(function WindupBar({ level }: { level: SharedValue<number> }) {
  const early = useAnimatedStyle(() => ({ transform: [{ scaleX: interpolate(level.get(), [0, SPLIT], [0, 1], 'clamp') }] }));
  const late = useAnimatedStyle(() => ({ transform: [{ scaleX: interpolate(level.get(), [SPLIT, 1], [0, 1], 'clamp') }] }));
  const alarm = useAnimatedStyle(() => ({ opacity: interpolate(level.get(), [0, 0.7, 1], [0.7, 0.8, 1]), transform: [{ scale: interpolate(level.get(), [0.7, 1], [1, 1.25], 'clamp') }] }));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="The attack is building up" style={styles.windup}>
      <Animated.View style={alarm}><Icon name="swords" size={16} color={color.waxBright} strokeWidth={2.4} /></Animated.View>
      <View style={styles.track}>
        <View style={styles.half}><Animated.View style={[styles.fill, { backgroundColor: color.lantern }, early]} /></View>
        <View style={styles.notch} />
        <View style={styles.half}><Animated.View style={[styles.fill, { backgroundColor: color.waxBright }, late]} /></View>
      </View>
    </View>
  );
});

/** The player's own health for this fight. Not hearts: those are never at stake here. */
export const Health = memo(function Health({ value, max, danger }: { value: number; max: number; /** The next blow would be the last. */ danger: boolean }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Your health: ${value} of ${max}`} style={styles.health}>
      <Icon name="shield" size={18} color={danger ? color.waxBright : color.bone} filled={false} strokeWidth={2.4} />
      <View style={styles.pips}>{Array.from({ length: max }, (_, i) => <Pip key={i} full={i < value} danger={danger} />)}</View>
    </View>
  );
});

function Pip({ full, danger }: { full: boolean; danger: boolean }) {
  const calm = useCalm();
  const burn = useSharedValue(0);
  const was = useRef(full);
  useEffect(() => {
    if (was.current && !full && !calm) burn.set(withSequence(withTiming(1, { duration: 60 }), withDelay(180, withTiming(0, { duration: 420 }))));
    was.current = full;
  }, [full, calm, burn]);
  const burning = useAnimatedStyle(() => ({ opacity: burn.get(), transform: [{ scaleY: 1 + burn.get() * 0.7 }] }));
  return (
    <View style={[styles.pip, full ? { backgroundColor: danger ? color.waxBright : color.bone, borderColor: danger ? color.waxBright : color.bone } : null]}>
      <Animated.View style={[styles.burn, burning]} />
    </View>
  );
}

export interface TeaProps {
  left: number;
  heals: number;
  disabled: boolean;
  onDrink: () => void;
}

export function Tea({ left, heals, disabled, onDrink }: TeaProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Tea, ${left} left. Heals ${heals}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onDrink}
      onPressIn={() => juice('tap')}
      style={({ pressed }) => [styles.tea, disabled ? styles.cold : null, pressed ? styles.lifted : null]}
    >
      <Icon name="coffee" size={22} color={disabled ? color.boneDim : color.lampblack} strokeWidth={2.4} />
      <Txt variant="label" tint={disabled ? color.boneDim : color.lampblack} maxFontSizeMultiplier={1.1}>{left}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { height: TOP_ROW, paddingRight: space.l },
  corners: { position: 'absolute', left: EDGE, right: EDGE, bottom: 2, justifyContent: 'space-between' },
  beside: { flex: 1, gap: 6 },
  touches: { alignItems: 'flex-end', paddingHorizontal: space.s },
  leave: { marginVertical: -2 },
  plate: { flex: 1, gap: 3, justifyContent: 'center' },
  name: { lineHeight: 25 },
  cut: { position: 'absolute', top: 1, bottom: 1, width: 2, marginLeft: -1, backgroundColor: veil(color.lampblack, 0.75) },
  windup: { flexDirection: 'row', alignItems: 'center', gap: space.s, height: 18 },
  track: { flex: 1, flexDirection: 'row', height: 9, borderRadius: radius.round, overflow: 'hidden', backgroundColor: mix(color.lampblack, '#000000', 0.35), borderWidth: 1, borderColor: color.hairline },
  half: { flex: 1, overflow: 'hidden' },
  fill: { flex: 1, transformOrigin: 'left' },
  notch: { width: 2, backgroundColor: color.bone },
  health: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 8, borderRadius: radius.round, backgroundColor: veil(color.lampblack, 0.72) },
  pips: { flexDirection: 'row', gap: 3 },
  pip: { width: 13, height: 15, borderRadius: 3, borderWidth: 1.5, borderColor: color.hairline, backgroundColor: mix(color.lampblack, '#000000', 0.35) },
  burn: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2, borderRadius: 4, backgroundColor: color.waxBright },
  tea: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minWidth: 62, height: MIN_TOUCH, paddingHorizontal: 10,
    borderRadius: radius.m, backgroundColor: color.verdigris, borderBottomWidth: 4, borderBottomColor: color.verdigrisDeep,
  },
  cold: { backgroundColor: veil(color.soot, 0.86), borderBottomColor: color.hairline },
  lifted: { transform: [{ translateY: 3 }], borderBottomWidth: 1 },
});
