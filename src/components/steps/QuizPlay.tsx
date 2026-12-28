import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { juice } from '../../audio';
import { useCalm } from '../../progression';
import { Icon, MIN_TOUCH, Txt, color, radius, space } from '../../theme';
import type { QuizStep } from '../../types/lesson';
import { ChessBoard } from '../board';
import { mix } from '../kit/ink';
import { sideToMove } from './PuzzlePlay';
import { StepFrame } from './StepFrame';
import type { PlayProps } from './types';
import { useAttempt } from './useAttempt';

/** Pick an answer. A wrong one is crossed out and the rest stay open. */
export function QuizPlay({ step, mode, boardSize, room, stone, coachAway, showLegal, chalk, paused = false, reviewing = false, onResume, onMistake, onSolved }: PlayProps<'quiz'>) {
  const attempt = useAttempt(step, { mode, chalk, onMistake, onSolved });
  const [crossed, setCrossed] = useState<number[]>([]);
  const scene = step.board;
  const tight = mode === 'boss';
  const pairs = step.options.length > 2 && step.options.every((option) => option.text.length <= 17);

  const choose = (index: number) => {
    const option = step.options[index];
    if (!option || paused || attempt.solved || crossed.includes(index)) return;
    onResume?.();
    if (option.correct) {
      attempt.solve();
      return;
    }
    setCrossed([...crossed, index]);
    attempt.fail(option.reply);
  };

  return (
    <StepFrame
      attempt={attempt}
      mode={mode}
      boardSize={boardSize}
      room={room}
      stone={stone}
      coachAway={coachAway}
      prompt={step.prompt}
      mood={attempt.solved ? 'excited' : reviewing || paused ? 'smug' : 'thinking'}
      board={
        scene &&
        ((size) => (
          <ChessBoard fen={scene.fen} size={size} mode="view" orientation={scene.orientation ?? sideToMove(scene.fen)} marks={scene.marks} arrows={scene.arrows} showLegal={showLegal} />
        ))
      }
      middle={
        <View style={[styles.options, tight && styles.tightOptions, pairs ? styles.pairs : null]}>
          {step.options.map((option, i) => (
            <Option
              key={option.text}
              option={option}
              half={pairs}
              tight={tight}
              state={attempt.solved && option.correct ? 'right' : crossed.includes(i) ? 'wrong' : 'open'}
              locked={paused || attempt.solved}
              onPress={() => choose(i)}
            />
          ))}
        </View>
      }
    />
  );
}

interface OptionProps {
  option: QuizStep['options'][number];
  half: boolean;
  /** In a fight: as low as a finger allows. Two lines of text still get the height they need. */
  tight: boolean;
  state: 'open' | 'right' | 'wrong';
  locked: boolean;
  onPress: () => void;
}

function Option({ option, half, tight, state, locked, onPress }: OptionProps) {
  const calm = useCalm();
  const shove = useSharedValue(0);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateX: shove.get() }] }));
  const press = () => {
    if (!option.correct && !calm) {
      shove.set(withSequence(withTiming(-7, { duration: 45 }), withTiming(7, { duration: 70 }), withTiming(-4, { duration: 60 }), withTiming(0, { duration: 60 })));
    }
    onPress();
  };
  const tint = state === 'right' ? color.lampblack : state === 'wrong' ? color.boneDim : color.bone;
  return (
    <Animated.View style={[half ? styles.half : null, moving]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={state === 'open' ? option.text : `${option.text}, ${state}`}
        accessibilityState={{ disabled: locked || state !== 'open' }}
        disabled={locked || state !== 'open'}
        onPressIn={() => juice('tap')}
        onPress={press}
        style={({ pressed }) => [styles.option, tight && styles.tight, state === 'right' && styles.right, state === 'wrong' && styles.wrong, pressed && styles.pressed]}
      >
        <Txt variant="label" tint={tint} style={[styles.text, state === 'wrong' && styles.struck]}>
          {option.text}
        </Txt>
        {state === 'right' ? <Icon name="check" size={20} color={color.lampblack} strokeWidth={3} /> : null}
        {state === 'wrong' ? <Icon name="x" size={20} color={color.waxBright} strokeWidth={3} /> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  options: { gap: space.s },
  tightOptions: { gap: 6 },
  tight: { minHeight: MIN_TOUCH },
  pairs: { flexDirection: 'row', flexWrap: 'wrap' },
  half: { flexBasis: '48%', flexGrow: 1 },
  option: {
    minHeight: MIN_TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    borderRadius: radius.m,
    borderWidth: 1,
    borderColor: color.hairline,
    borderBottomWidth: 4,
    backgroundColor: color.ash,
  },
  pressed: { transform: [{ translateY: 3 }], borderBottomWidth: 1, marginBottom: 3 },
  right: { backgroundColor: color.verdigris, borderColor: color.verdigrisDeep },
  wrong: { backgroundColor: mix(color.soot, color.lampblack, 0.3), borderColor: mix(color.wax, color.lampblack, 0.45) },
  text: { flex: 1 },
  struck: { textDecorationLine: 'line-through' },
});
