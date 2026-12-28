import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BossFigure, Speech } from '../coach';
import { BigMoment, Button, Glow, IconButton, Screen, Sheet, StepPlayer, useAwake, useBackButton } from '../components';
import { CoordinatesOut, useCalm, useProgress } from '../progression';
import { Txt, color, space } from '../theme';
import type { BossBattle, WorldId } from '../types/lesson';
import { Exchange } from './Exchange';
import { Fallen } from './Fallen';
import { BossHealth, Health, StageFront, Tea, WindupBar } from './Gauges';
import { Dread, Flash, Shaken, useImpact } from './Impact';
import { Placed, type Place } from './Placed';
import { Pops } from './Pops';
import { Talk } from './Talk';
import type { Fight } from './fight';
import { EDGE, FOOT, WINDUP_ROW, shareRoom } from './layout';
import { primer } from './lines';
import { useFight } from './useFight';

/** How long the dark of a big moment needs to hide what changes behind it. */
const COVERED = 460;

export interface FightSceneProps {
  battle: BossBattle;
  world: WorldId;
  timers: boolean;
  /** The boss has something to say first. */
  greeting: boolean;
  /** The very first fight: explain it before it starts. */
  newcomer: boolean;
  /** How things stand when the curtain rises. Only the lab uses it. */
  start?: Fight;
  onWon: () => void;
  onLeave: () => void;
}

export function FightScene({ battle, world, timers, greeting, newcomer, start, onWon, onLeave }: FightSceneProps) {
  useAwake();
  const calm = useCalm();
  const impact = useImpact();
  const run = useFight({ battle, timers, greeting, primer: newcomer, start, onImpact: impact.land, onWon, onLeave });
  const { fight, act, note, aside, bossName, danger, round, thinking } = run;

  const [page, setPage] = useState({ width: 0, height: 0 });
  const [extras, setExtras] = useState(64);
  const room = shareRoom({ ...page, extras, timed: timers });
  const { board, stage, narrow } = room;
  const roundKey = `${fight.attempt}-${fight.at}`;

  // The step is as tall as it needs to be, so what it adds to its board can be read off before anything is painted.
  const step = useRef<ComponentRef<typeof View>>(null);
  const measure = (height: number) => {
    if (height > 0) setExtras((old) => (Math.abs(old - (height - board)) < 1 ? old : height - board));
  };
  useLayoutEffect(() => {
    measure(step.current?.getBoundingClientRect?.().height ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey, page.height]);

  const down = act === 'crumbling' || act === 'last-words' || act === 'victory';
  const alone = down || act === 'greeting' || act === 'phase' || act === 'phase-talk';
  const place = useMemo<Place>(() => {
    const x = page.width / 2;
    // Lying down it takes more width than standing up.
    if (down) return { x, y: page.height * 0.6, size: Math.min(page.width / 1.5, page.height * 0.42) };
    if (alone) return { x, y: page.height * 0.66, size: Math.min(page.width / 1.16, page.height * 0.52) };
    return { x: narrow ? space.m + room.figure / 2 : x, y: stage - (narrow ? 2 : 0), size: room.figure };
  }, [down, alone, page, narrow, room.figure, stage]);

  const [fallen, setFallen] = useState(false);
  useEffect(() => {
    if (act !== 'toppled') {
      setFallen(act === 'fallen');
      return;
    }
    const timer = setTimeout(() => setFallen(true), COVERED);
    return () => clearTimeout(timer);
  }, [act]);

  // Nothing has happened yet, so nothing is asked and nothing is lost.
  useBackButton(act === 'greeting' || act === 'primer', onLeave);
  useBackButton(run.fighting && !run.asking, () => run.ask(true));

  const moment = act === 'toppled' ? <BigMoment kind="toppled" title="You were toppled" onDone={run.nextAct} /> : null;
  if (fallen) {
    return (
      <View style={styles.root}>
        <Fallen battle={battle} bossName={bossName} world={world} secondPhase={fight.secondPhase} toll={run.toll} shown={act === 'fallen'} onRetry={run.retry} onLeave={onLeave} />
        {moment}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Screen world={world} shade="fight" padded={false}>
        <Shaken impact={impact}>
          <View style={styles.page} onLayout={(event: LayoutChangeEvent) => setPage({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}>
            {page.height === 0 ? null : (
              <ScrollView bounces={false} showsVerticalScrollIndicator={false} scrollEnabled={room.scrolls && run.fighting} contentContainerStyle={styles.content}>
                <Placed place={place} fresh={greeting}>
                  {fight.secondPhase ? <Glow width={place.size * 2.1} tint={color.wax} strength={0.42} style={[styles.rage, { left: place.size * -0.55, top: place.size * -0.6 }]} /> : null}
                  <BossFigure
                    look={battle.look}
                    size={place.size}
                    mood={danger ? 'excited' : 'determined'}
                    hits={fight.hits}
                    strikes={run.lunges}
                    secondPhase={fight.secondPhase}
                    windup={run.windup.level}
                    toppled={down}
                    talking={act === 'greeting' || act === 'phase-talk'}
                  />
                </Placed>
                {fight.blow && !down ? <Pops key={`${fight.attempt}-${fight.hits}-${fight.strikes}-${fight.tea}`} blow={fight.blow} boss={place} pips={narrow ? { x: room.figure + 96, y: 34 } : { x: EDGE + 44, y: stage - 66 }} /> : null}
                <Fading gone={alone}>
                  <StageFront
                    height={stage}
                    beside={narrow ? room.figure + space.xl : null}
                    plate={<BossHealth name={bossName} left={fight.bossLeft} rounds={fight.rounds} />}
                    leave={<IconButton icon="x" label="Leave the fight" onPress={() => run.ask(true)} />}
                    health={<Health value={fight.health} max={fight.rules.health} danger={danger} />}
                    tea={<Tea left={fight.tea} heals={fight.rules.teaHeals} disabled={fight.tea === 0 || fight.health === fight.rules.health || act !== 'fight'} onDrink={run.drink} />}
                  />
                  <View style={timers ? styles.windup : styles.untimed}>{timers ? <WindupBar level={run.windup.level} /> : null}</View>
                  <View ref={step} onLayout={(event: LayoutChangeEvent) => measure(event.nativeEvent.layout.height)} style={styles.step}>
                    <CoordinatesOut.Provider value={battle.trait === 'dims' && fight.secondPhase}>
                      <Animated.View key={roundKey} entering={calm ? undefined : FadeInDown.duration(240)}>
                        <StepPlayer
                          step={round}
                          mode="boss"
                          boardSize={board}
                          showLegal={battle.trait !== 'dims'}
                          chalk={run.chalk}
                          paused={!thinking}
                          onMistake={({ text }) => run.mistake(text)}
                          onSolved={run.solved}
                          onSay={run.say}
                        />
                      </Animated.View>
                    </CoordinatesOut.Provider>
                  </View>
                </Fading>
              </ScrollView>
            )}
            {aside ? (
              <Animated.View pointerEvents="none" entering={calm ? undefined : FadeIn.duration(140)} style={[styles.aside, { bottom: page.height - stage - WINDUP_ROW + space.xs }]}>
                <Speech text={aside} mood="excited" typed={false} size={64} />
              </Animated.View>
            ) : null}
            {note ? <Exchange key={note.id} note={note} battle={battle} bossName={bossName} room={stage} next={note.good ? 'Next round' : 'Go on'} onDone={run.goOn} /> : null}
            {act === 'greeting' ? <Talk lines={battle.intro} battle={battle} bossName={bossName} last="Fight" onDone={run.nextAct} /> : null}
            {act === 'primer' ? <Talk lines={primer(timers)} battle={battle} bossName={bossName} last="Fight" shade onDone={run.nextAct} /> : null}
            {act === 'phase-talk' ? <Talk lines={battle.secondPhase?.lines ?? []} battle={battle} bossName={bossName} last="Fight on" onDone={run.nextAct} /> : null}
            {act === 'last-words' ? <Talk lines={battle.victory} battle={battle} bossName={bossName} last="Go on" onDone={run.nextAct} /> : null}
          </View>
        </Shaken>
      </Screen>
      {timers && act === 'fight' ? <Dread level={run.windup.level} /> : null}
      <Flash impact={impact} />
      {act === 'phase' ? <BigMoment kind="phase" title={bossName} subtitle={battle.secondPhase?.title} onDone={run.nextAct} /> : null}
      {act === 'victory' ? <BigMoment kind="victory" title={`${bossName}, toppled`} onDone={run.nextAct} /> : null}
      {moment}
      <Sheet open={run.asking} onClose={() => run.ask(false)} label="Leave the fight?">
        <Leaving onStay={() => run.ask(false)} onLeave={run.flee} />
      </Sheet>
    </View>
  );
}

function Leaving({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const tempi = useProgress((s) => s.tempi);
  return (
    <>
      <Txt variant="title">Leave the fight?</Txt>
      <Txt variant="body" tint={color.boneDim}>{tempi > 0 ? `It counts as a fall, and your ${tempi} tempi stay at the door.` : 'It counts as a fall. The door will still be here.'}</Txt>
      <View style={styles.choices}>
        <Button label="Keep fighting" onPress={onStay} />
        <Button label="Leave" kind="danger" onPress={onLeave} />
      </View>
    </>
  );
}

function Fading({ gone, children }: { gone: boolean; children: ReactNode }) {
  const calm = useCalm();
  const seen = useSharedValue(Number(!gone));
  useEffect(() => {
    seen.set(calm ? Number(!gone) : withTiming(Number(!gone), { duration: 500 }));
  }, [gone, calm, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get() }));
  return <Animated.View pointerEvents={gone ? 'none' : 'auto'} style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.lampblack },
  page: { flex: 1 },
  content: { flexGrow: 1 },
  rage: { position: 'absolute' },
  windup: { height: WINDUP_ROW, paddingHorizontal: EDGE, justifyContent: 'center' },
  untimed: { height: FOOT },
  step: { paddingHorizontal: EDGE },
  aside: { position: 'absolute', left: EDGE, right: EDGE, zIndex: 24 },
  choices: { gap: space.m, marginTop: space.s },
});
