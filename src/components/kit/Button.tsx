import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { juice } from '../../audio';
import { Icon, MIN_TOUCH, Txt, color, radius, space, type IconName } from '../../theme';
import { mix, veil } from './ink';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** 'main' is lantern (one per screen), 'plain' is ash, 'danger' is wax, 'good' is verdigris, 'bare' has no slab. */
  kind?: 'main' | 'plain' | 'danger' | 'good' | 'bare';
  icon?: IconName;
  disabled?: boolean;
  /** Fills the row. Default true, except for 'bare'. */
  wide?: boolean;
  /** Read by screen readers instead of the label. */
  hint?: string;
  /** Lower, for rows that share the screen with a board. Still a full touch target. */
  small?: boolean;
  /** Leaves out the tap sound, for actions that make their own. */
  quiet?: boolean;
}

const LIP = 5;
const SINK = 4;

type Slab = Exclude<NonNullable<ButtonProps['kind']>, 'bare'>;

const SKINS: Record<Slab, { face: string; lip: string; ink: string; line: string }> = {
  main: { face: color.lantern, lip: color.lanternDeep, ink: color.lampblack, line: veil(color.lanternDeep, 0.55) },
  plain: { face: mix(color.ash, color.hairline, 0.22), lip: mix(color.hairline, color.lampblack, 0.35), ink: color.bone, line: veil(color.hairline, 0.9) },
  danger: { face: color.wax, lip: color.waxDeep, ink: '#FFFFFF', line: veil(color.waxDeep, 0.85) },
  good: { face: color.verdigris, lip: color.verdigrisDeep, ink: color.lampblack, line: veil(color.verdigrisDeep, 0.6) },
};

/** A slab with a lip. It sinks the moment a finger lands on it. */
export function Button({ label, onPress, kind = 'main', icon, disabled = false, wide = kind !== 'bare', hint, small = false, quiet = false }: ButtonProps) {
  const sunk = useSharedValue(0);
  const sinking = useAnimatedStyle(() => ({ transform: [{ translateY: sunk.get() * SINK }] }));
  const touch = {
    onPress,
    disabled,
    accessibilityRole: 'button',
    accessibilityLabel: hint ?? label,
    accessibilityState: { disabled },
    onPressIn: () => {
      sunk.set(1);
      if (!quiet) juice('tap');
    },
    onPressOut: () => sunk.set(withTiming(0, { duration: 130 })),
  } as const;

  if (kind === 'bare') {
    return (
      <Pressable {...touch} style={({ pressed }) => [styles.bare, wide && styles.wide, { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 }]}>
        {icon ? <Icon name={icon} size={20} color={color.moon} /> : null}
        <Txt variant="label" tint={color.moon} center style={styles.text}>
          {label}
        </Txt>
      </Pressable>
    );
  }

  const skin = SKINS[kind];
  const face = disabled ? mix(color.soot, color.ash, 0.45) : skin.face;
  const ink = disabled ? color.boneDim : skin.ink;
  return (
    <Pressable {...touch} style={wide ? styles.wide : styles.hug}>
      <View style={[styles.lip, { backgroundColor: disabled ? color.lampblack : skin.lip }]}>
        <Animated.View style={[styles.face, small && styles.low, { backgroundColor: face }, sinking]}>
          <View pointerEvents="none" style={[styles.plate, { borderColor: disabled ? veil(color.hairline, 0.6) : skin.line }]} />
          {icon ? <Icon name={icon} size={small ? 18 : 21} color={ink} strokeWidth={2.4} /> : null}
          <Txt variant="label" tint={ink} center style={styles.text}>
            {label}
          </Txt>
        </Animated.View>
      </View>
    </Pressable>
  );
}

export interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  tint?: string;
  disabled?: boolean;
  /** Sits on a small dark coin instead of nothing, for use over scenery. */
  coin?: boolean;
}

/** A round icon-only button with a full-size touch target. */
export function IconButton({ icon, label, onPress, tint = color.boneDim, disabled = false, coin = false }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => juice('tap')}
      style={({ pressed }) => [styles.round, coin && styles.coin, pressed && styles.held, disabled && { opacity: 0.4 }]}
    >
      <Icon name={icon} size={24} color={tint} strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wide: { alignSelf: 'stretch' },
  hug: { alignSelf: 'center' },
  lip: { borderRadius: radius.m, paddingBottom: LIP },
  face: {
    minHeight: 51,
    borderRadius: radius.m,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
  },
  low: { minHeight: 41, paddingVertical: space.s, paddingHorizontal: space.l },
  plate: { position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderRadius: radius.s + 1, borderWidth: 1 },
  text: { flexShrink: 1 },
  bare: {
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: space.s,
    paddingHorizontal: space.m,
  },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  coin: { backgroundColor: veil(color.soot, 0.92), borderWidth: 1, borderColor: color.hairline },
  held: { backgroundColor: color.ash },
});
