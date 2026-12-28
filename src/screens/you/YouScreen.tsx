import { useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { juice } from '../../audio';
import { Portrait, Speech, remark } from '../../coach';
import { Bar, Beneath, Button, Glow, Page, Screen, Sheet } from '../../components';
import { SwitchRow } from '../../components/kit/Switch';
import { LAST_LESSON } from '../../data/curriculum';
import type { TabScreenProps } from '../../navigation/types';
import { MAX_OIL, currentLesson, levelFor, useProgress } from '../../progression';
import { Icon, MAX_WIDTH, Txt, color, space, worldOfLesson } from '../../theme';
import { LanternRope } from './LanternRope';
import { ScoreSheet } from './ScoreSheet';

export function YouScreen({ navigation }: TabScreenProps<'You'>) {
  const { width, height } = useWindowDimensions();
  const column = Math.min(width, MAX_WIDTH) - space.l * 2;
  const xp = useProgress((s) => s.xp);
  const lessons = useProgress((s) => s.lessons);
  const streak = useProgress((s) => s.streak);
  const falls = useProgress((s) => s.totalFalls);
  const sparWins = useProgress((s) => s.sparWins);
  const settings = useProgress((s) => s.settings);
  const set = useProgress((s) => s.set);
  const [wiping, setWiping] = useState(false);

  const watch = useMemo(() => (streak.nights > 1 ? remark('streak', streak.nights) : streak.nights === 0 && streak.best > 0 ? remark('streak-lost') : null), [streak.nights, streak.best]);

  const { level, title, into, needed } = levelFor(xp);
  const records = Object.entries(lessons)
    .filter(([number]) => Number(number) > 0)
    .map(([, record]) => record);
  const cleared = records.filter((record) => record.stars > 0).length;
  const stars = records.reduce((sum, record) => sum + record.stars, 0);
  const wins = Object.values(sparWins).reduce((sum, n) => sum + n, 0);
  const world = worldOfLesson(currentLesson(lessons));
  const figure = Math.min(170, height * 0.2);

  return (
    <View style={styles.root}>
      <Beneath covered={wiping}>
        <Screen world={world} shade="page" wide bottomInset={false}>
          <Page style={styles.page}>
            <View style={styles.hero}>
              <View style={styles.figure}>
                <Glow width={figure * 1.6} height={figure * 0.5} strength={0.4} style={{ position: 'absolute', bottom: -figure * 0.2 }} />
                <Portrait who="coach" mood="proud" size={figure} />
              </View>
              <View style={styles.grow}>
                <Txt variant="body" tint={color.boneDim}>{`Level ${level}`}</Txt>
                <Txt variant="title">{title}</Txt>
                <View style={styles.bar}>
                  <Bar value={into / needed} height={10} label={`XP towards level ${level + 1}`} />
                </View>
                <Txt variant="small" tint={color.boneDim}>{`${needed - into} XP to level ${level + 1}`}</Txt>
              </View>
            </View>

            <View>
              <LanternRope nights={streak.nights} best={streak.best} width={column} />
              <View style={styles.nights}>
                <Txt variant="name">{streak.nights === 0 ? 'The lantern is out' : streak.nights === 1 ? 'One night' : `${streak.nights} nights`}</Txt>
                <Txt variant="small" tint={color.boneDim}>
                  {streak.best > streak.nights ? `The longest was ${streak.best}` : streak.nights === 0 ? 'Finish a lesson, a boss or a spar to light it' : 'The longest so far'}
                </Txt>
              </View>
              <View style={styles.oil}>
                <Icon name="droplet" size={20} color={streak.oil > 0 ? color.lantern : color.boneDim} filled={streak.oil > 0} />
                <Txt variant="body" style={styles.grow}>
                  {streak.oil === 0 ? 'No spare oil. One missed night puts it out.' : streak.oil === 1 ? 'Spare oil for one missed night.' : 'Spare oil for two missed nights.'}
                </Txt>
                {streak.oil < MAX_OIL ? <Button label="Buy oil" kind="bare" onPress={() => navigation.navigate('Shop')} /> : null}
              </View>
            </View>

            <ScoreSheet
              rows={[
                { label: 'Squares climbed', value: `${cleared} of ${LAST_LESSON}` },
                { label: 'Stars', value: `${stars} of ${LAST_LESSON * 3}` },
                { label: 'Spars won', value: String(wins) },
                { label: 'Times toppled', value: String(falls) },
              ]}
            />

            <View>
              <Txt variant="name">Settings</Txt>
              <SwitchRow icon={settings.sound ? 'volume-2' : 'volume-x'} label="Sound" note="Pieces, bells and falling masonry" on={settings.sound} onChange={(on) => set('sound', on)} />
              <SwitchRow icon="vibrate" label="Vibration" note="A small thud when something lands" on={settings.haptics} onChange={(on) => set('haptics', on)} />
              <SwitchRow
                icon={settings.timers ? 'timer' : 'timer-off'}
                label="Boss timers"
                note="Off, and bosses wait as long as you like"
                on={settings.timers}
                onChange={(on) => set('timers', on)}
              />
              <SwitchRow icon="feather" label="Calm" note="No shaking, flashing or confetti" on={settings.calm} onChange={(on) => set('calm', on)} />
            </View>

            <Button label="Start over from square one" kind="bare" onPress={() => setWiping(true)} />
          </Page>
        </Screen>
      </Beneath>
      <Sheet open={wiping} onClose={() => setWiping(false)} label="Start over?" bottomInset={false}>
        {wiping ? (
          <Wipe
            cleared={cleared}
            level={level}
            onClose={() => setWiping(false)}
            onWiped={() => {
              setWiping(false);
              navigation.navigate('Climb');
            }}
          />
        ) : null}
      </Sheet>
    </View>
  );
}

/** Two different buttons in two different places, so nobody does this by accident. */
function Wipe({ cleared, level, onClose, onWiped }: { cleared: number; level: number; onClose: () => void; onWiped: () => void }) {
  const reset = useProgress((s) => s.reset);
  const [sure, setSure] = useState(false);
  return (
    <>
      <Txt variant="title">{sure ? 'There is no way back' : 'Start over?'}</Txt>
      <Txt variant="body" tint={color.boneDim}>
        {sure
          ? 'The save is erased the moment you press the red button.'
          : `This puts out ${cleared === 1 ? 'one lantern' : `${cleared} lanterns`} and takes back level ${level}, every tempo, every board and every set of pieces. Your settings go back to normal too.`}
      </Txt>
      {sure ? (
        <>
          <Button
            label="Erase everything"
            kind="danger"
            icon="skull"
            onPress={() => {
              reset();
              juice('toppled');
              onWiped();
            }}
          />
          <Button label="Keep my game" kind="plain" onPress={onClose} />
        </>
      ) : (
        <>
          <Button label="Keep my game" onPress={onClose} />
          <Button label="Start over" kind="bare" onPress={() => setSure(true)} />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  page: { gap: space.xl, paddingTop: space.xl, paddingBottom: space.xl },
  hero: { flexDirection: 'row', alignItems: 'flex-end', gap: space.l },
  figure: { alignItems: 'center', marginLeft: space.m },
  grow: { flex: 1 },
  bar: { marginTop: space.s, marginBottom: 3 },
  nights: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: space.m },
  oil: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 44 },
});
