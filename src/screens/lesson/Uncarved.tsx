import { StyleSheet, View } from 'react-native';
import { Portrait, Speech } from '../../coach';
import { Button, Screen } from '../../components';
import { lessonMeta } from '../../data/curriculum';
import { Txt, color, space, worldOfLesson } from '../../theme';

/** A square whose lesson has not been written yet. */
export function Uncarved({ number, onBack }: { number: number; onBack: () => void }) {
  const meta = lessonMeta(number);
  return (
    <Screen world={worldOfLesson(Math.max(1, number))} shade="page">
      <View style={styles.page}>
        <View style={styles.words}>
          <Txt variant="title">{meta?.title ?? 'A blank square'}</Txt>
          <Txt variant="story" tint={color.boneDim}>
            The stone here is still smooth. Somebody has left a chisel, half a sandwich, and a note that says "back soon".
          </Txt>
        </View>
        <View style={styles.scene}>
          <Speech text="This square has no lesson yet. I would teach it myself, but they took my chalk away." who="coach" mood="thinking" portrait={false} />
          <Portrait who="coach" mood="thinking" size={180} />
        </View>
        <Button label="Back to the climb" onPress={onBack} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'space-between', paddingVertical: space.xl },
  words: { gap: space.s },
  scene: { gap: space.m },
});
