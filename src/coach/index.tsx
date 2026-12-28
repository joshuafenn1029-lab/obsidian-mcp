/** CONTRACT (T3). The cast: portraits, speech, roasts and praise. */
export { SPEAKER_NAMES } from './names';
export { BossFigure, Portrait, type BossFigureProps, type PortraitProps } from './portrait';
export { Speech, type SpeechProps } from './speech';
/** A roast for a mistake nobody wrote a reply for. Always true about the move. Avoids repeating itself. */
export { roast } from './words/roast';
/** Remarks about the player's history: falls, streaks, coming back, running out of hearts. `count` is how many. */
export { cheer, remark, type CheerKind, type RemarkKind } from './words/praise';
