import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { juice } from '../../audio';
import { Speech, cheer, remark } from '../../coach';
import { Bar, Button, Confetti, Page, Screen, mix, veil } from '../../components';
import { CountUp } from '../../components/kit/CountUp';
import { lessonMeta } from '../../data/curriculum';
import { loadLesson } from '../../data/lessons';
import type { ResultsScreenProps } from '../../navigation/types';
import { levelFor, useCalm, useProgress } from '../../progression';
import { Icon, MAX_WIDTH, Txt, WORLDS, color, radius, space, worldOfLesson, type IconName } from '../../theme';
import type { LessonResult } from '../../types/progress';
import { Doorway } from './Doorway';
import { Unlocked } from '../shop/Goods';
import { STAR_GAP, Stars } from './Stars';

export function ResultsScreen({ navigation }: ResultsScreenProps) {
  const result = useProgress((s) => s.result);
  const home = () => navigation.popTo('Tabs', { screen: 'Climb' });
  if (!result) {
    return (
      <Screen world="beginner-dungeon" shade="page">
        <View style={styles.empty}>
          <Txt variant="title">Nothing to count</Txt>
          <Txt variant="body" tint={color.boneDim}>
            No fight has been won since the game was opened. The next one is waiting on the climb.
          </Txt>
          <Button label="Back to the climb" onPress={home} />
        </View>
      </Screen>
    );
  }
  return <Victory result={result} onNext={home} />;
}

/** One line of the takings, and the beat on which it appears. */
interface Beat {
  key: string;
  /** Milliseconds this beat keeps the stage to itself. */
  hold: number;
  node: ReactNode;
  enter?: () => void;
}

function Victory({ result, onNext }: { result: LessonResult; onNext: () => void }) {
  const calm = useCalm();
  const { width, height } = useWindowDimensions();
  const lesson = useMemo(() => loadLesson(result.lesson), [result.lesson]);
  const xp = useProgress((s) => s.xp);
  const world = lesson?.world ?? worldOfLesson(Math.max(1, result.lesson));
  const title = lesson?.title ?? lessonMeta(result.lesson)?.title ?? 'Finished';
  const boss = lesson?.boss.name ?? lessonMeta(result.lesson)?.boss ?? 'The boss';
  const finale = result.lesson === 100 && !result.practice;
  const rose = result.levelAfter > result.levelBefore;
  const starTime = 350 + result.stars * STAR_GAP;

  const beats = useMemo<Beat[]>(() => {
    const list: Beat[] = [];
    list.push({
      key: 'xp',
      hold: 950,
      enter: () => juice('tempi'),
      node: <LevelLine xp={xp} gained={result.xp} rose={rose} />,
    });
    const tempi = result.tempi + result.reclaimed;
    if (tempi > 0) {
      list.push({
        key: 'tempi',
        hold: 650,
        enter: () => juice('tempi'),
        node: (
          <Line icon="tempi" tint={color.lanternGlow} label="Tempi" note={result.reclaimed > 0 ? `${result.reclaimed} of them picked up off the floor` : undefined}>
            <CountUp variant="name" tint={color.lanternGlow} to={tempi} duration={600} format={(n) => `+${n}`} />
          </Line>
        ),
      });
    }
    if (rose) list.push({ key: 'level', hold: 900, enter: () => juice('level-up'), node: <LevelUp level={result.levelAfter} title={levelFor(xp).title} /> });
    if (result.litLantern) {
      list.push({
        key: 'lantern',
        hold: 700,
        enter: () => juice('lantern'),
        node: (
          <Line icon="lantern" tint={color.lantern} label={result.nights === 1 ? 'First night' : `Night ${result.nights}`} note="Your lantern burns until tomorrow">
            <Icon name="check" size={22} color={color.lantern} strokeWidth={3} />
          </Line>
        ),
      });
    }
    result.unlocked.forEach((id) => list.push({ key: id, hold: 700, enter: () => juice('unlock'), node: <Unlocked id={id} /> }));
    return list;
  }, [result, rose, xp]);

  const [shown, setShown] = useState(calm ? beats.length : 0);
  const [party, setParty] = useState(0);
  const over = shown >= beats.length;

  useEffect(() => {
    if (over) return;
    const next = beats[shown]!;
    const wait = shown === 0 ? starTime + 250 : beats[shown - 1]!.hold;
    const timer = setTimeout(() => {
      next.enter?.();
      setShown(shown + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [shown, over, beats, starTime]);

  useEffect(() => {
    const timer = setTimeout(() => setParty(1), result.stars === 3 ? starTime : starTime + 500);
    return () => clearTimeout(timer);
  }, [starTime, result.stars]);

  const lit = !result.litLantern || beats.findIndex((beat) => beat.key === 'lantern') < shown;
  const column = Math.min(width, MAX_WIDTH) - space.l * 2;
  const stage = Math.min(280, Math.max(150, height * 0.25));
  const [said] = useState(() =>
    finale ? remark('finale') : result.falls > 0 ? remark('won-after-falls', result.falls) : result.mistakes === 0 ? cheer('flawless') : cheer('after-struggle'),
  );
  const theme = WORLDS[world];

  return (
    <View style={styles.root}>
      <Screen world={world} shade="scene" wide>
        <Page style={styles.page}>
          <Pressable onPress={() => setShown(beats.length)} disabled={over} accessible={false} style={styles.scene}>
            <Stars count={result.stars} size={Math.min(76, height * 0.09)} />
            <Doorway world={world} great={result.tier === 'world'} width={column} height={stage} mood={result.stars === 3 ? 'excited' : 'proud'} lit={lit} />
            <Txt variant="title" center>
              {title}
            </Txt>
            <Txt variant="body" tint={color.boneDim} center>
              {result.practice
                ? 'Practised, and one heart back'
                : result.falls > 0
                  ? `${boss}, toppled after ${result.falls} ${result.falls === 1 ? 'fall' : 'falls'}`
                  : `${boss}, toppled first try`}
            </Txt>
          </Pressable>

          {shown > 0 ? (
            <Animated.View entering={calm ? undefined : FadeIn.duration(200)} style={[styles.ledger, { borderColor: mix(theme.accent, color.hairline, 0.6) }]}>
              {beats.slice(0, shown).map((beat) => (
                <Animated.View key={beat.key} entering={calm ? undefined : FadeInDown.duration(240)}>
                  {beat.node}
                </Animated.View>
              ))}
            </Animated.View>
          ) : null}

          {over ? (
            <Animated.View entering={calm ? undefined : FadeIn.duration(320)} style={styles.after}>
              {said ? <Speech text={said} who="coach" mood="proud" portrait={false} typed={false} /> : null}
              {lesson?.recap.length ? (
                <View style={styles.recap}>
                  <Txt variant="name">Yours to keep</Txt>
                  {lesson.recap.map((line) => (
                    <View key={line} style={styles.point}>
                      <View style={styles.diamond} />
                      <Txt variant="body" style={styles.grow}>
                        {line}
                      </Txt>
                    </View>
                  ))}
                </View>
              ) : null}
            </Animated.View>
          ) : null}
        </Page>
        <View style={styles.foot}>
          <Button
            label={over ? (result.practice || finale ? 'Back to the climb' : 'Next square') : 'Skip'}
            kind={over ? 'main' : 'plain'}
            onPress={() => (over ? onNext() : setShown(beats.length))}
          />
        </View>
      </Screen>
      <Confetti run={party} />
    </View>
  );
}

function Line({ icon, tint, label, note, children }: { icon: IconName; tint: string; label: string; note?: string; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <Icon name={icon} size={24} color={tint} filled={icon === 'lantern'} />
      <View style={styles.grow}>
        <Txt variant="label">{label}</Txt>
        {note ? (
          <Txt variant="small" tint={color.boneDim}>
            {note}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** The XP bar, filling from where it was before the fight. */
function LevelLine({ xp, gained, rose }: { xp: number; gained: number; rose: boolean }) {
  const now = levelFor(xp);
  const before = levelFor(Math.max(0, xp - gained));
  const [value, setValue] = useState(rose ? 0 : before.into / before.needed);
  useEffect(() => {
    const timer = setTimeout(() => setValue(now.into / now.needed), 120);
    return () => clearTimeout(timer);
  }, [now.into, now.needed]);
  return (
    <View style={styles.xp}>
      <View style={styles.line}>
        <Icon name="sparkles" size={24} color={color.lantern} />
        <View style={styles.grow}>
          <Txt variant="label">{`Level ${now.level}`}</Txt>
        </View>
        <CountUp variant="name" tint={color.lanternGlow} to={gained} duration={850} format={(n) => `+${n} XP`} />
      </View>
      <Bar value={value} label={`XP towards level ${now.level + 1}`} />
    </View>
  );
}

function LevelUp({ level, title }: { level: number; title: string }) {
  const [said] = useState(() => remark('level-up', level));
  return (
    <View style={styles.levelUp}>
      <View style={styles.stone}>
        <View style={styles.big} />
        <Txt variant="title" tint={color.lampblack} accessibilityRole="text">
          {level}
        </Txt>
      </View>
      <View style={styles.grow}>
        <Txt variant="name">{title}</Txt>
        <Txt variant="small" tint={color.boneDim}>
          {said}
        </Txt>
        <Txt variant="small" tint={color.lanternGlow}>
          Every heart is back
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.lampblack },
  empty: { flex: 1, justifyContent: 'center', gap: space.l },
  page: { gap: space.l, paddingTop: space.xl, paddingBottom: space.l },
  scene: { alignItems: 'center', gap: space.xs },
  ledger: { backgroundColor: veil(color.lampblack, 0.72), borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: space.m, paddingHorizontal: space.m, gap: space.l },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  xp: { gap: space.s },
  grow: { flex: 1 },
  levelUp: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  stone: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  big: { position: 'absolute', width: 40, height: 40, backgroundColor: color.lantern, borderRadius: 3, transform: [{ rotate: '45deg' }] },
  after: { gap: space.l },
  recap: { gap: space.s, backgroundColor: veil(color.lampblack, 0.72), padding: space.m, borderRadius: radius.s },
  point: { flexDirection: 'row', gap: space.m, alignItems: 'flex-start' },
  diamond: { width: 7, height: 7, marginTop: 9, backgroundColor: color.verdigrisBright, transform: [{ rotate: '45deg' }] },
  foot: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingVertical: space.m, paddingHorizontal: space.l },
});
