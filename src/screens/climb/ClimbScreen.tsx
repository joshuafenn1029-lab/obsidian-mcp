import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { juice } from '../../audio';
import { Beneath, BigMoment } from '../../components';
import { LAST_LESSON, lessonMeta } from '../../data/curriculum';
import type { TabScreenProps } from '../../navigation/types';
import { currentLesson, useCalm, useProgress } from '../../progression';
import { MAX_WIDTH, WORLDS, worldOfLesson } from '../../theme';
import { Greeting } from './Greeting';
import { HUD_HEIGHT, Hud } from './Hud';
import { Moths } from './Moths';
import { layClimb } from './path';
import { Pile } from './Pile';
import { Sky } from './Sky';
import { HeartsSheet, SquareSheet } from './SquareSheet';
import { Stones } from './Stones';
import { Walker } from './Walker';
import { WayBack } from './WayBack';

/** Where the player's square sits on the screen, from the top. */
const EYE = 0.62;

/** The climb: a hundred squares from the dungeon to the dawn. */
export function ClimbScreen({ navigation }: TabScreenProps<'Climb'>) {
  const { width, height } = useWindowDimensions();
  const [screen, setScreen] = useState(Math.max(200, height - 64));
  return (
    <View style={styles.root} onLayout={(event: LayoutChangeEvent) => setScreen(Math.round(event.nativeEvent.layout.height))}>
      <Map key={width} width={width} screen={screen} navigation={navigation} />
    </View>
  );
}

function Map({ width, screen, navigation }: { width: number; screen: number; navigation: TabScreenProps<'Climb'>['navigation'] }) {
  const insets = useSafeAreaInsets();
  const calm = useCalm();
  const focused = useIsFocused();
  const lessons = useProgress((s) => s.lessons);
  const dropped = useProgress((s) => s.dropped);
  const arrivals = useProgress((s) => s.arrivals);
  const hearts = useProgress((s) => s.hearts);
  const here = currentLesson(lessons);
  const finale = (lessons[LAST_LESSON]?.stars ?? 0) > 0;

  const lights = useMemo(() => Object.values(lessons).filter(({ stars }) => stars > 0).length, [lessons]);

  const climb = useMemo(() => layClimb(width, Math.min(width, MAX_WIDTH)), [width]);
  const range = Math.max(0, climb.height - screen);
  const offsetOf = useCallback((lesson: number) => Math.max(0, Math.min(range, climb.spots[lesson - 1]!.y - screen * EYE)), [climb, range, screen]);

  /** The square he is seen on. It catches up with `here` only while the player is watching. */
  const [seen, setSeen] = useState(here);
  /** The square he is about to leave shows what was won there. */
  const [lit, setLit] = useState(false);
  const [tapped, setTapped] = useState<number | null>(null);
  const [resting, setResting] = useState(false);
  const [start] = useState(() => offsetOf(here));
  const scroll = useSharedValue(start);
  const scroller = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const placed = useRef(false);

  const goTo = useCallback((lesson: number, animated = true) => scroller.current?.scrollTo({ y: offsetOf(lesson), animated: animated && !calm }), [offsetOf, calm]);
  const place = () => {
    if (placed.current) return;
    placed.current = true;
    goTo(seen, false);
  };
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });

  // Back from a won fight: first the lantern lights or the seal breaks, then he hops on.
  useEffect(() => {
    if (!focused || seen === here) return;
    const door = climb.spots[seen - 1]!.door !== 'none';
    goTo(seen);
    const light = setTimeout(
      () => {
        juice(door ? 'seal' : 'lantern');
        setLit(true);
      },
      calm ? 0 : 550,
    );
    const move = setTimeout(
      () => {
        setLit(false);
        setSeen(here);
        goTo(here);
      },
      calm ? 0 : door ? 1650 : 1250,
    );
    return () => {
      clearTimeout(light);
      clearTimeout(move);
    };
  }, [focused, seen, here, goTo, calm, climb]);

  const open = useCallback(
    (lesson: number) => {
      setTapped(null);
      setResting(false);
      navigation.navigate('Lesson', { number: lesson });
    },
    [navigation],
  );
  const record = lessons[seen];
  const waiting = record?.atDoor === true;
  const begin = useCallback(() => (hearts === 0 && !waiting ? setTapped(seen) : open(seen)), [hearts, waiting, seen, open]);
  const comeBack = useCallback(() => goTo(seen), [goTo, seen]);
  const openHearts = useCallback(() => setResting(true), []);
  const openShop = useCallback(() => navigation.navigate('Shop'), [navigation]);
  const openYou = useCallback(() => navigation.navigate('You'), [navigation]);

  const world = worldOfLesson(seen);
  const theme = WORLDS[world];
  const arriving = focused && seen === here && !arrivals.includes(world);
  const call = finale || seen !== here ? null : waiting ? 'To the door' : 'Start';
  const pile = dropped ? climb.spots[dropped.lesson - 1] : undefined;

  return (
    <View style={styles.root}>
      <Beneath covered={tapped !== null || resting || arriving}>
        <Sky climb={climb} scroll={scroll} start={start} screen={screen} lights={lights} still={!focused} />
        <Animated.ScrollView
          ref={scroller}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onContentSizeChange={place}
          contentOffset={{ x: 0, y: start }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: climb.height }}
          style={styles.root}
        >
          <Stones climb={climb} scroll={scroll} start={start} screen={screen} lessons={lessons} seen={seen} dim={seen !== here && !lit} calm={calm || !focused} onPress={setTapped} />
          <Walker climb={climb} lesson={seen} call={call} hint={`${call}: square ${seen}, ${lessonMeta(seen)?.title ?? ''}`} calm={calm} still={!focused} onCall={begin} />
          {calm || !focused || finale || seen !== here ? null : <Moths key={seen} climb={climb} lesson={seen} />}
          {pile && dropped ? <Pile x={pile.x + pile.previous * climb.tile * 0.2} y={pile.y + climb.flat * 0.24 * pile.scale} tile={climb.tile} amount={dropped.amount} /> : null}
        </Animated.ScrollView>
        <Greeting
          ceiling={HUD_HEIGHT + insets.top + 8}
          floor={climb.spots[seen - 1]!.y - offsetOf(seen) - climb.tile * 0.8 - 70}
          x={climb.spots[seen - 1]!.x}
          width={width}
          scroll={scroll}
          ready={focused && seen === here && !arriving}
        />
        <Hud focused={focused} onHearts={openHearts} onLantern={openYou} onTempi={openShop} />
        <WayBack scroll={scroll} square={climb.spots[seen - 1]!.y} head={climb.tile} screen={screen} hud={HUD_HEIGHT + insets.top} onPress={comeBack} />
      </Beneath>

      <SquareSheet
        lesson={tapped}
        onClose={() => setTapped(null)}
        onOpen={open}
        onGoTo={(lesson) => {
          setTapped(null);
          goTo(lesson);
        }}
      />
      <HeartsSheet open={resting} onClose={() => setResting(false)} onPractise={open} />
      {arriving ? (
        <BigMoment
          key={world}
          kind="arrival"
          cut={start === offsetOf(here)}
          title={theme.region}
          subtitle={theme.hour}
          story={theme.arrival}
          onDone={() => useProgress.getState().markArrival(world)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
