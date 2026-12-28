/** CONTRACT (T3). The cast: portraits, speech, roasts and praise. */
import type { MoveReport } from '../engine';
import type { BossLook, Mood, Speaker } from '../types/lesson';
import { Txt } from '../theme';

export const SPEAKER_NAMES: Record<Exclude<Speaker, 'boss'>, string> = {
  coach: 'Sir Pawnsalot',
  arbiter: 'The Arbiter',
  hobble: 'Dame Hobble',
  swindle: 'Swindle',
  nona: 'Nona',
};

export interface PortraitProps {
  who: Speaker;
  mood: Mood;
  /** Height in points. */
  size: number;
  talking?: boolean;
  /** Required when `who` is 'boss'. */
  look?: BossLook;
}

/** A character, alive: breathing, blinking, reacting to `mood`. */
export function Portrait({ who, mood }: PortraitProps) {
  return <Txt variant="small">{`${who} (${mood})`}</Txt>;
}

export interface BossFigureProps {
  look: BossLook;
  size: number;
  mood?: Mood;
  /** Goes up by one each time it is hit, and each time it strikes. */
  hits?: number;
  strikes?: number;
  secondPhase?: boolean;
  /** 0 to 1: how far its attack has wound up. */
  windup?: number;
  toppled?: boolean;
}

/** The boss at full size, for the fight. */
export function BossFigure({ look }: BossFigureProps) {
  return <Txt>{look.piece}</Txt>;
}

export interface SpeechProps {
  text: string;
  /** Shown above the text. Defaults to the speaker's name. */
  name?: string;
  who?: Speaker;
  mood?: Mood;
  look?: BossLook;
  /** Portrait beside the bubble. Default true. */
  portrait?: boolean;
  /** Letters appear one by one. A tap finishes them. Default true. */
  typed?: boolean;
  onDone?: () => void;
}

export function Speech({ text }: SpeechProps) {
  return <Txt>{text}</Txt>;
}

/** A roast for a mistake nobody wrote a reply for. Always true about the move. Avoids repeating itself. */
export function roast(_report: MoveReport): string {
  return 'Not that one.';
}

export type CheerKind = 'correct' | 'first-try' | 'combo' | 'after-struggle' | 'flawless' | 'perfect-boss';
export function cheer(_kind: CheerKind, _combo?: number): string {
  return 'Good.';
}

/** Remarks about the player's history: falls, streaks, coming back, running out of hearts. */
export type RemarkKind = 'greeting' | 'fell' | 'fell-often' | 'won-after-falls' | 'no-hearts' | 'streak' | 'streak-lost' | 'locked' | 'level-up' | 'finale';
export function remark(_kind: RemarkKind, _count?: number): string {
  return '';
}
