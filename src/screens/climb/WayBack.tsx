import { memo, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '../../components';
import { useCalm } from '../../progression';
import { space } from '../../theme';

type Side = 'above' | 'below' | null;

/** Appears once the player's own square has left the screen, and points to where it went. */
export const WayBack = memo(function WayBack({
  scroll,
  square,
  head,
  screen,
  hud,
  onPress,
}: {
  scroll: SharedValue<number>;
  square: number;
  /** How far the figure reaches above its square. */ head: number;
  screen: number;
  hud: number;
  onPress: () => void;
}) {
  const calm = useCalm();
  const [side, setSide] = useState<Side>(null);
  useAnimatedReaction(
    (): Side => (square < scroll.get() + hud + 16 ? 'above' : square - head > scroll.get() + screen ? 'below' : null),
    (now, before) => {
      if (now !== before) scheduleOnRN(setSide, now);
    },
  );
  if (!side) return null;
  return (
    <Animated.View entering={calm ? undefined : FadeIn.duration(160)} exiting={calm ? undefined : FadeOut.duration(120)} style={styles.back} pointerEvents="box-none">
      <Button label="Your square" hint="Back to your square" icon={side === 'above' ? 'chevron-up' : 'chevron-down'} kind="plain" small wide={false} onPress={onPress} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({ back: { position: 'absolute', bottom: space.l, left: 0, right: 0, alignItems: 'center', zIndex: 15 } });
