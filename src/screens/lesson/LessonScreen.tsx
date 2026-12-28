import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { juice } from '../../audio';
import { cheer } from '../../coach';
import { Beneath, Button, ComboStamp, Embers, Screen, Sheet, StepPlayer, comboStage, mix, useAwake, useBackButton, type PlayableStep } from '../../components';
import { loadLesson } from '../../data/lessons';
import type { LessonScreenProps } from '../../navigation/types';
import { useCalm, useProgress } from '../../progression';
import { MAX_WIDTH, Txt, WORLDS, color, space } from '../../theme';
import type { Lesson, LessonStep } from '../../types/lesson';
import { FeedbackSheet, type Feedback } from './FeedbackSheet';
import { HeartChoices, HeartClock, NoHearts } from './NoHearts';
import { StoryView } from './StoryView';
import { TopBar } from './TopBar';
import { Uncarved } from './Uncarved';

/** What to do next, in a word or two, so a mistake never reads as a verdict on the player. */
const LOOK_AGAIN: Record<PlayableStep['type'], string> = {
  puzzle: 'Not that move',
  tap: 'Look again',
  quiz: 'Not that one',
  collect: 'From the top',
  duel: 'Set them up again',
};

export function LessonScreen({ route, navigation }: LessonScreenProps) {
  const { number } = route.params;
  const lesson = useMemo(() => loadLesson(number), [number]);
  const back = () => {
    useProgress.getState().leave();
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Tabs');
  };
  if (!lesson) return <Uncarved number={number} onBack={back} />;
  return (
    <Steps
      lesson={lesson}
      number={number}
      onLeave={back}
      onDoor={() => navigation.replace('Boss', { number })}
      onPractise={(other) => {
        useProgress.getState().leave();
        navigation.replace('Lesson', { number: other });
      }}
    />
  );
}

interface StepsProps {
  lesson: Lesson;
  number: number;
  onLeave: () => void;
  onDoor: () => void;
  onPractise: (lesson: number) => void;
}

function Steps({ lesson, number, onLeave, onDoor, onPractise }: StepsProps) {
  useAwake();
  const calm = useCalm();
  const { width, height } = useWindowDimensions();
  const session = useProgress((s) => s.session);
  const hearts = useProgress((s) => s.hearts);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [resting, setResting] = useState(false);
  const [stamp, setStamp] = useState<{ key: number; multiplier: number } | null>(null);
  const [room, setRoom] = useState(0);
  const missed = useRef(0);
  const door = useRef(onDoor);

  useEffect(() => {
    const game = useProgress.getState();
    game.begin(number);
    const now = useProgress.getState();
    if (now.lessons[number]?.atDoor) door.current();
    else if (now.hearts === 0 && !now.session?.practice) setResting(true);
  }, [number]);

  const step: LessonStep | undefined = lesson.steps[index];
  const practice = session?.practice ?? false;
  const combo = session?.combo ?? 0;
  const theme = WORLDS[lesson.world];
  const stone = mix(mix(color.soot, theme.ruins[0], 0.5), color.lampblack, 0.35);

  /** With nothing left to lose there is nothing to ask. */
  const askToLeave = () => (resting || feedback?.last ? onLeave() : setLeaving(true));
  useBackButton(!leaving, askToLeave);

  const next = () => {
    setFeedback(null);
    missed.current = 0;
    if (index + 1 < lesson.steps.length) {
      setIndex(index + 1);
      return;
    }
    useProgress.getState().reachDoor();
    onDoor();
  };

  const solved = (solvedStep: PlayableStep, info: { firstTry: boolean; hintsUsed: number; text: string }) => {
    const award = useProgress.getState().solve({ difficulty: solvedStep.difficulty, firstTry: info.firstTry, hintsUsed: info.hintsUsed });
    const higher = comboStage(award.combo) > comboStage(combo);
    juice(higher ? 'combo' : 'correct');
    if (higher) setStamp({ key: Date.now(), multiplier: award.multiplier });
    const kind = higher ? 'combo' : info.firstTry ? 'first-try' : missed.current > 1 ? 'after-struggle' : 'correct';
    setFeedback({ good: true, title: cheer(kind, award.combo), text: info.text, xp: award.xp, multiplier: award.multiplier, perch: perch(solvedStep) });
  };

  const mistaken = (missedStep: PlayableStep, text: string) => {
    missed.current += 1;
    const left = useProgress.getState().mistake();
    const last = !practice && left === 0;
    juice('wrong');
    if (!practice) setTimeout(() => juice('heart-lost'), 180);
    setFeedback({ good: false, title: last ? 'That was the last heart' : LOOK_AGAIN[missedStep.type], text, last, perch: perch(missedStep) && !last });
  };

  /** Answers fill the space a quiz leaves under the board, and short phones have none to spare. */
  const perch = (at: PlayableStep) => at.type !== 'quiz' && height >= 740;

  const goOn = () => (feedback?.good ? next() : setFeedback(null));

  const board = Math.min(width, MAX_WIDTH) - space.l * 2;
  const done = index + (feedback?.good ? 1 : 0);

  return (
    <View style={styles.root}>
      <Beneath covered={leaving}>
        <Screen>
          <TopBar progress={done / lesson.steps.length} combo={combo} hearts={hearts} practice={practice} onLeave={askToLeave} />
          <View style={styles.body} onLayout={(event: LayoutChangeEvent) => setRoom(Math.floor(event.nativeEvent.layout.height) - space.m)}>
            {room <= 0 || !session || !step ? null : resting ? (
              <NoHearts room={room} onRefilled={() => setResting(false)} onPractise={onPractise} onLeave={onLeave} />
            ) : (
              <Animated.View key={step.id} entering={calm || index === 0 ? undefined : FadeInRight.duration(200)} style={styles.body}>
                {step.type === 'story' ? (
                  <StoryView step={step} room={room} boardSize={board} heading={index === 0 ? lesson : undefined} onDone={next} />
                ) : (
                  <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.step} keyboardShouldPersistTaps="handled">
                    <StepPlayer
                      step={step}
                      mode="lesson"
                      boardSize={board}
                      room={room}
                      stone={stone}
                      coachAway={feedback?.perch}
                      paused={leaving || feedback?.good === true || feedback?.last === true}
                      reviewing={feedback !== null}
                      onResume={() => setFeedback(null)}
                      onSolved={(info) => solved(step, info)}
                      onMistake={({ text }) => mistaken(step, text)}
                    />
                  </ScrollView>
                )}
              </Animated.View>
            )}
          </View>
        </Screen>
        {resting ? null : <Embers combo={combo} />}
        {stamp ? <ComboStamp key={stamp.key} multiplier={stamp.multiplier} top={height * 0.4} /> : null}
        {feedback ? (
          <FeedbackSheet key={`${step?.id}-${feedback.good}-${feedback.text}`} feedback={feedback} onContinue={goOn}>
            {feedback.last ? (
              <>
                <HeartClock />
                <HeartChoices onRefilled={() => setFeedback(null)} onPractise={onPractise} onLeave={onLeave} />
              </>
            ) : undefined}
          </FeedbackSheet>
        ) : null}
      </Beneath>
      <Sheet open={leaving} onClose={() => setLeaving(false)} label="Leave the lesson?">
        <Txt variant="title">Leave the lesson?</Txt>
        <Txt variant="body" tint={color.boneDim}>
          {index === 0 ? 'Nothing is lost. This square will wait for you.' : 'The next visit starts from the first step again. Lost hearts stay lost.'}
        </Txt>
        <View style={styles.choices}>
          <Button label="Stay" onPress={() => setLeaving(false)} />
          <Button label="Leave" kind="plain" onPress={onLeave} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.lampblack },
  body: { flex: 1 },
  step: { flexGrow: 1 },
  choices: { gap: space.m, marginTop: space.s },
});
