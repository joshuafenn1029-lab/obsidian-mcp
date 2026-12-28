import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { juice } from '../../audio';
import { useCalm } from '../../progression';
import { Icon, MIN_TOUCH, Txt, color, space, type IconName } from '../../theme';
import { mix } from './ink';

export interface SwitchRowProps {
  icon: IconName;
  label: string;
  note: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

const TRAVEL = 24;

/** A setting: the whole row is the switch. */
export function SwitchRow({ icon, label, note, on, onChange }: SwitchRowProps) {
  const calm = useCalm();
  const slid = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    slid.set(calm ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 140 }));
  }, [on, calm, slid]);
  const sliding = useAnimatedStyle(() => ({ transform: [{ translateX: slid.get() * TRAVEL }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={`${label}. ${note}`}
      onPressIn={() => juice('tap')}
      onPress={() => onChange(!on)}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
    >
      <Icon name={icon} size={22} color={on ? color.bone : color.boneDim} />
      <View style={styles.words}>
        <Txt variant="label">{label}</Txt>
        <Txt variant="small" tint={color.boneDim}>
          {note}
        </Txt>
      </View>
      <View style={[styles.track, { backgroundColor: on ? color.verdigrisDeep : mix(color.lampblack, '#000000', 0.3), borderColor: on ? color.verdigris : color.hairline }]}>
        <Animated.View style={[styles.knob, { backgroundColor: on ? color.verdigrisBright : color.boneDim }, sliding]}>
          <Icon name={on ? 'check' : 'x'} size={14} strokeWidth={3.4} color={color.lampblack} />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: MIN_TOUCH + 12, paddingVertical: space.s },
  words: { flex: 1 },
  track: { width: 56, height: 32, borderRadius: 16, borderWidth: 1.5, padding: 2.5, justifyContent: 'center' },
  knob: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
