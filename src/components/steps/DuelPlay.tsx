import { useEffect, useRef, useState } from 'react';
import type { Square } from 'chess.js';
import { View } from 'react-native';
import { chooseBotMove, useGame } from '../../engine';
import { Txt, color } from '../../theme';
import type { DuelStep } from '../../types/lesson';
import { ChessBoard, type BoardMove } from '../board';
import { sideToMove } from './PuzzlePlay';
import { StepFrame } from './StepFrame';
import type { PlayProps } from './types';
import { useAttempt } from './useAttempt';

const LINGER = 1400;

/** The line that fits how it ended: some are about running out of moves, some about a draw. */
function lineFor(step: DuelStep, drawn: boolean, mistakes: number): string {
  const aboutDraws = (text: string) => /draw|stalemate|not in check/i.test(text);
  const fitting = step.oops.filter((text) => aboutDraws(text) === drawn);
  const lines = fitting.length ? fitting : step.oops;
  return lines[mistakes % lines.length]!;
}

/** Play it out against the bot. Failing costs a mistake and sets the position up again. */
export function DuelPlay({ step, mode, boardSize, room, stone, coachAway, showLegal, chalk, paused = false, reviewing = false, onResume, onMistake, onSolved }: PlayProps<'duel'>) {
  const attempt = useAttempt(step, { mode, chalk, onMistake, onSolved });
  const you = sideToMove(step.board.fen);
  const game = useGame({ fen: step.board.fen, player: you, level: step.botLevel, objective: step.objective, maxMoves: step.maxMoves });
  const [lead, setLead] = useState<{ fen: string; squares: Square[] } | null>(null);
  const { status, reason, fen, turn, reset } = game;
  const over = status !== 'playing';
  const reported = useRef(false);

  useEffect(() => {
    if (status === 'playing') {
      reported.current = false;
      return;
    }
    if (reported.current) return;
    reported.current = true;
    if (status === 'won') attempt.solve();
    else attempt.fail([reason, lineFor(step, status === 'drawn', attempt.mistakes)].filter(Boolean).join('. '));
  }, [status, reason, attempt, step]);

  // The final position stays up while it is being talked about, then the pieces go back.
  useEffect(() => {
    if (paused || (status !== 'lost' && status !== 'drawn')) return;
    const timer = setTimeout(reset, reviewing ? LINGER : 80);
    return () => clearTimeout(timer);
  }, [paused, reviewing, status, reset]);

  useEffect(() => {
    if (!attempt.outOfHints || over || turn !== you) return;
    let stale = false;
    void chooseBotMove(fen, 5).then((best) => {
      if (best && !stale) setLead({ fen, squares: [best.uci.slice(0, 2) as Square, best.uci.slice(2, 4) as Square] });
    });
    return () => {
      stale = true;
    };
  }, [attempt.outOfHints, over, turn, you, fen]);

  const onMove = (move: BoardMove): boolean => {
    if (paused || over || !game.play(move.uci)) return false;
    onResume?.();
    return true;
  };
  const left = game.movesLeft;

  return (
    <StepFrame
      attempt={attempt}
      mode={mode}
      boardSize={boardSize}
      room={room}
      stone={stone}
      coachAway={coachAway}
      prompt={step.prompt}
      chip={{ type: 'k', color: you }}
      mood={attempt.solved ? 'proud' : reviewing || paused ? 'shocked' : 'determined'}
      board={(size) => (
        <ChessBoard
          fen={fen}
          size={size}
          mode="move"
          orientation={step.board.orientation ?? you}
          onMove={onMove}
          showLegal={showLegal}
          lastMove={game.lastMove}
          glow={lead?.fen === fen ? lead.squares : undefined}
          disabled={paused || over || game.thinking || turn !== you}
        />
      )}
      aside={
        <View accessibilityLiveRegion="polite">
          {left === null ? null : <Txt variant="label" tint={left > 2 ? color.bone : color.waxBright}>{`${left} ${left === 1 ? 'move' : 'moves'} left`}</Txt>}
        </View>
      }
    />
  );
}
