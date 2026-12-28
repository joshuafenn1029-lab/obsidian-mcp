import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Bar, ComboMeter, Hearts, IconButton } from '../../components';
import { Txt, color, space } from '../../theme';

export interface TopBarProps {
  /** Steps finished, 0 to 1. */
  progress: number;
  combo: number;
  hearts: number;
  practice: boolean;
  onLeave: () => void;
}

export function TopBar({ progress, combo, hearts, practice, onLeave }: TopBarProps) {
  const { width } = useWindowDimensions();
  return (
    <View style={styles.bar}>
      <View style={styles.close}>
        <IconButton icon="x" label="Leave the lesson" onPress={onLeave} />
      </View>
      <View style={styles.progress}>
        <Bar value={progress} height={12} label="Lesson progress" />
      </View>
      <ComboMeter combo={combo} />
      {practice ? (
        <Txt variant="small" tint={color.boneDim}>
          Practice
        </Txt>
      ) : (
        <Hearts count={hearts} size={width < 380 ? 16 : 19} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.m, height: 56 },
  close: { marginLeft: -12, marginRight: -space.s },
  progress: { flex: 1 },
});
