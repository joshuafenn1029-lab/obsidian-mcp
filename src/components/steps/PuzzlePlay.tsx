import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Square } from 'chess.js';
import { roast } from '../../coach';
import { judgeMove } from '../../engine';
import { playUci } from '../../rules';
import { ChessBoard, type BoardMove } from '../board';
import { StepFrame } from './StepFrame';
import type { PlayProps } from './types';
import { useAttempt } from './useAttempt';

/** Long enough to see your own piece land before his moves. */
const REPLY_AFTER = 560;

export const sideToMove = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'b' : 'w');

const ends = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square });

function after(fen: string, uci: string): string {
  const chess = new Chess(fen);
  return playUci(chess, uci) ? chess.fen() : fen;
}

/** Play the right move, or a whole line. The other side answers by itself. */
export function PuzzlePlay({
  step,
  mode,
  boardSize,
  room,
  stone,
  coachAway,
  showLegal,
  chalk,
  paused = false,
  reviewing = false,
  onResume,
  onMistake,
  onSolved,
  onSay,
}: PlayProps<'puzzle'>) {
  const attempt = useAttempt(step, { mode, chalk, onMistake, onSolved });
  const [fen, setFen] = useState(step.board.fen);
  const [ply, setPly] = useState(0);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const reply = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(reply.current), []);

  const you = sideToMove(step.board.fen);
  const prompts = useMemo(() => [step.prompt, ...step.line.flatMap((move) => move.ask ?? [])], [step]);
  const wanted = step.line[ply];
  const untouched = ply === 0 && !waiting && !attempt.solved;

  const speak = (text: string | undefined) => {
    if (!text) return;
    setSay(text);
    onSay?.(text);
  };

  const onMove = (move: BoardMove): boolean => {
    if (paused || waiting || attempt.solved) return false;
    onResume?.();
    const verdict = judgeMove(step, ply, move.uci);
    if (!verdict.ok) {
      setSay(null);
      attempt.fail(verdict.text ?? (verdict.report.kind === 'harmless' ? undefined : roast(verdict.report)), verdict.report);
      return false;
    }
    const now = after(fen, move.uci);
    setFen(now);
    setLastMove({ from: move.from, to: move.to });
    const answer = verdict.via === 'line' ? step.line[ply + 1] : undefined;
    if (verdict.via === 'line') speak(step.line[ply]?.say);
    if (!answer) {
      attempt.solve();
      return true;
    }
    setWaiting(true);
    reply.current = setTimeout(() => {
      setFen(after(now, answer.uci));
      setLastMove(ends(answer.uci));
      setPly(ply + 2);
      setWaiting(false);
      speak(answer.say);
    }, REPLY_AFTER);
    return true;
  };

  const target = attempt.outOfHints && !waiting && !attempt.solved && wanted ? ends(wanted.uci) : null;
  const glow = target ? (attempt.mistakes > 1 ? [target.from, target.to] : [target.from]) : undefined;

  return (
    <StepFrame
      attempt={attempt}
      mode={mode}
      boardSize={boardSize}
      room={room}
      stone={stone}
      coachAway={coachAway}
      prompt={(ply > 0 && wanted?.ask) || step.prompt}
      prompts={prompts}
      chip={{ type: 'p', color: you }}
      say={say}
      mood={attempt.solved || say ? 'excited' : reviewing || paused ? 'shocked' : 'thinking'}
      onHint={() => {
        setSay(null);
        attempt.takeHint();
      }}
      board={(size) => (
        <ChessBoard
          fen={fen}
          size={size}
          mode="move"
          orientation={step.board.orientation ?? you}
          onMove={onMove}
          showLegal={showLegal}
          marks={untouched ? step.board.marks : undefined}
          arrows={untouched ? step.board.arrows : undefined}
          lastMove={lastMove}
          glow={glow}
          disabled={paused || waiting || attempt.solved}
        />
      )}
    />
  );
}
