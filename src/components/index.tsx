/** CONTRACT (T2). Shared interface pieces. Keep these names and props; replace the placeholder bodies and split into files. */
import type { PropsWithChildren } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import type { MoveReport } from '../engine';
import { Txt, color, type IconName } from '../theme';
import type { BossRound, LessonStep, StoryStep, WorldId } from '../types/lesson';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** 'main' is lantern (one per screen), 'plain' is ash, 'danger' is wax, 'good' is verdigris, 'bare' has no slab. */
  kind?: 'main' | 'plain' | 'danger' | 'good' | 'bare';
  icon?: IconName;
  disabled?: boolean;
  /** Fills the row. Default true, except for 'bare'. */
  wide?: boolean;
  /** Read by screen readers instead of the label. */
  hint?: string;
}
export function Button({ label, onPress, disabled }: ButtonProps) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{ padding: 14, backgroundColor: color.lantern }}><Txt variant="label" tint={color.lampblack} center>{label}</Txt></Pressable>;
}

/** A round icon-only button with a full-size touch target. */
export function IconButton({ label, onPress }: { icon: IconName; label: string; onPress: () => void; tint?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}><Txt>{label}</Txt></Pressable>;
}

/** Dark card with a hairline edge. */
export function Panel({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  return <View style={style}>{children}</View>;
}

export interface BarProps {
  /** 0 to 1. Changes animate. */
  value: number;
  tint?: string;
  height?: number;
  /** After a drop, the lost part lingers for a moment before draining. For health. */
  trail?: boolean;
  label: string;
}
export function Bar({ value, label }: BarProps) {
  return <Txt variant="small">{`${label}: ${Math.round(value * 100)}%`}</Txt>;
}

/** Hearts out of five, with a loss animation. */
export function Hearts({ count }: { count: number; size?: number }) {
  return <Txt variant="small">{`${count} hearts`}</Txt>;
}

/** Full-screen scenery for a world: sky, clocks, ruins, mist. Put it first in the screen. */
export function Backdrop(_props: { world: WorldId; /** Darker and closer, for boss fights. */ boss?: boolean }) {
  return <View />;
}

/** Safe-area column at most MAX_WIDTH wide, on top of a Backdrop. */
export function Screen({ children }: PropsWithChildren<{ world?: WorldId; boss?: boolean; padded?: boolean }>) {
  return <View style={{ flex: 1, backgroundColor: color.lampblack }}>{children}</View>;
}

export interface BigMomentProps {
  kind: 'arrival' | 'toppled' | 'victory' | 'phase';
  title: string;
  subtitle?: string;
  /** Called when it ends or is tapped away. */
  onDone: () => void;
}
/** One wide, slow title over everything. */
export function BigMoment({ title, onDone }: BigMomentProps) {
  return <Pressable onPress={onDone}><Txt variant="banner" center>{title}</Txt></Pressable>;
}

/** Sparks and scraps of gold leaf. Plays once each time `run` goes up. */
export function Confetti(_props: { run: number }) {
  return null;
}

export type PlayableStep = Exclude<LessonStep, StoryStep> | BossRound;

export interface StepPlayerProps {
  /** Give it a `key` per step: it keeps its own state. */
  step: PlayableStep;
  /** 'boss' hides the hint button and tightens the layout. */
  mode: 'lesson' | 'boss';
  boardSize: number;
  /** False hides legal-move dots (the boss trait "dims"). */
  showLegal?: boolean;
  /** Shows the first hint from the start, as chalk on the floor. */
  chalk?: boolean;
  /** Ignores input. */
  paused?: boolean;
  /** A wrong answer. `text` is ready to show: the written reply, or a live roast. */
  onMistake: (mistake: { text: string; report?: MoveReport }) => void;
  /** Finished. The board stays as it is until the step changes. `text` is the step's success line. */
  onSolved: (info: { firstTry: boolean; hintsUsed: number; text: string }) => void;
  /** Coach reactions in the middle of a line. */
  onSay?: (text: string) => void;
}
/** Plays any interactive step: prompt, board, controls and hints. The parent shows feedback and moves on. */
export function StepPlayer({ step, onSolved }: StepPlayerProps) {
  return <Button label={`Solve ${step.id}`} onPress={() => onSolved({ firstTry: true, hintsUsed: 0, text: step.success })} />;
}
