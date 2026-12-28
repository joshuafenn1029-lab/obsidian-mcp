import type { Color, PieceSymbol } from 'chess.js';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { PIECE_NAMES } from '../../rules';
import { Txt, color as palette, radius } from '../../theme';
import type { BoardTheme, PieceSet } from '../../types/cosmetics';
import { colOf, rowOf } from './geometry';
import { PieceGlyph, inkFor } from './piece-art';

const CHOICES: PieceSymbol[] = ['q', 'r', 'b', 'n'];
const LIP = 4;

export interface PromotionPickerProps {
  square: number;
  color: Color;
  cell: number;
  flipped: boolean;
  theme: BoardTheme;
  pieces: PieceSet;
  calm: boolean;
  onChoose: (piece: PieceSymbol) => void;
  onCancel: () => void;
}

const capital = (word: string): string => word[0]!.toUpperCase() + word.slice(1);

/** Four slabs under the pawn that made it. Tapping anywhere else takes the move back. */
export function PromotionPicker({ square, color, cell, flipped, theme, pieces, calm, onChoose, onCancel }: PromotionPickerProps) {
  const board = cell * 8;
  const width = Math.min(board - 12, 4 * 84);
  const slab = (width - 20 - 3 * 6) / 4;
  const middle = (colOf(square, flipped) + 0.5) * cell;
  const left = Math.min(board - width - 6, Math.max(6, middle - width / 2));
  const above = rowOf(square, flipped) > 3;
  return (
    <Animated.View entering={calm ? undefined : FadeIn.duration(120)} style={StyleSheet.absoluteFill}>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancel promotion" onPress={onCancel} style={[StyleSheet.absoluteFill, styles.shade]} />
      <View style={[styles.tray, { width, left }, above ? { bottom: cell + 10 } : { top: cell + 10 }]}>
        <View style={[styles.pointer, { left: middle - left - 9 }, above ? styles.down : styles.up]} />
        <Txt variant="small" allowFontScaling={false} accessibilityRole="header" style={styles.title}>Promote to</Txt>
        <View style={styles.row}>
          {CHOICES.map((piece) => (
            <Pressable
              key={piece}
              accessibilityRole="button"
              accessibilityLabel={`Promote to ${PIECE_NAMES[piece]}`}
              onPress={() => onChoose(piece)}
              style={({ pressed }) => [styles.slab, { width: slab, backgroundColor: theme.light, borderBottomWidth: pressed ? 0 : LIP, marginTop: pressed ? LIP : 0 }]}
            >
              <PieceGlyph type={piece} ink={inkFor(pieces, color)} size={Math.min(slab - 8, 56)} />
              <Txt variant="small" allowFontScaling={false} tint={palette.lampblack} style={styles.name}>{capital(PIECE_NAMES[piece])}</Txt>
            </Pressable>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shade: { backgroundColor: palette.lampblack, opacity: 0.6 },
  tray: { position: 'absolute', padding: 10, paddingTop: 6, borderRadius: radius.m, backgroundColor: palette.soot, borderWidth: 1, borderColor: palette.hairline },
  pointer: {
    position: 'absolute', width: 16, height: 16, backgroundColor: palette.soot, borderColor: palette.hairline,
    borderLeftWidth: 1, borderTopWidth: 1,
  },
  up: { top: -9, transform: [{ rotate: '45deg' }] },
  down: { bottom: -9, transform: [{ rotate: '225deg' }] },
  title: { marginBottom: 6 },
  row: { flexDirection: 'row', gap: 6 },
  slab: { alignItems: 'center', borderRadius: radius.s, borderBottomColor: palette.lanternDeep, paddingVertical: 4 },
  name: { fontSize: 14, lineHeight: 18 },
});
