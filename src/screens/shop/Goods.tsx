import type { Color, PieceSymbol } from 'chess.js';
import { StyleSheet, View } from 'react-native';
import { PieceArt } from '../../components/board';
import { BOARD_THEMES, PIECE_SETS, useBoardStyle } from '../../progression';
import { Txt, color, radius, space } from '../../theme';
import type { BoardTheme, PieceSet } from '../../types/cosmetics';

type Man = readonly [PieceSymbol, Color];

/** Who stands where: both colours, on both colours of square. */
const STANDING: readonly (readonly (Man | null)[])[] = [
  [['r', 'b'], null, ['q', 'b'], null],
  [null, ['n', 'w'], null, ['k', 'w']],
];

/** A corner of a board, wearing a theme and a set. */
export function Swatch({ theme, pieces, cell = 44, columns = 4 }: { theme: BoardTheme; pieces: PieceSet; cell?: number; columns?: 3 | 4 }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.frame, { backgroundColor: theme.frame }]}>
      {STANDING.map((row, y) => (
        <View key={y} style={styles.row}>
          {row.slice(0, columns).map((man, x) => (
            <View key={x} style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center', backgroundColor: (x + y) % 2 ? theme.dark : theme.light }}>
              {man ? <PieceArt type={man[0]} color={man[1]} size={cell * 0.94} pieces={pieces} /> : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Something new from under Swindle's wing. */
export function Unlocked({ id }: { id: string }) {
  const worn = useBoardStyle();
  const theme = BOARD_THEMES.find((item) => item.id === id);
  const set = PIECE_SETS.find((item) => item.id === id);
  const item = theme ?? set;
  if (!item) return null;
  return (
    <View style={styles.unlocked}>
      <Swatch theme={theme ?? worn.theme} pieces={set ?? worn.pieces} cell={34} columns={3} />
      <View style={styles.words}>
        <Txt variant="name" tint={color.lanternGlow}>
          {item.name}
        </Txt>
        <Txt variant="small" tint={color.boneDim}>
          {theme ? 'A new board. Put it on in the shop.' : 'A new set of pieces. Put it on in the shop.'}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { padding: 4, borderRadius: radius.s, alignSelf: 'flex-start' },
  row: { flexDirection: 'row' },
  unlocked: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  words: { flex: 1, gap: 2 },
});
