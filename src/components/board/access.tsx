/** One invisible button per square, so the whole board can be read, and played, without seeing it. */
import { memo, useCallback, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type AccessibilityActionEvent, type HostInstance, type KeyDownEvent } from 'react-native';
import { colOf, readingOrder, rowOf } from './geometry';

const WEB = Platform.OS === 'web';
const ACTIVATE = [{ name: 'activate' }];
const ORDER = { up: readingOrder(false), flipped: readingOrder(true) };
const ARROWS: Record<string, [col: number, row: number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

interface SquareButtonProps {
  square: number;
  label: string;
  selected: boolean;
  /** False on boards that are only for looking at. */
  pressable: boolean;
  /** The square that Tab stops at on the web. */
  current: boolean;
  cell: number;
  flipped: boolean;
  onActivate: (square: number) => void;
  hold: (square: number, node: HostInstance | null) => void;
}

const SquareButton = memo(function SquareButton({ square, label, selected, pressable, current, cell, flipped, onActivate, hold }: SquareButtonProps) {
  const activate = () => onActivate(square);
  return (
    <View
      ref={(node) => hold(square, node)}
      accessible
      accessibilityRole={pressable ? 'button' : WEB ? 'image' : 'none'}
      accessibilityLabel={label}
      aria-selected={selected}
      accessibilityActions={pressable ? ACTIVATE : undefined}
      onAccessibilityAction={(event: AccessibilityActionEvent) => event.nativeEvent.actionName === 'activate' && activate()}
      tabIndex={WEB ? (current ? 0 : -1) : undefined}
      // A real tap already went to the gesture. Clicks made by a keyboard or a screen reader have no click count.
      onClick={WEB && pressable ? (event) => (event as unknown as { detail?: number }).detail === 0 && activate() : undefined}
      style={[styles.square, { width: cell, height: cell, left: colOf(square, flipped) * cell, top: rowOf(square, flipped) * cell }]}
    />
  );
});

export interface AccessGridProps {
  /** One label per square, a1 first. */
  labels: string[];
  selected: ReadonlySet<number>;
  pressable: boolean;
  cell: number;
  flipped: boolean;
  onActivate: (square: number) => void;
}

export function AccessGrid({ labels, selected, pressable, cell, flipped, onActivate }: AccessGridProps) {
  const order = flipped ? ORDER.flipped : ORDER.up;
  const nodes = useRef(new Map<number, HostInstance>());
  const hold = useCallback((square: number, node: HostInstance | null) => {
    if (node) nodes.current.set(square, node);
    else nodes.current.delete(square);
  }, []);
  const [current, setCurrent] = useState(() => order[0]!);

  /** Web keyboards: arrows walk the board. Enter and Space already click the square they are on. */
  const onKeyDown = (event: KeyDownEvent) => {
    const step = ARROWS[event.nativeEvent.key];
    if (!step) return;
    event.preventDefault();
    const col = Math.min(7, Math.max(0, colOf(current, flipped) + step[0]));
    const row = Math.min(7, Math.max(0, rowOf(current, flipped) + step[1]));
    const next = order[row * 8 + col]!;
    setCurrent(next);
    nodes.current.get(next)?.focus();
  };

  return (
    <View style={StyleSheet.absoluteFill} onKeyDown={WEB ? onKeyDown : undefined}>
      {order.map((square) => (
        <SquareButton
          key={square}
          square={square}
          label={labels[square]!}
          selected={selected.has(square)}
          pressable={pressable}
          current={square === current}
          cell={cell}
          flipped={flipped}
          onActivate={onActivate}
          hold={hold}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ square: { position: 'absolute' } });
