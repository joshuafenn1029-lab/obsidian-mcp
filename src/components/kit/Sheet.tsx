import { useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useCalm } from '../../progression';
import { MAX_WIDTH, color, radius, space } from '../../theme';
import { veil } from './ink';
import { COVER } from './layout';
import { useBackButton } from './usePhone';

export type SheetProps = PropsWithChildren<{
  open: boolean;
  /** Tapping outside, pulling it down, or the phone's back button. */
  onClose: () => void;
  /** Says what this is to a screen reader. */
  label: string;
  /** Off when a tab bar below already keeps clear of the edge. */
  bottomInset?: boolean;
}>;

/** Pulled this far, or flicked this fast, it lets go. */
const FAR = 80;
const FAST = 700;

/** Slides up from the bottom, over a dimmed screen. */
export function Sheet({ open, ...rest }: SheetProps) {
  useBackButton(open, rest.onClose);
  return open ? <OpenSheet {...rest} /> : null;
}

function OpenSheet({ onClose, label, bottomInset = true, children }: Omit<SheetProps, 'open'>) {
  const insets = useSafeAreaInsets();
  const calm = useCalm();
  const pulled = useSharedValue(0);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  const config = useMemo<PanGestureConfig>(() => {
    const letGo = () => close.current();
    return {
      onUpdate: (event) => {
        'worklet';
        pulled.set(Math.max(0, event.translationY));
      },
      onDeactivate: (event) => {
        'worklet';
        if (!event.canceled && (event.translationY > FAR || event.velocityY > FAST)) scheduleOnRN(letGo);
        else pulled.set(withTiming(0, { duration: 160 }));
      },
    };
  }, [pulled]);
  const gesture = usePanGesture(config);
  const pulling = useAnimatedStyle(() => ({ transform: [{ translateY: pulled.get() }] }));

  return (
    <View style={styles.cover} accessibilityViewIsModal>
      <Animated.View entering={FadeIn.duration(calm ? 0 : 160)} exiting={FadeOut.duration(calm ? 0 : 140)} style={styles.scrim}>
        <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View entering={calm ? undefined : SlideInDown.duration(240)} exiting={calm ? undefined : SlideOutDown.duration(160)} style={styles.dock} accessibilityLabel={label}>
        <Animated.View style={[styles.sheet, { paddingBottom: space.l + (bottomInset ? insets.bottom : 0) }, pulling]}>
          <GestureDetector gesture={gesture}>
            <View style={styles.grip} collapsable={false}>
              <View style={styles.bar} />
            </View>
          </GestureDetector>
          {children}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** What lies under a sheet. While it is covered, screen readers stay out of it. */
export function Beneath({ covered, children }: PropsWithChildren<{ covered: boolean }>) {
  return (
    <View style={styles.beneath} aria-hidden={covered}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  beneath: { flex: 1 },
  cover: { ...COVER, zIndex: 40, justifyContent: 'flex-end' },
  scrim: { ...COVER, backgroundColor: veil(color.lampblack, 0.66) },
  fill: { flex: 1 },
  dock: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  sheet: {
    backgroundColor: color.soot,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: color.hairline,
    paddingHorizontal: space.xl,
    gap: space.m,
  },
  grip: { height: 34, marginHorizontal: -space.xl, marginBottom: -space.m, alignItems: 'center', paddingTop: 10 },
  bar: { width: 44, height: 4, borderRadius: 2, backgroundColor: color.hairline },
});
