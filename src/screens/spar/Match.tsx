import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { juice } from '../../audio';
import { Portrait, Speech } from '../../coach';
import { Beneath, Button, Confetti, IconButton, Screen, Sheet, useAwake, useBackButton } from '../../components';
import { ChessBoard } from '../../components/board';
import { useGame, type BotProfile, type Game } from '../../engine';
import { useProgress } from '../../progression';
import { Icon, MAX_WIDTH, Txt, color, space } from '../../theme';

const SMALLEST_BOARD = 232;
const SMALLEST_RIVAL = 88;
const FOOT = 58;

export interface MatchProps {
  bot: BotProfile;
  player: Color;
  onAgain: () => void;
  onLeave: () => void;
}

type Ending = { won: boolean; drawn: boolean; reason: string; reward: { xp: number; tempi: number } | null };

/** One full game. */
export function Match({ bot, player, onAgain, onLeave }: MatchProps) {
  useAwake();
  const { width } = useWindowDimensions();
  const game = useGame({ player, level: bot.level });
  const [ending, setEnding] = useState<Ending | null>(null);
  const [asking, setAsking] = useState(false);
  const [looking, setLooking] = useState(false);
  const [party, setParty] = useState(0);
  const [room, setRoom] = useState(0);
  const settled = useRef(false);

  useEffect(() => {
    if (game.status === 'playing' || settled.current) return;
    settled.current = true;
    const won = game.status === 'won';
    const reward = won ? useProgress.getState().winSpar(bot.id) : null;
    const timer = setTimeout(() => {
      juice(won ? 'victory' : game.status === 'lost' ? 'toppled' : 'boss-phase');
      if (won) setParty(1);
      setEnding({ won, drawn: game.status === 'drawn', reason: game.reason, reward });
    }, 750);
    return () => clearTimeout(timer);
  }, [game.status, game.reason, bot.id]);

  const resign = () => {
    settled.current = true;
    setAsking(false);
    juice('toppled');
    setEnding({ won: false, drawn: false, reason: 'You resigned', reward: null });
  };
  useBackButton(!ending && !asking, () => setAsking(true));

  const column = Math.min(width, MAX_WIDTH) - space.l * 2;
  const size = Math.floor(Math.max(SMALLEST_BOARD, Math.min(column, room - FOOT - SMALLEST_RIVAL)) / 8) * 8;
  const figure = Math.min(210, Math.max(SMALLEST_RIVAL, room - size - FOOT - space.s));
  const over = ending !== null || game.status !== 'playing';
  const moves = useMemo(() => pairs(game.history), [game.history]);

  return (
    <View style={styles.root}>
      <Beneath covered={asking || (ending !== null && !looking)}>
        <Screen bottomInset={false}>
          <View style={styles.page} onLayout={(event: LayoutChangeEvent) => setRoom(Math.floor(event.nativeEvent.layout.height))}>
            {room > 0 ? (
              <>
                <View style={styles.rival}>
                  <View style={styles.figure}>
                    <Portrait who="boss" look={bot.look} mood={over ? (ending?.won ? 'shocked' : 'smug') : game.thinking ? 'thinking' : 'determined'} size={figure} />
                  </View>
                  <View style={styles.name}>
                    <Txt variant="name">{bot.name}</Txt>
                    <Txt variant="body" tint={game.turn === player && !over ? color.lanternGlow : color.boneDim} accessibilityLiveRegion="polite">
                      {over ? (ending?.reason ?? game.reason) : game.thinking || game.turn !== player ? 'Thinking' : 'Your move'}
                    </Txt>
                  </View>
                  <View style={styles.flag}>
                    <IconButton icon="flag" label="Resign" onPress={() => setAsking(true)} disabled={over} />
                  </View>
                </View>
                <View style={styles.board}>
                  <ChessBoard
                    fen={game.fen}
                    size={size}
                    mode="move"
                    orientation={player}
                    lastMove={game.lastMove}
                    onMove={(move) => !over && game.play(move.uci)}
                    disabled={over || game.thinking || game.turn !== player}
                  />
                </View>
                <View style={styles.foot}>
                  <View
                    style={styles.grow}
                    accessible
                    accessibilityLabel={game.history.length ? `Last moves: ${moves.slice(-2).join(', ')}` : `You have the ${player === 'w' ? 'white' : 'black'} pieces`}
                  >
                    <Txt variant="small" tint={color.boneDim} numberOfLines={1}>
                      {moves.length ? moves.slice(-3).join('   ') : `You have the ${player === 'w' ? 'white' : 'black'} pieces`}
                    </Txt>
                  </View>
                  <Button
                    label="Undo"
                    icon="undo-2"
                    kind="plain"
                    small
                    wide={false}
                    disabled={over || game.thinking || game.history.length < (player === 'w' ? 2 : 3)}
                    onPress={() => game.undo()}
                  />
                </View>
              </>
            ) : null}
          </View>
        </Screen>
      </Beneath>

      <Sheet open={asking} onClose={() => setAsking(false)} label="Resign this game?" bottomInset={false}>
        <Txt variant="title">Resign this game?</Txt>
        <Txt variant="body" tint={color.boneDim}>
          It counts as a loss, which costs nothing but pride.
        </Txt>
        <Button label="Keep playing" onPress={() => setAsking(false)} />
        <Button label="Resign" kind="plain" icon="flag" onPress={resign} />
      </Sheet>

      <Sheet open={ending !== null && !looking} onClose={() => setLooking(true)} label="The game is over" bottomInset={false}>
        {ending ? <Verdict bot={bot} ending={ending} onAgain={onAgain} onLeave={onLeave} /> : null}
      </Sheet>
      {ending && looking ? (
        <View style={styles.after}>
          <Button label="What now?" kind="plain" small wide={false} onPress={() => setLooking(false)} />
        </View>
      ) : null}
      <Confetti run={party} />
    </View>
  );
}

function Verdict({ bot, ending, onAgain, onLeave }: { bot: BotProfile; ending: Ending; onAgain: () => void; onLeave: () => void }) {
  const { won, drawn, reason, reward } = ending;
  return (
    <>
      <View style={styles.result}>
        <Portrait who="boss" look={bot.look} mood={won ? 'shocked' : drawn ? 'thinking' : 'smug'} size={104} />
        <View style={styles.grow}>
          <Txt variant="title" tint={won ? color.lanternGlow : color.bone}>
            {won ? 'You won' : drawn ? 'A draw' : `${bot.name} won`}
          </Txt>
          <Txt variant="body" tint={color.boneDim}>
            {reason}
          </Txt>
        </View>
      </View>
      {drawn ? null : <Speech text={won ? bot.concede : bot.gloat} who="boss" look={bot.look} mood={won ? 'sad' : 'smug'} portrait={false} />}
      {reward ? (
        <View style={styles.reward} accessible accessibilityLabel={`${reward.xp} XP and ${reward.tempi} tempi`}>
          <Icon name="sparkles" size={22} color={color.lantern} />
          <Txt variant="label">{`+${reward.xp} XP`}</Txt>
          <Icon name="tempi" size={22} color={color.lanternGlow} />
          <Txt variant="label">{`+${reward.tempi} tempi`}</Txt>
        </View>
      ) : null}
      <Button label={won ? 'Play again' : 'Rematch'} hint={`${won ? 'Play again' : 'Rematch'}, with the other colour`} onPress={onAgain} />
      <Button label="Choose someone else" kind="plain" onPress={onLeave} />
    </>
  );
}

/** ["1. e4 e5", "2. Nf3"] */
function pairs(history: Game['history']): string[] {
  const out: string[] = [];
  for (let i = 0; i < history.length; i += 2) out.push(`${i / 2 + 1}. ${history[i]}${history[i + 1] ? ` ${history[i + 1]}` : ''}`);
  return out;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.lampblack },
  page: { flex: 1 },
  rival: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
  figure: { marginBottom: -3, zIndex: 1 },
  name: { flex: 1, paddingLeft: space.m, paddingBottom: space.m },
  flag: { alignSelf: 'flex-start', marginRight: -space.m, marginTop: space.xs },
  board: { alignSelf: 'center' },
  grow: { flex: 1 },
  foot: { height: FOOT, flexDirection: 'row', alignItems: 'center', gap: space.m },
  result: { flexDirection: 'row', alignItems: 'flex-end', gap: space.l },
  reward: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  after: { position: 'absolute', left: 0, right: 0, bottom: space.xl, alignItems: 'center' },
});
