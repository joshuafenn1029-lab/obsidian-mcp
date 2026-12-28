import { useState } from 'react';
import type { Color } from 'chess.js';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { juice } from '../../audio';
import { Portrait, Speech } from '../../coach';
import { Button, Glow, Page, Screen } from '../../components';
import { PieceArt } from '../../components/board';
import { BOTS, type BotProfile } from '../../engine';
import { useCalm, useProgress } from '../../progression';
import { Icon, MAX_WIDTH, MIN_TOUCH, Txt, color, radius, space } from '../../theme';

const STRENGTH = ['', 'Gentle', 'Awake', 'Sharp', 'Dangerous', 'Merciless'];

/** Everyone who is willing to play, standing in a row. */
export function Lineup({ onPlay }: { onPlay: (bot: BotProfile, player: Color) => void }) {
  const calm = useCalm();
  const { width, height } = useWindowDimensions();
  const wins = useProgress((s) => s.sparWins);
  const [chosen, setChosen] = useState(0);
  const [side, setSide] = useState<Color>('w');
  const bot = BOTS[chosen];
  const column = Math.min(width, MAX_WIDTH) - space.l * 2;
  const figure = Math.min(column * 0.5, 260, Math.max(130, height * 0.26));
  const small = Math.min(72, Math.max(MIN_TOUCH, (column - space.s * (BOTS.length - 1)) / Math.max(1, BOTS.length)));

  return (
    <Screen world="tactical-arena" shade="page" wide bottomInset={false}>
      <Page style={styles.page}>
        <View>
          <Txt variant="title">Spar</Txt>
          {height > 700 ? (
            <Txt variant="body" tint={color.boneDim}>
              A full game, no hearts at stake. A win pays, and keeps the lantern lit.
            </Txt>
          ) : null}
        </View>
        {bot ? (
          <>
            <View style={styles.stage}>
              <Animated.View key={bot.id} entering={calm ? undefined : FadeIn.duration(220)} style={styles.figure}>
                <Glow width={figure * 1.7} height={figure * 0.5} tint={color.lantern} strength={0.4} style={{ position: 'absolute', bottom: -figure * 0.2 }} />
                <Portrait who="boss" look={bot.look} mood="determined" size={figure} />
              </Animated.View>
              <View style={styles.words}>
                <Txt variant="name" tint={color.lanternGlow}>
                  {bot.name}
                </Txt>
                <Txt variant="body" tint={color.boneDim}>
                  {bot.title}
                </Txt>
                <View accessible accessibilityLabel={`Strength ${bot.level} of 5, ${STRENGTH[bot.level]}`} style={styles.strength}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Icon key={n} name="swords" size={17} color={n <= bot.level ? color.waxBright : color.hairline} strokeWidth={2.4} />
                  ))}
                  <Txt variant="small">{STRENGTH[bot.level]}</Txt>
                </View>
                {wins[bot.id] ? <Txt variant="small" tint={color.boneDim}>{`Beaten ${wins[bot.id] === 1 ? 'once' : `${wins[bot.id]} times`}`}</Txt> : null}
              </View>
            </View>
            <Speech key={bot.id} text={bot.hello} who="boss" look={bot.look} mood="smug" portrait={false} />

            <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Choose an opponent">
              {BOTS.map((other, i) => (
                <Pressable
                  key={other.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: i === chosen }}
                  accessibilityLabel={`${other.name}, strength ${other.level} of 5`}
                  onPressIn={() => juice('tap')}
                  onPress={() => setChosen(i)}
                  style={[styles.other, { width: small, height: small * 1.24 }, i === chosen && styles.chosen]}
                >
                  <View style={i === chosen ? null : styles.waiting}>
                    <Portrait who="boss" look={other.look} mood="thinking" size={small * 1.02} />
                  </View>
                </Pressable>
              ))}
            </View>

            <View style={styles.sides} accessibilityRole="radiogroup" accessibilityLabel="Choose your pieces">
              {(['w', 'b'] as const).map((colour) => (
                <Pressable
                  key={colour}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: side === colour }}
                  accessibilityLabel={colour === 'w' ? 'White, moves first' : 'Black, moves second'}
                  onPressIn={() => juice('tap')}
                  onPress={() => setSide(colour)}
                  style={[styles.side, side === colour && styles.chosen]}
                >
                  <PieceArt type="k" color={colour} size={34} />
                  <Txt variant="label" tint={side === colour ? color.bone : color.boneDim}>
                    {colour === 'w' ? 'White' : 'Black'}
                  </Txt>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <Txt variant="story" tint={color.boneDim}>
            The lists are empty. Everybody has gone to find their other glove.
          </Txt>
        )}
      </Page>
      {bot ? (
        <View style={styles.foot}>
          <Button label={`Play ${bot.name}`} onPress={() => onPlay(bot, side)} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.l, paddingTop: space.l, paddingBottom: space.l, justifyContent: 'space-between' },
  foot: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.l, paddingVertical: space.m },
  stage: { flexDirection: 'row', alignItems: 'flex-end', gap: space.l },
  figure: { alignItems: 'center', justifyContent: 'flex-end' },
  words: { flex: 1, gap: 3, paddingBottom: space.s },
  strength: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.s },
  other: { alignItems: 'center', justifyContent: 'flex-end', borderRadius: radius.s, borderBottomWidth: 3, borderBottomColor: 'transparent', overflow: 'hidden' },
  waiting: { opacity: 0.5 },
  chosen: { borderBottomColor: color.lantern, borderBottomWidth: 3 },
  sides: { flexDirection: 'row', gap: space.m },
  side: {
    flex: 1,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    backgroundColor: color.soot,
    borderRadius: radius.m,
    borderBottomWidth: 3,
    borderBottomColor: color.hairline,
  },
});
