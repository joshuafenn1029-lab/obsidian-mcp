import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { juice } from '../audio';
import { Button, Glow, Screen, mix, useBackButton, veil } from '../components';
import { useCalm } from '../progression';
import { Icon, Txt, WORLDS, color, space, type IconName } from '../theme';
import type { BossBattle, BossTrait, WorldId } from '../types/lesson';
import { DOOR, DoorFrame, DoorLeaf } from './DoorArt';
import { Seal } from './Seal';
import { Shards } from './Shards';
import { WORLD_EMBLEM } from './emblems';

/** Only fair to say so before anyone goes in. */
const WARNINGS: Record<BossTrait, { icon: IconName; text: string }> = {
  mends: { icon: 'undo-2', text: 'It mends itself when you slip' },
  hastens: { icon: 'timer', text: 'Each attack comes a little sooner' },
  dims: { icon: 'eye', text: 'It fights in the dark: no move dots' },
};

/** Milliseconds from the first creak to the snap, as in the sound. */
const SNAP = 440;

export interface DoorProps {
  battle: BossBattle;
  world: WorldId;
  /** Falls to this boss so far. */
  falls: number;
  /** Tempi in the player's pockets, and tempi already lying here. */
  carried: number;
  lying: number;
  timers: boolean;
  /** What stands in the doorway once it is open. */
  children: (size: number) => ReactNode;
  onOpen: () => void;
  onLeave: () => void;
}

/** The door, and the seal the player has to break. Three taps on the wax, or one on the button. */
export function Door({ battle, world, falls, carried, lying, timers, children, onOpen, onLeave }: DoorProps) {
  const calm = useCalm();
  const { height } = useWindowDimensions();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const [cracks, setCracks] = useState<0 | 1 | 2 | 3>(0);
  const [going, setGoing] = useState(false);
  const press = useSharedValue(1);
  const split = useSharedValue(0);
  const open = useSharedValue(0);
  const walk = useSharedValue(0);
  const clocks = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => clocks.current.forEach(clearTimeout), []);
  const later = (ms: number, run: () => void) => clocks.current.push(setTimeout(run, ms));

  useBackButton(!going, onLeave);

  const crack = (stage: 1 | 2) => {
    setCracks(stage);
    if (!calm) press.set(withSequence(withTiming(0.94, { duration: 50 }), withSpring(1, { duration: 300, dampingRatio: 0.4 })));
  };
  const comeApart = () => {
    setCracks(3);
    AccessibilityInfo.announceForAccessibility('The seal is broken');
    split.set(withTiming(1, { duration: 760, easing: Easing.out(Easing.quad) }));
    open.set(withDelay(300, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) })));
    walk.set(withDelay(820, withTiming(1, { duration: 620, easing: Easing.in(Easing.quad) })));
    later(1440, onOpen);
  };
  /** The wax gives a little, then a little more, then all at once. The sound does the same. */
  const giveWay = () => {
    if (going) return;
    setGoing(true);
    juice('seal');
    if (calm) {
      onOpen();
      return;
    }
    if (cracks < 1) later(SNAP * 0.18, () => crack(1));
    if (cracks < 2) later(SNAP * 0.6, () => crack(2));
    later(SNAP, comeApart);
  };
  const tapSeal = () => {
    if (going) return;
    if (cracks === 2) {
      giveWay();
      return;
    }
    juice('capture');
    crack(cracks === 0 ? 1 : 2);
  };

  const scene = useAnimatedStyle(() => ({ transform: [{ scale: 1 + walk.get() * 1.4 }], opacity: interpolate(walk.get(), [0, 0.45, 1], [1, 1, 0]) }));
  const words = useAnimatedStyle(() => ({ opacity: interpolate(split.get(), [0, 0.55], [1, 0], 'clamp') }));

  const long = battle.name.length > 15;
  const short = height < 700;
  const facts: { icon: IconName; text: string; tint: string }[] = [];
  if (battle.trait && (battle.trait !== 'hastens' || timers)) facts.push({ ...WARNINGS[battle.trait], tint: color.waxBright });
  if (lying > 0) facts.push({ icon: 'tempi', text: `${lying} tempi of yours are lying behind it`, tint: color.lantern });
  else if (carried > 0) facts.push({ icon: 'tempi', text: `Fall, and your ${carried} tempi stay here`, tint: color.lantern });
  if (falls >= 3) facts.push({ icon: 'lightbulb', text: 'Somebody left chalk notes on the floor in there', tint: color.moon });
  if (!facts.length) facts.push({ icon: 'swords', text: `${battle.rounds.length} rounds. No hints in there`, tint: color.moon });

  return (
    <Screen world={world} shade="door">
      <View style={styles.page}>
        <Animated.View style={[styles.title, words]}>
          <Txt variant="banner" center style={long ? (short ? styles.smaller : styles.small) : null}>{battle.name}</Txt>
          <Txt variant="name" tint={color.boneDim} center>{battle.title}</Txt>
        </Animated.View>
        <View style={styles.stage} onLayout={(event: LayoutChangeEvent) => setBox({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}>
          {box ? (
            <Animated.View style={scene}>
              <Doorway box={box} world={world} falls={falls} cracks={cracks} press={press} split={split} open={open} onTap={tapSeal}>{children}</Doorway>
            </Animated.View>
          ) : null}
        </View>
        <Animated.View style={[styles.foot, words]} pointerEvents={going ? 'none' : 'auto'}>
          <View style={styles.facts}>
            {facts.slice(0, short ? 2 : 3).map(({ icon, text, tint }) => (
              <View key={text} style={styles.fact}>
                <Icon name={icon} size={18} color={tint} />
                <Txt variant="small" tint={color.bone} style={styles.factText}>{text}</Txt>
              </View>
            ))}
          </View>
          <Button label="Break the seal" onPress={giveWay} quiet />
          <Button kind="bare" label="Not yet" onPress={onLeave} />
        </Animated.View>
      </View>
    </Screen>
  );
}

interface DoorwayProps {
  box: { width: number; height: number };
  world: WorldId;
  falls: number;
  cracks: 0 | 1 | 2 | 3;
  press: SharedValue<number>;
  split: SharedValue<number>;
  open: SharedValue<number>;
  onTap: () => void;
  children: (size: number) => ReactNode;
}

function Doorway({ box, world, falls, cracks, press, split, open, onTap, children }: DoorwayProps) {
  const glow = WORLDS[world].accent;
  const k = Math.min(box.width / 336, box.height / DOOR.height, 1.5);
  const { left, right, top, bottom } = DOOR.opening;
  const leaf = { width: (DOOR.middle - left) * k, height: (bottom - top + 12) * k, top: (top - 12) * k };
  const seal = 212 * k;
  const sealAt = { left: DOOR.middle * k - seal / 2, top: 262 * k - seal / 2, width: seal, height: seal };
  const emblem = WORLD_EMBLEM[world];
  const boss = 236 * k;

  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: press.get() }] }));
  // Edge on, their tops would stick out over the arch.
  const leftLeaf = useAnimatedStyle(() => ({ opacity: interpolate(open.get(), [0.82, 1], [1, 0], 'clamp'), transform: [{ perspective: 900 }, { rotateY: `${open.get() * -82}deg` }] }));
  const rightLeaf = useAnimatedStyle(() => ({ opacity: interpolate(open.get(), [0.82, 1], [1, 0], 'clamp'), transform: [{ perspective: 900 }, { rotateY: `${open.get() * 82}deg` }] }));
  const seam = useAnimatedStyle(() => ({ opacity: interpolate(open.get(), [0, 0.03, 0.1], [0.6, 1, 0], 'clamp') }));
  const inside = useAnimatedStyle(() => ({ opacity: interpolate(open.get(), [0, 0.2, 1], [0, 0.4, 1]) }));
  const leftHalf = useAnimatedStyle(() => falling(split.get(), -1, seal));
  const rightHalf = useAnimatedStyle(() => falling(split.get(), 1, seal));

  return (
    <View style={{ width: DOOR.width * k, height: DOOR.height * k }}>
      <View style={[styles.inside, { left: left * k, top: top * k, width: (right - left) * k, height: (bottom - top) * k, borderTopLeftRadius: 90 * k, borderTopRightRadius: 90 * k }]}>
        <Animated.View style={[StyleSheet.absoluteFill, inside]}>
          <Glow width={(right - left) * k * 1.5} height={(bottom - top) * k * 1.15} tint={glow} strength={0.5} style={{ marginLeft: -(right - left) * k * 0.25 }} />
          <View style={[styles.boss, { height: boss }]}>{children(boss)}</View>
        </Animated.View>
      </View>
      <Animated.View style={[styles.leaf, leaf, { left: left * k, transformOrigin: 'left' }, leftLeaf]}><DoorLeaf world={world} side="left" /></Animated.View>
      <Animated.View style={[styles.leaf, leaf, { left: DOOR.middle * k, transformOrigin: 'right' }, rightLeaf]}><DoorLeaf world={world} side="right" /></Animated.View>
      <Animated.View pointerEvents="none" style={[styles.seam, { left: DOOR.middle * k - 1.5, top: (top + 6) * k, height: (bottom - top - 6) * k, backgroundColor: glow }, seam]} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}><DoorFrame world={world} falls={falls} /></View>
      {cracks !== 3 ? (
        <Animated.View style={[styles.seal, sealAt, pressed]}>
          <Ribbon size={seal} side={-1} />
          <Ribbon size={seal} side={1} />
          <Pressable onPress={onTap} accessibilityRole="button" accessibilityLabel="Wax seal" accessibilityHint={`Cracks it. ${3 - cracks} more to break it`} style={styles.fill}>
            <Seal size={seal} emblem={emblem} cracks={cracks} />
          </Pressable>
        </Animated.View>
      ) : (
        <View pointerEvents="none" style={[styles.seal, sealAt]}>
          <Animated.View style={[StyleSheet.absoluteFill, leftHalf]}><Ribbon size={seal} side={-1} /><View style={StyleSheet.absoluteFill}><Seal size={seal} emblem={emblem} half="left" /></View></Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, rightHalf]}><Ribbon size={seal} side={1} /><View style={StyleSheet.absoluteFill}><Seal size={seal} emblem={emblem} half="right" /></View></Animated.View>
          <Shards flight={split} reach={seal * 0.9} tint={color.wax} />
        </View>
      )}
    </View>
  );
}

function falling(t: number, side: 1 | -1, size: number) {
  'worklet';
  return {
    opacity: interpolate(t, [0, 0.7, 1], [1, 1, 0]),
    transform: [{ translateX: side * t * size * 0.42 }, { translateY: t * t * size * 1.5 - t * size * 0.12 }, { rotate: `${side * t * 64}deg` }],
  };
}

/** A tail of parchment, caught under the wax when it was still warm. */
function Ribbon({ size, side }: { size: number; side: 1 | -1 }) {
  return (
    <View style={[styles.tail, { width: size * 0.15, height: size * 0.5, left: size * (0.425 + side * 0.15), top: size * 0.72, transform: [{ rotate: `${side * -11}deg` }] }]}>
      {[0.42, 0.54, 0.66, 0.78].map((y) => <View key={y} style={[styles.script, { top: size * 0.5 * y }]} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingTop: space.m, paddingBottom: space.s, gap: space.s },
  title: { gap: 2 },
  small: { fontSize: 34, lineHeight: 40 },
  smaller: { fontSize: 29, lineHeight: 34 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  foot: { gap: space.s },
  facts: { gap: 4, alignSelf: 'center', marginBottom: 2 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  factText: { flexShrink: 1 },
  inside: { position: 'absolute', overflow: 'hidden', backgroundColor: mix(color.lampblack, '#000000', 0.5) },
  boss: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'flex-end' },
  leaf: { position: 'absolute' },
  seam: { position: 'absolute', width: 3, borderRadius: 2 },
  seal: { position: 'absolute' },
  fill: { flex: 1 },
  tail: { position: 'absolute', borderRadius: 1, backgroundColor: mix(color.bone, color.lampblack, 0.24) },
  script: { position: 'absolute', left: 4, right: 4, height: 1.5, backgroundColor: veil(color.lampblack, 0.42) },
});
