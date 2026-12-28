import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Portrait, Speech, remark } from '../../coach';
import { Button, HeartCount, clockText, useHearts } from '../../components';
import { Campfire } from '../../components/scenery/Campfire';
import { lessonMeta } from '../../data/curriculum';
import { HEARTS_PRICE, useProgress } from '../../progression';
import { Txt, color, space } from '../../theme';
import type { LessonRecord } from '../../types/progress';

/** The finished lesson with the most left to win: fewest stars first, then the latest. */
export function bestPractice(lessons: Record<number, LessonRecord>): number | null {
  const done = Object.entries(lessons)
    .map(([number, record]) => ({ number: Number(number), stars: record.stars }))
    .filter(({ number, stars }) => number > 0 && stars > 0)
    .sort((a, b) => a.stars - b.stars || b.number - a.number);
  return done[0]?.number ?? null;
}

export interface HeartChoicesProps {
  /** Hearts are back, bought or grown. */
  onRefilled: () => void;
  onPractise: (lesson: number) => void;
  onLeave?: () => void;
}

/** Buy, practise or go. The best one the player can afford is the bright one. */
export function HeartChoices({ onRefilled, onPractise, onLeave }: HeartChoicesProps) {
  const tempi = useProgress((s) => s.tempi);
  const lessons = useProgress((s) => s.lessons);
  const buyHearts = useProgress((s) => s.buyHearts);
  const { hearts } = useHearts();
  const practice = bestPractice(lessons);
  const rich = tempi >= HEARTS_PRICE;
  return (
    <View style={styles.choices}>
      {hearts > 0 ? (
        <Button label="Carry on" onPress={onRefilled} />
      ) : (
        <Button
          label={rich ? `Refill for ${HEARTS_PRICE} tempi` : `Refill costs ${HEARTS_PRICE} tempi, you have ${tempi}`}
          icon="tempi"
          disabled={!rich}
          onPress={() => {
            if (buyHearts()) onRefilled();
          }}
        />
      )}
      {practice === null ? null : (
        <Button
          kind={rich || hearts > 0 ? 'plain' : 'main'}
          icon="rotate-ccw"
          label={`Practise square ${practice} for a heart`}
          hint={`Practise ${lessonMeta(practice)?.title ?? `square ${practice}`} and win back one heart`}
          onPress={() => onPractise(practice)}
        />
      )}
      {onLeave ? <Button kind="bare" label="Back to the climb" onPress={onLeave} /> : null}
    </View>
  );
}

/** How many there are, and the wait for the next. */
export function HeartClock() {
  const { hearts, nextIn } = useHearts();
  return (
    <View style={styles.clock}>
      <HeartCount count={hearts} />
      {nextIn === null ? null : <Txt variant="body" tint={color.boneDim}>{`Next heart in ${clockText(nextIn)}`}</Txt>}
    </View>
  );
}

/** Arriving at a lesson with no hearts. Nobody is told off, and there is always something to do next. */
export function NoHearts({ room, ...choices }: HeartChoicesProps & { room: number }) {
  const { hearts } = useHearts();
  const [comfort] = useState(() => remark('no-hearts'));
  const seat = Math.min(176, room * 0.25);
  return (
    <ScrollView style={styles.wide} contentContainerStyle={[styles.page, { minHeight: room }]} showsVerticalScrollIndicator={false}>
      <View style={styles.top}>
        <Txt variant="title">{hearts > 0 ? 'A heart is back' : 'Out of hearts'}</Txt>
        <HeartClock />
      </View>
      <View style={styles.scene}>
        <Speech text={comfort} who="coach" mood="sad" portrait={false} />
        <View style={styles.hearth}>
          <Portrait who="coach" mood={hearts > 0 ? 'happy' : 'sad'} size={seat} />
          <Campfire width={seat * 0.92} />
        </View>
      </View>
      <HeartChoices {...choices} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  /** Up to the edges of the screen, so the firelight is not cut off by a margin. */
  wide: { marginHorizontal: -space.l },
  page: { justifyContent: 'space-between', gap: space.l, paddingTop: space.m, paddingHorizontal: space.l },
  top: { gap: space.s },
  clock: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  scene: { gap: space.l },
  hearth: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  choices: { gap: space.m },
});
