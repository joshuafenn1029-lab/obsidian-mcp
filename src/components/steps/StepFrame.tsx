import type { ReactNode } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { StyleSheet, View } from 'react-native';
import { PIECE_NAMES } from '../../rules';
import { Txt, space } from '../../theme';
import type { Mood } from '../../types/lesson';
import { PieceArt } from '../board';
import { Button } from '../kit/Button';
import type { StepPlayerProps } from './types';
import type { Attempt } from './useAttempt';
import { useMeasured } from './useMeasured';
import { ChalkFloor, Wall } from './Wall';

export const SMALLEST_BOARD = 264;
/** Between prompt, board and answers. A fight shares the screen with a boss, so there every point counts. */
const GAPS = { lesson: space.m, boss: space.s } as const;
/** Kept free under the board so a hint has somewhere to go without moving anything. */
const WALL = 84;

export interface StepFrameProps extends Pick<StepPlayerProps, 'mode' | 'boardSize' | 'room' | 'stone' | 'coachAway'> {
  attempt: Attempt;
  prompt: string;
  /** Every prompt this step may show. The tallest one sets the height, so the board stays put. */
  prompts?: string[];
  /** The piece beside the prompt: whose side you are on, or what you steer. */
  chip?: { type: PieceSymbol; color: Color };
  board?: (size: number) => ReactNode;
  /** Answers, between the board and the wall. */
  middle?: ReactNode;
  /** Right side of the bottom row: a button, or how things stand. */
  aside?: ReactNode;
  say?: string | null;
  mood?: Mood;
  onHint?: () => void;
}

/** Prompt, board, wall and controls, the same for every kind of step. Only the board gives way when space is short. */
export function StepFrame({ attempt, mode, boardSize, room, stone, coachAway, prompt, prompts, chip, board, middle, aside, say = null, mood = 'thinking', onHint }: StepFrameProps) {
  const lesson = mode === 'lesson';
  const head = useMeasured(52);
  const body = useMeasured(middle ? 220 : 0);
  const foot = useMeasured(lesson || aside ? 50 : 0);
  const hinting = attempt.hintsShown > 0;
  const wall = !lesson ? 0 : middle ? (hinting ? WALL : 0) : WALL;
  const gap = GAPS[mode];
  const gaps = gap * (1 + (middle ? 1 : 0) + (wall ? 1 : 0) + (lesson || aside ? 1 : 0));
  const taken = head.height + (middle ? body.height : 0) + (lesson || aside ? foot.height : 0) + wall + gaps;
  const fitted = room === undefined ? boardSize : Math.max(Math.min(SMALLEST_BOARD, boardSize), Math.min(boardSize, room - taken));
  const size = Math.floor(fitted / 8) * 8;
  const tallest = (prompts ?? [prompt]).reduce((best, text) => (text.length > best.length ? text : best), prompt);

  return (
    <View style={[styles.frame, { gap }, room === undefined ? null : { minHeight: room }]}>
      <View ref={head.ref} onLayout={head.onLayout} style={styles.head}>
        {chip ? (
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`You have the ${chip.color === 'w' ? 'white' : 'black'} ${chip.type === 'p' ? 'pieces' : PIECE_NAMES[chip.type]}`}
            style={styles.chip}
          >
            <PieceArt type={chip.type} color={chip.color} size={30} />
          </View>
        ) : null}
        <View style={styles.prompt}>
          <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.ghost}>
            <Txt variant="prompt">{tallest}</Txt>
          </View>
          <Txt variant="prompt" style={styles.over} accessibilityRole="header" accessibilityLiveRegion="polite">
            {prompt}
          </Txt>
        </View>
      </View>
      {board ? <View style={[styles.board, { width: size, height: size }]}>{board(size)}</View> : null}
      {middle ? (
        <View ref={body.ref} onLayout={body.onLayout}>
          {middle}
        </View>
      ) : null}
      {lesson ? (
        <View style={[styles.wall, { minHeight: wall }]}>
          <Wall seed={prompt.length} hints={attempt.hints} shown={attempt.hintsShown} say={say} mood={mood} stone={stone} coachAway={coachAway} />
        </View>
      ) : null}
      {!lesson && hinting ? <ChalkFloor text={attempt.hints[0] ?? ''} /> : null}
      {lesson || aside ? (
        <View ref={foot.ref} onLayout={foot.onLayout} style={styles.foot}>
          {lesson ? (
            <Button
              kind="plain"
              small
              quiet
              wide={false}
              icon="lightbulb"
              label={attempt.hintsShown === 0 ? 'Hint' : 'Another hint'}
              hint={attempt.hintsShown === 0 ? 'Show a hint' : 'Show another hint'}
              disabled={attempt.solved || attempt.hintsShown >= attempt.hints.length}
              onPress={onHint ?? attempt.takeHint}
            />
          ) : null}
          <View style={styles.aside}>{aside}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'stretch' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s },
  chip: { width: 30, height: 30, marginTop: -3 },
  prompt: { flex: 1, minHeight: 26 },
  ghost: { opacity: 0 },
  over: { position: 'absolute', top: 0, left: 0, right: 0 },
  board: { alignSelf: 'center' },
  wall: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  aside: { flex: 1, alignItems: 'flex-end', justifyContent: 'center' },
});
