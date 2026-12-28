import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_WIDTH, color, space } from '../../theme';
import type { WorldId } from '../../types/lesson';
import { Backdrop, type Shade } from '../scenery/Backdrop';

export type ScreenProps = PropsWithChildren<{
  world?: WorldId;
  /** Which parts of the scenery step back for the words on top of it. */
  shade?: Shade;
  /** Side margins. Default true. */
  padded?: boolean;
  /** Children may use the whole width, for pages that scroll. */
  wide?: boolean;
  /** False when a tab bar below already keeps clear of the edge. */
  bottomInset?: boolean;
}>;

/** Safe-area column at most MAX_WIDTH wide, on top of a Backdrop. */
export function Screen({ children, world, shade, padded = true, wide = false, bottomInset = true }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      {world ? <Backdrop world={world} shade={shade} /> : null}
      <View
        style={[
          styles.column,
          wide ? null : styles.narrow,
          {
            paddingTop: insets.top,
            paddingBottom: bottomInset ? insets.bottom : 0,
            paddingLeft: insets.left + (padded && !wide ? space.l : 0),
            paddingRight: insets.right + (padded && !wide ? space.l : 0),
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.lampblack, overflow: 'hidden' },
  column: { flex: 1, width: '100%', alignSelf: 'center' },
  narrow: { maxWidth: MAX_WIDTH },
});
