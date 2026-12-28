import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { juice } from '../../audio';
import { Portrait, Speech } from '../../coach';
import { Beneath, Button, Confetti, HeartCount, Sheet, mix, useHearts } from '../../components';
import { ChessBoard } from '../../components/board';
import { lessonMeta } from '../../data/curriculum';
import type { TabScreenProps } from '../../navigation/types';
import { BOARD_THEMES, HEARTS_PRICE, MAX_OIL, OIL_PRICE, PIECE_SETS, useBoardStyle, useProgress } from '../../progression';
import { Icon, MAX_WIDTH, Txt, color, radius, space } from '../../theme';
import type { BoardTheme, PieceSet, Unlock } from '../../types/cosmetics';
import { Swatch } from './Goods';
import { Awning, Shelf } from './Stall';

type Goods = { kind: 'theme'; item: BoardTheme } | { kind: 'set'; item: PieceSet };

/** A quiet opening with every kind of piece in sight. */
const SHOWROOM = 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';

const PATTER = [
  'Look with your eyes, love. Looking with your hands costs four tempi.',
  'Everything here fell off something. Do not ask what it was attached to.',
  'No refunds, no returns, no questions about the crown.',
  'I am a magpie. If it did not shine, I would not be carrying it.',
];

export function earnText(unlock: Unlock): string {
  switch (unlock.kind) {
    case 'start':
      return 'Yours from the start';
    case 'price':
      return `${unlock.tempi} tempi`;
    case 'streak':
      return `Keep the lantern lit for ${unlock.nights} nights`;
    case 'boss':
      return `Topple ${lessonMeta(unlock.lesson)?.boss ?? 'the boss'} on square ${unlock.lesson}`;
  }
}

/** Swindle's stall: boards, pieces, hearts and oil. */
export function ShopScreen(_: TabScreenProps<'Shop'>) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tempi = useProgress((s) => s.tempi);
  const unlocked = useProgress((s) => s.unlocked);
  const worn = useBoardStyle();
  const [held, setHeld] = useState<Goods | null>(null);
  const [party, setParty] = useState(0);
  const patter = useMemo(() => PATTER[Math.floor(Math.random() * PATTER.length)]!, []);

  const column = Math.min(width, MAX_WIDTH) - space.l * 2;
  const cell = Math.floor((column - space.l) / 2 / 4) - 2;
  const themes = BOARD_THEMES.map((item): Goods => ({ kind: 'theme', item }));
  const sets = PIECE_SETS.map((item): Goods => ({ kind: 'set', item }));

  const shelf = (goods: Goods[]) => {
    const rows = Array.from({ length: Math.ceil(goods.length / 2) }, (_unused, i) => goods.slice(i * 2, i * 2 + 2));
    return rows.map((row) => (
      <View key={row[0]!.item.id} style={styles.row}>
        <View style={styles.standing}>
          {row.map((thing) => {
            const { item, kind } = thing;
            const mine = unlocked.includes(item.id);
            const on = item.id === (kind === 'theme' ? worn.theme.id : worn.pieces.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => setHeld(thing)}
                onPressIn={() => juice('tap')}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${kind === 'theme' ? 'board' : 'pieces'}. ${on ? 'On your board now' : mine ? 'Yours' : earnText(item.unlock)}`}
                style={({ pressed }) => [styles.thing, pressed && styles.picked]}
              >
                <View style={mine ? null : styles.dim}>
                  <Swatch theme={kind === 'theme' ? item : worn.theme} pieces={kind === 'set' ? item : worn.pieces} cell={cell} />
                </View>
              </Pressable>
            );
          })}
        </View>
        <Shelf />
        <View style={styles.tags}>
          {row.map(({ item, kind }) => {
            const mine = unlocked.includes(item.id);
            const on = item.id === (kind === 'theme' ? worn.theme.id : worn.pieces.id);
            return (
              <View key={item.id} style={styles.tag} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Txt variant="label" numberOfLines={1}>
                  {item.name}
                </Txt>
                <Status unlock={item.unlock} mine={mine} on={on} rich={tempi} />
              </View>
            );
          })}
        </View>
      </View>
    ));
  };

  return (
    <View style={styles.root}>
      <Beneath covered={held !== null}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top }}>
          <Awning width={width} />
          <View style={styles.column}>
            <View style={styles.counter}>
              <Portrait who="swindle" mood="smug" size={124} />
              <View style={styles.patter}>
                <Speech text={patter} who="swindle" mood="smug" portrait={false} />
              </View>
            </View>
            <Shelf />
            <Supplies onBought={() => setParty((n) => n + 1)} />
            <View style={styles.section}>
              <Txt variant="title">Boards</Txt>
              <Purse amount={tempi} />
            </View>
            {shelf(themes)}
            <View style={styles.section}>
              <Txt variant="title">Pieces</Txt>
            </View>
            {shelf(sets)}
          </View>
        </ScrollView>
      </Beneath>
      <Sheet open={held !== null} onClose={() => setHeld(null)} label={held?.item.name ?? 'Goods'} bottomInset={false}>
        {held ? <Counter goods={held} onBought={() => setParty((n) => n + 1)} onClose={() => setHeld(null)} /> : null}
      </Sheet>
      <Confetti run={party} />
    </View>
  );
}

function Purse({ amount }: { amount: number }) {
  return (
    <View accessible accessibilityLabel={`You have ${amount} tempi`} style={styles.purse}>
      <Icon name="tempi" size={22} color={color.lanternGlow} />
      <Txt variant="label" tint={color.lanternGlow}>
        {amount.toLocaleString('en-GB')}
      </Txt>
    </View>
  );
}

function Status({ unlock, mine, on, rich }: { unlock: Unlock; mine: boolean; on: boolean; rich: number }) {
  if (on)
    return (
      <View style={styles.status}>
        <Icon name="check" size={16} color={color.verdigrisBright} strokeWidth={3} />
        <Txt variant="small" tint={color.verdigrisBright}>
          In use
        </Txt>
      </View>
    );
  if (mine)
    return (
      <Txt variant="small" tint={color.boneDim}>
        Yours
      </Txt>
    );
  if (unlock.kind === 'price') {
    const tint = rich >= unlock.tempi ? color.lanternGlow : color.boneDim;
    return (
      <View style={styles.status}>
        <Icon name="tempi" size={16} color={tint} />
        <Txt variant="small" tint={tint}>
          {unlock.tempi}
        </Txt>
      </View>
    );
  }
  return (
    <View style={styles.status}>
      <Icon name={unlock.kind === 'streak' ? 'lantern' : 'lock'} size={15} color={color.boneDim} />
      <Txt variant="small" tint={color.boneDim}>
        {unlock.kind === 'streak' ? `${unlock.nights} nights` : unlock.kind === 'boss' ? `Square ${unlock.lesson}` : ''}
      </Txt>
    </View>
  );
}

/** One thing taken off the shelf, tried on, and paid for. */
function Counter({ goods, onBought, onClose }: { goods: Goods; onBought: () => void; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const { item, kind } = goods;
  const tempi = useProgress((s) => s.tempi);
  const mine = useProgress((s) => s.unlocked.includes(item.id));
  const buy = useProgress((s) => s.buy);
  const equip = useProgress((s) => s.equip);
  const worn = useBoardStyle();
  const on = item.id === (kind === 'theme' ? worn.theme.id : worn.pieces.id);
  const price = item.unlock.kind === 'price' ? item.unlock.tempi : null;
  const size = Math.floor(Math.min(width - 96, height * 0.36, 320) / 8) * 8;

  return (
    <>
      <View style={styles.preview}>
        <ChessBoard fen={SHOWROOM} size={size} mode="view" theme={kind === 'theme' ? item : undefined} pieces={kind === 'set' ? item : undefined} />
      </View>
      <Txt variant="title">{item.name}</Txt>
      <Speech text={item.pitch} who="swindle" mood="smug" portrait={false} typed={false} />
      {on ? (
        <Button label="On your board now" kind="plain" icon="check" onPress={onClose} />
      ) : mine ? (
        <Button
          label={kind === 'theme' ? 'Use this board' : 'Use these pieces'}
          onPress={() => {
            equip(item.id);
            juice('correct');
            onClose();
          }}
        />
      ) : price !== null ? (
        <Button
          label={tempi >= price ? `Buy for ${price} tempi` : `Costs ${price} tempi, you have ${tempi}`}
          icon="tempi"
          quiet
          disabled={tempi < price}
          onPress={() => {
            if (!buy(item.id)) return;
            juice('unlock');
            onBought();
          }}
        />
      ) : (
        <View style={styles.earn}>
          <Icon name={item.unlock.kind === 'streak' ? 'lantern' : 'swords'} size={22} color={color.lanternGlow} />
          <Txt variant="body" style={styles.grow}>{`${earnText(item.unlock)} to earn it.`}</Txt>
        </View>
      )}
    </>
  );
}

const FLASK = 'M16 4H28V9L26 11V17C33 20 37 26 37 32C37 39 31 43 22 43S7 39 7 32C7 26 11 20 18 17V11L16 9Z';
const OIL = 'M10 30C14 27 18 33 22 30S30 27 34 30C35 37 30 40 22 40S9 37 10 30Z';

/** Things that get used up. */
function Supplies({ onBought }: { onBought: () => void }) {
  const tempi = useProgress((s) => s.tempi);
  const oil = useProgress((s) => s.streak.oil);
  const buyHearts = useProgress((s) => s.buyHearts);
  const buyOil = useProgress((s) => s.buyOil);
  const { hearts, nextIn } = useHearts();
  const label = (price: number, full: boolean, enough: string) => (full ? enough : tempi >= price ? `Buy for ${price}` : `Costs ${price}`);
  return (
    <View style={styles.supplies}>
      <View style={styles.supply}>
        <View style={styles.sample}>
          <HeartCount count={hearts} size={34} />
        </View>
        <View style={styles.what}>
          <Txt variant="label">Fresh hearts</Txt>
          <Txt variant="small" tint={color.boneDim}>
            All five, filled at once
          </Txt>
        </View>
        <Button
          label={label(HEARTS_PRICE, nextIn === null, 'Full')}
          hint={`Refill all hearts for ${HEARTS_PRICE} tempi`}
          icon={nextIn === null ? undefined : 'tempi'}
          kind="plain"
          small
          quiet
          wide={false}
          disabled={nextIn === null || tempi < HEARTS_PRICE}
          onPress={() => {
            if (buyHearts()) {
              juice('heart-gained');
              onBought();
            }
          }}
        />
      </View>
      <View style={styles.supply}>
        <View style={styles.sample}>
          <Svg width={40} height={44} viewBox="0 0 44 46">
            <Path d={FLASK} fill={mix(color.moon, color.lampblack, 0.62)} stroke={color.moon} strokeWidth={1.6} />
            {oil > 0 ? <Path d={OIL} fill={color.lantern} /> : null}
          </Svg>
        </View>
        <View style={styles.what}>
          <Txt variant="label">Spare oil</Txt>
          <Txt variant="small" tint={color.boneDim}>{`Covers one missed night. You have ${oil} of ${MAX_OIL}`}</Txt>
        </View>
        <Button
          label={label(OIL_PRICE, oil >= MAX_OIL, 'Full')}
          hint={`Buy a flask of spare oil for ${OIL_PRICE} tempi`}
          icon={oil >= MAX_OIL ? undefined : 'tempi'}
          kind="plain"
          small
          quiet
          wide={false}
          disabled={oil >= MAX_OIL || tempi < OIL_PRICE}
          onPress={() => {
            if (buyOil()) {
              juice('tempi');
              onBought();
            }
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.lampblack },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.l, paddingBottom: space.xxl },
  counter: { flexDirection: 'row', alignItems: 'flex-end', gap: space.l, marginTop: space.s },
  patter: { flex: 1, paddingBottom: space.l },
  supplies: { gap: space.l, paddingTop: space.s, paddingBottom: space.s },
  supply: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', columnGap: space.s, rowGap: space.xs },
  what: { flexGrow: 1, flexShrink: 1, flexBasis: 108 },
  sample: { width: 52, alignItems: 'center' },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xl, marginBottom: space.m },
  purse: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: { marginBottom: space.l },
  standing: { flexDirection: 'row', justifyContent: 'space-between' },
  thing: { width: '48%', alignItems: 'center', justifyContent: 'flex-end' },
  picked: { transform: [{ translateY: -5 }] },
  dim: { opacity: 0.55 },
  tags: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  tag: { width: '48%', alignItems: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  preview: { alignSelf: 'center' },
  earn: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m, borderRadius: radius.m, borderWidth: 1, borderColor: color.hairline },
  grow: { flex: 1 },
});
