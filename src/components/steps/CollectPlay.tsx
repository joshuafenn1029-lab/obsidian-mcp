import { useEffect, useMemo, useState } from 'react';
import type { PieceSymbol, Square } from 'chess.js';
import { StyleSheet, View } from 'react-native';
import { juice } from '../../audio';
import { collectMove, shortestRoute } from '../../rules';
import { Icon, Txt, color } from '../../theme';
import { ChessBoard, type BoardMove } from '../board';
import { sideToMove } from './PuzzlePlay';
import { StepFrame } from './StepFrame';
import type { PlayProps } from './types';
import { useAttempt } from './useAttempt';

/** How long a failed walk stays on the board when nobody pauses the step. */
const LINGER = 1100;

interface Walk {
  fen: string;
  at: Square;
  left: Square[];
  used: number;
  lastMove: { from: Square; to: Square } | null;
  failed: boolean;
}

/** Steer one piece to every star. The enemy stands still, but with `sneak` it is watching. */
export function CollectPlay({ step, mode, boardSize, room, stone, coachAway, showLegal, chalk, paused = false, reviewing = false, onResume, onMistake, onSolved }: PlayProps<'collect'>) {
  const attempt = useAttempt(step, { mode, chalk, onMistake, onSolved });
  const start = useMemo<Walk>(() => ({ fen: step.board.fen, at: step.piece, left: step.stars, used: 0, lastMove: null, failed: false }), [step]);
  const [walk, setWalk] = useState(start);

  useEffect(() => {
    if (!walk.failed || paused) return;
    const timer = setTimeout(() => setWalk(start), LINGER);
    return () => clearTimeout(timer);
  }, [walk.failed, paused, start]);

  // Back from the feedback: put everything back at once.
  const busy = paused || reviewing;
  const [wasBusy, setWasBusy] = useState(busy);
  if (wasBusy !== busy) {
    setWasBusy(busy);
    if (!busy && walk.failed) setWalk(start);
  }

  const onMove = (move: BoardMove): boolean => {
    if (paused || walk.failed || attempt.solved) return false;
    const next = collectMove(walk.fen, move.uci);
    if (!next) return false;
    onResume?.();
    const left = walk.left.filter((star) => star !== move.to);
    const used = walk.used + 1;
    const caught = step.sneak === true && next.caught;
    const failed = caught || (left.length > 0 && used >= step.maxMoves);
    setWalk({ fen: next.fen, at: move.to, left, used, lastMove: { from: move.from, to: move.to }, failed });
    if (left.length < walk.left.length && !caught) juice('star');
    if (caught) attempt.fail(`Caught on ${move.to}. Somebody was watching that square.`);
    else if (failed) attempt.fail();
    else if (!left.length) attempt.solve();
    return true;
  };

  const lead = useMemo(
    () => (attempt.outOfHints && !walk.failed && walk.left.length ? shortestRoute({ fen: walk.fen, piece: walk.at, stars: walk.left, sneak: step.sneak })?.[0] : undefined),
    [attempt.outOfHints, walk, step.sneak],
  );

  const you = sideToMove(step.board.fen);
  const piece = useMemo(() => pieceOn(step.board.fen, step.piece), [step]);
  const movesLeft = step.maxMoves - walk.used;
  const found = step.stars.length - walk.left.length;

  return (
    <StepFrame
      attempt={attempt}
      mode={mode}
      boardSize={boardSize}
      room={room}
      stone={stone}
      coachAway={coachAway}
      prompt={step.prompt}
      chip={{ type: piece, color: you }}
      mood={attempt.solved ? 'excited' : busy ? 'sad' : 'thinking'}
      board={(size) => (
        <ChessBoard
          fen={walk.fen}
          size={size}
          mode="move"
          orientation={step.board.orientation ?? you}
          onlyPiece={walk.at}
          onMove={onMove}
          showLegal={showLegal}
          stars={walk.left}
          marks={walk.used ? undefined : step.board.marks}
          arrows={walk.used ? undefined : step.board.arrows}
          lastMove={walk.lastMove}
          glow={lead ? [lead.slice(2, 4) as Square] : undefined}
          disabled={paused || walk.failed || attempt.solved}
        />
      )}
      aside={
        <View accessible accessibilityLabel={`${found} of ${step.stars.length} stars, ${movesLeft} ${movesLeft === 1 ? 'move' : 'moves'} left`} style={styles.tally}>
          <View style={styles.stars}>
            {step.stars.map((star, i) => (
              <Icon key={star} name="star" size={22} color={i < found ? color.lantern : color.hairline} filled={i < found} />
            ))}
          </View>
          <Txt variant="label" tint={movesLeft > 1 ? color.bone : color.waxBright}>{`${movesLeft} ${movesLeft === 1 ? 'move' : 'moves'} left`}</Txt>
        </View>
      }
    />
  );
}

function pieceOn(fen: string, square: Square): PieceSymbol {
  const row = fen.split(' ')[0]!.split('/')[8 - Number(square[1])]!;
  let file = square.charCodeAt(0) - 97;
  for (const c of row) {
    if (/\d/.test(c)) file -= Number(c);
    else if (file === 0) return c.toLowerCase() as PieceSymbol;
    else file--;
  }
  return 'p';
}

const styles = StyleSheet.create({
  tally: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', columnGap: 12, rowGap: 2 },
  stars: { flexDirection: 'row', gap: 3 },
});
