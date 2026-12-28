import type { PieceSymbol } from 'chess.js';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, PointerType, usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { juice } from '../../audio';
import { useBoardStyle, useCalm } from '../../progression';
import { Txt, color } from '../../theme';
import type { PieceInk } from '../../types/cosmetics';
import { AccessGrid } from './access';
import { Arrows } from './arrows';
import { measureBoard, squareAt, squareIndex, squareName, turnOf } from './geometry';
import { announceChange, squareLabel } from './labels';
import { Badge, Coordinates, Glow, Judged, Mark, Reticle, Selected, Squares, Stars, Target, Tint } from './layers';
import { checkedKing, describeMove, legalOptions, type Options } from './legal';
import { PieceGlyph, inkFor } from './piece-art';
import { PromotionPicker } from './promotion-picker';
import type { ChessBoardProps } from './types';
import { PACE, travel, usePieces, type Slot } from './use-pieces';

/** How far a finger wanders, in points, before a tap becomes a drag. */
const SLOP = 6;
const { MOUSE, KEY } = PointerType;
const WEB = Platform.OS === 'web';
const NOTHING = -1;
const NO_OPTIONS: Options = new Map();
const NO_SQUARES: never[] = [];

const FloatingPiece = memo(function FloatingPiece({ slot, type, ink, cell, onTop }: { slot: Slot; type: PieceSymbol; ink: PieceInk; cell: number; onTop: boolean }) {
  const style = useAnimatedStyle(() => {
    const lift = slot.lift.value;
    return {
      opacity: slot.fade.value,
      transform: [
        { translateX: slot.col.value * cell },
        { translateY: (slot.row.value - lift * 0.95) * cell },
        { scale: 1 + lift * 0.6 },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.piece, { width: cell, height: cell, zIndex: onTop ? 2 : 1 }, style]}>
      <PieceGlyph type={type} ink={ink} size={cell} />
    </Animated.View>
  );
});

export function ChessBoard({
  fen, size, orientation, mode, onMove, onSquarePress, showLegal = true, showCoordinates = true, onlyPiece,
  selected = NO_SQUARES, verdicts, marks = NO_SQUARES, arrows = NO_SQUARES, stars = NO_SQUARES, lastMove, glow = NO_SQUARES,
  disabled = false, theme: givenTheme, pieces: givenPieces,
}: ChessBoardProps) {
  const equipped = useBoardStyle();
  const theme = givenTheme ?? equipped.theme;
  const pieceSet = givenPieces ?? equipped.pieces;
  const calm = useCalm();
  const { cell, board, frame } = measureBoard(size);

  const [side, setSide] = useState(() => turnOf(fen));
  const flipped = (orientation ?? side) === 'b';
  const { shown, slots, pieceOn, arrange, sendBack } = usePieces(fen, flipped, calm);

  const [picked, setPicked] = useState<number | null>(null);
  const [asking, setAsking] = useState<{ from: number; to: number } | null>(null);
  /** A move was accepted and its position has not arrived yet. Nothing else may move until it does. */
  const [waiting, setWaiting] = useState(false);
  const [spoken, setSpoken] = useState('');
  const playable = mode !== 'view' && !disabled;
  const options = useMemo(() => (mode === 'move' ? legalOptions(fen, onlyPiece) : NO_OPTIONS), [fen, mode, onlyPiece]);
  const king = useMemo(() => checkedKing(fen), [fen]);

  // ---------------------------------------------------------------- what the finger needs to know, without asking React

  /** By square: the slot of a piece that may be picked up, or -1. */
  const movers = useSharedValue<number[]>(NO_SQUARES);
  /** By square: where the piece standing there may go. */
  const reach = useSharedValue<number[][]>(NO_SQUARES);
  const inHand = useSharedValue(NOTHING);
  const held = useSharedValue(NOTHING);
  const pressed = useSharedValue(NOTHING);
  const wasInHand = useSharedValue(false);
  const active = useSharedValue(false);
  const dragging = useSharedValue(false);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const hover = useSharedValue(NOTHING);
  const ready = useSharedValue(true);
  const shake = useSharedValue(0);

  const turn = turnOf(fen);
  const canPick = useCallback(
    (square: number) => mode === 'move' && pieceOn(square)?.color === turn && (!onlyPiece || squareIndex(onlyPiece) === square),
    [mode, onlyPiece, pieceOn, turn],
  );
  useLayoutEffect(() => {
    const everySquare = Array.from({ length: 64 }, (_, square) => square);
    movers.value = everySquare.map((square) => (canPick(square) ? pieceOn(square)!.id : NOTHING));
    reach.value = everySquare.map((square) => (options.get(square) ?? []).map((option) => option.to));
  }, [canPick, movers, options, pieceOn, reach, shown]);

  // ---------------------------------------------------------------- picking up, putting down, playing

  const putDown = useCallback(() => {
    inHand.value = NOTHING;
    setPicked(null);
  }, [inHand]);

  const pickUp = useCallback((square: number) => {
    inHand.value = square;
    setPicked(square);
    juice('pickup');
  }, [inHand]);

  const goHome = (square: number) => {
    const piece = pieceOn(square);
    if (piece) travel(slots[piece.id]!, square, flipped, calm ? 0 : PACE.glide);
    putDown();
  };

  /** Offers a move to the screen. The piece is already on its way to `to`. */
  const offer = (from: number, to: number, uci: string) => {
    const piece = pieceOn(from);
    const played = describeMove(fen, uci);
    putDown();
    if (!piece) return;
    if (!played || !onMove?.(played.move)) {
      sendBack(piece.id, from, to);
      if (!calm) {
        const beat = (value: number) => withTiming(value, { duration: 55 });
        shake.value = withDelay(90, withSequence(beat(1), beat(-1), beat(0.8), beat(-0.5), beat(0)));
      }
      return;
    }
    juice(played.move.givesCheck ? 'check' : played.move.captured ? 'capture' : 'move');
    arrange(played.after, piece.id);
    setWaiting(true);
  };

  const attempt = (from: number, to: number) => {
    const option = options.get(from)?.find((move) => move.to === to);
    if (!option) return goHome(from);
    if (option.promotes) setAsking({ from, to });
    else offer(from, to, option.uci);
  };

  /** A tap that did not land on a piece of the player's own. */
  const press = (square: number) => {
    if (mode === 'tap') return onSquarePress?.(squareName(square));
    if (picked === null) return;
    const piece = pieceOn(picked);
    if (!piece || !options.get(picked)?.some((option) => option.to === square)) return putDown();
    travel(slots[piece.id]!, square, flipped, calm ? 0 : PACE.slide);
    attempt(picked, square);
  };

  const cancelPromotion = () => {
    if (!asking) return;
    goHome(asking.from);
    setAsking(null);
  };

  const choosePromotion = (piece: PieceSymbol) => {
    if (!asking) return;
    setAsking(null);
    offer(asking.from, asking.to, `${squareName(asking.from)}${squareName(asking.to)}${piece}`);
  };

  /** The same thing for a keyboard or a screen reader. */
  const activate = (square: number) => {
    if (!playable || asking || waiting) return;
    if (!canPick(square)) press(square);
    else if (picked === square) putDown();
    else pickUp(square);
  };

  // ---------------------------------------------------------------- a new position arrives

  const lastFen = useRef(fen);
  useLayoutEffect(() => {
    if (lastFen.current === fen) return;
    lastFen.current = fen;
    const astray = held.value === NOTHING ? (asking && pieceOn(asking.from)?.id) : held.value;
    held.value = NOTHING;
    dragging.value = false;
    hover.value = NOTHING;
    const change = arrange(fen, astray ?? undefined);
    setAsking(null);
    setWaiting(false);
    putDown();
    if (change.fresh) return setSide(turnOf(fen));
    if (!change.moved.length) return;
    const check = checkedKing(fen) !== null;
    juice(check ? 'check' : change.gone.length ? 'capture' : 'move');
    const words = announceChange(change, check);
    if (WEB) setSpoken(words);
    else AccessibilityInfo.announceForAccessibility(words);
  }, [arrange, asking, dragging, fen, held, hover, pieceOn, putDown]);

  useEffect(() => {
    if (!playable) putDown();
  }, [playable, putDown]);

  // ---------------------------------------------------------------- the one gesture

  /** Gestures outlive renders, so they call whatever is current through this. */
  const latest = useRef({ attempt, press, activate });
  useLayoutEffect(() => {
    latest.current = { attempt, press, activate };
  });
  const onDrop = useCallback((from: number, to: number) => latest.current.attempt(from, to), []);
  const onTap = useCallback((square: number) => latest.current.press(square), []);
  const onActivate = useCallback((square: number) => latest.current.activate(square), []);

  const drop = calm ? 0 : PACE.drop;
  const glide = calm ? 0 : PACE.glide;
  const config = useMemo<PanGestureConfig>(
    () => ({
      testID: 'board',
      enabled: playable && !asking && !waiting,
      minDistance: 0,
      maxPointers: 1,
      shouldCancelWhenOutside: false,
      onBegin: (event) => {
        'worklet';
        // On the web a key press also arrives here, but the square under it is a real button and gets a click as well.
        const square = event.pointerType === KEY ? NOTHING : squareAt(event.x, event.y, cell, flipped);
        pressed.value = square;
        startX.value = event.x;
        startY.value = event.y;
        active.value = false;
        dragging.value = false;
        const id = square < 0 ? NOTHING : (movers.value[square] ?? NOTHING);
        held.value = id;
        if (id === NOTHING) return;
        wasInHand.value = inHand.value === square;
        if (wasInHand.value) return;
        inHand.value = square;
        scheduleOnRN(pickUp, square);
      },
      onActivate: () => {
        'worklet';
        active.value = true;
      },
      onUpdate: (event) => {
        'worklet';
        const id = held.value;
        if (id === NOTHING) return;
        const slot = slots[id]!;
        if (!dragging.value) {
          if ((event.x - startX.value) ** 2 + (event.y - startY.value) ** 2 < SLOP * SLOP) return;
          dragging.value = true;
          // A mouse pointer hides nothing, so the piece only has to rise clear of the board.
          slot.lift.value = withTiming(event.pointerType === MOUSE ? 0.3 : 1, { duration: 110 });
        }
        slot.col.value = event.x / cell - 0.5;
        slot.row.value = event.y / cell - 0.5;
        const square = squareAt(event.x, event.y, cell, flipped);
        hover.value = square === pressed.value ? NOTHING : square;
        ready.value = !showLegal || (reach.value[pressed.value]?.includes(square) ?? false);
      },
      onFinalize: (event) => {
        'worklet';
        const id = held.value;
        const from = pressed.value;
        const to = squareAt(event.x, event.y, cell, flipped);
        held.value = NOTHING;
        hover.value = NOTHING;
        if (dragging.value) {
          dragging.value = false;
          const lands = !event.canceled && to >= 0 && (reach.value[from]?.includes(to) ?? false);
          travel(slots[id]!, lands ? to : from, flipped, lands ? drop : glide);
          if (lands) scheduleOnRN(onDrop, from, to);
          return;
        }
        // On a phone a tap that never moved ends as "failed". Only a gesture that had started can be taken away.
        if ((event.canceled && active.value) || to < 0 || to !== from) return;
        if (id === NOTHING) scheduleOnRN(onTap, to);
        else if (wasInHand.value) {
          inHand.value = NOTHING;
          scheduleOnRN(putDown);
        }
      },
    }),
    [
      active, asking, cell, dragging, drop, flipped, glide, held, hover, inHand, movers, onDrop, onTap, pickUp, playable, pressed,
      putDown, reach, ready, showLegal, slots, startX, startY, waiting, wasInHand,
    ],
  );
  const gesture = usePanGesture(config);

  // ---------------------------------------------------------------- drawing

  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value * cell * 0.14 }] }));
  const place = { cell, flipped };
  const occupied = new Set(shown.pieces.map((piece) => piece.square));
  const targets = showLegal && picked !== null && !asking ? new Set(options.get(picked)?.map((option) => option.to)) : null;
  const tapped = new Set(selected.map(squareIndex));
  const starred = stars.map(squareIndex);
  const glowing = new Set(glow.map(squareIndex));
  const chosen = mode === 'move' ? new Set(picked === null ? [] : [picked]) : tapped;
  const standing = new Map(shown.pieces.map((piece) => [piece.square, piece]));
  const labels = Array.from({ length: 64 }, (_, square) =>
    squareLabel({
      square,
      piece: standing.get(square),
      selected: WEB && chosen.has(square),
      target: targets?.has(square),
      star: starred.includes(square),
      glowing: glowing.has(square),
      inCheck: square === king,
      verdict: verdicts?.[squareName(square)],
    }),
  );
  const judged = Object.entries(verdicts ?? {}).map(([square, verdict]) => ({ square: squareIndex(square as keyof typeof verdicts), verdict }));

  return (
    <Animated.View style={[styles.frame, { width: size, height: size, padding: frame, backgroundColor: theme.frame }, shaking]}>
      <GestureDetector gesture={gesture} touchAction={playable ? 'none' : 'auto'} userSelect="none">
        <View style={{ width: board, height: board }} collapsable={false} aria-hidden={asking !== null}>
          <Squares theme={theme} board={board} />
          {lastMove && <Tint {...place} square={squareIndex(lastMove.from)} tint={color.lantern} opacity={0.34} />}
          {lastMove && <Tint {...place} square={squareIndex(lastMove.to)} tint={color.lantern} opacity={0.5} />}
          {marks.map((mark) => <Mark key={mark.square} {...place} square={squareIndex(mark.square)} ink={mark.color} />)}
          {[...chosen].filter((square) => !verdicts?.[squareName(square)]).map((square) => <Selected key={square} {...place} square={square} />)}
          {judged.map(({ square, verdict }) => verdict && <Judged key={square} {...place} square={square} verdict={verdict} />)}
          {king !== null && <Glow {...place} square={king} light="alarm" calm={calm} />}
          {[...glowing].map((square) => <Glow key={square} {...place} square={square} light="hint" calm={calm} />)}
          {showCoordinates && <Coordinates theme={theme} {...place} />}
          {targets && [...targets].map((square) => <Target key={square} {...place} square={square} capture={occupied.has(square)} />)}
          <Reticle hover={hover} ready={ready} {...place} />
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {[...shown.leaving, ...shown.pieces].map((piece) => (
              <FloatingPiece
                key={piece.id}
                slot={slots[piece.id]!}
                type={piece.type}
                ink={inkFor(pieceSet, piece.color)}
                cell={cell}
                onTop={shown.top.includes(piece.id) || piece.square === picked || piece.square === asking?.from}
              />
            ))}
          </View>
          <Stars stars={starred} occupied={occupied} {...place} />
          {arrows.length > 0 && <Arrows arrows={arrows} {...place} faded={picked !== null} />}
          {judged.map(({ square, verdict }) => verdict && <Badge key={square} {...place} square={square} verdict={verdict} />)}
          <AccessGrid labels={labels} selected={chosen} pressable={playable} {...place} onActivate={onActivate} />
        </View>
      </GestureDetector>
      {asking && (
        <View accessibilityViewIsModal style={[styles.over, { left: frame, top: frame, width: board, height: board }]}>
          <PromotionPicker
            square={asking.to} color={turn} {...place} theme={theme} pieces={pieceSet} calm={calm}
            onChoose={choosePromotion} onCancel={cancelPromotion}
          />
        </View>
      )}
      {WEB && <Txt accessibilityLiveRegion="polite" style={styles.spoken}>{spoken}</Txt>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Phones set to a right-to-left language would otherwise mirror the squares but not the pieces.
  frame: { borderRadius: 5, ...(WEB ? null : { direction: 'ltr' }) },
  piece: { position: 'absolute', left: 0, top: 0 },
  over: { position: 'absolute', zIndex: 3 },
  spoken: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' },
});
