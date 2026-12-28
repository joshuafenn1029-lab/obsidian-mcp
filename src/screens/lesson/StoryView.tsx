import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Portrait, Speech } from '../../coach';
import { Button } from '../../components';
import { ChessBoard } from '../../components/board';
import { useCalm } from '../../progression';
import { Txt, color, space } from '../../theme';
import type { StoryStep } from '../../types/lesson';

const SMALLEST_BOARD = 232;

export interface StoryViewProps {
  step: StoryStep;
  room: number;
  boardSize: number;
  /** The lesson's title page, on its first step. */
  heading?: { title: string; subtitle: string };
  onDone: () => void;
}

/** A conversation, one bubble at a time, with an optional board to point at. */
export function StoryView({ step, room, boardSize, heading, onDone }: StoryViewProps) {
  const calm = useCalm();
  const [at, setAt] = useState(0);
  const talk = useRef(0);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const line = step.lines[at];
  const scene = step.board;
  const size = Math.floor(Math.max(SMALLEST_BOARD, Math.min(boardSize, room * 0.46)) / 8) * 8;
  const figure = Math.min(240, room * 0.3);
  // With enough floor left over, whoever is talking stands on it instead of peeking out beside the bubble.
  const standing = !scene || room - size - (heading ? 80 : 0) > 72 + figure + 170;

  /** Shows the whole of the newest bubble, or its beginning when it is taller than the space for it. */
  const follow = ({ y, height }: { y: number; height: number }) => {
    const end = y + height + (standing ? figure + space.m : 0) + space.s;
    scroller.current?.scrollTo({ y: Math.max(0, height > talk.current ? y : end - talk.current), animated: !calm && at > 0 });
  };

  const next = () => (at + 1 < step.lines.length ? setAt(at + 1) : onDone());
  if (!line) return null;

  return (
    <View style={[styles.page, { height: room }]}>
      {heading ? (
        <Animated.View entering={calm ? undefined : FadeIn.duration(500)}>
          <Txt variant="title">{heading.title}</Txt>
          {room > 600 || !scene ? (
            <Txt variant="story" tint={color.boneDim}>
              {heading.subtitle}
            </Txt>
          ) : null}
        </Animated.View>
      ) : null}
      {scene ? (
        <View style={styles.board}>
          <ChessBoard fen={scene.fen} size={size} mode="view" orientation={scene.orientation} marks={scene.marks} arrows={scene.arrows} />
        </View>
      ) : null}
      <ScrollView
        ref={scroller}
        onLayout={(event) => (talk.current = event.nativeEvent.layout.height)}
        style={styles.talk}
        contentContainerStyle={styles.lines}
        showsVerticalScrollIndicator={false}
      >
        {step.lines.slice(0, at + 1).map((said, i) => (
          <View key={i} style={i < at ? styles.earlier : null} onLayout={i === at ? (event) => follow(event.nativeEvent.layout) : undefined}>
            <Speech text={said.text} who={said.speaker} mood={said.mood} typed={i === at} portrait={!standing} />
          </View>
        ))}
        {standing ? (
          <View style={styles.figure} pointerEvents="none">
            <Portrait key={line.speaker} who={line.speaker} mood={line.mood} size={figure} talking />
          </View>
        ) : null}
      </ScrollView>
      <Button label="Continue" onPress={next} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.m },
  board: { alignSelf: 'center' },
  talk: { flex: 1 },
  lines: { flexGrow: 1, justifyContent: 'flex-end', gap: space.m, paddingVertical: space.s },
  earlier: { opacity: 0.5 },
  figure: { alignItems: 'flex-start', marginTop: space.s },
});
