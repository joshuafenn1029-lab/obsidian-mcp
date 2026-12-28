/** Keeps the pieces on screen in step with the position, and moves them there. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Easing, makeMutable, withDelay, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { colOf, rowOf } from './geometry';
import { SLOTS, firstLayout, reconcile, type Change, type Placed } from './layout';

/** Where one piece is drawn, in squares from the top left. Gestures write to these directly, without a render. */
export interface Slot {
  col: SharedValue<number>;
  row: SharedValue<number>;
  /** 0 on the board, 1 held up above a finger. */
  lift: SharedValue<number>;
  fade: SharedValue<number>;
}

/** Milliseconds. */
export const PACE = { slide: 190, drop: 80, glide: 240, fade: 150 } as const;

/** Sends a piece to a square. Safe to call from a gesture. No duration means at once. */
export function travel(slot: Slot, square: number, flipped: boolean, duration: number): void {
  'worklet';
  const col = colOf(square, flipped);
  const row = rowOf(square, flipped);
  const timing = { duration, easing: Easing.out(Easing.cubic) };
  slot.col.value = duration ? withTiming(col, timing) : col;
  slot.row.value = duration ? withTiming(row, timing) : row;
  slot.lift.value = duration ? withTiming(0, timing) : 0;
}

export interface Shown {
  pieces: Placed[];
  /** Captured a moment ago and fading. */
  leaving: Placed[];
  /** Ids that moved last, drawn above the rest. */
  top: number[];
}

export function usePieces(fen: string, flipped: boolean, calm: boolean) {
  const [shown, setShown] = useState<Shown>(() => ({ pieces: firstLayout(fen), leaving: [], top: [] }));
  const [slots] = useState<Slot[]>(() =>
    Array.from({ length: SLOTS }, (_, id) => {
      const square = shown.pieces[id]?.square;
      return {
        col: makeMutable(square === undefined ? 0 : colOf(square, flipped)),
        row: makeMutable(square === undefined ? 0 : rowOf(square, flipped)),
        lift: makeMutable(0),
        fade: makeMutable(square === undefined ? 0 : 1),
      };
    }),
  );
  /** What is on the board now, including an accepted move whose `fen` has not come back yet. */
  const current = useRef(shown.pieces);
  const sweeper = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const facing = useRef(flipped);

  useEffect(() => () => clearTimeout(sweeper.current), []);

  useLayoutEffect(() => {
    if (facing.current === flipped) return;
    facing.current = flipped;
    for (const piece of current.current) travel(slots[piece.id]!, piece.square, flipped, 0);
  }, [flipped, slots]);

  const pieceOn = useCallback((square: number) => current.current.find((piece) => piece.square === square), []);

  /** Shows a position. `astray` is a piece that a finger has left somewhere other than its square. */
  const arrange = useCallback(
    (next: string, astray?: number): Change => {
      const change = reconcile(current.current, next);
      current.current = change.pieces;
      const slide = calm ? 0 : PACE.slide;
      const appear = { duration: calm ? 0 : PACE.fade };
      for (const { id, square } of change.pieces) {
        const slot = slots[id]!;
        const isNew = change.born.includes(id);
        const hasMoved = change.moved.includes(id);
        if (isNew || (hasMoved && change.fresh)) {
          travel(slot, square, flipped, 0);
          slot.fade.value = 0;
          slot.fade.value = withDelay(calm ? 0 : 30, withTiming(1, appear));
        } else if (hasMoved || id === astray) travel(slot, square, flipped, slide);
      }
      for (const { id } of change.fresh ? [] : change.gone) slots[id]!.fade.value = withDelay(slide * 0.4, withTiming(0, appear));
      if (change.moved.length || change.gone.length || change.born.length) {
        setShown({ pieces: change.pieces, leaving: change.fresh ? [] : change.gone, top: change.moved });
        clearTimeout(sweeper.current);
        sweeper.current = setTimeout(() => setShown((now) => (now.leaving.length ? { ...now, leaving: [] } : now)), slide + PACE.fade * 2);
      }
      return change;
    },
    [calm, flipped, slots],
  );

  /** Lets a refused piece land, thinks about it, and brings it home. */
  const sendBack = useCallback(
    (id: number, from: number, to: number): void => {
      const slot = slots[id]!;
      if (calm) return travel(slot, from, flipped, 0);
      const out = { duration: 110, easing: Easing.out(Easing.quad) };
      const home = { duration: PACE.glide, easing: Easing.inOut(Easing.cubic) };
      slot.lift.value = withTiming(0, out);
      slot.col.value = withSequence(withTiming(colOf(to, flipped), out), withDelay(230, withTiming(colOf(from, flipped), home)));
      slot.row.value = withSequence(withTiming(rowOf(to, flipped), out), withDelay(230, withTiming(rowOf(from, flipped), home)));
    },
    [calm, flipped, slots],
  );

  return { shown, slots, pieceOn, arrange, sendBack };
}
