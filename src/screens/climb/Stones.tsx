import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { LAST_LESSON } from '../../data/curriculum';
import { MAX_WIDTH, Txt, WORLDS, WORLD_ORDER, space } from '../../theme';
import type { LessonRecord } from '../../types/progress';
import { Flight, PER_FLIGHT, flightBox } from './Flight';
import type { Climb } from './path';
import { useAround } from './useAround';

/** From the top down, so that what is nearer is drawn over what is farther. */
const FLIGHTS = Array.from({ length: LAST_LESSON / PER_FLIGHT }, (_, i) => LAST_LESSON / PER_FLIGHT - 1 - i);

export interface StonesProps {
  climb: Climb;
  scroll: SharedValue<number>;
  start: number;
  screen: number;
  lessons: Record<number, LessonRecord>;
  /** The square he is seen on. */
  seen: number;
  /** He is back from a win that the map has not shown yet: his square stays dark for a moment longer. */
  dim: boolean;
  calm: boolean;
  onPress: (lesson: number) => void;
}

/** The path itself: only the flights near the screen, and the name of each region where it begins. */
export const Stones = memo(function Stones({ climb, scroll, start, screen, lessons, seen, dim, calm, onPress }: StonesProps) {
  const around = useAround(scroll, start);
  const left = (climb.width - Math.min(climb.width, MAX_WIDTH)) / 2 + space.l;
  const near = (top: number, height: number) => top < around + screen * 1.35 && top + height > around - screen * 0.35;
  const starsOf = (flight: number) =>
    Array.from({ length: PER_FLIGHT }, (_, i) => {
      const lesson = flight * PER_FLIGHT + i + 1;
      return dim && lesson === seen ? 0 : (lessons[lesson]?.stars ?? 0);
    }).join('');

  return (
    <>
      {WORLD_ORDER.map((id, i) => {
        const top = climb.spots[i * 25]!.y + climb.flat / 2 + climb.tile * (i === 0 ? 0.98 : 0.92);
        return near(top, 70) ? (
          <View key={id} style={[styles.region, { top, left }]}>
            <Txt variant="title">{WORLDS[id].region}</Txt>
            <Txt variant="story">{WORLDS[id].hour}</Txt>
          </View>
        ) : null;
      })}
      {FLIGHTS.map((index) => {
        const box = flightBox(climb, index);
        return near(box.top, box.height) ? <Flight key={index} climb={climb} index={index} current={seen} stars={starsOf(index)} calm={calm} onPress={onPress} /> : null;
      })}
    </>
  );
});

const styles = StyleSheet.create({ region: { position: 'absolute' } });
