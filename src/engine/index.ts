/** CONTRACT (T1). Keep these names and signatures; everything behind them may change. */
export type { BotLevel, BotProfile, Game, GameOptions, MoveReport, MoveVerdict } from './types';

export { BOTS } from './bots';
export { chooseBotMove, type ChooseOptions } from './choose';
export { fenAtPly, judgeMove } from './judge';
export { describeMistake } from './mistakes';
export { useGame } from './use-game';
